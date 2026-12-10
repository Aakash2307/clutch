begin;

alter table public.teams
  add column captain_name text check (btrim(captain_name) <> '');

grant insert (captain_name), update (captain_name) on table public.teams to authenticated;

commit;
