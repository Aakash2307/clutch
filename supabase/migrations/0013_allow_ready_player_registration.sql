begin;

create or replace function public.create_player_registration_link(auction_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  token text;
begin
  perform 1 from public.auctions a
  where a.id = $1 and a.organiser_id = (select auth.uid()) and a.status in ('draft', 'ready')
  for update;

  if not found then
    raise exception 'Only the auction owner can generate a registration link before bidding starts.' using errcode = '42501';
  end if;

  token := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  insert into public.player_registration_links as links (auction_id, token_hash, expires_at)
  values ($1, sha256(convert_to(token, 'UTF8')), now() + interval '7 days')
  on conflict on constraint player_registration_links_pkey do update
  set token_hash = excluded.token_hash, expires_at = excluded.expires_at;
  return token;
end;
$$;

create or replace function public.lookup_player_registration_link(token text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select a.name
  from public.player_registration_links l
  join public.auctions a on a.id = l.auction_id
  where $1 ~ '^[0-9a-f]{64}$'
    and l.token_hash = sha256(convert_to($1, 'UTF8'))
    and l.expires_at > now()
    and a.status in ('draft', 'ready');
$$;

create or replace function public.register_auction_player(token text, player_name text, player_role text, request_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_auction uuid;
  link_hash bytea;
  clean_name text := btrim(player_name);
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

  insert into public.players (auction_id, name, role, registration_request_id)
  values (target_auction, clean_name, player_role, request_id)
  on conflict on constraint players_registration_request_key do nothing;
end;
$$;

commit;
