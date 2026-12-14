# Live player reveal

The organiser, captain and spectator live boards use the same player reveal. Two matching panels show the current player's portrait and jersey number. A new lot triggers the portrait entrance, jersey rotation and light sweep. Bid and timer updates keep the current reveal in place.

Players without a photo show their initials. Players without a jersey number show **Unassigned**. The reveal respects reduced-motion preferences.

On short landscape screens, the photo and jersey sit beside the countdown, bid and available controls. On touch phones in portrait, the board prompts viewers to rotate. Portrait viewing and bidding remain usable.

No additional database migration is required for this UI. The current lot uses the photo and jersey number already returned by Supabase.

## Implementation files

[LiveLot.jsx](../clutch/src/pages/LiveLot.jsx), [LiveLot.module.css](../clutch/src/pages/LiveLot.module.css)
