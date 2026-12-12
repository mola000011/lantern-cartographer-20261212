# Lantern Cartographer

[![make.fun bounty](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/mola000011/lantern-cartographer-20261212/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/mola000011/lantern-cartographer-20261212/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)

Bounty: [Make the best maze game](https://make.fun/bounty/best-maze-game-20261212-1200)

A maze you draw by walking it. Your lantern inks parchment corridors onto the
cartographer's map as you move; light every lantern in the depth to unlock the
EXIT gate, and mind the oil — wrong turns and sprinting burn it, flasks refill
it, and a dry lantern barely inks at all.

## Play

Open `game/index.html` in a desktop browser (or `node serve.ts`, then
http://localhost:8080). No network, no build step, no libraries.

- **WASD / arrow keys** walk, **Shift** sprints (burns oil faster)
- **Click a corridor** to walk there along the charted route
- **Space** fires a pulse that inks nearby halls (costs oil)
- **C / right-click** chalks a ✕ on a dead end (14 marks)
- **R** restarts the depth, **P** pauses, **M** mutes

Five depths — Inkwell Gate, The Sunken Atlas, Mothlight Vault, The
Cartographer's Debt, Dawn Beyond the Wall — each a bigger seeded maze with
more lanterns, more loops, and the same unforgiving clock: every run is timed
and step-counted, and the score rewards oil left, speed, and map inked.

## Structure

- `game/src/config.js` — layout, the five depths, palette, rules
- `game/src/maze.js` — seeded maze carving, BFS routes, landmark placement
- `game/src/render.js` — parchment-and-slate canvas rendering, map panel, HUD
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — WebAudio chimes, no audio files
- `game/src/shots.js` — deterministic screenshot scenes that really walk the maze
- `game/src/main.js` — the run itself: oil, lanterns, gate, score
- `main.ts` + `vendor/makefun-game.ts` — hand `game/` and `screenshots/` in with a dossier

MIT licensed. Original idea, art, sounds and names.
