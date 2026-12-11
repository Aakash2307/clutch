begin;

-- Lot rhythm
--   1. A new player is announced at base price. Bidding opens 10 seconds later.
--   2. Bidding then runs for 20 seconds (15-second and 5-second warnings in the UI).
--   3. Every accepted bid resets the clock to 20 seconds, so bidding can continue
--      for as long as captains keep raising. The last 5 seconds are the final call.

alter table public.auctions
  add column bidding_opens_at timestamptz,
  add column lot_paused_opening interval;

create or replace function public.update_auction_lot_clock()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.current_player_id is null then
    new.bidding_opens_at := null;
    new.lot_closes_at := null;
    new.lot_paused_remaining := null;
    new.lot_paused_opening := null;
  elsif new.current_player_id is distinct from old.current_player_id then
    new.bidding_opens_at := clock_timestamp() + interval '10 seconds';
    new.lot_closes_at := new.bidding_opens_at + interval '20 seconds';
    new.lot_paused_remaining := null;
    new.lot_paused_opening := null;
    if new.status = 'paused' then
      new.lot_paused_opening := interval '10 seconds';
      new.lot_paused_remaining := interval '30 seconds';
      new.bidding_opens_at := null;
      new.lot_closes_at := null;
    end if;
  elsif old.status = 'live' and new.status = 'paused' then
    new.lot_paused_remaining := greatest(old.lot_closes_at - clock_timestamp(), interval '0');
    new.lot_paused_opening := greatest(coalesce(old.bidding_opens_at, clock_timestamp()) - clock_timestamp(), interval '0');
    new.lot_closes_at := null;
    new.bidding_opens_at := null;
  elsif old.status = 'paused' and new.status = 'live' then
    new.bidding_opens_at := clock_timestamp() + coalesce(old.lot_paused_opening, interval '0');
    new.lot_closes_at := clock_timestamp() + coalesce(old.lot_paused_remaining, interval '20 seconds');
    new.lot_paused_remaining := null;
    new.lot_paused_opening := null;
  end if;
  return new;
end;
$$;

-- Lots already open when this migration runs keep their deadline and are biddable now.
update public.auctions set bidding_opens_at = clock_timestamp()
where current_player_id is not null and status = 'live';

create or replace function public.place_current_player_bid(auction_id uuid, player_id uuid, amount integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  opens timestamptz;
  deadline timestamptz;
  accepted_bid jsonb;
begin
  select a.bidding_opens_at, a.lot_closes_at into opens, deadline
  from public.auctions a
  where a.id = $1 and a.current_player_id = $2 and a.status = 'live'
    and exists (
      select 1 from public.teams t
      join public.team_captains tc on tc.team_id = t.id
      where t.auction_id = a.id and tc.user_id = (select auth.uid())
    )
  for update;

  if not found then
    raise exception 'This player is no longer up for bidding.' using errcode = 'P1004';
  end if;
  if opens is not null and opens > clock_timestamp() then
    raise exception 'Bidding has not opened for this player yet.' using errcode = 'P1010';
  end if;
  if deadline is null or deadline <= clock_timestamp() then
    raise exception 'Bidding has closed for this player.' using errcode = 'P1009';
  end if;

  accepted_bid := public.place_bid($1, $3);
  update public.auctions set lot_closes_at = clock_timestamp() + interval '20 seconds'
  where id = $1;
  return accepted_bid;
end;
$$;

create or replace function public.restart_auction_lot_countdown(auction_id uuid, player_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  auction public.auctions%rowtype;
begin
  select a.* into auction from public.auctions a
  where a.id = $1 and a.organiser_id = (select auth.uid())
  for update;

  if not found then
    raise exception 'Auction not found.' using errcode = '42501';
  end if;

  if auction.status not in ('live', 'paused') or auction.current_player_id is null
    or auction.current_player_id is distinct from $2
  then
    raise exception 'This player is no longer the current lot.' using errcode = '23514';
  end if;

  if auction.status = 'paused' then
    update public.auctions
    set lot_paused_remaining = coalesce(lot_paused_opening, interval '0') + interval '20 seconds'
    where id = auction.id;
  else
    if auction.lot_closes_at is null or auction.lot_closes_at <= clock_timestamp() then
      raise exception 'Bidding has already closed for this player.' using errcode = '23514';
    end if;
    update public.auctions
    set lot_closes_at = greatest(coalesce(bidding_opens_at, clock_timestamp()), clock_timestamp()) + interval '20 seconds'
    where id = auction.id;
  end if;

  return auction.status;
end;
$$;

create or replace function public.auction_lot_snapshot(auction_id uuid, viewing_team_id uuid)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'auction_status', a.status,
    'server_now', statement_timestamp(),
    'bidding_opens_at', a.bidding_opens_at,
    'lot_closes_at', a.lot_closes_at,
    'base_price', a.base_price,
    'bid_increment', a.bid_increment,
    'ready_count', public.ready_captain_count(a.id),
    'current_player', case when lot.id is not null then jsonb_build_object(
      'id', lot.id, 'name', lot.name, 'role', lot.role, 'jersey_number', lot.jersey_number, 'photo_path', lot.photo_path
    ) end,
    'next_player', upcoming.player,
    'last_result', recent.result,
    'highest_bid', high_bid.amount,
    'highest_team', bidder.name,
    'team_is_leading', coalesce(high_bid.team_id = $2, false),
    'next_bid', case when lot.id is not null then coalesce(high_bid.amount::bigint + a.bid_increment, a.base_price) end
  )
  from public.auctions a
  left join public.players lot on lot.id = a.current_player_id
  left join lateral (
    select b.amount, b.team_id from public.bids b
    where b.player_id = lot.id order by b.amount desc limit 1
  ) high_bid on true
  left join public.teams bidder on bidder.id = high_bid.team_id
  left join lateral (
    select jsonb_build_object('id', p.id, 'name', p.name, 'role', p.role, 'jersey_number', p.jersey_number) as player
    from public.players p where p.auction_id = a.id and p.status = 'available'
    order by p.name, p.id limit 1
  ) upcoming on true
  left join lateral (
    select jsonb_build_object('name', p.name, 'status', p.status, 'price', p.sold_price, 'team', winner.name) as result
    from public.players p left join public.teams winner on winner.id = p.sold_to_team_id
    where p.auction_id = a.id and p.resolved_at is not null
    order by p.resolved_at desc, p.id limit 1
  ) recent on true
  where a.id = $1;
$$;

-- One shape for every "auction floor" view: each team as a table with its captain and signings.
create function public.auction_floor_teams(auction_id uuid, captain_account uuid, show_prices boolean)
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
    'purse_remaining', case when $3 then t.purse_remaining end,
    'players', coalesce(roster.players, '[]'::jsonb)
  ) order by t.name, t.id), '[]'::jsonb)
  from public.teams t
  left join lateral (
    select tc.photo_path from public.team_captains tc where tc.team_id = t.id limit 1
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

create function public.auction_unsold_players(auction_id uuid)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', p.id, 'name', p.name, 'role', p.role, 'jersey_number', p.jersey_number, 'photo_path', p.photo_path
  ) order by p.resolved_at, p.name, p.id), '[]'::jsonb)
  from public.players p
  where p.auction_id = $1 and p.status = 'unsold';
