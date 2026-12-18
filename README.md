# skywhale-post-card-duel

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/lugasprahara/skywhale-post-card-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/lugasprahara/skywhale-post-card-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**Skywhale Post — Rival Couriers of the Cloud Archipelago.** A complete browser card game about sky-whale postal couriers duelling over parcel routes between floating islands. Every letter in the archipelago is contested: read your rival's telegraphed intent, answer with the right suit, ride the weather, and raise the parcel when you are feeling brave.

## The duel

- **Four suits, told apart by colour *and* shape**, in a counter cycle shown on the table at all times: **Gale** (teal spiral) scatters **Rain** (indigo droplet), Rain drowns **Bloom** (magenta flower), Bloom roots through **Flint** (amber triangle), Flint splits Gale. Countering the rival's suit is worth **+3**.
- **48 illustrated cards** — twelve named couriers per suit, values 1–12, postage costs, and effects (Swift Post, Patch Kit, Headwind Cutter, Sky Anchor and more), each with procedural inline-SVG art: whales, islands, parcels, storms. No external assets; fully offline.
- **Telegraphed intent:** the rival commits to a card face-up before you answer, and both hands stay readable on the table. A live forecast breaks down every total — base + counter + weather + combo — before you commit.
- **Weather** rolls fresh each round (Tailwind Corridor, Monsoon Shelf, Pollen Drift, Gritfall, Crosswind Shear, Fogbank…) and bends the clash.
- **Combos:** same-suit streaks, matching your last value (a pair), or climbing by one (a run) grow a bonus meter.
- **Raise the Parcel:** wager on a clash — each raise multiplies score and adds damage both ways; lose and you forfeit score.
- **Postage economy:** big whales cost stamps, income arrives each round, and any card can be scrapped for +2 postage.
- Hull totals, score, deck/discard piles, round counter and a route log are always on screen.

## Modes

- **Campaign** — five named rival couriers up the archipelago ladder (Pippa Quickstamp, Odo Brineledger, Marisol Verdant, Karg Stonepost, and Vesper Nocturne, Postmaster General of the Night Route), each with a home island, a whale, a personality-driven AI and a mouth on them. Draft 1 of 3 relics (Brass Route Compass, Iron Postbox, Second Posthorn…) between routes.
- **Quick Duel** — one route against a random rival.
- **Endless Storm** — escalating survival with relic drafts; how many storms can your whale weather?

Three difficulties (Calm Skies, Trade Winds, Tempest Season), title / help / pause / win / loss screens, localStorage records, and WebAudio sound effects synthesised in code (mute with `M`).

## Controls

Mouse, or keyboard: `1`–`8` select a card, `←`/`→` move, `Enter` play, `R` raise the parcel, `S` scrap, `H` help, `Esc` pause, `M` mute.

## Run it

Open `game/index.html` in desktop Chrome — no build step, no network — or serve it:

```
node serve.ts        # then visit http://127.0.0.1:8123/
```

Deterministic screenshot states live at `?shot=table|title|win|loss&seed=...`. The hand-in program is `main.ts`: it copies `game/` and `screenshots/` to `MAKEFUN_OUTPUT_DIR` (or `/output`) and writes `dossier.json` via the kit's `buildDossier`.

## Layout

`game/src/` holds the modules: `cards.js` (suits, deck, weather, relics), `rivals.js`, `duel.js` (pure duel engine), `ai.js` (rival personalities), `campaign.js` (modes, drafts, records), `art.js` (all procedural SVG), `audio.js`, `render.js`, `input.js`, `main.js`, `rng.js` (seeded, reproducible duels).

<sub>Entered on [make.fun](https://make.fun/?ref=aes5np1n&utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
