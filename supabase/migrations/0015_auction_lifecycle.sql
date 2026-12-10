begin;

create function public.transition_auction_status(auction_id uuid, next_status text, required_status text)
returns text
language plpgsql
set search_path = ''
as $$
declare
  auction public.auctions%rowtype;
begin
  select a.* into auction
  from public.auctions a
  where a.id = auction_id and a.organiser_id = (select auth.uid())
  for update;

  if not found then
    raise exception 'Auction not found.' using errcode = '42501';
  end if;

  if (required_status is not null and auction.status <> required_status) or not (
    (auction.status in ('ready', 'paused') and next_status = 'live')
    or (auction.status = 'live' and next_status = 'paused')
    or (auction.status in ('live', 'paused') and next_status = 'completed')
  ) then
    raise exception 'Cannot move an auction from % to %.', auction.status, next_status using errcode = '23514';
  end if;

  if auction.status = 'ready' then
    if (select count(*) from public.teams t where t.auction_id = auction.id) <> auction.team_count
      or not exists (select 1 from public.players p where p.auction_id = auction.id and p.status = 'available')
    then
      raise exception 'Add all required teams and at least one available player before starting.'
        using errcode = '23514';
    end if;
  end if;

  update public.auctions set status = next_status where id = auction.id;
  return next_status;
end;
$$;

create function public.start_auction(auction_id uuid)
returns text
language sql
security definer
set search_path = ''
as $$
  select public.transition_auction_status($1, 'live', 'ready');
$$;

create function public.pause_auction(auction_id uuid)
returns text
language sql
security definer
set search_path = ''
as $$
  select public.transition_auction_status($1, 'paused', 'live');
$$;

create function public.resume_auction(auction_id uuid)
returns text
language sql
security definer
set search_path = ''
as $$
  select public.transition_auction_status($1, 'live', 'paused');
$$;

create function public.complete_auction(auction_id uuid)
returns text
language sql
security definer
set search_path = ''
as $$
  select public.transition_auction_status($1, 'completed', null);
$$;

revoke execute on function public.transition_auction_status(uuid, text, text) from public, anon, authenticated;
revoke execute on function public.start_auction(uuid) from public, anon, authenticated;
grant execute on function public.start_auction(uuid) to authenticated;
revoke execute on function public.pause_auction(uuid) from public, anon, authenticated;
grant execute on function public.pause_auction(uuid) to authenticated;
revoke execute on function public.resume_auction(uuid) from public, anon, authenticated;
grant execute on function public.resume_auction(uuid) to authenticated;
revoke execute on function public.complete_auction(uuid) from public, anon, authenticated;
grant execute on function public.complete_auction(uuid) to authenticated;

commit;
