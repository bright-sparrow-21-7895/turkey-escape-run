# Gobble Run — The Great Turkey Escape

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/bright-sparrow-21-7895/turkey-escape-run/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/bright-sparrow-21-7895/turkey-escape-run/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

An entry for the make.fun `turkey-run-game-01` bounty: a complete, original turkey escape
game that plays offline in a desktop browser. You are the turkey. Thanksgiving is tomorrow,
the farmer has his list, the oven is warming up and the carving knives are out — the farm
gate is 1,800 metres away.

**How it plays.** The turkey auto-runs through three stages — the Farmyard, the Barnyard,
then the Kitchen. Jump fences, ovens and pitchfork patches (Space / ↑ / click), duck the
flying carving knives (↓), and hold ↓ beside a hay bale to hide: the farmer stops, scratches
his head and searches, which is your breathing room. He gains on every stumble and closes in
through the later stages; his distance behind you is the game's real clock, shown as the
Farmer meter. Corn scores 50, pie wins back a feather. Three hazard hits — or the farmer's
hand on the bird — ends the run; reach the gate for the Escaped screen. R restarts.

Everything is hand-drawn on a canvas with synthesized WebAudio sound (squawks, stings and
jingles — no audio files), and the source is split by job: `world.js` (stages, course,
backdrop), `turkey.js` (the bird), `farmer.js` (the chaser's chase/search AI), `audio.js`
(the synth) and `main.js` (states, input, collisions, HUD).

## Run it

Node 22.18 or later, standard library only, nothing to install:

```sh
node serve.ts          # play at http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # build the hand-in
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` with the vendored `buildDossier` (`vendor/makefun-game.ts`, the kit's copy,
unchanged). The deterministic renders in `screenshots/` are the game's own screenshot modes
(`?shot=title|play|end&seed=1`).

## License

MIT — see `LICENSE`.