$$;

create or replace function public.get_public_auction_live_data(token text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'auction_name', a.name,
    'sport', a.sport,
    'team_purse', a.team_purse,
    'max_squad_size', a.max_squad_size,
    'lot', public.auction_lot_snapshot(a.id, null) - array['ready_count', 'team_is_leading', 'next_bid'],
    'recent_bids', coalesce(bids.items, '[]'::jsonb),
    'teams', public.auction_floor_teams(a.id, null, true),
    'unsold', public.auction_unsold_players(a.id),
    'tally', tally.counts
  )
  from public.auction_view_links l
  join public.auctions a on a.id = l.auction_id
  left join lateral (
    select jsonb_agg(jsonb_build_object(
      'id', recent.id, 'team', recent.team, 'amount', recent.amount
    ) order by recent.amount desc) as items
    from (
      select b.id, t.name as team, b.amount
      from public.bids b join public.teams t on t.id = b.team_id
      where b.player_id = a.current_player_id
      order by b.amount desc limit 12
    ) recent
  ) bids on true
  left join lateral (
    select jsonb_build_object(
      'sold', count(*) filter (where p.status = 'sold'),
      'unsold', count(*) filter (where p.status = 'unsold'),
      'remaining', count(*) filter (where p.status in ('available', 'in_auction')),
      'total', count(*)
    ) as counts
    from public.players p
    where p.auction_id = a.id
  ) tally on true
  where $1 ~ '^[0-9a-f]{64}$' and l.token_hash = sha256(convert_to($1, 'UTF8'));
$$;

create or replace function public.auction_results_snapshot(auction_id uuid, captain_account uuid, show_prices boolean)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'auction_name', a.name,
    'sport', a.sport,
    'team_purse', case when $3 then a.team_purse end,
    'max_squad_size', a.max_squad_size,
    'teams', public.auction_floor_teams(a.id, $2, $3),
    'unsold', case when $2 is null then public.auction_unsold_players(a.id) else '[]'::jsonb end
  )
  from public.auctions a
  where a.id = $1 and a.status = 'completed';
$$;

-- Spectators (shared auctions) and captains of the auction may sign captain photos and
-- photos of players who have been on the block. Signing a specific opaque path only.
create function public.can_sign_auction_floor_photo(object_path text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  with owner as (
    select p.auction_id from public.players p
    where p.photo_path = $1 and p.status in ('in_auction', 'sold', 'unsold')
    union all
    select t.auction_id from public.team_captains tc
    join public.teams t on t.id = tc.team_id
    where tc.photo_path = $1
  )
  select exists (
    select 1 from owner o
    where exists (select 1 from public.auction_view_links l where l.auction_id = o.auction_id)
      or exists (
        select 1 from public.teams t
        join public.team_captains tc on tc.team_id = t.id
        where t.auction_id = o.auction_id and tc.user_id = (select auth.uid())
      )
  );
$$;

revoke execute on function public.auction_floor_teams(uuid, uuid, boolean) from public, anon, authenticated;
revoke execute on function public.auction_unsold_players(uuid) from public, anon, authenticated;
revoke execute on function public.get_public_auction_live_data(text) from public, anon, authenticated;
revoke execute on function public.can_sign_auction_floor_photo(text) from public, anon, authenticated;
grant execute on function public.can_sign_auction_floor_photo(text) to anon, authenticated;

create policy sign_auction_floor_photo
  on storage.objects for select to anon, authenticated
  using (
    bucket_id = 'auction-profile-photos'
    and storage.allow_only_operation('storage.object.sign')
    and public.can_sign_auction_floor_photo(name)
  );

commit;
