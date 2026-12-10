begin;

-- Extend the spectator view with the auction table: every team's purse and squad,
-- plus the sale/unsold tallies. Existing keys are unchanged.
create or replace function public.get_public_auction_view(token text)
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
    'teams', coalesce(teams.items, '[]'::jsonb),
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
    select jsonb_agg(jsonb_build_object(
      'id', t.id,
      'name', t.name,
      'short_name', t.short_name,
      'purse_remaining', t.purse_remaining,
      'squad', coalesce((
        select jsonb_agg(jsonb_build_object(
          'name', p.name, 'role', p.role, 'price', p.sold_price
        ) order by p.resolved_at, p.name)
        from public.players p
        where p.auction_id = a.id and p.status = 'sold' and p.sold_to_team_id = t.id
      ), '[]'::jsonb)
    ) order by t.name, t.id) as items
    from public.teams t
    where t.auction_id = a.id
  ) teams on true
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

revoke execute on function public.get_public_auction_view(text) from public, anon, authenticated;
grant execute on function public.get_public_auction_view(text) to anon, authenticated;

commit;
