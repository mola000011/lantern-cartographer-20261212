// main.js — the Lantern Cartographer's run: five depths of maze, a lantern
// that burns oil and inks the map as it moves, lanterns to light before the
// EXIT gate unlocks, and a clock and step counter that never look away.

import { LEVELS, RULES, VIEW } from './config.js';
import { bfsPath, cellKey, farthestCell, generateMaze, isOpen, placeLandmarks } from './maze.js';
import { SoundKit } from './audio.js';
import { drawGame } from './render.js';
import { bindInput, heldDirection } from './input.js';
import { applyShotScene } from './shots.js';

class LanternCartographer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sound = new SoundKit();
    this.sprinting = false;
    this.queuedDirection = null;
    this.walkQueue = [];
    this.stepCooldown = 0;
    this.lastFrame = performance.now();
    this.totalScore = 0;
    this.startLevel(0);
    this.state.mode = 'title';
  }

  startLevel(index) {
    const level = LEVELS[index];
    const maze = generateMaze(level);
    const exit = farthestCell(maze);
    const lanternCells = placeLandmarks(maze, level.lanterns, [maze.start, exit], 9);
    const oilCells = placeLandmarks(maze, level.oils, [maze.start, exit, ...lanternCells], 7);
    this.state = {
      level, levelIdx: index, maze, exit,
      lanterns: lanternCells.map((c) => ({ ...c, lit: false })),
      oils: oilCells.map((c) => ({ ...c, taken: false })),
      player: { x: maze.start.x, y: maze.start.y, px: maze.start.x, py: maze.start.y, face: { x: 1, y: 0 } },
      explored: new Set(), seen: new Set(), trail: new Set(), chalks: new Set(),
      time: 0, steps: 0, oil: RULES.startOil, score: this.totalScore,
      mode: 'play', gateOpen: false, pulse: null, clock: 0, inkPercent: 0,
      soundOn: !this.sound.muted,
      message: '🏮 ' + level.name + ' — light ' + level.lanterns + ' lanterns to unlock the EXIT gate.',
    };
    this.walkQueue = [];
    this.placePlayer(maze.start.x, maze.start.y, false);
    this.refreshInk();
    this.announce(this.state.message);
  }

  announce(text) {
    const status = document.getElementById('status');
    if (status) status.textContent = text;
  }

  snapPlayerToCell() {
    this.state.player.px = this.state.player.x;
    this.state.player.py = this.state.player.y;
  }

  revealAround(cx, cy, radius, ink) {
    const { maze } = this.state;
    for (let y = Math.floor(cy - radius); y <= cy + radius; y++) {
      for (let x = Math.floor(cx - radius); x <= cx + radius; x++) {
        if (x < 0 || y < 0 || x >= maze.cols || y >= maze.rows) continue;
        if (Math.hypot(x - cx, y - cy) > radius) continue;
        this.state.seen.add(cellKey(x, y));
        if (ink && Math.hypot(x - cx, y - cy) <= radius * 0.66) this.state.explored.add(cellKey(x, y));
      }
    }
  }

  refreshInk() {
    const openTotal = this.state.maze.open.length;
    let inked = 0;
    for (const cell of this.state.maze.open) {
      if (this.state.explored.has(cellKey(cell.x, cell.y))) inked++;
    }
    this.state.inkPercent = Math.round((inked / openTotal) * 100);
  }

  placePlayer(x, y, countStep) {
    const s = this.state;
    if (countStep && (x !== s.player.x || y !== s.player.y)) {
      s.player.face = { x: Math.sign(x - s.player.x) || s.player.face.x, y: Math.sign(y - s.player.y) };
      s.steps++;
    }
    s.player.x = x;
    s.player.y = y;
    s.trail.add(cellKey(x, y));
    const radius = 1.4 + (RULES.sightRadius - 1.4) * (s.oil / 100);
    this.revealAround(x, y, radius, true);
    this.refreshInk();
  }

  lightLanternAt(cell) {
    const lantern = this.state.lanterns.find((l) => l.x === cell.x && l.y === cell.y);
    if (lantern && !lantern.lit) {
      lantern.lit = true;
      this.state.score += 400;
      const lit = this.state.lanterns.filter((l) => l.lit).length;
      if (lit === this.state.lanterns.length) {
        this.state.gateOpen = true;
        this.state.message = '🔓 Every lantern lit — the EXIT gate is OPEN. Run for it!';
        this.sound.gateOpen();
      } else {
        this.state.message = '🏮 Lantern lit! ' + lit + ' / ' + this.state.lanterns.length + ' — follow the compass needle.';
        this.sound.lantern();
      }
      this.announce(this.state.message);
    }
  }

  tryStep(dx, dy) {
    const s = this.state;
    const nx = s.player.x + dx, ny = s.player.y + dy;
    s.player.face = { x: dx, y: dy };
    if (!isOpen(s.maze, nx, ny)) {
      this.sound.bump();
      s.message = '🧱 Solid wall. The chalk ✕ is your friend — mark dead ends with C.';
      return false;
    }
    const revisiting = s.trail.has(cellKey(nx, ny));
    this.placePlayer(nx, ny, true);
    this.sound.step();
    if (revisiting) s.oil = Math.max(0, s.oil - 0.35);
    const flask = s.oils.find((o) => !o.taken && o.x === nx && o.y === ny);
    if (flask) {
      flask.taken = true;
      s.oil = Math.min(100, s.oil + RULES.oilFlaskRefill);
      s.score += 120;
      s.message = '🛢 Oil flask! Lantern refilled to ' + Math.round(s.oil) + '%.';
      this.sound.oil();
    }
    this.lightLanternAt({ x: nx, y: ny });
    if (nx === s.exit.x && ny === s.exit.y) {
      if (s.gateOpen) this.finishLevel();
      else {
        const left = s.lanterns.filter((l) => !l.lit).length;
        s.message = '🔒 The EXIT gate is locked — ' + left + ' lantern' + (left === 1 ? '' : 's') + ' still dark.';
        this.sound.bump();
      }
    }
    return true;
  }

  finishLevel() {
    const s = this.state;
    const bonus = Math.round(s.oil) * 5 + Math.max(0, 900 - Math.floor(s.time) * 2) + s.inkPercent * 4;
    s.score += bonus;
    this.totalScore = s.score;
    s.mode = s.levelIdx === LEVELS.length - 1 ? 'win' : 'leveldone';
    s.message = '✓ ' + s.level.name + ' charted — bonus +' + bonus + ' (oil, speed, ink).';
    this.sound.win();
    this.announce(s.message);
  }

  walkTo(cell) {
    const s = this.state;
    if (s.mode !== 'play' || !isOpen(s.maze, cell.x, cell.y)) return;
    const path = bfsPath(s.maze, s.player, cell);
    if (path && path.length) {
      this.walkQueue = path;
      s.message = '🧭 Walking the charted route — any arrow key takes back control.';
    }
  }

  toggleChalk(x, y) {
    const s = this.state;
    if (s.mode !== 'play' || !isOpen(s.maze, x, y)) return;
    const key = cellKey(x, y);
    if (s.chalks.has(key)) s.chalks.delete(key);
    else if (s.chalks.size < RULES.chalkLimit) {
      s.chalks.add(key);
      s.message = '✕ Chalked. ' + (RULES.chalkLimit - s.chalks.size) + ' marks left.';
      this.sound.chalk();
    } else s.message = '✕ Out of chalk — right-click a mark to rub it out.';
  }

  firePulse() {
    const s = this.state;
    if (s.mode !== 'play') return;
    if (s.oil < RULES.pulseOilCost) {
      s.message = '🛢 Too little oil to pulse — find a flask.';
      this.sound.bump();
      return;
    }
    s.oil -= RULES.pulseOilCost;
    s.pulse = { age: 0 };
    this.revealAround(s.player.x, s.player.y, RULES.pulseRadius, true);
    this.refreshInk();
    s.message = '✦ Pulse! Nearby halls ink themselves onto the map.';
    this.sound.pulse();
  }

  togglePause() {
    const s = this.state;
    if (s.mode === 'play') s.mode = 'pause';
    else if (s.mode === 'pause') s.mode = 'play';
  }

  toggleSound() {
    this.sound.muted = !this.sound.muted;
    this.state.soundOn = !this.sound.muted;
    this.state.message = this.sound.muted ? '♪ Sound off.' : '♪ Sound on.';
  }

  restartLevel() {
    this.totalScore = this.state.score - (this.state.mode === 'leveldone' || this.state.mode === 'win' ? 0 : 0);
    const index = this.state.levelIdx;
    this.startLevel(index);
  }

  confirmOverlay() {
    const s = this.state;
    this.sound.wake();
    if (s.mode === 'title') {
      s.mode = 'play';
      s.message = '🏮 Walk with WASD or arrows. Stand on a lantern to light it.';
    } else if (s.mode === 'leveldone') {
      this.startLevel(s.levelIdx + 1);
    } else if (s.mode === 'win') {
      this.totalScore = 0;
      this.startLevel(0);
    } else if (s.mode === 'pause') {
      s.mode = 'play';
    }
  }

  update(dt) {
    const s = this.state;
    s.clock += dt;
    if (s.pulse) {
      s.pulse.age += dt;
      if (s.pulse.age > 0.9) s.pulse = null;
    }
    // Smooth glide toward the logical cell, so movement answers at once.
    const glide = Math.min(1, dt * 14);
    s.player.px += (s.player.x - s.player.px) * glide;
    s.player.py += (s.player.y - s.player.py) * glide;
    if (s.mode !== 'play') return;

    s.time += dt;
    s.oil = Math.max(0, s.oil - dt * (this.sprinting ? RULES.sprintDrainPerSecond : RULES.oilDrainPerSecond));
    if (s.oil <= 0 && Math.floor(s.time) % 6 === 0) {
      s.message = '🕯 The lantern is dry — you can still walk, but the map barely inks. Find oil!';
    }

    this.stepCooldown -= dt * 1000;
    const direction = heldDirection(this) || this.queuedDirection;
    if (direction && this.stepCooldown <= 0) {
      this.walkQueue = [];
      this.tryStep(direction.x, direction.y);
      this.queuedDirection = null;
      this.stepCooldown = this.sprinting ? RULES.sprintStepMs : RULES.stepMs;
    } else if (this.walkQueue.length && this.stepCooldown <= 0) {
      const next = this.walkQueue.shift();
      this.tryStep(next.x - s.player.x, next.y - s.player.y);
      this.stepCooldown = RULES.stepMs;
    }
  }

  frame(now) {
    const dt = Math.min(0.05, (now - this.lastFrame) / 1000);
    this.lastFrame = now;
    this.update(dt);
    drawGame(this.ctx, this.state);
    requestAnimationFrame((t) => this.frame(t));
  }
}

function fitCanvas(canvas) {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  canvas.style.width = Math.floor(VIEW.width * scale) + 'px';
  canvas.style.height = Math.floor(VIEW.height * scale) + 'px';
  canvas.style.left = Math.floor((window.innerWidth - VIEW.width * scale) / 2) + 'px';
  canvas.style.top = Math.floor((window.innerHeight - VIEW.height * scale) / 2) + 'px';
  canvas.style.position = 'fixed';
}

const canvas = document.getElementById('game');
fitCanvas(canvas);
window.addEventListener('resize', () => fitCanvas(canvas));
const game = new LanternCartographer(canvas);
bindInput(game, canvas);
const shot = new URLSearchParams(window.location.search).get('shot');
if (shot) applyShotScene(game, shot);
drawGame(game.ctx, game.state);
requestAnimationFrame((t) => game.frame(t));
