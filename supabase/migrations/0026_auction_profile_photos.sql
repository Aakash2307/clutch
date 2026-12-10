begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('auction-profile-photos', 'auction-profile-photos', false, 5242880,
  array['image/jpeg', 'image/png', 'image/webp']);

alter table public.players add column photo_path text;
alter table public.team_captains add column photo_path text;

create table public.auction_photo_uploads (
  path text primary key,
  kind text not null check (kind in ('player', 'captain')),
  target_id uuid not null,
  invite_hash bytea not null,
  uploader_id uuid references auth.users (id) on delete cascade,
  expires_at timestamptz not null
);

alter table public.auction_photo_uploads enable row level security;
revoke all on public.auction_photo_uploads from public, anon, authenticated;
create policy auction_photo_uploads_no_direct_access
  on public.auction_photo_uploads for all to anon, authenticated
  using (false) with check (false);

create function public.reserve_auction_photo(token text, photo_kind text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  target uuid;
  uploader uuid;
  invite_hash bytea;
  photo_path text;
begin
  if token is null or token !~ '^[0-9a-f]{64}$' then
    raise exception 'This link is unavailable.' using errcode = '22023';
  end if;
  invite_hash := sha256(convert_to(token, 'UTF8'));

  if photo_kind = 'player' then
    select a.id into target
    from public.player_registration_links l
    join public.auctions a on a.id = l.auction_id
    where l.token_hash = invite_hash and l.expires_at > clock_timestamp()
      and a.status in ('draft', 'ready');
  elsif photo_kind = 'captain' then
    uploader := auth.uid();
    if uploader is null then
      raise exception 'Sign in to upload a captain photo.' using errcode = '42501';
    end if;
    select ci.team_id into target from public.captain_invites ci
    where ci.token_hash = invite_hash and ci.redeemed_at is null and ci.expires_at > clock_timestamp();
  end if;

  if target is null then
    raise exception 'This link is unavailable.' using errcode = '22023';
  end if;
  photo_path := photo_kind || '/' || gen_random_uuid();
  insert into public.auction_photo_uploads (path, kind, target_id, invite_hash, uploader_id, expires_at)
  values (photo_path, photo_kind, target, invite_hash, uploader, clock_timestamp() + interval '15 minutes');
  return photo_path;
end;
$$;

create function public.can_upload_auction_photo(object_path text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.auction_photo_uploads u
    where u.path = $1 and u.expires_at > statement_timestamp()
      and (u.kind = 'player' or u.uploader_id = (select auth.uid()))
  );
$$;

create function public.can_read_auction_photo(object_path text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.players p join public.auctions a on a.id = p.auction_id
    where p.photo_path = $1 and a.organiser_id = (select auth.uid())
  ) or exists (
    select 1 from public.team_captains tc
    join public.teams t on t.id = tc.team_id
    join public.auctions a on a.id = t.auction_id
    where tc.photo_path = $1 and (a.organiser_id = (select auth.uid()) or tc.user_id = (select auth.uid()))
  );
$$;

create policy upload_reserved_auction_profile_photo
  on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'auction-profile-photos' and public.can_upload_auction_photo(name));

create policy read_assigned_auction_profile_photo
  on storage.objects for select to authenticated
  using (bucket_id = 'auction-profile-photos' and public.can_read_auction_photo(name));

create function public.register_auction_player_with_photo(
  token text, player_name text, player_role text, request_id uuid,
  player_jersey_number text, photo_path text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_auction uuid;
begin
  select u.target_id into target_auction
  from public.auction_photo_uploads u
  join storage.objects o on o.name = u.path and o.bucket_id = 'auction-profile-photos'
  where u.path = $6 and u.kind = 'player'
    and u.invite_hash = sha256(convert_to($1, 'UTF8')) and u.expires_at > clock_timestamp();

  if not found then
    raise exception 'Upload the player photo again before submitting.' using errcode = '22023';
  end if;

  perform public.register_auction_player($1, $2, $3, $4, $5);
  update public.players p set photo_path = $6
  where p.auction_id = target_auction and p.registration_request_id = $4
    and (p.photo_path is null or p.photo_path = $6);
end;
$$;

create function public.redeem_captain_invite_with_photo(token text, photo_path text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_team uuid;
begin
  select u.target_id into target_team
  from public.auction_photo_uploads u
  join storage.objects o on o.name = u.path and o.bucket_id = 'auction-profile-photos'
  where u.path = $2 and u.kind = 'captain' and u.uploader_id = (select auth.uid())
    and u.invite_hash = sha256(convert_to($1, 'UTF8')) and u.expires_at > clock_timestamp();

  if not found then
    raise exception 'Upload the captain photo again before accepting.' using errcode = '22023';
  end if;

  perform public.redeem_captain_invite($1);
  update public.team_captains tc set photo_path = $2
  where tc.team_id = target_team and tc.user_id = (select auth.uid());
end;
$$;

drop function public.get_auction_captain_assignments(uuid);
create function public.get_auction_captain_assignments(auction_id uuid)
returns table (team_id uuid, captain_email text, photo_path text)
language sql
stable
security definer
set search_path = ''
as $$
  select t.id, u.email::text, tc.photo_path
  from public.auctions a
  join public.teams t on t.auction_id = a.id
  join public.team_captains tc on tc.team_id = t.id
  join auth.users u on u.id = tc.user_id
  where a.id = $1 and a.organiser_id = (select auth.uid());
$$;

revoke execute on function public.reserve_auction_photo(text, text) from public, anon, authenticated;
revoke execute on function public.can_upload_auction_photo(text) from public, anon, authenticated;
revoke execute on function public.can_read_auction_photo(text) from public, anon, authenticated;
revoke execute on function public.register_auction_player_with_photo(text, text, text, uuid, text, text) from public, anon, authenticated;
revoke execute on function public.redeem_captain_invite_with_photo(text, text) from public, anon, authenticated;
revoke execute on function public.get_auction_captain_assignments(uuid) from public, anon, authenticated;

grant execute on function public.reserve_auction_photo(text, text) to anon, authenticated;
grant execute on function public.can_upload_auction_photo(text) to anon, authenticated;
grant execute on function public.can_read_auction_photo(text) to authenticated;
grant execute on function public.register_auction_player_with_photo(text, text, text, uuid, text, text) to anon, authenticated;
grant execute on function public.redeem_captain_invite_with_photo(text, text) to authenticated;
grant execute on function public.get_auction_captain_assignments(uuid) to authenticated;

commit;
