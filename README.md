# Taman Empat Musim — Four Seasons Garden

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/HifiKun/four-seasons-garden/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/HifiKun/four-seasons-garden/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

A complete gardening game that plays offline in a desktop browser from its own
files. Gali bedengan, tanam benih, siram tanaman, dan panen sebelum musim dingin
menutup tahun — 32 hari, 4 musim, 4 tanaman.

## How to play

- **Move** with WASD / arrow keys, or click a bed to work on it.
- **1 Cangkul** — dig grass into a plantable bed.
- **2 Benih** — plant the selected seed on a dug bed.
- **3 Ember Siram** — water a bed; crops grow overnight when watered.
- **4 Keranjang** — harvest ripe crops for coins.
- **Q** cycles seeds, **B** buys one seed of the selected kind.
- **T** sleeps — ends the day, crops grow, weather turns.
- **H** help, **P** pause, **M** mute.

## The rules of the garden

- Each season lasts 8 days; a year is 32 days. The goal is **1000 coins** before
  winter ends.
- Crops ripen on different schedules: Wortel 2 days, Tomat 3, Bunga Matahari 4,
  Labu 5. A crop grows one day slower outside its favoured season — and sells
  for **double** inside it.
- Watered soil dries by morning; rain (shown in the forecast) waters every bed
  for free. Winter soil is cold: crops grow half as fast.
- Screenshots are staged with `?shot=garden|title|harvest|autumn&seed=7`, which
  plays the real rules forward from a fresh garden.

## Run it

```sh
node serve.ts   # serves game/ on http://localhost:8080
```

Open http://localhost:8080 in a desktop browser. No build step, no network
request: every file the game loads lives under `game/`.

## Files

- `game/` — the playable game (static files: `index.html` + `src/*.js`)
- `game/src/config.js` — crops, seasons and tuning
- `game/src/world.js` — the garden rules (plots, water, growth, economy)
- `game/src/render.js` — everything drawn on the canvas
- `game/src/shots.js` — the staged screenshot scenes
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to `/output`
  and writes `dossier.json` with the vendored make.fun library
- `screenshots/` — 4 real renders of the game's own code

<sub>Entered on [make.fun](https://make.fun/?ref=6a1ay90r&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
