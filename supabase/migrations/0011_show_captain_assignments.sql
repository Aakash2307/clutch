begin;

create function public.get_auction_captain_assignments(auction_id uuid)
returns table (team_id uuid, captain_email text)
language sql
stable
security definer
set search_path = ''
as $$
  select t.id, u.email::text
  from public.auctions a
  join public.teams t on t.auction_id = a.id
  join public.team_captains tc on tc.team_id = t.id
  join auth.users u on u.id = tc.user_id
  where a.id = $1 and a.organiser_id = (select auth.uid());
$$;

revoke execute on function public.get_auction_captain_assignments(uuid) from public, anon, authenticated;
grant execute on function public.get_auction_captain_assignments(uuid) to authenticated;

commit;
