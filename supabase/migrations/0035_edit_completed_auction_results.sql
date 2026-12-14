begin;

alter table public.players
  drop constraint players_sold_price_check,
  add constraint players_sold_price_check check (sold_price >= 0);

create function public.edit_completed_auction_results(auction_id uuid, team_edits jsonb, player_edits jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  auction public.auctions%rowtype;
  team_edit record;
  player_edit record;
  player public.players%rowtype;
  original_price integer;
  invalid_team text;
begin
  select a.* into auction from public.auctions a
  where a.id = $1 and a.organiser_id = (select auth.uid())
  for update;

  if not found then
    raise exception 'Auction not found.' using errcode = '42501';
  end if;
  if auction.status <> 'completed' or auction.deletion_requested_at is not null then
    raise exception 'Only completed auctions can be edited.' using errcode = '23514';
  end if;

  if jsonb_typeof($2) is distinct from 'array' or jsonb_typeof($3) is distinct from 'array'
    or exists (select 1 from jsonb_to_recordset($2) as edit(id uuid) group by edit.id having count(*) > 1)
    or exists (select 1 from jsonb_to_recordset($3) as edit(id uuid) group by edit.id having count(*) > 1) then
    raise exception 'Send each edited team or player once.' using errcode = '22023';
  end if;

  -- Match the form's original values so a stale tab cannot overwrite another correction.
  for team_edit in
    select * from jsonb_to_recordset($2) as edit(
      id uuid, name text, captain_name text, original_name text, original_captain_name text)
  loop
    if nullif(btrim(team_edit.name), '') is null then
      raise exception 'Enter a team name.' using errcode = '22023';
    end if;

    update public.teams t
    set name = btrim(team_edit.name), captain_name = nullif(btrim(team_edit.captain_name), '')
    where t.id = team_edit.id and t.auction_id = auction.id
      and t.name is not distinct from team_edit.original_name
      and t.captain_name is not distinct from team_edit.original_captain_name;
    if not found then
      raise exception 'A team has changed. Reload the results and try again.' using errcode = '40001';
    end if;
  end loop;

  -- First refund every outgoing player so trades and squad swaps can be saved together.
  for player_edit in
    select * from jsonb_to_recordset($3) as edit(
      id uuid, name text, team_id uuid, original_name text, original_team_id uuid)
  loop
    select p.* into player from public.players p
    where p.id = player_edit.id and p.auction_id = auction.id and p.status in ('sold', 'unsold')
      and p.name is not distinct from player_edit.original_name
      and p.sold_to_team_id is not distinct from player_edit.original_team_id;

    if not found then
      raise exception 'A player has changed. Reload the results and try again.' using errcode = '40001';
    end if;
    if nullif(btrim(player_edit.name), '') is null
      or (btrim(player_edit.name) is distinct from player.name and length(btrim(player_edit.name)) > 120) then
      raise exception 'Enter a player name of 1 to 120 characters.' using errcode = '22023';
    end if;
    if player.sold_to_team_id is not null and player_edit.team_id is null then
      raise exception 'Choose a team for the signed player.' using errcode = '22023';
    end if;
    if player_edit.team_id is not null and not exists (
      select 1 from public.teams t where t.id = player_edit.team_id and t.auction_id = auction.id
    ) then
      raise exception 'Choose a team from this auction.' using errcode = '22023';
    end if;

    if player.sold_to_team_id is distinct from player_edit.team_id then
      update public.teams t set purse_remaining = t.purse_remaining + coalesce(player.sold_price, 0)
      where t.id = player.sold_to_team_id and t.auction_id = auction.id;
    end if;

    update public.players p
    set name = btrim(player_edit.name), sold_to_team_id = player_edit.team_id,
      status = case when player_edit.team_id is null then 'unsold' else 'sold' end,
      sold_price = case when player.status = 'unsold' and player_edit.team_id is not null then 0 else player.sold_price end
    where p.id = player.id;
  end loop;

  for player_edit in
    select * from jsonb_to_recordset($3) as edit(id uuid, team_id uuid, original_team_id uuid)
    where edit.team_id is distinct from edit.original_team_id and edit.team_id is not null
  loop
    select coalesce(p.sold_price, 0) into original_price from public.players p
    where p.id = player_edit.id and p.auction_id = auction.id;

    update public.teams t set purse_remaining = t.purse_remaining - original_price
    where t.id = player_edit.team_id and t.auction_id = auction.id and t.purse_remaining >= original_price;
    if not found then
      raise exception 'A destination team does not have enough purse for these transfers.'
        using errcode = '23514';
    end if;
  end loop;

  select t.name into invalid_team
  from public.teams t
  join public.players p on p.auction_id = t.auction_id and p.sold_to_team_id = t.id and p.status = 'sold'
  where t.auction_id = auction.id
  group by t.id, t.name
  having count(*) > auction.max_squad_size
  limit 1;
  if found then
    raise exception '% would exceed the maximum squad size of %.', invalid_team, auction.max_squad_size
      using errcode = '23514';
  end if;

  return public.auction_results_snapshot(auction.id, null, true);
end;
$$;

revoke execute on function public.edit_completed_auction_results(uuid, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.edit_completed_auction_results(uuid, jsonb, jsonb) to authenticated;

create or replace function public.guard_player_pool_changes()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  auction_status text;
begin
  select status into auction_status from public.auctions where id = old.auction_id for share;
  if tg_op = 'DELETE' and not found then return old; end if;

  if tg_op = 'UPDATE' and auction_status = 'completed' and current_user = (
    select pg_get_userbyid(p.proowner) from pg_catalog.pg_proc p
    where p.oid = 'public.edit_completed_auction_results(uuid,jsonb,jsonb)'::regprocedure
  ) then
    return new;
  end if;

  if auction_status is null or auction_status not in ('draft', 'ready') then
    raise exception 'Players can only be edited or deleted before the auction goes live.' using errcode = '23514';
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

commit;
