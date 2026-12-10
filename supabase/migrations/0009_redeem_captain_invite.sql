begin;

create table public.team_captains (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null unique references public.teams (id) on delete cascade,
  user_id uuid not null references auth.users (id)
);

create index team_captains_user_id_idx on public.team_captains (user_id);

alter table public.team_captains enable row level security;
revoke all on table public.team_captains from public, anon, authenticated;
create policy team_captains_no_direct_access
  on public.team_captains for all to anon, authenticated
  using (false) with check (false);

create function public.redeem_captain_invite(token text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  captain_id uuid := auth.uid();
  invite_hash bytea;
  target_team uuid;
  invite_id uuid;
begin
  if captain_id is null then
    raise exception 'Sign in to accept this invitation.' using errcode = '42501';
  end if;

  if token is null or token !~ '^[0-9a-f]{64}$' then
    raise exception 'This invitation is invalid, expired, or already used.' using errcode = '22023';
  end if;
  invite_hash := sha256(convert_to(token, 'UTF8'));

  -- Lock the team before rechecking the invite so replacements and redemption serialize.
  select t.id into target_team
  from public.teams t
  join public.captain_invites ci on ci.team_id = t.id
  where ci.token_hash = invite_hash
  for update of t;

  if target_team is not null then
    select ci.id into invite_id from public.captain_invites ci
    where ci.team_id = target_team
      and ci.token_hash = invite_hash
      and ci.redeemed_at is null
      and ci.expires_at > clock_timestamp()
    for update;
  end if;

  if invite_id is null then
    raise exception 'This invitation is invalid, expired, or already used.' using errcode = '22023';
  end if;

  insert into public.team_captains (team_id, user_id)
  values (target_team, captain_id)
  on conflict (team_id) do nothing;

  if not found then
    raise exception 'This team already has a captain.' using errcode = '23505';
  end if;

  update public.captain_invites
  set redeemed_at = clock_timestamp(), redeemed_by = captain_id
  where id = invite_id;
end;
$$;

revoke execute on function public.redeem_captain_invite(text) from public, anon, authenticated;
grant execute on function public.redeem_captain_invite(text) to authenticated;

commit;
