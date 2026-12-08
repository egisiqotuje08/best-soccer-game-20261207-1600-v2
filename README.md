# LANEWARD — Lane-Passing Soccer: shape the move, beat the press

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/egisiqotuje08/best-soccer-game-20261207-1600/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/egisiqotuje08/best-soccer-game-20261207-1600/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

A complete 11v11 soccer game for the desktop browser: Laneward FC (teal) vs Pressford United (coral) in a full 90-minute cup night played in 3 minutes — kickoff, two halves, half-time, goals, celebrations, full time, rematch. Broadcast presentation: one live scorebug with full team names, possession, xG race, corners and fouls, a feature strip naming the live systems, player card, radar minimap, two-zone commentary ticker and scorers strip, all driven by the real match state.

## Why it plays differently

- **Passing lanes you can see** — green dashed lanes show open receivers; passes travel to a lead point, through passes go into space.
- **Lane combos refund stamina** — chain three shaped passes and the combo ribbon pays your stamina back. Chasing the ball drains it.
- **A real team press** — hold Shift while defending and your nearest players press the carrier together; tired pressers fail.
- **Shots that rise** — hold to charge, aim with the mouse: the ball climbs with height and a shrinking shadow, keepers dive and parry.
- **A crowd that reacts** — a packed stand surges in a travelling jump wave with scarves aloft, confetti falls and the net ripples where the shot struck it when the ball crosses the line.
- **Layered procedural audio** — a filtered-noise crowd bed that swells as attacks build, kick thumps, net-ripple flutters and whistle blasts, all synthesized with WebAudio.
- **Expected goals (xG)** — every shot is priced from its distance and the angle of the goal mouth; the scorebug runs a live xG race and flashes each shot's xG.
- **Offside, referee and linesmen** — a live dashed offside line tracks the second-last defender; a pass to a man beyond it raises the flag, the whistle blows and play restarts with a free kick. The referee shadows play and both linesmen patrol inside the touchlines.
- **Set pieces: corners, free kicks, goal kicks, throw-ins** — every ball out of play is classified by where it left and who touched it last: a defender's touch behind is a corner (taker on the arc, runners attack the box, the delivery rises to the penalty spot, corners counted live), an attacker's touch is a goal kick, the sidelines give a throw-in. A press that oversteps it concedes a free kick with a three-man wall; fouls are counted on the scorebug and the full-time board. Late lunges draw yellow cards, a second yellow sends a player off and his team finishes with ten, and on the hour both sides bring fresh legs on as substitutes.
- **Cup setup: formations and weather** — pick Laneward's shape (4-5-1 / 4-3-3 / 4-4-2 / 3-5-2, F) on the setup boards before kickoff; toggle rain (T) and the wet ball skids slower while streaks and splashes cross the floodlights.
- Per-player stamina bars, three difficulty levels (Amateur / Pro / Legend), pause, restart — no downloads, no network.

## Controls

WASD / arrows move · Mouse aim · Click pass · E or right-click through pass · Hold mouse or K charged shot · Shift sprint/press · Q switch player · P pause · R restart · 1/2/3 difficulty · Enter kick off

## Run it

Static files only: serve `game/` with any static server, or run `node serve.ts` and open http://localhost:8080. `node main.ts` builds the make.fun dossier into `/output` (or `MAKEFUN_OUTPUT_DIR`).

## Source layout

One job per file: `config` constants, `state` match state, `input` keyboard/mouse, `players` movement+stamina, `passing` lanes/combos, `ball` physics/shooting/xG, `ai` press/shape/keeper, `rules` goals/clock, `setpieces` corner delivery/free-kick wall/goal kicks/throw-ins, `pitch-render` pitch/goals/floodlights, `render` kits/ball/lanes/officials/rain, `scoreboard` scorebug/xG/corners, `hud` controls/player card/radar, `ticker` commentary/headline/banner, `screens` menu/full-time/formation boards, `staging` deterministic screenshot moments, `effects` crowd/confetti/net ripple, `audio` layered procedural sound, `main` loop.
