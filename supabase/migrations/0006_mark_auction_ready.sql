begin;

revoke insert, update on table public.auctions from public, anon, authenticated;
grant insert (id, organiser_id, name, sport, team_count, max_squad_size,
  team_purse, base_price, bid_increment, created_at) on table public.auctions to authenticated;
grant update (name, sport, team_count, max_squad_size, team_purse, base_price, bid_increment)
  on table public.auctions to authenticated;

create function public.mark_auction_ready(auction_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  auction public.auctions%rowtype;
  actual_team_count bigint;
begin
  -- Use the same parent lock as team changes and player deletions.
  select a.* into auction from public.auctions a
  where a.id = $1 and a.organiser_id = (select auth.uid())
  for update;

  if not found then
    raise exception 'Auction not found.' using errcode = '42501';
  end if;

  if auction.status = 'ready' then
    return to_jsonb(auction);
  end if;

  if auction.status <> 'draft' then
    raise exception 'Only draft auctions can be marked ready.' using errcode = '23514';
  end if;

  select count(*) into actual_team_count from public.teams t
  where t.auction_id = auction.id;
  if actual_team_count <> auction.team_count then
    raise exception 'Add the required number of teams before marking ready (% of % teams added).',
      actual_team_count, auction.team_count using errcode = '23514';
  end if;

  if not exists (select 1 from public.players p where p.auction_id = auction.id) then
    raise exception 'Add at least one player before marking ready.' using errcode = '23514';
  end if;

  -- Table constraints already enforce required settings and positive amounts.
  if auction.base_price > auction.team_purse then
    raise exception 'The base price cannot exceed the purse per team.' using errcode = '23514';
  end if;

  update public.auctions a set status = 'ready'
  where a.id = auction.id returning a.* into auction;
  return to_jsonb(auction);
end;
$$;

revoke execute on function public.mark_auction_ready(uuid) from public, anon, authenticated;
grant execute on function public.mark_auction_ready(uuid) to authenticated;

commit;
