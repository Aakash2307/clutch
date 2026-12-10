begin;

drop policy team_captains_no_direct_access on public.team_captains;
grant select on public.team_captains to authenticated;

create policy team_captains_read_own
  on public.team_captains for select to authenticated
  using (user_id = (select auth.uid()));

create policy teams_captain_read_own
  on public.teams for select to authenticated
  using (exists (
    select 1 from public.team_captains tc
    where tc.team_id = teams.id and tc.user_id = (select auth.uid())
  ));

alter table public.teams
  add constraint teams_auction_id_id_key unique (auction_id, id);

alter table public.players
  add column sold_to_team_id uuid,
  add constraint players_sold_team_same_auction
    foreign key (auction_id, sold_to_team_id) references public.teams (auction_id, id);

create index players_sold_to_team_id_idx on public.players (sold_to_team_id)
  where sold_to_team_id is not null;

create function public.get_captain_dashboard()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(
    jsonb_build_object(
      'team_id', t.id,
      'team_name', t.name,
      'purse_remaining', t.purse_remaining,
      'auction_name', a.name,
      'auction_status', a.status,
      'squad', coalesce(squad.players, '[]'::jsonb)
    ) order by a.name, t.name, t.id
  ), '[]'::jsonb)
  from public.team_captains tc
  join public.teams t on t.id = tc.team_id
  join public.auctions a on a.id = t.auction_id
  left join lateral (
    select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'role', p.role)
      order by p.name, p.id) as players
    from public.players p
    where p.auction_id = t.auction_id and p.sold_to_team_id = t.id and p.status = 'sold'
  ) squad on true
  where tc.user_id = (select auth.uid());
$$;

revoke execute on function public.get_captain_dashboard() from public, anon, authenticated;
grant execute on function public.get_captain_dashboard() to authenticated;

commit;
