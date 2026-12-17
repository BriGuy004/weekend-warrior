# The Weekend Warrior 2027

PGA one-and-done pool for the 2027 FedExCup season, companion to Strive For Five.

**This is a clickable prototype.** Teams, picks, finishes and purses are invented. There is no
sign-in, database or email, and `/admin` is open to anyone with the link. Changes made on any page
are kept in that browser only.

| File in `public/` | What it is |
|---|---|
| `engine.js` | The slate, the rules and the simulated season. Every page reads from it. |
| `app.js` | The pages: home, picks, week, season, jackpot, popular, schedule, team, admin |
| `signin.html` | The sign-in screen. Looks only: no page requires it, and it sends and stores nothing |
| `rules.html` | The rules, from the 2027 launch sheet |
| `field.js` | Sample golfers |
| `app.css` | Styles |

`artwork/` holds the full-size logo. Nothing in it is served.

Run it: `npx wrangler dev`. Deploy: `npx wrangler deploy` (by hand; pushing does not deploy).

Preview: https://weekend-warrior-preview.double-eagle-network-account.workers.dev
