begin;

create or replace function public.redeem_captain_invite(token text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  captain_id uuid := auth.uid();
  invite_hash bytea;
  target_team uuid;
  target_auction uuid;
  invite_id uuid;
begin
  if captain_id is null then
    raise exception 'Sign in to accept this invitation.' using errcode = '42501';
  end if;

  if token is null or token !~ '^[0-9a-f]{64}$' then
    raise exception 'This invitation is invalid, expired, or already used.' using errcode = '22023';
  end if;
  invite_hash := sha256(convert_to(token, 'UTF8'));

  select t.auction_id, t.id into target_auction, target_team
  from public.teams t
  join public.captain_invites ci on ci.team_id = t.id
  where ci.token_hash = invite_hash;

  if target_team is not null then
    -- Serialize claims across teams in the same auction, including at stricter isolation levels.
    update public.auctions a set current_player_id = a.current_player_id
    where a.id = target_auction;

    perform 1 from public.teams t where t.id = target_team for update;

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

  if exists (
    select 1 from public.team_captains tc
    join public.teams t on t.id = tc.team_id
    where t.auction_id = target_auction and tc.user_id = captain_id
      and tc.team_id <> target_team
  ) then
    raise exception 'This account already captains another team in this auction. Use a different account.'
      using errcode = '23505';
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

create function public.remove_team_captain(team_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform 1 from public.auctions a
  join public.teams t on t.auction_id = a.id
  where t.id = $1 and a.organiser_id = (select auth.uid())
  for update of a;

  if not found then
    raise exception 'Team not found.' using errcode = '42501';
  end if;

  -- Use the same auction-then-team lock order as invite redemption.
  perform 1 from public.teams t where t.id = $1 for update;

  delete from public.team_captains tc where tc.team_id = $1;
  if found then
    delete from public.captain_invites ci where ci.team_id = $1 and ci.redeemed_at is null;
  end if;
end;
$$;

revoke execute on function public.remove_team_captain(uuid) from public, anon, authenticated;
grant execute on function public.remove_team_captain(uuid) to authenticated;

commit;
