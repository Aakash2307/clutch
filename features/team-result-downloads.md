# Team results downloads

On the organiser's **Final results** page, **Download team cards** offers two PNGs per team.

- **With prices** lists the captain and signed players, each sale price, total team spend, purse remaining and the team's highest buy.
- **Squad only** lists the captain and signed players with their roles and jersey numbers. It omits all financial fields.

CLUTCH generates the PNGs in the browser using the organiser's existing results data. No database migration or storage bucket is required. Captain and spectator pages do not offer exports.

## Implementation files

[AuctionResultsPage.jsx](../clutch/src/pages/AuctionResultsPage.jsx), [downloadTeamResult.js](../clutch/src/lib/downloadTeamResult.js)
