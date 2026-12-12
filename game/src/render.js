// render.js — drawing the chart: parchment corridors the cartographer has
// inked, slate walls still in the dark, a lantern glow, the filling map in
// the side panel, and every landmark labelled with an icon AND a word so the
// screenshot reads at thumbnail size, never by colour alone.

import { LAYOUT, PALETTE, VIEW } from './config.js';
import { cellKey } from './maze.js';

const P = PALETTE;

export function cellGeometry(maze) {
  const box = LAYOUT.maze;
  const cell = Math.floor(Math.min(box.w / maze.cols, box.h / maze.rows));
  return {
    cell,
    ox: box.x + Math.floor((box.w - cell * maze.cols) / 2),
    oy: box.y + Math.floor((box.h - cell * maze.rows) / 2),
  };
}

export function mazeCellAt(state, px, py) {
  const g = cellGeometry(state.maze);
  const x = Math.floor((px - g.ox) / g.cell);
  const y = Math.floor((py - g.oy) / g.cell);
  return { x, y };
}

export function buttonAt(px, py) {
  return LAYOUT.buttons.find((b) => px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) || null;
}

export function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function label(ctx, text, x, y, size, colour, align = 'left', weight = '700') {
  ctx.font = weight + ' ' + size + 'px Georgia, "Times New Roman", serif';
  ctx.fillStyle = colour;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

function drawHud(ctx, state) {
  ctx.fillStyle = P.inkSoft;
  ctx.fillRect(0, 0, VIEW.width, LAYOUT.hud.h);
  ctx.fillStyle = P.gold;
  ctx.fillRect(0, LAYOUT.hud.h - 3, VIEW.width, 3);
  label(ctx, '🏮 LANTERN CARTOGRAPHER', 28, 30, 30, P.text);
  label(ctx, state.level.name + '  ·  light every lantern, then reach the EXIT gate', 30, 60, 16, P.textDim, 'left', '400');

  const lit = state.lanterns.filter((l) => l.lit).length;
  const stats = [
    ['⏱ TIME', formatTime(state.time)],
    ['👣 STEPS', String(state.steps)],
    ['🏮 LANTERNS', lit + ' / ' + state.lanterns.length],
    ['🗺 INKED', state.inkPercent + '%'],
    ['★ SCORE', String(state.score)],
  ];
  let x = 618;
  for (const [name, value] of stats) {
    label(ctx, name, x, 24, 13, P.textDim);
    label(ctx, value, x, 52, 25, P.gold);
    x += name.includes('LANTERNS') ? 138 : 118;
  }
}

function drawMazeCells(ctx, state, g) {
  const { maze } = state;
  ctx.fillStyle = '#0a1120';
  roundRect(ctx, LAYOUT.maze.x - 8, LAYOUT.maze.y - 8, LAYOUT.maze.w + 16, LAYOUT.maze.h + 16, 14);
  ctx.fill();
  ctx.strokeStyle = P.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();

  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      const px = g.ox + x * g.cell, py = g.oy + y * g.cell;
      const key = cellKey(x, y);
      const explored = state.explored.has(key);
      const seen = state.seen.has(key);
      if (maze.walls.has(key)) {
        ctx.fillStyle = explored || seen ? P.wall : P.wallDark;
        ctx.fillRect(px, py, g.cell, g.cell);
        if (explored || seen) {
          ctx.fillStyle = P.wallTop;
          ctx.fillRect(px, py, g.cell, Math.max(3, g.cell * 0.16));
          ctx.fillStyle = 'rgba(13,21,34,0.35)';
          if ((x + y) % 2 === 0) ctx.fillRect(px + g.cell * 0.5, py + g.cell * 0.45, 2, g.cell * 0.4);
        }
      } else {
        ctx.fillStyle = explored ? P.parchment : seen ? P.corridorSeen : P.corridorDark;
        ctx.fillRect(px, py, g.cell, g.cell);
        if (explored) {
          ctx.fillStyle = 'rgba(120,90,40,0.18)';
          ctx.fillRect(px, py + g.cell - 2, g.cell, 2);
        }
      }
    }
  }
  // The dotted ink trail of where the cartographer has actually walked.
  ctx.fillStyle = 'rgba(146,64,32,0.55)';
  for (const key of state.trail) {
    const [x, y] = key.split(',').map(Number);
    ctx.beginPath();
    ctx.arc(g.ox + (x + 0.5) * g.cell, g.oy + (y + 0.5) * g.cell, Math.max(2, g.cell * 0.09), 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawLantern(ctx, cx, cy, r, lit) {
  ctx.strokeStyle = '#3a2c14';
  ctx.lineWidth = Math.max(2, r * 0.22);
  ctx.beginPath(); ctx.moveTo(cx, cy + r); ctx.lineTo(cx, cy - r * 0.2); ctx.stroke();
  ctx.fillStyle = lit ? P.gold : '#6b7280';
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.lineTo(cx + r * 0.62, cy - r * 0.25);
  ctx.lineTo(cx, cy + r * 0.5);
  ctx.lineTo(cx - r * 0.62, cy - r * 0.25);
  ctx.closePath(); ctx.fill();
  if (lit) {
    ctx.fillStyle = P.flame;
    ctx.beginPath(); ctx.arc(cx, cy - r * 0.25, r * 0.3, 0, Math.PI * 2); ctx.fill();
  }
}

function drawExitGate(ctx, state, g) {
  const { exit } = state;
  const px = g.ox + exit.x * g.cell, py = g.oy + exit.y * g.cell;
  const open = state.gateOpen;
  ctx.fillStyle = open ? P.teal : '#7a4a3a';
  roundRect(ctx, px + 1, py - g.cell * 0.25, g.cell - 2, g.cell * 1.25, 6);
  ctx.fill();
  ctx.fillStyle = open ? '#063f36' : '#2a1a14';
  roundRect(ctx, px + g.cell * 0.22, py, g.cell * 0.56, g.cell, 8);
  ctx.fill();
  label(ctx, open ? 'EXIT ➜' : '🔒 EXIT', px + g.cell / 2, py - g.cell * 0.48, Math.max(13, g.cell * 0.52), open ? P.teal : P.red, 'center');
  if (open) {
    ctx.strokeStyle = P.teal;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(px + g.cell / 2, py + g.cell / 2, g.cell * (0.75 + 0.12 * Math.sin(state.clock * 5)), 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawLandmarks(ctx, state, g) {
  for (const flask of state.oils) {
    if (flask.taken) continue;
    const cx = g.ox + (flask.x + 0.5) * g.cell, cy = g.oy + (flask.y + 0.5) * g.cell;
    if (!state.seen.has(cellKey(flask.x, flask.y)) && !state.explored.has(cellKey(flask.x, flask.y))) continue;
    ctx.fillStyle = '#b3541e';
    roundRect(ctx, cx - g.cell * 0.2, cy - g.cell * 0.28, g.cell * 0.4, g.cell * 0.56, 5);
    ctx.fill();
    label(ctx, 'OIL', cx, cy + g.cell * 0.52, Math.max(10, g.cell * 0.36), '#ffb37a', 'center');
  }
  for (const lantern of state.lanterns) {
    const cx = g.ox + (lantern.x + 0.5) * g.cell, cy = g.oy + (lantern.y + 0.5) * g.cell;
    const known = state.seen.has(cellKey(lantern.x, lantern.y)) || state.explored.has(cellKey(lantern.x, lantern.y));
    if (lantern.lit) {
      const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, g.cell * 2.1);
      glow.addColorStop(0, 'rgba(255,201,77,0.5)');
      glow.addColorStop(1, 'rgba(255,201,77,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(cx - g.cell * 2.1, cy - g.cell * 2.1, g.cell * 4.2, g.cell * 4.2);
    }
    drawLantern(ctx, cx, cy, g.cell * 0.42, lantern.lit);
    if (known || lantern.lit) {
      label(ctx, lantern.lit ? 'LIT ✓' : 'LANTERN', cx, cy + g.cell * 0.68, Math.max(10, g.cell * 0.36), lantern.lit ? P.gold : P.text, 'center');
    }
  }
  ctx.strokeStyle = P.chalk;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (const key of state.chalks) {
    const [x, y] = key.split(',').map(Number);
    const cx = g.ox + (x + 0.5) * g.cell, cy = g.oy + (y + 0.5) * g.cell, r = g.cell * 0.26;
    ctx.beginPath();
    ctx.moveTo(cx - r, cy - r); ctx.lineTo(cx + r, cy + r);
    ctx.moveTo(cx + r, cy - r); ctx.lineTo(cx - r, cy + r);
    ctx.stroke();
  }
}

function drawCartographer(ctx, state, g) {
  const cx = g.ox + (state.player.px + 0.5) * g.cell;
  const cy = g.oy + (state.player.py + 0.5) * g.cell;
  const glowR = g.cell * (1.6 + 2.6 * (state.oil / 100));
  const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, glowR);
  glow.addColorStop(0, 'rgba(255,214,110,0.55)');
  glow.addColorStop(0.55, 'rgba(255,170,60,0.18)');
  glow.addColorStop(1, 'rgba(255,170,60,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - glowR, cy - glowR, glowR * 2, glowR * 2);

  if (state.pulse) {
    ctx.strokeStyle = 'rgba(46,230,200,' + Math.max(0, 0.85 - state.pulse.age) + ')';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, g.cell * (1 + state.pulse.age * 7), 0, Math.PI * 2);
    ctx.stroke();
  }

  const r = g.cell * 0.36;
  ctx.fillStyle = '#7a2e2e';
  ctx.beginPath(); ctx.arc(cx, cy + r * 0.25, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f0c8a0';
  ctx.beginPath(); ctx.arc(cx, cy - r * 0.35, r * 0.62, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4a2c14';
  ctx.beginPath(); ctx.arc(cx, cy - r * 0.62, r * 0.66, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillRect(cx - r * 0.85, cy - r * 0.66, r * 1.7, r * 0.22);
  const face = state.player.face;
  drawLantern(ctx, cx + face.x * r * 1.15, cy + face.y * r * 0.6 + r * 0.3, r * 0.55, true);
  ctx.fillStyle = 'rgba(13,21,34,0.85)'; roundRect(ctx, cx - 22, cy - r * 1.55 - 11, 44, 22, 8); ctx.fill();
  label(ctx, 'YOU', cx, cy - r * 1.55, Math.max(11, g.cell * 0.4), P.text, 'center');
  // Compass needle toward the nearest unlit lantern, or the gate once open.
  const target = state.gateOpen ? state.exit : state.lanterns.find((l) => !l.lit);
  if (target) {
    const angle = Math.atan2(target.y - state.player.y, target.x - state.player.x);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.fillStyle = state.gateOpen ? P.teal : P.gold;
    ctx.beginPath();
    ctx.moveTo(g.cell * 0.85, 0); ctx.lineTo(g.cell * 0.55, -6); ctx.lineTo(g.cell * 0.55, 6);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

function drawPanel(ctx, state) {
  const box = LAYOUT.panel;
  ctx.fillStyle = P.panel;
  roundRect(ctx, box.x, box.y, box.w, box.h, 14);
  ctx.fill();
  ctx.strokeStyle = P.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();

  label(ctx, '🗺 CARTOGRAPHER’S MAP', box.x + 18, box.y + 28, 19, P.text);
  label(ctx, 'fills in as you walk · ' + state.inkPercent + '% inked', box.x + 18, box.y + 54, 14, P.textDim, 'left', '400');

  const { maze } = state;
  const mapBox = { x: box.x + 18, y: box.y + 72, w: box.w - 36, h: 252 };
  const cell = Math.min(mapBox.w / maze.cols, mapBox.h / maze.rows);
  const ox = mapBox.x + (mapBox.w - cell * maze.cols) / 2;
  const oy = mapBox.y + (mapBox.h - cell * maze.rows) / 2;
  ctx.fillStyle = '#0a1120';
  ctx.fillRect(mapBox.x - 4, mapBox.y - 4, mapBox.w + 8, mapBox.h + 8);
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      const key = cellKey(x, y);
      if (!state.explored.has(key) && !state.seen.has(key)) continue;
      ctx.fillStyle = maze.walls.has(key) ? '#33507e' : state.explored.has(key) ? P.parchment : P.parchmentDim;
      ctx.fillRect(ox + x * cell, oy + y * cell, Math.ceil(cell), Math.ceil(cell));
    }
  }
  const dot = (c, colour, r) => {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(ox + (c.x + 0.5) * cell, oy + (c.y + 0.5) * cell, r, 0, Math.PI * 2);
    ctx.fill();
  };
  for (const l of state.lanterns) dot(l, l.lit ? P.gold : '#9aa7bd', 4.5);
  dot(state.exit, state.gateOpen ? P.teal : P.red, 5.5);
  dot(state.player, '#ffffff', 4);
  ctx.strokeStyle = P.red;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(ox + (state.player.x + 0.5) * cell, oy + (state.player.y + 0.5) * cell, 7, 0, Math.PI * 2);
  ctx.stroke();
  label(ctx, '○ YOU   ◆ lantern   ● EXIT gate', box.x + box.w / 2, mapBox.y + mapBox.h + 20, 14, P.textDim, 'center', '400');

  const lit = state.lanterns.filter((l) => l.lit).length;
  label(ctx, 'OBJECTIVE', box.x + 18, box.y + 392, 15, P.gold);
  label(ctx, (lit === state.lanterns.length ? '✓ ' : '🏮 ') + 'Light lanterns  ' + lit + ' / ' + state.lanterns.length, box.x + 18, box.y + 420, 17, P.text);
  label(ctx, (state.gateOpen ? '➜ Gate OPEN — run for EXIT' : '🔒 Gate locked until all lit'), box.x + 18, box.y + 448, 17, state.gateOpen ? P.teal : P.text);

  label(ctx, '🛢 LANTERN OIL', box.x + 18, box.y + 486, 15, state.oil < 25 ? P.red : P.gold);
  ctx.fillStyle = '#0a1120';
  roundRect(ctx, box.x + 18, box.y + 500, box.w - 36, 18, 9);
  ctx.fill();
  ctx.fillStyle = state.oil < 25 ? P.red : P.flame;
  if (state.oil > 0) {
    roundRect(ctx, box.x + 18, box.y + 500, (box.w - 36) * (state.oil / 100), 18, 9);
    ctx.fill();
  }
  label(ctx, Math.round(state.oil) + '%', box.x + box.w - 18, box.y + 486, 15, P.text, 'right');
  label(ctx, '✕ chalk marks left: ' + (14 - state.chalks.size) + '   ·   wrong turns burn oil', box.x + 18, box.y + 524, 14, P.textDim, 'left', '400');

  for (const button of LAYOUT.buttons) {
    ctx.fillStyle = button.id === 'sound' && !state.soundOn ? '#3a4358' : '#1d3357';
    roundRect(ctx, button.x, button.y, button.w, button.h, 10);
    ctx.fill();
    ctx.strokeStyle = P.panelEdge;
    ctx.stroke();
    label(ctx, button.label, button.x + button.w / 2, button.y + button.h / 2 + 1, 15, P.text, 'center');
  }
}

function drawFooter(ctx, state) {
  ctx.fillStyle = P.inkSoft;
  ctx.fillRect(0, LAYOUT.footer.y, VIEW.width, LAYOUT.footer.h);
  ctx.fillStyle = P.gold;
  ctx.fillRect(0, LAYOUT.footer.y, VIEW.width, 3);
  label(ctx, state.message, 28, LAYOUT.footer.y + 28, 20, P.text);
  label(ctx, '⌨ WASD / arrows walk · SHIFT sprint · SPACE pulse · C chalk · click corridor = walk there · right-click = chalk · R restart · P pause',
    28, LAYOUT.footer.y + 62, 16, P.textDim, 'left', '400');
}

function drawOverlay(ctx, state) {
  if (state.mode === 'play') return;
  ctx.fillStyle = 'rgba(8,13,24,0.72)';
  ctx.fillRect(0, LAYOUT.hud.h, VIEW.width, VIEW.height - LAYOUT.hud.h);
  const cx = VIEW.width / 2;
  if (state.mode === 'title') {
    label(ctx, '🏮 LANTERN CARTOGRAPHER', cx, 210, 58, P.gold, 'center');
    label(ctx, 'A maze you draw by walking it. Your lantern inks the map —', cx, 272, 24, P.text, 'center', '400');
    label(ctx, 'light every lantern to unlock the EXIT gate before the oil dies.', cx, 306, 24, P.text, 'center', '400');
    const rows = [
      '⌨  WASD / arrow keys — walk        🖱  click a corridor — walk there',
      '🏮  stand on a lantern to light it   🔒  the gate opens when all are lit',
      '✦  SPACE pulse reveals nearby halls  ✕  C / right-click chalks a dead end',
      '🛢  oil flasks refill your light       ⏱  every run is timed and counted',
    ];
    rows.forEach((row, i) => label(ctx, row, cx, 368 + i * 40, 21, P.text, 'center', '400'));
    ctx.fillStyle = P.gold;
    roundRect(ctx, cx - 170, 548, 340, 64, 14);
    ctx.fill();
    label(ctx, '▶  START CHARTING', cx, 581, 27, '#231603', 'center');
    label(ctx, '5 depths · bigger mazes, more lanterns, thinner oil', cx, 652, 17, P.textDim, 'center', '400');
  } else if (state.mode === 'pause') {
    label(ctx, '❚❚ PAUSED', cx, 360, 52, P.gold, 'center');
    label(ctx, 'The ink dries. Press P or click PAUSE to walk on.', cx, 420, 22, P.text, 'center', '400');
  } else if (state.mode === 'leveldone' || state.mode === 'win') {
    const won = state.mode === 'win';
    label(ctx, won ? '🌅 DAWN — EVERY CHART COMPLETE' : '✓ CHART COMPLETE', cx, 240, won ? 44 : 52, P.gold, 'center');
    label(ctx, state.level.name + '  ·  map ' + state.inkPercent + '% inked', cx, 300, 23, P.text, 'center', '400');
    const lines = [
      '⏱ time ' + formatTime(state.time) + '      👣 steps ' + state.steps + '      🏮 lanterns ' + state.lanterns.length + ' / ' + state.lanterns.length,
      '🛢 oil left ' + Math.round(state.oil) + '%      ★ score ' + state.score,
    ];
    lines.forEach((line, i) => label(ctx, line, cx, 362 + i * 44, 25, P.text, 'center'));
    ctx.fillStyle = P.gold;
    roundRect(ctx, cx - 190, 478, 380, 64, 14);
    ctx.fill();
    label(ctx, won ? '↻  CHART IT AGAIN (ENTER)' : '▶  NEXT DEPTH (ENTER)', cx, 511, 25, '#231603', 'center');
  }
}

export function drawGame(ctx, state) {
  ctx.fillStyle = P.ink;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawHud(ctx, state);
  const g = cellGeometry(state.maze);
  drawMazeCells(ctx, state, g);
  drawExitGate(ctx, state, g);
  drawLandmarks(ctx, state, g);
  drawCartographer(ctx, state, g);
  drawPanel(ctx, state);
  drawFooter(ctx, state);
  drawOverlay(ctx, state);
}
