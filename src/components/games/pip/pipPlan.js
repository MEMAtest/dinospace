// What Code Cadets has kept from Pip's islands: the machines that run, Pip's hats, and his own maze.
// (The save keeps its old name and shape, so nothing that a boy has done is lost.) No pictures here.
import { ARROWS } from './cadetProgram.js';
import { solve } from './cadetRun.js';

export const ISLES = Object.freeze(['lighthouse', 'bubbles', 'carousel', 'fountain', 'fireworks', 'wheel', 'train', 'rocket']);
export const EACH = 3; // batteries that a machine needs

// ---- chance that can be repeated: the same seed always gives the same puzzle ------------------------
export function dice(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const whole = (n, low = 0, high = 99999) => Number.isInteger(n) && n >= low && n <= high;

// ---- a maze of his own ---------------------------------------------------------------------------------
export const MAZE = Object.freeze({ w: 5, h: 5 });
export const newMaze = () => ({
  ...MAZE,
  cells: '.'.repeat(MAZE.w * MAZE.h),
  start: 20,
  dir: 1,
  goal: 4,
  battery: null,
  twin: 0,
});
const SHORT = 5;
export const BRUSHES = Object.freeze(['tree', 'sea', 'ground', 'battery', 'pip', 'plug']);
// Pip, the battery and the plug always stand on ground, and never on top of each other.
export function paintMaze(p, brush, c) {
  const put = (one) => p.cells.slice(0, c) + one + p.cells.slice(c + 1),
    taken = [p.start, p.goal, p.battery].includes(c);
  if (brush === 'tree' || brush === 'sea') {
    if (c === p.battery) return { ...p, battery: null, cells: put(brush === 'tree' ? '#' : '~') };
    if (taken) return p;
    const one = brush === 'tree' ? '#' : '~';
    // The same again takes it away.
    return { ...p, cells: put(p.cells[c] === one ? '.' : one) };
  }
  if (brush === 'ground' && p.cells[c] === '.' && c !== p.battery) return p;
  if (brush === 'ground') return { ...p, cells: put('.'), battery: c === p.battery ? null : p.battery };
  if (brush === 'battery') return c === p.battery ? { ...p, battery: null } : taken ? p : { ...p, cells: put('.'), battery: c };
  if (taken) return p;
  return { ...p, cells: put('.'), [brush === 'pip' ? 'start' : 'goal']: c };
}
export function mendMaze(v) {
  if (!v || typeof v !== 'object') return null;
  const n = MAZE.w * MAZE.h,
    ground = (c) => whole(c, 0, n - 1) && v.cells[c] === '.';
  if (typeof v.cells !== 'string' || v.cells.length !== n || /[^.#~]/.test(v.cells)) return null;
  if (!ground(v.start) || !ground(v.goal) || v.start === v.goal) return null;
  const battery = ground(v.battery) && v.battery !== v.start && v.battery !== v.goal ? v.battery : null;
  return { ...newMaze(), cells: v.cells, start: v.start, goal: v.goal, battery };
}
// His maze as a board. Pip has to fetch the battery, if one lies there.
export const mazeBoard = (p) => ({
  w: p.w,
  h: p.h,
  cells: p.cells,
  start: p.start,
  goal: p.goal,
  dir: 1,
  tunnel: null,
  friend: null,
  gem: p.battery,
});
const LONGEST = 10;
// Can it be done with the cards that there are? His little brother is only asked to visit a maze with a short way.
export function mazePuzzle(p, little = false) {
  const board = mazeBoard(p),
    way = solve(board, ARROWS);
  if (!way || way.length > LONGEST || (little && way.length > 5)) return null;
  return {
    mode: 'maze',
    board,
    way: way.map((c) => ({ c })),
    program: [],
    commands: ARROWS,
    slots: Math.min(LONGEST, way.length + 2),
    cap: 1,
    extra: null,
    stage: 0,
    little,
  };
}

// ---- what is remembered ------------------------------------------------------------------------------------
const VERSION = 1;
// `won` is how many missions have charged each island; from three on the machine runs.
export const emptyPip = () => ({
  v: VERSION,
  won: ISLES.map(() => 0),
  level: 0,
  run: 0,
  games: 0,
  now: null,
  maze: null,
  mazeOk: false,
  hat: 0,
});
export const runs = (save, isle) => save.won[isle] >= EACH;
export const nextIsle = (save) => {
  const i = save.won.findIndex((n) => n < EACH);
  return i < 0 ? null : i;
};
// The next hat that he has: his own aerial, and one from each machine that runs.
export function nextHat(save) {
  for (let i = 1; i <= ISLES.length; i += 1) {
    const hat = (save.hat + i) % (ISLES.length + 1);
    if (hat === 0 || runs(save, hat - 1)) return { ...save, hat };
  }
  return save;
}
export function mendPip(v) {
  if (!v || typeof v !== 'object' || v.v !== VERSION) return null;
  const clean = emptyPip();
  if (Array.isArray(v.won)) clean.won = ISLES.map((_, i) => (whole(v.won[i]) ? v.won[i] : 0));
  if (whole(v.level, 0, 2)) clean.level = v.level;
  if (whole(v.games)) clean.games = v.games;
  clean.maze = mendMaze(v.maze);
  clean.mazeOk = Boolean(clean.maze && v.mazeOk === true && mazePuzzle(clean.maze));
  if (whole(v.hat, 1, ISLES.length) && runs(clean, v.hat - 1)) clean.hat = v.hat;
  return clean;
}
const keyOf = (id) => `${id || 'amari'}_pip_islands_v1`,
  store = () => {
    try {
      return globalThis.localStorage ?? null;
    } catch {
      return null;
    }
  };
export function readPip(id, storage = store()) {
  try {
    return mendPip(JSON.parse(storage?.getItem(keyOf(id)) ?? 'null')) ?? emptyPip();
  } catch {
    return emptyPip();
  }
}
export function writePip(id, value, storage = store()) {
  try {
    storage.setItem(keyOf(id), JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
