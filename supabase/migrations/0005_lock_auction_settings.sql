begin;

create function public.check_auction_settings_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.status <> 'draft' and new.status = 'draft' then
    raise exception 'An auction cannot return to draft.' using errcode = '23514';
  end if;

  if (old.status <> 'draft' or new.status <> 'draft') and
    row(old.name, old.sport, old.team_count, old.max_squad_size,
        old.team_purse, old.base_price, old.bid_increment)
    is distinct from
    row(new.name, new.sport, new.team_count, new.max_squad_size,
        new.team_purse, new.base_price, new.bid_increment)
  then
    raise exception 'Auction settings can only be changed while the auction is a draft.'
      using errcode = '23514';
  end if;

  return new;
end;
$$;

create function public.sync_draft_team_purses()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.teams
  set purse_remaining = new.team_purse
  where auction_id = new.id;
  return null;
end;
$$;

revoke execute on function public.check_auction_settings_change() from public, anon, authenticated;
revoke execute on function public.sync_draft_team_purses() from public, anon, authenticated;

create trigger check_auction_settings_change
  before update on public.auctions
  for each row execute function public.check_auction_settings_change();

create trigger sync_draft_team_purses
  after update of team_purse on public.auctions
  for each row
  when (old.status = 'draft' and new.status = 'draft' and old.team_purse is distinct from new.team_purse)
  execute function public.sync_draft_team_purses();

commit;
