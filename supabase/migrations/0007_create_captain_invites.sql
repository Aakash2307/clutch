begin;

create table public.captain_invites (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams (id) on delete cascade,
  token_hash bytea not null unique check (octet_length(token_hash) = 32),
  expires_at timestamptz not null,
  redeemed_at timestamptz,
  redeemed_by uuid references auth.users (id)
);

create index captain_invites_team_id_idx on public.captain_invites (team_id);
create unique index captain_invites_one_unused_per_team_idx
  on public.captain_invites (team_id) where redeemed_at is null;

alter table public.captain_invites enable row level security;
revoke all on table public.captain_invites from public, anon, authenticated;
create policy captain_invites_no_direct_access
  on public.captain_invites as restrictive for all to anon, authenticated
  using (false) with check (false);

create function public.create_captain_invite(team_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  token text;
begin
  -- Serialize invitation replacement with other operations on this team.
  perform 1 from public.teams t
  join public.auctions a on a.id = t.auction_id
  where t.id = $1 and a.organiser_id = (select auth.uid())
  for update of t;

  if not found then
    raise exception 'Team not found.' using errcode = '42501';
  end if;

  token := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');

  delete from public.captain_invites ci
  where ci.team_id = $1 and ci.redeemed_at is null;

  insert into public.captain_invites (team_id, token_hash, expires_at)
  values ($1, sha256(convert_to(token, 'UTF8')), now() + interval '7 days');

  return token;
end;
$$;

revoke execute on function public.create_captain_invite(uuid) from public, anon, authenticated;
grant execute on function public.create_captain_invite(uuid) to authenticated;

commit;
