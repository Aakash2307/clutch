begin;

create or replace function public.register_auction_player(token text, player_name text, player_role text, request_id uuid, player_jersey_number text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_auction uuid;
  link_hash bytea;
  clean_name text := btrim(player_name);
  clean_jersey_number text := nullif(btrim(player_jersey_number), '');
begin
  if token is null or token !~ '^[0-9a-f]{64}$' then
    raise exception 'This registration link is unavailable.' using errcode = '22023';
  end if;

  link_hash := sha256(convert_to(token, 'UTF8'));
  select a.id into target_auction
  from public.auctions a
  join public.player_registration_links l on l.auction_id = a.id
  where l.token_hash = link_hash and a.status in ('draft', 'ready')
  for share of a;

  -- Recheck after taking the auction lock used by link replacement and readiness.
  if target_auction is null or not exists (
    select 1 from public.player_registration_links l
    where l.auction_id = target_auction and l.token_hash = link_hash
      and l.expires_at > clock_timestamp()
  ) then
    raise exception 'This registration link is unavailable.' using errcode = '22023';
  end if;

  if clean_name is null or char_length(clean_name) not between 1 and 120 then
    raise exception 'Enter a player name between 1 and 120 characters.' using errcode = '22023';
  end if;

  if player_role is null or player_role not in ('batter', 'bowler', 'all-rounder', 'wicketkeeper') or request_id is null then
    raise exception 'Choose a valid player role.' using errcode = '22023';
  end if;

  if clean_jersey_number is null or clean_jersey_number !~ '^[0-9]{1,3}$' then
    raise exception 'Enter a jersey number with one to three digits.' using errcode = '22023';
  end if;

  insert into public.players (auction_id, name, role, registration_request_id, jersey_number)
  values (target_auction, clean_name, player_role, request_id, clean_jersey_number)
  on conflict on constraint players_registration_request_key do nothing;
end;
$$;

-- Allow organisers to save jersey numbers through the player management form.
grant insert (jersey_number), update (jersey_number) on public.players to authenticated;

create policy players_insert_requires_jersey
  on public.players as restrictive for insert to authenticated
  with check (jersey_number is not null);

drop trigger guard_player_pool_edits on public.players;
create trigger guard_player_pool_edits
  before update of name, role, notes, jersey_number on public.players
  for each row execute function public.guard_player_pool_changes();

commit;
