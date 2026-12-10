begin;

create table public.auction_view_links (
  auction_id uuid primary key references public.auctions (id) on delete cascade,
  token_hash bytea not null unique check (octet_length(token_hash) = 32)
);

alter table public.auction_view_links enable row level security;
revoke all on public.auction_view_links from public, anon, authenticated;
create policy auction_view_links_no_direct_access
  on public.auction_view_links for all to anon, authenticated
  using (false) with check (false);

create function public.create_auction_view_link(auction_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  token text;
begin
  perform 1 from public.auctions a
  where a.id = $1 and a.organiser_id = (select auth.uid())
  for update;

  if not found then
    raise exception 'Auction not found.' using errcode = '42501';
  end if;

  token := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  insert into public.auction_view_links (auction_id, token_hash)
  values ($1, sha256(convert_to(token, 'UTF8')))
  on conflict on constraint auction_view_links_pkey do update
  set token_hash = excluded.token_hash;
  return token;
end;
$$;

create function public.get_public_auction_view(token text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'auction_name', a.name,
    'sport', a.sport,
    'lot', public.auction_lot_snapshot(a.id, null) - array['ready_count', 'team_is_leading', 'next_bid'],
    'recent_bids', coalesce(bids.items, '[]'::jsonb)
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
  where $1 ~ '^[0-9a-f]{64}$' and l.token_hash = sha256(convert_to($1, 'UTF8'));
$$;

revoke execute on function public.create_auction_view_link(uuid) from public, anon, authenticated;
revoke execute on function public.get_public_auction_view(text) from public, anon, authenticated;
grant execute on function public.create_auction_view_link(uuid) to authenticated;
grant execute on function public.get_public_auction_view(text) to anon, authenticated;

commit;
