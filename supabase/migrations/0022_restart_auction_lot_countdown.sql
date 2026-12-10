begin;

create function public.restart_auction_lot_countdown(auction_id uuid, player_id uuid)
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

  if auction.status not in ('live', 'paused') or auction.current_player_id is null
    or auction.current_player_id is distinct from $2
  then
    raise exception 'This player is no longer the current lot.' using errcode = '23514';
  end if;

  if auction.status = 'paused' then
    update public.auctions set lot_paused_remaining = interval '20 seconds' where id = auction.id;
  else
    if auction.lot_closes_at is null or auction.lot_closes_at <= clock_timestamp() then
      raise exception 'Bidding has already closed for this player.' using errcode = '23514';
    end if;
    update public.auctions set lot_closes_at = clock_timestamp() + interval '20 seconds'
    where id = auction.id;
  end if;

  return auction.status;
end;
$$;

revoke execute on function public.restart_auction_lot_countdown(uuid, uuid) from public, anon, authenticated;
grant execute on function public.restart_auction_lot_countdown(uuid, uuid) to authenticated;

commit;
