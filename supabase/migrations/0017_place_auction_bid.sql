begin;

create table public.bids (
  id uuid primary key default gen_random_uuid(),
  auction_id uuid not null references public.auctions (id),
  player_id uuid not null,
  team_id uuid not null,
  amount integer not null check (amount > 0),
  created_at timestamptz not null default clock_timestamp(),
  foreign key (auction_id, player_id) references public.players (auction_id, id),
  foreign key (auction_id, team_id) references public.teams (auction_id, id)
);

create index bids_auction_id_idx on public.bids (auction_id);
create index bids_player_amount_idx on public.bids (player_id, amount desc);

alter table public.bids enable row level security;
revoke all on public.bids from public, anon, authenticated;
grant select on public.bids to authenticated;

create policy bids_read_owned_auction
  on public.bids for select to authenticated
  using (exists (
    select 1 from public.auctions a
    where a.id = bids.auction_id and a.organiser_id = (select auth.uid())
  ));

create function public.place_bid(auction_id uuid, amount integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  captain_id uuid := auth.uid();
  auction public.auctions%rowtype;
  bidding_team public.teams%rowtype;
  leading_bid public.bids%rowtype;
  accepted_bid public.bids%rowtype;
  assigned_team_ids uuid[];
  minimum_bid bigint;
begin
  select a.* into auction
  from public.auctions a
  where a.id = $1 and exists (
    select 1 from public.team_captains tc
    join public.teams t on t.id = tc.team_id
    where tc.user_id = captain_id and t.auction_id = a.id
  )
  for update;

  if not found then
    raise exception 'Only an assigned captain can bid in this auction.' using errcode = 'P1001';
  end if;

  select array_agg(t.id) into assigned_team_ids
  from public.team_captains tc
  join public.teams t on t.id = tc.team_id
  where tc.user_id = captain_id and t.auction_id = auction.id;

  if coalesce(cardinality(assigned_team_ids), 0) <> 1 then
    raise exception 'This account must captain exactly one team in this auction to bid.' using errcode = 'P1002';
  end if;

  if auction.status <> 'live' then
    raise exception 'Bidding is only available while the auction is live.' using errcode = 'P1003';
  end if;

  perform 1 from public.players p
  where p.id = auction.current_player_id and p.auction_id = auction.id and p.status = 'in_auction'
  for update;
  if not found then
    raise exception 'There is no player currently up for bidding.' using errcode = 'P1004';
  end if;

  select t.* into strict bidding_team from public.teams t
  where t.id = assigned_team_ids[1]
  for update;

  select b.* into leading_bid
  from public.bids b
  where b.player_id = auction.current_player_id
  order by b.amount desc
  limit 1;

  if leading_bid.team_id = bidding_team.id then
    raise exception 'Your team already has the highest bid.' using errcode = 'P1005';
  end if;

  minimum_bid := coalesce(leading_bid.amount::bigint + auction.bid_increment, auction.base_price);
  if $2 is null or $2 < minimum_bid then
    raise exception 'The minimum bid is ₹%.', minimum_bid using errcode = 'P1006';
  end if;

  if $2 > bidding_team.purse_remaining then
    raise exception 'This bid exceeds your remaining purse.' using errcode = 'P1007';
  end if;

  if (select count(*) from public.players p
      where p.auction_id = auction.id and p.sold_to_team_id = bidding_team.id and p.status = 'sold')
    >= auction.max_squad_size then
    raise exception 'Your squad is full.' using errcode = 'P1008';
  end if;

  -- Advance the locked row version so stricter isolation levels cannot bid from a stale snapshot.
  update public.auctions a set current_player_id = a.current_player_id where a.id = auction.id;

  insert into public.bids (auction_id, player_id, team_id, amount)
  values (auction.id, auction.current_player_id, bidding_team.id, $2)
  returning * into accepted_bid;
  return to_jsonb(accepted_bid);
end;
$$;

revoke execute on function public.place_bid(uuid, integer) from public, anon, authenticated;
grant execute on function public.place_bid(uuid, integer) to authenticated;

commit;
