# Landing page and navigation

The public home page links organisers to sign-in and captains to their dashboard. The shared application bar provides the CLUTCH home link and a role label where appropriate.

## How it was built

[LandingPage.jsx](../clutch/src/pages/LandingPage.jsx) renders the landing page. [AppBar.jsx](../clutch/src/components/AppBar.jsx) supplies the shared header. [App.jsx](../clutch/src/App.jsx) defines the React Router routes, listens for Supabase session changes, and protects organiser and captain routes. When users sign in from a captain invite, the router carries the validated invite path back to the join page. Independent public routes handle player registration, spectator viewing and public results.

## Verify

Open the home page signed out, follow the organiser and captain links, then open a valid spectator link in a private window. An unknown path should open the application’s not-found page.
