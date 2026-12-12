// config.js — every constant the Lantern Cartographer shares: canvas layout,
// the five charted depths, and the ink-and-parchment palette.

export const VIEW = { width: 1280, height: 800 };

export const LAYOUT = {
  hud: { x: 0, y: 0, w: 1280, h: 76 },
  maze: { x: 28, y: 96, w: 872, h: 600 },
  panel: { x: 920, y: 96, w: 332, h: 600 },
  footer: { x: 0, y: 712, w: 1280, h: 88 },
  buttons: [
    { id: 'pulse', label: '✦ PULSE', x: 952, y: 636, w: 92, h: 40 },
    { id: 'pause', label: '❚❚ PAUSE', x: 1054, y: 636, w: 92, h: 40 },
    { id: 'sound', label: '♪ SOUND', x: 1156, y: 636, w: 92, h: 40 },
  ],
};

export const LEVELS = [
  { name: 'I · Inkwell Gate', cols: 19, rows: 13, lanterns: 2, oils: 2, loops: 3, seed: 1201 },
  { name: 'II · The Sunken Atlas', cols: 23, rows: 15, lanterns: 3, oils: 3, loops: 5, seed: 2718 },
  { name: 'III · Mothlight Vault', cols: 27, rows: 17, lanterns: 3, oils: 3, loops: 7, seed: 3141 },
  { name: "IV · The Cartographer's Debt", cols: 31, rows: 19, lanterns: 4, oils: 4, loops: 9, seed: 4242 },
  { name: 'V · Dawn Beyond the Wall', cols: 35, rows: 21, lanterns: 4, oils: 5, loops: 12, seed: 5772 },
];

export const PALETTE = {
  ink: '#0d1522',
  inkSoft: '#16233a',
  panel: '#13203a',
  panelEdge: '#2e4a73',
  parchment: '#ecd9a8',
  parchmentDim: '#8d7c55',
  corridorSeen: '#5d5a48',
  corridorDark: '#1b2740',
  wall: '#2c4066',
  wallTop: '#48679c',
  wallDark: '#101a2e',
  gold: '#ffc94d',
  flame: '#ff9d2e',
  teal: '#2ee6c8',
  red: '#ff6b5e',
  chalk: '#f4f1e6',
  text: '#f2e8cf',
  textDim: '#a9b8d4',
};

export const RULES = {
  startOil: 100,
  oilDrainPerSecond: 0.55,
  sprintDrainPerSecond: 2.4,
  oilFlaskRefill: 38,
  pulseOilCost: 8,
  pulseRadius: 6,
  sightRadius: 2.9,
  chalkLimit: 14,
  stepMs: 128,
  sprintStepMs: 82,
};
