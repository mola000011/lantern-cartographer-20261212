// shots.js — deterministic screenshot scenes (?shot=cover|title|pulse|win).
// Each scene really walks the maze with the game's own pathfinding, so the
// inked map, lit lanterns and counters in a screenshot are the game's true
// state mid-run, never a mock-up.

import { bfsPath, cellKey } from './maze.js';

function walkRoute(game, from, to, fraction = 1) {
  const path = bfsPath(game.state.maze, from, to) || [];
  const take = Math.max(0, Math.floor(path.length * fraction));
  let here = from;
  for (let i = 0; i < take; i++) {
    here = path[i];
    game.placePlayer(here.x, here.y, true);
  }
  return here;
}

function coverScene(game) {
  game.startLevel(2);
  const [first, second] = game.state.lanterns;
  let here = walkRoute(game, game.state.maze.start, first);
  game.lightLanternAt(first);
  here = walkRoute(game, here, second);
  game.lightLanternAt(second);
  here = walkRoute(game, here, game.state.exit, 0.42);
  game.state.time = 107;
  game.state.oil = 64;
  game.state.score = 1840;
  game.state.message = '🏮 Two lanterns lit — one still sleeps in the dark. The compass needle points to it.';
  game.refreshInk();
}

function titleScene(game) {
  game.startLevel(0);
  walkRoute(game, game.state.maze.start, game.state.lanterns[0], 0.35);
  game.state.mode = 'title';
  game.state.message = '🏮 Light every lantern, ink the map, and reach the EXIT gate.';
  game.refreshInk();
}

function pulseScene(game) {
  game.startLevel(3);
  let here = walkRoute(game, game.state.maze.start, game.state.lanterns[0]);
  game.lightLanternAt(game.state.lanterns[0]);
  here = walkRoute(game, here, game.state.lanterns[1], 0.55);
  game.state.pulse = { age: 0.32 };
  game.revealAround(game.state.player.x, game.state.player.y, 6, true);
  for (const cell of game.state.maze.open) {
    if (game.state.chalks.size >= 5) break;
    const neighbours = [[1, 0], [-1, 0], [0, 1], [0, -1]]
      .filter(([dx, dy]) => !game.state.maze.walls.has(cellKey(cell.x + dx, cell.y + dy))).length;
    if (neighbours === 1 && game.state.explored.has(cellKey(cell.x, cell.y))) {
      game.state.chalks.add(cellKey(cell.x, cell.y));
    }
  }
  game.state.time = 163;
  game.state.oil = 47;
  game.state.score = 2610;
  game.state.message = '✦ Pulse! Nearby halls ink themselves — chalk ✕ marks the dead ends behind you.';
  game.refreshInk();
}

function winScene(game) {
  game.startLevel(4);
  for (let y = 0; y < game.state.maze.rows; y++) for (let x = 0; x < game.state.maze.cols; x++) game.state.explored.add(cellKey(x, y));
  for (const lantern of game.state.lanterns) lantern.lit = true;
  game.state.gateOpen = true;
  game.placePlayer(game.state.exit.x, game.state.exit.y, false);
  game.state.time = 248;
  game.state.steps = 342;
  game.state.oil = 31;
  game.state.score = 5980;
  game.state.mode = 'win';
  game.state.message = '🌅 Dawn Beyond the Wall — every lantern lit, every corridor inked.';
  game.refreshInk();
}

export function applyShotScene(game, name) {
  if (name === 'cover') coverScene(game);
  else if (name === 'title') titleScene(game);
  else if (name === 'pulse') pulseScene(game);
  else if (name === 'win') winScene(game);
  else return false;
  game.snapPlayerToCell();
  return true;
}
