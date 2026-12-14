# Spectator TV mode

Open a live spectator link and select **Watch in full screen**. TV mode enlarges the player portrait, jersey, bid and countdown, and keeps Final Paddle Replay beside the current lot on wider displays. It shows up to five entries from the live bid ladder. Exit TV mode to return to the team tables and unsold board.

The same spectator link works on a phone or on a computer connected to a TV or projector. On phones, rotate to landscape for the wider layout. CLUTCH requests browser fullscreen when available and uses the TV layout within the page if fullscreen is unavailable. Use **Exit TV mode** or Escape to leave.

The mode uses the existing read-only spectator feed and needs no database migration. The last sale still replays before spectators who are already watching are redirected to final results.

## Implementation files

[PublicAuctionPage.jsx](../clutch/src/pages/PublicAuctionPage.jsx), [PublicAuctionPage.module.css](../clutch/src/pages/PublicAuctionPage.module.css), [LiveLot.module.css](../clutch/src/pages/LiveLot.module.css)
