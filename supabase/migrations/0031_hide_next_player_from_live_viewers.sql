-- The shared snapshot reveals the current lot. Only the organiser RPC adds a preview.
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
    select jsonb_build_object('name', p.name, 'status', p.status, 'price', p.sold_price, 'team', winner.name) as result
    from public.players p left join public.teams winner on winner.id = p.sold_to_team_id
    where p.auction_id = a.id and p.resolved_at is not null
    order by p.resolved_at desc, p.id limit 1
  ) recent on true
  where a.id = $1;
$$;

create or replace function public.get_organiser_live_auction(auction_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  upcoming jsonb;
begin
  if not exists (select 1 from public.auctions a where a.id = $1 and a.organiser_id = (select auth.uid())) then
    raise exception 'Auction not found.' using errcode = '42501';
  end if;

  perform public.advance_expired_auction_lot($1);

  select jsonb_build_object('id', p.id, 'name', p.name, 'role', p.role, 'jersey_number', p.jersey_number)
  into upcoming
  from public.players p
  where p.auction_id = $1 and p.status = 'available'
  order by p.name, p.id limit 1;

  return public.auction_lot_snapshot($1, null) || jsonb_build_object('next_player', upcoming);
end;
$$;
