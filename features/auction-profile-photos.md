# Player and captain photos

Players can attach a **Player photo** on the registration form. Captains can attach a **Captain photo** after signing in and before accepting their invitation. Both fields are optional and accept JPEG, PNG, or WebP files up to 5 MB (5,242,880 bytes).

The organiser sees the saved photos beside the relevant entries in **Players** and **Teams**. Photos are stored in a private Supabase Storage bucket and displayed through short-lived signed URLs. The spectator view does not include them.

[Migration 0026](../supabase/migrations/0026_auction_profile_photos.sql) sets up the bucket, file restrictions, and invitation-scoped upload permissions.

## Verify

1. Apply migration 0026. Open a valid player registration link, choose a photo, and submit. Refresh the organiser's Players list and check that the photo appears.
2. Open an unused captain invite, sign in, choose a captain photo, and accept the invite. Refresh captain status in Teams and check the photo.
3. Try an unsupported type and a file larger than 5 MB. Verify that the form reports the issue before uploading.
4. Submit without a photo and verify that registration and invite acceptance still work.

## Implementation files

[auctionPhotos.js](../clutch/src/lib/auctionPhotos.js), [AuctionPhoto.jsx](../clutch/src/components/AuctionPhoto.jsx)
