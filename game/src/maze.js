// maze.js — carving the chart: a recursive-backtracker maze with a few walls
// knocked through for loops, plus breadth-first routes the game and the
// mouse-walk both trust.

import { makeRng, shuffleWith } from './random.js';

export const cellKey = (x, y) => x + ',' + y;

export function generateMaze(level) {
  const { cols, rows } = level;
  const rng = makeRng(level.seed);
  const walls = new Set();
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) walls.add(cellKey(x, y));

  const start = { x: 1, y: 1 };
  const stack = [start];
  walls.delete(cellKey(start.x, start.y));
  while (stack.length) {
    const here = stack[stack.length - 1];
    const neighbours = shuffleWith(rng, [
      { x: here.x + 2, y: here.y }, { x: here.x - 2, y: here.y },
      { x: here.x, y: here.y + 2 }, { x: here.x, y: here.y - 2 },
    ]).filter((c) => c.x > 0 && c.y > 0 && c.x < cols - 1 && c.y < rows - 1 && walls.has(cellKey(c.x, c.y)));
    if (!neighbours.length) { stack.pop(); continue; }
    const next = neighbours[0];
    walls.delete(cellKey((here.x + next.x) / 2, (here.y + next.y) / 2));
    walls.delete(cellKey(next.x, next.y));
    stack.push(next);
  }

  // Knock through a few interior walls: loops reward a second route when the
  // oil runs low, and a dead end stops being a death sentence.
  let knocked = 0;
  for (let tries = 0; tries < 400 && knocked < level.loops; tries++) {
    const x = 1 + Math.floor(rng() * (cols - 2));
    const y = 1 + Math.floor(rng() * (rows - 2));
    if (!walls.has(cellKey(x, y))) continue;
    const horizontal = !walls.has(cellKey(x - 1, y)) && !walls.has(cellKey(x + 1, y));
    const vertical = !walls.has(cellKey(x, y - 1)) && !walls.has(cellKey(x, y + 1));
    if (horizontal !== vertical) { walls.delete(cellKey(x, y)); knocked++; }
  }

  const open = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) if (!walls.has(cellKey(x, y))) open.push({ x, y });
  }
  return { cols, rows, walls, open, start };
}

export function isOpen(maze, x, y) {
  return x >= 0 && y >= 0 && x < maze.cols && y < maze.rows && !maze.walls.has(cellKey(x, y));
}

export function bfsDistances(maze, from) {
  const dist = new Map([[cellKey(from.x, from.y), 0]]);
  const queue = [from];
  for (let head = 0; head < queue.length; head++) {
    const here = queue[head];
    const d = dist.get(cellKey(here.x, here.y));
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = here.x + dx, ny = here.y + dy;
      if (isOpen(maze, nx, ny) && !dist.has(cellKey(nx, ny))) {
        dist.set(cellKey(nx, ny), d + 1);
        queue.push({ x: nx, y: ny });
      }
    }
  }
  return dist;
}

export function bfsPath(maze, from, to) {
  if (!isOpen(maze, to.x, to.y)) return null;
  const cameFrom = new Map([[cellKey(from.x, from.y), null]]);
  const queue = [from];
  for (let head = 0; head < queue.length; head++) {
    const here = queue[head];
    if (here.x === to.x && here.y === to.y) break;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = here.x + dx, ny = here.y + dy;
      if (isOpen(maze, nx, ny) && !cameFrom.has(cellKey(nx, ny))) {
        cameFrom.set(cellKey(nx, ny), here);
        queue.push({ x: nx, y: ny });
      }
    }
  }
  if (!cameFrom.has(cellKey(to.x, to.y))) return null;
  const path = [];
  let cursor = { x: to.x, y: to.y };
  while (cursor && !(cursor.x === from.x && cursor.y === from.y)) {
    path.push(cursor);
    cursor = cameFrom.get(cellKey(cursor.x, cursor.y));
  }
  return path.reverse();
}

// Spread landmarks far from the start and from each other, so lighting every
// lantern means charting most of the maze instead of strolling one corridor.
export function placeLandmarks(maze, count, avoid, minGap) {
  const dist = bfsDistances(maze, maze.start);
  const candidates = maze.open
    .filter((c) => !avoid.some((a) => a.x === c.x && a.y === c.y))
    .sort((a, b) => (dist.get(cellKey(b.x, b.y)) || 0) - (dist.get(cellKey(a.x, a.y)) || 0));
  const placed = [];
  for (const cell of candidates) {
    if (placed.length >= count) break;
    if (placed.every((p) => Math.abs(p.x - cell.x) + Math.abs(p.y - cell.y) >= minGap)) placed.push(cell);
  }
  for (const cell of candidates) {
    if (placed.length >= count) break;
    if (!placed.some((p) => p.x === cell.x && p.y === cell.y)) placed.push(cell);
  }
  return placed;
}

export function farthestCell(maze) {
  const dist = bfsDistances(maze, maze.start);
  let best = maze.start, bestD = -1;
  for (const cell of maze.open) {
    const d = dist.get(cellKey(cell.x, cell.y)) || 0;
    if (d > bestD) { bestD = d; best = cell; }
  }
  return best;
}
