# CLUTCH User Guide

Run a cricket player auction from registration to final squads. This guide covers the live site, each participant's workflow, a complete practice auction, and local setup.

- [Live site](https://clutch-984.pages.dev/)
- [Architecture and Operations](CLUTCH_ARCHITECTURE.md)

## Choose your role

| Role | Start here | What you can do |
| --- | --- | --- |
| Organiser | [Organiser login](https://clutch-984.pages.dev/login) | Create auctions, manage teams and players, share links, manage live bidding, and view all results. |
| Captain | A team invitation first, then the [Captain Dashboard](https://clutch-984.pages.dev/captain) | Join your assigned team, check in, bid, and view your squad and sale prices. |
| Player | The registration link supplied by your organiser | Submit your name and cricket role, plus an optional jersey number and photo. |
| Spectator | The live-view link supplied by your organiser | Watch the auction and view completed team cards. No account is required. |

Open the hosted site before generating links for other devices. CLUTCH builds share links using the address open in the organiser's browser.

## Organiser

### 1. Create an auction

1. Select **Get started** to create an account or **Organiser Login** if you already have one.
2. If email confirmation is required, enter the confirmation code in CLUTCH. For an existing unconfirmed account, open **Confirm your email with a code** from the login page and request a new code if needed.
3. From the dashboard, select **Create auction**. Enter the auction name, number of teams, maximum squad size, purse per team, base price, and bid increment. The sport is cricket and monetary values are entered in whole rupees.
4. Select **Create draft**. The auction workspace opens with **Overview**, **Teams**, and **Players**. Use **Edit settings** in Overview if you need to change the draft. A draft purse change updates the starting purse for teams already added.

### 2. Set up teams and invite captains

1. In **Teams**, add the number of teams you configured. Enter the team name and, if known, the captain's name. The entered name is what appears on the final team card.
2. On each team, select **Captain invite → Generate link → Copy link**. Send a separate link to each captain.
3. Select **Refresh captain status** after they accept. **Captain joined** and the account email confirm the assignment. Signing up or signing in alone does not assign a captain.
4. If the wrong person accepted, use **Remove captain**, then generate a new link for the replacement. This changes the assignment while preserving the team and its auction records.

Captain links are single-use, expire after seven days, and are replaced when you generate a newer unused link for the same team. Each captain needs a different account within the same auction. Team deletion is available while the auction is a draft.

### 3. Build the player pool and share the spectator link

| What you want | Where to do it |
| --- | --- |
| Add a player yourself | **Players → Add a player**. Enter the name, cricket role, and optional notes. |
| Let players register themselves | **Players → Player registration → Generate link**. Share the same link with multiple players. |
| See new registrations | Select **Refresh players**. Entries show **Self-registered**, with jersey number and photo when supplied. |
| Let people watch | **Overview → Spectator view → Share live view → Generate link**. Copy and share it. |

Player registration is open in **Draft** and **Ready**. Its link expires after seven days, when replaced, or when bidding starts. Generating a replacement spectator link disables the previous spectator link.

### 4. Run the auction

1. In **Overview**, select **Mark as ready**. CLUTCH checks that the configured number of teams exists, at least one player has been added, and the base price fits the team purse. Settings lock when the auction leaves Draft.
2. Verify that at least two teams have different captain accounts, then select **Make auction live**. This opens the waiting state.
3. Two captains select **Ready to bid** in their dashboards. The second valid check-in opens the first available player automatically.
4. Keep at least one organiser or captain dashboard open during bidding. The board shows the current player, leading bid, countdown, next player, and latest result. CLUTCH moves through available players in alphabetical order.
5. Each lot starts with **15 seconds of bidding**, followed by a **5-second final call**. Any accepted bid restarts the countdown. When time runs out, the leading team wins and pays its bid, or the player is marked unsold if nobody bid.
6. The next lot opens automatically. Once the queue is empty, the auction is **Completed**.

### 5. Use bidding controls when needed

| Control | Effect |
| --- | --- |
| **Pause bidding** | Freezes the current lot countdown and prevents new bids. |
| **Resume bidding** | Restarts the current lot from the remaining time. |
| **Restart countdown** | Restores 15 seconds plus the 5-second final call for the current player and keeps accepted bids. |
| **Dissolve auction** | Ends the auction permanently after confirmation. The current lot closes without a sale. Completed sales, squads, and recorded bids are preserved. |

If all organiser and captain dashboards disconnect, the expired lot settles when one reconnects. A spectator-only session does not advance the queue.

### 6. View results or run again

In a completed auction, open **Overview → View final results**. Each card lists the captain, signed players, and their sale prices. The organiser can also see unsold players.

- **Start a fresh run** creates a new draft with the same settings, teams, captain assignments, and player roster. Purses reset and the original auction remains in your dashboard history.
- **Reopen unsold players** puts the same auction back into Ready with its unsold players. Existing sales, squads, and remaining purses stay in place. Make it live again and have captains check in. If no players were unsold, use a fresh run.

Use **Delete auction** in a completed auction’s Overview to permanently remove its records and uploaded photos. Confirm the action only when you no longer need its results. Other auctions and participant accounts remain.

## Captain

1. Open the invitation for your team. Confirm the team and auction shown before continuing.
2. Sign in or create an account. If email confirmation is required, enter the code in CLUTCH to return to the invite. If the page shows someone else's email, select **Use a different account**.
3. Optionally choose a captain photo, then select **Accept invitation**. The photo can be JPEG, PNG, or WebP up to **5 MB**.
4. Select **Open captain dashboard**. On later visits, open [/captain](https://clutch-984.pages.dev/captain) and use the same account.
5. After the organiser makes the auction live, select **Ready to bid** and keep the waiting page open until the first player appears.
6. Select the quick **Bid** button or enter a **Custom bid amount** in whole rupees. A custom bid can exceed the minimum up to your remaining purse. The first bid may equal the base price. Later bids must meet the increment, fit your remaining purse, and leave room for the player in your squad. Your team cannot outbid itself.
7. When a player is sold to your team, the purse and squad update. After completion, select **View final results** to see your team's card and sale prices.

## Player

1. Open the player registration link sent by your organiser. Check the auction name.
2. Enter your name and choose **Batter**, **Bowler**, **All-rounder**, or **Wicketkeeper**.
3. Optionally enter a jersey number of one to three digits and attach a JPEG, PNG, or WebP photo up to **5 MB**. Leading zeros are kept, so `07` remains `07`.
4. Select **Register as player** and wait for the confirmation. Your entry goes to the organiser's player list.

## Spectator

Open the live-view link in any browser. The page shows the auction status, current player, countdown, leading bid, recent bids, next player, and latest result. When the auction completes, the same link opens team cards with captain and player names. Final spectator cards omit sale prices. The live scoreboard still shows bids while the auction is running.

## Run a practice auction end to end

Use one organiser account and two different captain accounts. On one computer, use separate browser profiles or separate browsers for the three signed-in roles. Use a signed-out session for the player and spectator links.

1. Create a two-team auction with a purse of **₹10,000**, a base price of **₹500**, a bid increment of **₹100**, and a squad limit of **3**.
2. Add both teams and their captain names. Generate each captain invite and accept each with a different account.
3. Register two test players through the player link, optionally including a jersey number and photo. Refresh the player list, then generate and open the spectator link.
4. Mark the auction ready, make it live, and check in both captains. Verify that one captain alone leaves the auction waiting.
5. Bid **₹500** from one team and **₹600** from the other. Wait through the two countdown phases. The second team should win the player and have **₹9,400** left.
6. Skip bidding on the second player. Check that the auction completes, the second player is unsold, and each role sees the right final results. Refresh the spectator results URL and check that prices remain hidden.

## Run CLUTCH locally

You need Node.js **22.12 or newer**, npm, and a configured Supabase project. A complete database setup is in the [technical guide](CLUTCH_ARCHITECTURE.md#supabase-setup).

From the repository root:

```bash
cd clutch
npm ci
cp -n .env.example .env.local
npm run dev
```

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in `clutch/.env.local` before starting Vite, or restart Vite after setting them. Open the address printed in the terminal. Use a test Supabase project for practice if you want to keep test auctions separate from production.

For phones on the same Wi-Fi, stop any existing dev server and run:

```bash
npm run dev -- --host 0.0.0.0 --port 5174 --strictPort
```

Use the **Network** URL Vite prints on every device, including the organiser's browser when generating links. For people on another network, use the hosted site instead.

## Quick fixes

| What you see | What to check |
| --- | --- |
| An invitation opens at `localhost` on someone else's device | Generate it again from the hosted site or your local Network URL. |
| Captain dashboard says **No teams assigned** | Sign in with the account that accepted the invite, or open an unused team invite and accept it. |
| The auction is Live but no player opens | Check that two distinct assigned captains selected **Ready to bid** and have the dashboard open. |
| A bid or player looks out of date | Keep the dashboard open and refresh if needed. Supabase checks the live player and deadline before accepting a bid. |
| A photo will not upload | Check the file type, 5 MB limit, and that the link is still valid. A new Supabase project needs the photo migration. |
| Email link opens an old address | Use the confirmation code in CLUTCH. For the email link, the project administrator should check the Supabase Site URL and login redirect allowlist. |
| Spectator shows an unavailable link | Ask the organiser for the current link. A replacement invalidates the old one. |
