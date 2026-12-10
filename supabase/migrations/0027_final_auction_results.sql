begin;

create function public.auction_results_snapshot(auction_id uuid, captain_account uuid, show_prices boolean)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'auction_name', a.name,
    'sport', a.sport,
    'teams', coalesce(teams.cards, '[]'::jsonb),
    'unsold', coalesce(unsold.players, '[]'::jsonb)
  )
  from public.auctions a
  left join lateral (
    select jsonb_agg(
      jsonb_build_object(
        'id', t.id, 'name', t.name, 'captain_name', t.captain_name,
        'players', coalesce(roster.players, '[]'::jsonb)
      ) order by t.name, t.id
    ) as cards
    from public.teams t
    left join lateral (
      select jsonb_agg(
        jsonb_build_object('id', p.id, 'name', p.name, 'role', p.role, 'jersey_number', p.jersey_number)
        || case when $3 then jsonb_build_object('sale_price', p.sold_price) else '{}'::jsonb end
        order by p.name, p.id
      ) as players
      from public.players p
      where p.auction_id = a.id and p.sold_to_team_id = t.id and p.status = 'sold'
    ) roster on true
    where t.auction_id = a.id and ($2 is null or exists (
      select 1 from public.team_captains tc where tc.team_id = t.id and tc.user_id = $2
    ))
  ) teams on true
  left join lateral (
    select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'role', p.role)
      order by p.name, p.id) as players
    from public.players p
    where p.auction_id = a.id and p.status = 'unsold' and $2 is null
  ) unsold on true
  where a.id = $1 and a.status = 'completed';
$$;

create function public.get_organiser_auction_results(auction_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select public.auction_results_snapshot(a.id, null, true)
  from public.auctions a
  where a.id = $1 and a.organiser_id = (select auth.uid());
$$;

create function public.get_captain_auction_results(auction_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select public.auction_results_snapshot($1, auth.uid(), true)
  where exists (
    select 1 from public.team_captains tc
    join public.teams t on t.id = tc.team_id
    where t.auction_id = $1 and tc.user_id = (select auth.uid())
  );
$$;

create function public.get_public_auction_results(token text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select public.auction_results_snapshot(l.auction_id, null, false)
  from public.auction_view_links l
  where $1 ~ '^[0-9a-f]{64}$' and l.token_hash = sha256(convert_to($1, 'UTF8'));
$$;

-- Keep the live bid feed while preventing the existing spectator endpoint from exposing final prices.
alter function public.get_public_auction_view(text) rename to get_public_auction_live_data;
revoke execute on function public.get_public_auction_live_data(text) from public, anon, authenticated;

create function public.get_public_auction_view(token text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case when a.status = 'completed' then
    jsonb_build_object('auction_name', a.name, 'sport', a.sport,
      'lot', jsonb_build_object('auction_status', a.status), 'recent_bids', '[]'::jsonb)
    else public.get_public_auction_live_data($1)
  end
  from public.auction_view_links l
  join public.auctions a on a.id = l.auction_id
  where $1 ~ '^[0-9a-f]{64}$' and l.token_hash = sha256(convert_to($1, 'UTF8'));
$$;

revoke execute on function public.auction_results_snapshot(uuid, uuid, boolean) from public, anon, authenticated;
revoke execute on function public.get_organiser_auction_results(uuid) from public, anon, authenticated;
revoke execute on function public.get_captain_auction_results(uuid) from public, anon, authenticated;
revoke execute on function public.get_public_auction_results(text) from public, anon, authenticated;
revoke execute on function public.get_public_auction_view(text) from public, anon, authenticated;
grant execute on function public.get_organiser_auction_results(uuid) to authenticated;
grant execute on function public.get_captain_auction_results(uuid) to authenticated;
grant execute on function public.get_public_auction_results(text) to anon, authenticated;
grant execute on function public.get_public_auction_view(text) to anon, authenticated;

commit;
