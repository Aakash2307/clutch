begin;

alter table public.team_captains
  add column jersey_number text check (jersey_number ~ '^[0-9]{1,3}$');

drop function public.redeem_captain_invite_with_photo(text, text);
drop function public.redeem_captain_invite(text);

create function public.redeem_captain_invite(token text, captain_jersey_number text, photo_path text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  captain_id uuid := auth.uid();
  token_digest bytea;
  target_team uuid;
  target_auction uuid;
  invite_id uuid;
  jersey text := nullif(btrim(captain_jersey_number), '');
begin
  if captain_id is null then
    raise exception 'Sign in to accept this invitation.' using errcode = '42501';
  end if;

  if token is null or token !~ '^[0-9a-f]{64}$' then
    raise exception 'This invitation is invalid, expired, or already used.' using errcode = '22023';
  end if;
  if jersey is null or jersey !~ '^[0-9]{1,3}$' then
    raise exception 'Enter a jersey number with one to three digits.' using errcode = '22023';
  end if;

  token_digest := sha256(convert_to(token, 'UTF8'));

  select t.auction_id, t.id into target_auction, target_team
  from public.teams t
  join public.captain_invites ci on ci.team_id = t.id
  where ci.token_hash = token_digest;

  if target_team is not null then
    -- Serialize claims across teams in the same auction, including at stricter isolation levels.
    update public.auctions a set current_player_id = a.current_player_id
    where a.id = target_auction;

    perform 1 from public.teams t where t.id = target_team for update;

    select ci.id into invite_id from public.captain_invites ci
    where ci.team_id = target_team
      and ci.token_hash = token_digest
      and ci.redeemed_at is null
      and ci.expires_at > clock_timestamp()
    for update;
  end if;

  if invite_id is null then
    raise exception 'This invitation is invalid, expired, or already used.' using errcode = '22023';
  end if;

  if exists (
    select 1 from public.team_captains tc
    join public.teams t on t.id = tc.team_id
    where t.auction_id = target_auction and tc.user_id = captain_id
      and tc.team_id <> target_team
  ) then
    raise exception 'This account already captains another team in this auction. Use a different account.'
      using errcode = '23505';
  end if;

  if $3 is not null and not exists (
    select 1 from public.auction_photo_uploads u
    join storage.objects o on o.name = u.path and o.bucket_id = 'auction-profile-photos'
    where u.path = $3 and u.kind = 'captain' and u.target_id = target_team
      and u.uploader_id = captain_id and u.invite_hash = token_digest
      and u.expires_at > clock_timestamp()
  ) then
    raise exception 'Upload the captain photo again before accepting.' using errcode = '22023';
  end if;

  insert into public.team_captains (team_id, user_id, jersey_number, photo_path)
  values (target_team, captain_id, jersey, $3)
  on conflict (team_id) do nothing;

  if not found then
    raise exception 'This team already has a captain.' using errcode = '23505';
  end if;

  update public.captain_invites
  set redeemed_at = clock_timestamp(), redeemed_by = captain_id
  where id = invite_id;
end;
$$;

revoke execute on function public.redeem_captain_invite(text, text, text) from public, anon, authenticated;
grant execute on function public.redeem_captain_invite(text, text, text) to authenticated;

create or replace function public.auction_floor_teams(auction_id uuid, captain_account uuid, show_prices boolean)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', t.id,
    'name', t.name,
    'short_name', t.short_name,
    'captain_name', t.captain_name,
    'captain_photo_path', captain.photo_path,
    'captain_jersey_number', captain.jersey_number,
    'purse_remaining', case when $3 then t.purse_remaining end,
    'players', coalesce(roster.players, '[]'::jsonb)
  ) order by t.name, t.id), '[]'::jsonb)
  from public.teams t
  left join lateral (
    select tc.photo_path, tc.jersey_number from public.team_captains tc where tc.team_id = t.id limit 1
  ) captain on true
  left join lateral (
    select jsonb_agg(
      jsonb_build_object('id', p.id, 'name', p.name, 'role', p.role,
        'jersey_number', p.jersey_number, 'photo_path', p.photo_path)
      || case when $3 then jsonb_build_object('sale_price', p.sold_price) else '{}'::jsonb end
      order by p.resolved_at, p.name, p.id
    ) as players
    from public.players p
    where p.auction_id = t.auction_id and p.sold_to_team_id = t.id and p.status = 'sold'
  ) roster on true
  where t.auction_id = $1 and ($2 is null or exists (
    select 1 from public.team_captains tc where tc.team_id = t.id and tc.user_id = $2
  ));
$$;

create or replace function public.copy_completed_auction(auction_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  source public.auctions%rowtype;
  source_team public.teams%rowtype;
  fresh_auction_id uuid;
  fresh_team_id uuid;
begin
  select a.* into source from public.auctions a
  where a.id = $1 and a.organiser_id = (select auth.uid())
  for update;

  if not found then
    raise exception 'Auction not found.' using errcode = '42501';
  end if;
  if source.status <> 'completed' then
    raise exception 'Only a completed auction can be copied for a fresh run.' using errcode = '23514';
  end if;

  insert into public.auctions (organiser_id, name, sport, team_count,
    team_purse, base_price, bid_increment, max_squad_size)
  values (source.organiser_id, source.name || ' (new run)', source.sport, source.team_count,
    source.team_purse, source.base_price, source.bid_increment, source.max_squad_size)
  returning id into fresh_auction_id;

  for source_team in select t.* from public.teams t where t.auction_id = source.id order by t.id
  loop
    insert into public.teams (auction_id, name, short_name, captain_name)
    values (fresh_auction_id, source_team.name, source_team.short_name, source_team.captain_name)
    returning id into fresh_team_id;

    insert into public.team_captains (team_id, user_id, jersey_number)
    select fresh_team_id, tc.user_id, tc.jersey_number from public.team_captains tc where tc.team_id = source_team.id;
  end loop;

  insert into public.players (auction_id, name, role, notes, jersey_number, registration_request_id)
  select fresh_auction_id, p.name, p.role, p.notes, p.jersey_number, p.registration_request_id
  from public.players p where p.auction_id = source.id;

  return fresh_auction_id;
end;
$$;

commit;
