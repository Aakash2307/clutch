begin;

alter table public.auctions add column deletion_requested_at timestamptz;
revoke delete on public.auctions from public, anon, authenticated;

alter table public.teams
  drop constraint teams_auction_id_fkey,
  add constraint teams_auction_id_fkey foreign key (auction_id) references public.auctions (id) on delete cascade;

alter table public.players
  drop constraint players_auction_id_fkey,
  add constraint players_auction_id_fkey foreign key (auction_id) references public.auctions (id) on delete cascade;

create or replace function public.check_auction_team_deletion()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  auction_status text;
begin
  select status into auction_status from public.auctions where id = old.auction_id for update;
  -- The parent row is already gone when deletion cascades from the owner-only command.
  if not found then return old; end if;
  if auction_status is distinct from 'draft' then
    raise exception 'Teams can only be deleted while the auction is a draft.' using errcode = '23514';
  end if;
  return old;
end;
$$;

create or replace function public.guard_player_pool_changes()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  auction_status text;
begin
  select status into auction_status from public.auctions where id = old.auction_id for share;
  if tg_op = 'DELETE' and not found then return old; end if;
  if auction_status is null or auction_status not in ('draft', 'ready') then
    raise exception 'Players can only be edited or deleted before the auction goes live.' using errcode = '23514';
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

create function public.guard_auction_pending_deletion()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.deletion_requested_at is not null and new.status is distinct from old.status then
    raise exception 'This auction is being deleted and cannot be reopened.' using errcode = '23514';
  end if;
  return new;
end;
$$;

revoke execute on function public.guard_auction_pending_deletion() from public, anon, authenticated;
create trigger guard_auction_pending_deletion before update of status on public.auctions
  for each row execute function public.guard_auction_pending_deletion();

create function public.auction_photo_paths(auction_id uuid)
returns table (path text)
language sql
stable
set search_path = ''
as $$
  select u.path from public.auction_photo_uploads u
  where (u.kind = 'player' and u.target_id = $1)
     or (u.kind = 'captain' and exists (
       select 1 from public.teams t where t.id = u.target_id and t.auction_id = $1
     ));
$$;

create function public.can_remove_completed_auction_photo(object_path text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.auction_photo_uploads u
    left join public.teams t on u.kind = 'captain' and t.id = u.target_id
    join public.auctions a on a.id = case when u.kind = 'player' then u.target_id else t.auction_id end
    where u.path = $1 and a.organiser_id = (select auth.uid())
      and a.status = 'completed' and a.deletion_requested_at is not null
  );
$$;

create policy read_auction_photos_pending_removal on storage.objects for select to authenticated
  using (bucket_id = 'auction-profile-photos' and public.can_remove_completed_auction_photo(name));
create policy remove_completed_auction_photos on storage.objects for delete to authenticated
  using (bucket_id = 'auction-profile-photos' and public.can_remove_completed_auction_photo(name));

create function public.prepare_completed_auction_deletion(auction_id uuid)
returns text[]
language plpgsql
security definer
set search_path = ''
as $$
declare
  auction public.auctions%rowtype;
  photos text[];
begin
  select a.* into auction from public.auctions a
  where a.id = $1 and a.organiser_id = (select auth.uid())
  for update;

  if not found then
    raise exception 'Auction not found.' using errcode = '42501';
  end if;
  if auction.status <> 'completed' then
    raise exception 'Only completed auctions can be deleted.' using errcode = '23514';
  end if;

  update public.auctions set deletion_requested_at = coalesce(deletion_requested_at, clock_timestamp())
  where id = auction.id;

  delete from public.player_registration_links l where l.auction_id = auction.id;
  delete from public.captain_invites ci using public.teams t
  where ci.team_id = t.id and t.auction_id = auction.id and ci.redeemed_at is null;
  update public.auction_photo_uploads u set expires_at = least(u.expires_at, clock_timestamp())
  where u.path in (select p.path from public.auction_photo_paths(auction.id) p);

  select coalesce(array_agg(o.name order by o.name), array[]::text[]) into photos
  from storage.objects o join public.auction_photo_paths(auction.id) p on p.path = o.name
  where o.bucket_id = 'auction-profile-photos';
  return photos;
end;
$$;

create function public.delete_completed_auction(auction_id uuid)
returns void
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
  if auction.status <> 'completed' or auction.deletion_requested_at is null then
    raise exception 'Confirm deletion from the completed auction first.' using errcode = '23514';
  end if;
  if exists (
    select 1 from storage.objects o join public.auction_photo_paths(auction.id) p on p.path = o.name
    where o.bucket_id = 'auction-profile-photos'
  ) then
    raise exception 'Some photos still need to be removed. Retry deletion.' using errcode = '23514';
  end if;

  delete from public.auction_photo_uploads u
  where u.path in (select p.path from public.auction_photo_paths(auction.id) p);
  delete from public.bids b where b.auction_id = auction.id;
  delete from public.auctions a where a.id = auction.id;
end;
$$;

revoke execute on function public.auction_photo_paths(uuid) from public, anon, authenticated;
revoke execute on function public.can_remove_completed_auction_photo(text) from public, anon, authenticated;
revoke execute on function public.prepare_completed_auction_deletion(uuid) from public, anon, authenticated;
revoke execute on function public.delete_completed_auction(uuid) from public, anon, authenticated;
grant execute on function public.can_remove_completed_auction_photo(text) to authenticated;
grant execute on function public.prepare_completed_auction_deletion(uuid) to authenticated;
grant execute on function public.delete_completed_auction(uuid) to authenticated;

commit;
