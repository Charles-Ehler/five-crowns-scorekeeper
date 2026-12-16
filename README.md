# Five Crowns Scorekeeper

A real-time score keeper for the card game Five Crowns. React + Tailwind + Firebase Firestore, deployed to GitHub Pages.

## Design

Two surfaces and no boxes. The top of every page is **the room**, flooded with the color of whoever or whatever the page is about: the wild suit, the winner, the player. Below it is **the paper**, flat and full width, for anything you read closely. Only cards are raised.

- **The flag.** Each hand is a stripe in the color of whoever went out (`src/lib/story.js`). It fills in as the game is played, then becomes that game's mark in History, on the race chart, and on the share picture. If nobody is marked as out, the stripe stays gray. It never guesses.
- **The cascade.** Players are overlapping full-width cards, like solitaire (`src/components/Cascade.jsx`). The one being scored turns white.
- **Type.** One plain typeface, Schibsted Grotesk. It has to read from across a table.

Colors, buttons, and motion live in `src/index.css`. Text in a room uses `currentColor`; the softer grays only pass contrast on paper.

Players keep their seat order on screen and are listed once. The score pad asks who went out, then walks the table. On phones it docks at the bottom; from 768px it sits beside the players and also takes a real keyboard (digits, Backspace, O for out, Enter for next).

## Try it without the real database

```bash
npm install
npm run demo
```

Opens on http://localhost:5180/five-crowns-scorekeeper/ with made-up players and games kept in that browser only. It cannot reach Firebase. Add `?offline` before the `#` to see the no-connection screens. To try it on a phone on the same Wi-Fi, run `npm run demo -- --host` and open the Network address it prints.

## Checks

```bash
npm run lint
npm test
```

`npm test` covers the rules (wild cards, totals, ties, dealer rotation, joining and leaving, two devices saving at once) and the stats. Both run before every deploy, and a failure stops it.

## Setup

```bash
npm install
cp .env.example .env   # fill in your Firebase project's web config
npm run dev
```

Deploys automatically to GitHub Pages on push to `main` via `.github/workflows/deploy.yml`. That workflow reads the same `VITE_FIREBASE_*` values from repo secrets (Settings → Secrets and variables → Actions).

## Data model

`fiveCrowns_games/{gameId}`
- `players`: `{ id, name }[]`, turn/dealer order, locked at game start
- `rounds`: `{ roundNumber, scores: { [playerId]: { score, wentOut } } }[]`
- `currentRound`, `status` (`in_progress` | `complete`), `winnerIds`, timestamps

`fiveCrowns_players/{playerId}`
- `name`, `lastUsedAt`, `photoUrl`

Wild rank, cards dealt, and dealer are all derived from the round number, nothing extra is stored for them. The rules of the game are plain functions in `src/lib/fiveCrowns.js`. `games.js` runs them inside database transactions, so two devices can't overwrite each other. `stats.js` works everything out from finished games; nothing is stored twice.

## Database rules

`firestore.rules` only allows writes shaped like the app's own, and protects the family's stats: a finished game can't be deleted, emptied, or lose players (scores can still be corrected). Only unfinished games can be deleted. Player records can't be deleted.

Pushing to GitHub does not publish rules. Publish them from this folder:

```bash
npx firebase-tools login
npx firebase-tools deploy --only firestore:rules --project "$(grep VITE_FIREBASE_PROJECT_ID .env | cut -d= -f2)"
```

There's no sign-in, so rules can't tell this app apart from anyone else holding the public config. The full "only this app" lock is Firebase App Check (reCAPTCHA v3 for the web), which needs a site key from the Firebase console. Turning on App Check enforcement also blocks plain Node scripts, including the backup script.

`scripts/firestore-rules.test.mjs` checks the rules against a backup in the local emulator (instructions at the top of the file). To try the app itself against the emulator, run `npm run dev -- --mode emulator` with `VITE_USE_EMULATOR=1` and `VITE_FIREBASE_PROJECT_ID=demo-five-crowns` in `.env.emulator.local`, against `firebase emulators:start --only firestore`. If port 8080 is taken, set `VITE_EMULATOR_PORT`.
