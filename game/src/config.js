// Spellfall: every tuning number, colour and layout rect in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 656 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Scored rounds after the tutorial. */
export const SCORED_ROUNDS = 8;

export const HEARTS = 3;

export const TILE = {
  width: 64,
  height: 64,
  /** px/s at round 1, growing per round. */
  speed: 118,
  speedPerRound: 13,
  speedJitter: 34,
  /** Seconds between spawns at round 1, shrinking per round. */
  spawnInterval: 0.95,
  spawnIntervalPerRound: -0.05,
  minSpawnInterval: 0.55,
  maxTiles: 8,
};

/** Seconds a scored round lasts, by tier (easy, medium, hard). */
export const ROUND_SECONDS = [48, 42, 36];

export const SCORE = {
  base: 100,
  perLetter: 15,
  timeBonusMax: 120,
  streakBonus: 25,
  hintCost: 50,
};

export const RANKS = [
  { min: 0, title: 'Drizzle Dabbler' },
  { min: 600, title: 'Puddle Jumper' },
  { min: 1200, title: 'Rain Chaser' },
  { min: 1800, title: 'Storm Catcher' },
  { min: 2400, title: 'Storm Sage' },
];

export const PALETTE = {
  skyTop: '#0b1026',
  skyBottom: '#1c2b52',
  cloud: '#2a3a63',
  cloudDark: '#1e2c4e',
  ground: '#141a2e',
  groundLine: '#33456e',
  tile: '#e8eefc',
  tileEdge: '#8fa3d4',
  tileLetter: '#16213e',
  tileNeeded: '#ffe9a8',
  decoy: '#cdd8f2',
  panel: 'rgba(13, 20, 42, 0.88)',
  panelEdge: '#3d517c',
  text: '#f2f5ff',
  muted: '#a9b6d8',
  accent: '#ffd166',
  good: '#7be0a3',
  bad: '#ff7a7a',
  heart: '#ff6b81',
  clue: '#cfe0ff',
  slotEmpty: 'rgba(255, 255, 255, 0.14)',
  slotFilled: '#ffd166',
  rain: 'rgba(174, 194, 255, 0.35)',
};

/** System fonts only: the game loads no font file, so it works with no network. */
export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'spellfall.best';

/** Clickable buttons, in logical coordinates. The renderer draws them; main hit-tests them. */
export const BUTTONS = {
  start: { x: 490, y: 572, w: 300, h: 64 },
  again: { x: 490, y: 566, w: 300, h: 64 },
  hint: { x: 1124, y: 96, w: 116, h: 44 },
  pause: { x: 1124, y: 20, w: 116, h: 44 },
  mute: { x: 996, y: 20, w: 116, h: 44 },
};
