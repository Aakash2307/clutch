begin;

alter table public.auctions
  add column lot_closes_at timestamptz,
  add column lot_paused_remaining interval;

alter table public.players
  add column sold_price integer check (sold_price > 0),
  add column resolved_at timestamptz;

create index players_latest_auction_result_idx on public.players (auction_id, resolved_at desc)
  where resolved_at is not null;

update public.auctions set lot_closes_at = clock_timestamp() + interval '20 seconds'
where current_player_id is not null and status = 'live';

update public.auctions set lot_paused_remaining = interval '20 seconds'
where current_player_id is not null and status = 'paused';

create function public.update_auction_lot_clock()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.current_player_id is null then
    new.lot_closes_at := null;
    new.lot_paused_remaining := null;
  elsif new.current_player_id is distinct from old.current_player_id then
    new.lot_closes_at := clock_timestamp() + interval '20 seconds';
    new.lot_paused_remaining := null;
  elsif old.status = 'live' and new.status = 'paused' then
    new.lot_paused_remaining := greatest(old.lot_closes_at - clock_timestamp(), interval '0');
    new.lot_closes_at := null;
  elsif old.status = 'paused' and new.status = 'live' then
    new.lot_closes_at := clock_timestamp() + coalesce(old.lot_paused_remaining, interval '20 seconds');
    new.lot_paused_remaining := null;
  end if;
  return new;
end;
$$;

revoke execute on function public.update_auction_lot_clock() from public, anon, authenticated;
create trigger update_auction_lot_clock
  before update of current_player_id, status on public.auctions
  for each row execute function public.update_auction_lot_clock();

create function public.advance_expired_auction_lot(auction_id uuid)
returns void
language plpgsql
set search_path = ''
as $$
declare
  auction public.auctions%rowtype;
  winner public.bids%rowtype;
begin
  select a.* into auction from public.auctions a
  where a.id = $1 and a.status = 'live' and a.current_player_id is not null
    and a.lot_closes_at <= clock_timestamp()
  for update;

  if not found then return; end if;

  -- Recheck after acquiring the lock shared by bids and settlements.
  if auction.lot_closes_at > clock_timestamp() then return; end if;

  select b.* into winner from public.bids b
  where b.player_id = auction.current_player_id
  order by b.amount desc limit 1;

  if found then
    update public.teams t
    set purse_remaining = t.purse_remaining - winner.amount
    where t.id = winner.team_id;

    update public.players set status = 'sold', sold_to_team_id = winner.team_id,
      sold_price = winner.amount, resolved_at = clock_timestamp()
    where id = auction.current_player_id and status = 'in_auction';
  else
    update public.players set status = 'unsold', resolved_at = clock_timestamp()
    where id = auction.current_player_id and status = 'in_auction';
  end if;

  if not found then
    raise exception 'The active player could not be settled.' using errcode = '23514';
  end if;

  update public.auctions set current_player_id = null where id = auction.id;
  if public.open_next_auction_player(auction.id) is null then
    update public.auctions set status = 'completed' where id = auction.id;
  end if;
end;
$$;

revoke execute on function public.advance_expired_auction_lot(uuid) from public, anon, authenticated;
revoke execute on function public.place_bid(uuid, integer) from authenticated;

create or replace function public.place_current_player_bid(auction_id uuid, player_id uuid, amount integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  deadline timestamptz;
  accepted_bid jsonb;
begin
  select a.lot_closes_at into deadline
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
  if deadline is null or deadline <= clock_timestamp() then
    raise exception 'Bidding has closed for this player.' using errcode = 'P1009';
  end if;

  accepted_bid := public.place_bid($1, $3);
  update public.auctions set lot_closes_at = clock_timestamp() + interval '20 seconds'
  where id = $1;
  return accepted_bid;
end;
$$;

create function public.auction_lot_snapshot(auction_id uuid, viewing_team_id uuid)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'auction_status', a.status,
    'server_now', statement_timestamp(),
    'lot_closes_at', a.lot_closes_at,
    'ready_count', public.ready_captain_count(a.id),
    'current_player', case when lot.id is not null then jsonb_build_object(
      'id', lot.id, 'name', lot.name, 'role', lot.role, 'jersey_number', lot.jersey_number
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

revoke execute on function public.auction_lot_snapshot(uuid, uuid) from public, anon, authenticated;

create function public.get_organiser_live_auction(auction_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.auctions a where a.id = $1 and a.organiser_id = (select auth.uid())) then
    raise exception 'Auction not found.' using errcode = '42501';
  end if;

  perform public.advance_expired_auction_lot($1);
  return public.auction_lot_snapshot($1, null);
end;
$$;

revoke execute on function public.get_organiser_live_auction(uuid) from public, anon, authenticated;
grant execute on function public.get_organiser_live_auction(uuid) to authenticated;

create or replace function public.get_captain_dashboard()
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  dashboard jsonb;
begin
  perform public.advance_expired_auction_lot(a.id)
  from public.auctions a
  where a.status = 'live' and a.lot_closes_at <= clock_timestamp() and exists (
    select 1 from public.team_captains tc join public.teams t on t.id = tc.team_id
    where t.auction_id = a.id and tc.user_id = (select auth.uid())
  )
  order by a.id;

  select coalesce(jsonb_agg(
    jsonb_build_object(
      'team_id', t.id, 'team_name', t.name, 'purse_remaining', t.purse_remaining,
      'auction_name', a.name, 'auction_id', a.id, 'squad', coalesce(squad.players, '[]'::jsonb)
    ) || public.auction_lot_snapshot(a.id, t.id) order by a.name, t.name, t.id
  ), '[]'::jsonb) into dashboard
  from public.team_captains tc
  join public.teams t on t.id = tc.team_id
  join public.auctions a on a.id = t.auction_id
  left join lateral (
    select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'role', p.role)
      order by p.name, p.id) as players
    from public.players p
    where p.auction_id = a.id and p.sold_to_team_id = t.id and p.status = 'sold'
  ) squad on true
  where tc.user_id = (select auth.uid());
  return dashboard;
end;
$$;

commit;
