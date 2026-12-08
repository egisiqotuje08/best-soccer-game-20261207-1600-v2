# LANEWARD — Lane-Passing Soccer: shape the move, beat the press

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/egisiqotuje08/best-soccer-game-20261207-1600/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/egisiqotuje08/best-soccer-game-20261207-1600/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

A complete 11v11 soccer game for the desktop browser: Laneward FC (teal) vs Pressford United (coral) in a full 90-minute cup night played in 3 minutes — kickoff, two halves, half-time, goals, celebrations, full time, rematch. Broadcast presentation: live scorebug with possession and xG, player card, radar minimap, commentary ticker and scorers strip, all driven by the real match state.

## Why it plays differently

- **Passing lanes you can see** — green dashed lanes show open receivers; passes travel to a lead point, through passes go into space.
- **Lane combos refund stamina** — chain three shaped passes and the combo ribbon pays your stamina back. Chasing the ball drains it.
- **A real team press** — hold Shift while defending and your nearest players press the carrier together; tired pressers fail.
- **Shots that rise** — hold to charge, aim with the mouse: the ball climbs with height and a shrinking shadow, keepers dive and parry.
- **A crowd that reacts** — stands bounce, confetti falls and the scoreboard flips when the ball crosses the line.
- Per-player stamina bars, three difficulty levels (Amateur / Pro / Legend), pause, restart, procedural sound — no downloads, no network.

## Controls

WASD / arrows move · Mouse aim · Click pass · E or right-click through pass · Hold mouse or K charged shot · Shift sprint/press · Q switch player · P pause · R restart · 1/2/3 difficulty · Enter kick off

## Run it

Static files only: serve `game/` with any static server, or run `node serve.ts` and open http://localhost:8080. `node main.ts` builds the make.fun dossier into `/output` (or `MAKEFUN_OUTPUT_DIR`).

## Source layout

One job per file: `config` constants, `state` match state, `input` keyboard/mouse, `players` movement+stamina, `passing` lanes/combos, `ball` physics/shooting, `ai` press/shape/keeper, `rules` goals/clock, `render` pitch/kits/scoreboard, `effects` crowd/confetti, `audio` procedural sound, `main` loop.
