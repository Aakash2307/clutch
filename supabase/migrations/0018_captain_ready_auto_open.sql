begin;

alter table public.team_captains add column ready_until timestamptz;

-- Manual selection gives way to the automatic player queue.
revoke execute on function public.set_current_player(uuid, uuid) from authenticated;

create function public.open_next_auction_player(auction_id uuid)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  next_player uuid;
begin
  perform 1 from public.auctions a
  where a.id = $1 and a.status = 'live' and a.current_player_id is null
  for update;
  if not found then
    return null;
  end if;

  select p.id into next_player from public.players p
  where p.auction_id = $1 and p.status = 'available'
  order by p.name, p.id limit 1 for update;

  if next_player is not null then
    update public.players set status = 'in_auction' where id = next_player;
    update public.auctions set current_player_id = next_player where id = $1;
  end if;
  return next_player;
end;
$$;

create function public.ready_captain_count(auction_id uuid)
returns bigint
language sql
stable
set search_path = ''
as $$
  select count(*) from (
    select tc.user_id
    from public.team_captains tc
    join public.teams t on t.id = tc.team_id
    where t.auction_id = $1
    group by tc.user_id
    having count(*) = 1 and max(tc.ready_until) > statement_timestamp()
  ) eligible;
$$;

create function public.set_captain_ready(auction_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  auction public.auctions%rowtype;
  assignments uuid[];
begin
  select a.* into auction from public.auctions a
  where a.id = $1
    and exists (
      select 1 from public.teams t
      join public.team_captains tc on tc.team_id = t.id
      where t.auction_id = a.id and tc.user_id = (select auth.uid())
    )
  for update;

  if not found then
    raise exception 'Only assigned captains can mark themselves ready.' using errcode = '42501';
  end if;
  if auction.status <> 'live' then
    raise exception 'Wait for the organiser to make the auction live.' using errcode = '23514';
  end if;

  select array_agg(tc.id) into assignments
  from public.team_captains tc
  join public.teams t on t.id = tc.team_id
  where t.auction_id = auction.id and tc.user_id = (select auth.uid());

  if coalesce(cardinality(assignments), 0) <> 1 then
    raise exception 'Use a separate captain account for each team in this auction.' using errcode = '23514';
  end if;

  if auction.current_player_id is not null then
    return auction.current_player_id;
  end if;

  update public.team_captains
  set ready_until = clock_timestamp() + interval '45 seconds'
  where id = assignments[1];

  -- Version the shared row so concurrent readiness requests cannot see stale readiness at stricter isolation levels.
  update public.auctions a set current_player_id = a.current_player_id where a.id = auction.id;

  if public.ready_captain_count(auction.id) >= 2 then
    return public.open_next_auction_player(auction.id);
  end if;
  return null;
end;
$$;

create function public.place_current_player_bid(auction_id uuid, player_id uuid, amount integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform 1 from public.auctions a
  where a.id = $1 and a.current_player_id = $2
    and exists (
      select 1 from public.teams t
      join public.team_captains tc on tc.team_id = t.id
      where t.auction_id = a.id and tc.user_id = (select auth.uid())
    )
  for update;

  if not found then
    raise exception 'This player is no longer up for bidding. Refresh your auction.' using errcode = 'P1004';
  end if;
  return public.place_bid($1, $3);
end;
$$;

revoke execute on function public.open_next_auction_player(uuid) from public, anon, authenticated;
revoke execute on function public.ready_captain_count(uuid) from public, anon, authenticated;
revoke execute on function public.set_captain_ready(uuid) from public, anon, authenticated;
revoke execute on function public.place_current_player_bid(uuid, uuid, integer) from public, anon, authenticated;
grant execute on function public.set_captain_ready(uuid) to authenticated;
grant execute on function public.place_current_player_bid(uuid, uuid, integer) to authenticated;

create or replace function public.get_captain_dashboard()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(
    jsonb_build_object(
      'team_id', t.id,
      'team_name', t.name,
      'purse_remaining', t.purse_remaining,
      'auction_name', a.name,
      'auction_id', a.id,
      'ready_count', public.ready_captain_count(a.id),
      'current_player', case when lot.id is not null then jsonb_build_object(
        'id', lot.id, 'name', lot.name, 'role', lot.role, 'jersey_number', lot.jersey_number
      ) end,
      'highest_bid', high_bid.amount,
      'team_is_leading', coalesce(high_bid.team_id = t.id, false),
      'next_bid', case when lot.id is not null then
        coalesce(high_bid.amount::bigint + a.bid_increment, a.base_price)
      end,
      'auction_status', a.status,
      'squad', coalesce(squad.players, '[]'::jsonb)
    ) order by a.name, t.name, t.id
  ), '[]'::jsonb)
  from public.team_captains tc
  join public.teams t on t.id = tc.team_id
  join public.auctions a on a.id = t.auction_id
  left join public.players lot on lot.id = a.current_player_id
  left join lateral (
    select b.amount, b.team_id from public.bids b
    where b.player_id = lot.id
    order by b.amount desc limit 1
  ) high_bid on true
  left join lateral (
    select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'role', p.role)
      order by p.name, p.id) as players
    from public.players p
    where p.auction_id = t.auction_id and p.sold_to_team_id = t.id and p.status = 'sold'
  ) squad on true
  where tc.user_id = (select auth.uid());
$$;

commit;
