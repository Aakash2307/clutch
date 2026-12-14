# Auction floor and lot intro

## Lot rhythm

1. **Intro (10 s):** the player is announced with the base price. A ring counts down to "Bidding opens". Bid buttons stay locked, and Supabase rejects early bids with "Bidding has not opened for this player yet."
2. **Bidding (20 s):** the clock label shows "Bidding open".
3. **15-second warning:** a yellow "15 seconds — going once" banner slides in.
4. **5-second final call:** an orange, blinking "Final call — going twice" banner appears and the lot card's top edge pulses.
5. **Bids reset the clock** to 20 seconds, so a lot can run for as long as captains keep raising. The final call always comes in the last 5 seconds.

Pause and resume keep both the remaining intro and the remaining bidding time. **Restart countdown** gives 20 seconds of bidding after the intro.

The shared hook `src/lib/lotClock.js` (`useLotPhase`) calculates the phases for the organiser, captain and spectator screens. It corrects for the difference between the browser clock and the server clock.

## Auction floor

`src/components/AuctionFloor.jsx` draws each team as a physical table:

- a wooden rim and a cloth table top
- a folded name card with the team name
- a numbered bid paddle that lifts and waves while that team holds the highest bid, with a "Paddle up · ₹X" call
- a paper scorecard showing purse left and squad filled
- the captain's chair, with the captain's photo (or initials) and name
- one seat per squad place: signed players show their photo and a green **SOLD** ticket, and empty places show as empty chairs

When a player is sold, the winning table shows "Just signed · Name" and the new seat glows. `UnsoldBoard` shows unsold players as grey cards with a red **UNSOLD** stamp.

The spectator page (`/a/:token`) shows the live lot, the bid ladder, the floor and the unsold board. All final results pages (organiser, captain and spectator) use the same floor. They add a "Gavel down" header, totals (teams, signed, unsold, total spend) and the top buy.

## Setup

Apply [migration 0030](../supabase/migrations/0030_lot_intro_and_auction_floor.sql). It:

- adds `bidding_opens_at` and `lot_paused_opening` to auctions
- replaces the lot clock trigger, the bid function, the restart countdown and the lot snapshot (which now carries the base price and increment)
- returns each team's captain name and photo, the players' photos and the unsold list in the spectator and results data
- adds a storage policy that lets spectators of a shared auction, and the auction's own captains, sign captain photos and photos of players who have been on the block

**Privacy change:** before 0030, spectators never saw captain photos. They now do.

## Verify

1. Start a lot. Check the 10-second intro, and that a bid during it is rejected.
2. Let the clock run without bids. Check the 15-second and 5-second warnings, then the unsold stamp.
3. Bid repeatedly. The clock resets to 20 seconds each time, and the leading table's paddle goes up.
4. After a sale, the winning table shows "Just signed" and the player's seat.
5. Finish the auction and open the results as the organiser (with prices), as a captain (their own table) and as a spectator (no prices).

## Implementation files

[AuctionFloor.jsx](../clutch/src/components/AuctionFloor.jsx), [LiveLot.jsx](../clutch/src/pages/LiveLot.jsx), [lotClock.js](../clutch/src/lib/lotClock.js)
