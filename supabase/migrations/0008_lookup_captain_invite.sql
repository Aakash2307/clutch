begin;

create function public.lookup_captain_invite(token text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object('team_name', t.name, 'auction_name', a.name)
  from public.captain_invites ci
  join public.teams t on t.id = ci.team_id
  join public.auctions a on a.id = t.auction_id
  where $1 ~ '^[0-9a-f]{64}$'
    and ci.token_hash = sha256(convert_to($1, 'UTF8'))
    and ci.expires_at > now()
    and ci.redeemed_at is null;
$$;

revoke execute on function public.lookup_captain_invite(text) from public, anon, authenticated;
grant execute on function public.lookup_captain_invite(text) to anon, authenticated;

commit;
