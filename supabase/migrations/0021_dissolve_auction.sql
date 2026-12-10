begin;

alter table public.auctions
  drop constraint auctions_status_check,
  add constraint auctions_status_check
    check (status in ('draft', 'ready', 'live', 'paused', 'completed', 'dissolved')),
  add constraint auctions_dissolved_has_no_current_player
    check (status <> 'dissolved' or current_player_id is null);

create function public.dissolve_auction(auction_id uuid)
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

  if auction.status = 'dissolved' then
    return auction.status;
  end if;

  if auction.status not in ('live', 'paused') then
    raise exception 'Only a live or paused auction can be dissolved.' using errcode = '23514';
  end if;

  update public.players p set status = 'available'
  where p.id = auction.current_player_id and p.status = 'in_auction';

  update public.auctions a
  set status = 'dissolved', current_player_id = null
  where a.id = auction.id;

  return 'dissolved';
end;
$$;

revoke execute on function public.dissolve_auction(uuid) from public, anon, authenticated;
grant execute on function public.dissolve_auction(uuid) to authenticated;

commit;
