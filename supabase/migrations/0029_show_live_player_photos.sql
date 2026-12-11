begin;

create function public.can_sign_current_player_photo(object_path text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.players p
    join public.auctions a on a.id = p.auction_id and a.current_player_id = p.id
    where p.photo_path = $1 and a.status in ('live', 'paused')
      and (
        exists (select 1 from public.auction_view_links l where l.auction_id = a.id)
        or exists (
          select 1 from public.teams t
          join public.team_captains tc on tc.team_id = t.id
          where t.auction_id = a.id and tc.user_id = (select auth.uid())
        )
      )
  );
$$;

revoke execute on function public.can_sign_current_player_photo(text) from public, anon, authenticated;
grant execute on function public.can_sign_current_player_photo(text) to anon, authenticated;

-- The opaque object path is returned for the active lot only. This policy permits
-- signing that path without allowing public bucket listing or arbitrary file reads.
create policy sign_current_player_photo
  on storage.objects for select to anon, authenticated
  using (
    bucket_id = 'auction-profile-photos'
    and storage.allow_only_operation('storage.object.sign')
    and public.can_sign_current_player_photo(name)
  );

create or replace function public.auction_lot_snapshot(auction_id uuid, viewing_team_id uuid)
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

commit;
