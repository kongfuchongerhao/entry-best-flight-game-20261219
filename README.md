# Ember Coast Courier

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/kongfuchongerhao/entry-best-flight-game-20261219/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/kongfuchongerhao/entry-best-flight-game-20261219/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

A complete original flight game for the make.fun flight-game competition.
You fly the last mail plane of a dusk archipelago: a brass-and-cream
taildragger over procedural coast, harbour, lighthouse and snow ridges.
Static files, no network, no build step.

## How to play

Open `game/index.html`, pick a sortie card (or press 1/2/3):

- **Dawn Ring Run** — thread 8 gold rings in order, then land at Ember Field.
- **Mail for the Isles** — drop crates (Space) into lit target rings; low and
  slow scores, accuracy pays.
- **Storm Return** — a gusting crosswind, a tight fuel gauge, two rings and a
  runway to find.

A/D or ←/→ bank, ↑/↓ pitch, W/S throttle, F flaps, G gear, B air brake,
C chase/cockpit camera, Q/E rudder, mouse drag also flies the stick.
Speed bleeds in the climb, the wing stalls slow and nose-up, full throttle
empties the tank, and the landing is graded — sink rate, centreline, speed
and gear decide between "GREASED IT" and a belly arrival. Fuel and hull
left at touchdown pay bonus points, so every sortie is a decision.

## Architecture

| File | Responsibility |
| --- | --- |
| `game/src/config.js` | airframe limits, palette, key help |
| `game/src/terrain.js` | procedural coast height field, runway, landmarks |
| `game/src/missions.js` | three sorties: rings, mail drops, storm return |
| `game/src/flight.js` | pure flight model: energy, stall, fuel, damage, landing grades |
| `game/src/scene.js` | projected terrain mesh, sea, runway, rings, lighthouse |
| `game/src/aircraft.js` | the courier from chase view, cockpit nose and frame |
| `game/src/hud.js` | speed/altitude tapes, compass, six lit gauges, lamps |
| `game/src/input.js` | keyboard + mouse-drag stick |
| `game/src/shots.js` | deterministic screenshot scenes (`?shot=…&seed=7`) |
| `game/src/main.js` | loop, title/mission select, pause, debrief |
| `main.ts` | make.fun hand-in entry (builds the dossier) |
| `tests/selftest.mjs` | invariants, exploit checks, autopilot local grade |

## Self-tests (measured)

`node tests/selftest.mjs` — ALL PASS (17 checks), including stall behaviour,
fuel exhaustion, crate limits, landing grades, terrain collision and
same-seed determinism. The autopilot grade flies the full ring course and
lands: **8/8 rings, GREASED IT, score 3409, 454 s, 27% fuel, 100% hull**
(measured).

## Screenshots

`screenshots/` — real browser renders of the game's own code: the cover
(chase view over the coast, gold ring and lit runway ahead, instruments
glowing), a low ring threading, a mail drop over Harbour Town, and a graded
final approach. Rendered from `game/index.html?shot=cover|rings|mail|landing&seed=7`.
