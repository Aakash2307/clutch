begin;

alter table public.players
  add constraint players_auction_id_id_key unique (auction_id, id);

alter table public.auctions
  add column current_player_id uuid,
  add constraint auctions_current_player_same_auction
    foreign key (id, current_player_id) references public.players (auction_id, id),
  add constraint auctions_completed_has_no_current_player
    check (status <> 'completed' or current_player_id is null);

create unique index players_one_in_auction_per_auction_idx
  on public.players (auction_id) where status = 'in_auction';

create function public.set_current_player(auction_id uuid, player_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  auction public.auctions%rowtype;
begin
  -- Selection and lifecycle changes share the same auction row lock.
  select a.* into auction
  from public.auctions a
  where a.id = $1 and a.organiser_id = (select auth.uid())
  for update;

  if not found then
    raise exception 'Auction not found.' using errcode = '42501';
  end if;

  if auction.status <> 'live' then
    raise exception 'Players can only be put up for bidding while the auction is live.' using errcode = '23514';
  end if;

  if auction.current_player_id is not null then
    raise exception 'Resolve the current player before selecting another.' using errcode = '23514';
  end if;

  update public.players p
  set status = 'in_auction'
  where p.id = $2 and p.auction_id = auction.id and p.status = 'available';

  if not found then
    raise exception 'Choose an available player from this auction.' using errcode = '23514';
  end if;

  update public.auctions a set current_player_id = $2 where a.id = auction.id;
  return $2;
end;
$$;

revoke execute on function public.set_current_player(uuid, uuid) from public, anon, authenticated;
grant execute on function public.set_current_player(uuid, uuid) to authenticated;

commit;
