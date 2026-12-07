# driftlight

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/Yirinhana/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/Yirinhana/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

Driftlight — a lighthouse ship in a dead chart. You fly the lamp-ship *Driftlight* through a dark star chart: the beam is the only thing that reveals hidden worlds, and lamp oil is the only thing that keeps the beam alive. Sweep the light, chart six worlds, land on them to harvest oil, and finish the atlas before the lamp burns out.

## The run

- **One tool, one resource:** the beam finds worlds; oil feeds the beam. Every sweep is a choice about where the light goes.
- **Discovery that changes the next move:** a lit world joins the atlas and the log, and landing on it refills the lamp — the route you chart decides how far you get.
- **Hazards in the dark:** rocks drift across the chart and cost hull on impact; gravity wells pull the ship and only show their rings when the beam sweeps them.
- **Feel:** thrust and drift you can see, a beam that answers the mouse, a chime when a world is found, screen shake on a hit, and instant restart with R.
- **Sound:** everything is synthesised live with WebAudio — no audio files, no network.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Or open `game/index.html` directly in desktop Chrome — the game is plain static files, no build step, no network request, no library.

- **WASD / arrows** — fly · **mouse** — aim the lamp · **E** — land + harvest oil
- **P** — pause · **M** — mute · **R** — restart after a run ends

## Layout

- `game/index.html` — the page
- `game/src/config.js` — every tuning number, the six worlds, the hazards
- `game/src/rng.js` — seeded randomness (deterministic screenshot runs)
- `game/src/audio.js` — synthesised WebAudio sound effects
- `game/src/input.js` — keyboard + mouse, in world coordinates
- `game/src/world.js` — the chart: stars, nebulae, worlds, rocks, wells
- `game/src/ship.js` — the lighthouse ship: thrust, beam, landing, oil
- `game/src/game.js` — phases, discovery, harvest, collisions, win and loss
- `game/src/render.js` — all canvas drawing and the HUD
- `game/src/shots.js` — staged screenshot runs (fixed scenes, seeded)
- `game/src/main.js` — fixed-timestep bootstrap
- `main.ts` — the make.fun entrypoint: copies `game/` + `screenshots/` and writes `dossier.json`
