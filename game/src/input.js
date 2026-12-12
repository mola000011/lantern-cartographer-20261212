// input.js — keyboard and mouse, both first-class: WASD/arrows walk, Shift
// sprints, Space pulses, C chalks; clicking a corridor walks there along the
// shortest known route and right-clicking chalks the cell instead.

import { VIEW } from './config.js';
import { buttonAt, mazeCellAt } from './render.js';

const DIRECTIONS = {
  ArrowUp: { x: 0, y: -1 }, KeyW: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 }, KeyS: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 }, KeyA: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 }, KeyD: { x: 1, y: 0 },
};

export function bindInput(game, canvas) {
  const held = new Set();
  game.heldDirections = held;

  window.addEventListener('keydown', (event) => {
    if (DIRECTIONS[event.code]) {
      held.add(event.code);
      game.queuedDirection = DIRECTIONS[event.code];
      event.preventDefault();
    } else if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') {
      game.sprinting = true;
    } else if (event.code === 'Space') {
      game.firePulse();
      event.preventDefault();
    } else if (event.code === 'KeyC') {
      game.toggleChalk(game.state.player.x, game.state.player.y);
    } else if (event.code === 'KeyP' || event.code === 'Escape') {
      game.togglePause();
    } else if (event.code === 'KeyR') {
      game.restartLevel();
    } else if (event.code === 'Enter') {
      game.confirmOverlay();
    } else if (event.code === 'KeyM') {
      game.toggleSound();
    }
  });
  window.addEventListener('keyup', (event) => {
    held.delete(event.code);
    if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') game.sprinting = false;
  });

  const toView = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (VIEW.width / rect.width),
      y: (event.clientY - rect.top) * (VIEW.height / rect.height),
    };
  };

  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  canvas.addEventListener('pointerdown', (event) => {
    game.sound.wake();
    const point = toView(event);
    const button = buttonAt(point.x, point.y);
    if (button) {
      if (button.id === 'pulse') game.firePulse();
      if (button.id === 'pause') game.togglePause();
      if (button.id === 'sound') game.toggleSound();
      return;
    }
    if (game.state.mode !== 'play') { game.confirmOverlay(); return; }
    const cell = mazeCellAt(game.state, point.x, point.y);
    if (event.button === 2) game.toggleChalk(cell.x, cell.y);
    else game.walkTo(cell);
  });
}

export function heldDirection(game) {
  for (const code of game.heldDirections) {
    if (DIRECTIONS[code]) return DIRECTIONS[code];
  }
  return null;
}
