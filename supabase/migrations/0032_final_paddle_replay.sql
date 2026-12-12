begin;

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
    select jsonb_build_object(
      'id', settled.id,
      'name', settled.name,
      'status', settled.status,
      'resolved_at', settled.resolved_at,
      'price', settled.sold_price,
      'team', winner.name,
      'photo_path', case when settled.status = 'sold' then settled.photo_path end,
      'final_bids', coalesce(replay.bids, '[]'::jsonb)
    ) as result
    from (
      select p.* from public.players p
      where p.auction_id = a.id and p.resolved_at is not null
      order by p.resolved_at desc, p.id limit 1
    ) settled
    left join public.teams winner on winner.id = settled.sold_to_team_id
    left join lateral (
      select jsonb_agg(
        jsonb_build_object('id', bid.id, 'amount', bid.amount, 'team', team.name)
        order by bid.amount, bid.id
      ) as bids
      from (
        select b.id, b.amount, b.team_id
        from public.bids b
        where b.auction_id = a.id and b.player_id = settled.id and settled.status = 'sold'
        order by b.amount desc, b.id desc limit 3
      ) bid
      join public.teams team on team.id = bid.team_id
    ) replay on true
  ) recent on true
  where a.id = $1;
$$;

-- Include the final sale briefly so spectators already watching can see its replay.
create or replace function public.get_public_auction_view(token text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case when a.status = 'completed' then
    jsonb_build_object('auction_name', a.name, 'sport', a.sport,
      'lot', jsonb_build_object('auction_status', a.status, 'last_result', replay.result),
      'recent_bids', '[]'::jsonb)
    else public.get_public_auction_live_data($1)
  end
  from public.auction_view_links l
  join public.auctions a on a.id = l.auction_id
  left join lateral (
    select public.auction_lot_snapshot(a.id, null) -> 'last_result' as result
    where a.status = 'completed' and exists (
      select 1 from public.players p
      where p.auction_id = a.id and p.resolved_at >= statement_timestamp() - interval '10 seconds'
    )
  ) replay on true
  where $1 ~ '^[0-9a-f]{64}$' and l.token_hash = sha256(convert_to($1, 'UTF8'));
$$;

commit;
