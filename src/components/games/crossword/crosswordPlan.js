// A crossword that is being filled in: what he may do, and what is kept. No pictures here.
import { CLUES } from './clueBook.js';
import { GRIDS } from './gridBank.js';
import { slotsOf } from './gridRules.js';
import { juniorGrid } from './juniorGrid.js';
import { dayNumber } from '../solitaire/solitairePlan.js';

export const SIZES = Object.freeze(['Small', 'Medium', 'Large']);
export const DAILY = 1; // the crossword of the day is a medium one
export const clueOf = (word) => (CLUES[word] ?? '').replaceAll("'", '’');
// Where its game is kept. The one of the day never takes the place of one he has begun.
const slot = (who, level, day) => (day ? 6 : who === 'junior' ? level : level + 3);

export const gridOf = ({ who, level, n }) => (who === 'junior' ? juniorGrid(level, n) : GRIDS[level][n]);
const begin = (who, level, n, day = null) => ({
  who,
  level,
  n,
  day,
  cells: [...gridOf({ who, level, n })].map((v) => (v === '.' ? '.' : '')),
  told: [], // letters that a hint has put in
  secs: 0,
  slips: 0,
});
// One that he has not solved yet; when he has solved all of them, they begin again.
export function newGame(save, who, level, { random = Math.random, day = null } = {}) {
  if (who === 'junior') return begin(who, level, 1 + Math.floor(random() * 99999));
  if (day) return begin(who, level, (dayNumber(day) * 7) % GRIDS[level].length, day);
  const done = save.solved[level],
    fresh = GRIDS[level].map((_, n) => n).filter((n) => !done.includes(n)),
    from = fresh.length ? fresh : GRIDS[level].map((_, n) => n);
  return begin(who, level, from[Math.floor(random() * from.length)]);
}
export const isFull = ({ cells }) => cells.every(Boolean);
export const isDone = (game, grid) => game.cells.every((v, i) => v === grid[i]);
export function putLetter(game, grid, i, ch) {
  if (grid[i] === '.' || game.told.includes(i) || game.cells[i] === ch) return game;
  return { ...game, cells: game.cells.map((v, j) => (j === i ? ch : v)), slips: game.slips + (ch && ch !== grid[i] ? 1 : 0) };
}
export function tellLetter(game, grid, i) {
  if (grid[i] === '.' || game.cells[i] === grid[i]) return game;
  return { ...game, cells: game.cells.map((v, j) => (j === i ? grid[i] : v)), told: [...game.told, i] };
}
// Where the next letter goes: the next empty square of this word, or else the next square.
export function nextIn(slotNow, cells, i) {
  const { cells: line } = slotNow,
    at = line.indexOf(i),
    after = [...line.slice(at + 1), ...line.slice(0, at + 1)];
  return after.find((j) => !cells[j]) ?? line[Math.min(at + 1, line.length - 1)];
}
// The word after this one that still has an empty square.
export function nextSlot(slots, k, cells, step = 1) {
  const n = slots.length,
    open = (j) => slots[j].cells.some((i) => !cells[i]);
  if (step === 1) for (let d = 1; d <= n; d += 1) if (open((k + d) % n)) return (k + d) % n;
  return (k + step + n) % n;
}
export const inOrder = (grid) => {
  const all = slotsOf(grid);
  return [...all.filter(({ way }) => way === 'across'), ...all.filter(({ way }) => way === 'down')];
};

// ---- the save: one game of each kind, what he has solved, and his best times -----------------------------
const whole = (n, low, high) => Number.isInteger(n) && n >= low && n <= high,
  isDay = (v) => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v),
  six = (v) => Array(6).fill(v),
  empty = () => ({ v: 1, games: Array(7).fill(null), done: six(0), best: six(null), solved: [[], [], []], day: null });
function mendGame(game, k) {
  const who = k < 3 ? 'junior' : 'big',
    level = k === 6 ? DAILY : k % 3;
  if (
    !game ||
    (k === 6) !== isDay(game.day) ||
    !whole(game.n, who === 'junior' ? 1 : 0, who === 'junior' ? 99999 : GRIDS[level].length - 1)
  )
    return null;
  const grid = gridOf({ who, level, n: game.n });
  if (!Array.isArray(game.cells) || game.cells.length !== grid.length) return null;
  if (!game.cells.every((v, i) => (grid[i] === '.' ? v === '.' : v === '' || /^[A-Z]$/.test(v)))) return null;
  if (isDone(game, grid)) return null;
  return {
    who,
    level,
    n: game.n,
    day: isDay(game.day) ? game.day : null,
    cells: game.cells,
    told: Array.isArray(game.told) ? game.told.filter((i) => whole(i, 0, grid.length - 1) && game.cells[i] === grid[i]) : [],
    secs: whole(game.secs, 0, 999999) ? game.secs : 0,
    slips: whole(game.slips, 0, 99999) ? game.slips : 0,
  };
}
export function mendWords(v) {
  const clean = empty();
  if (v?.v !== 1) return clean;
  return {
    v: 1,
    games: clean.games.map((_, k) => mendGame(v.games?.[k], k)),
    done: clean.done.map((_, k) => (whole(v.done?.[k], 0, 99999) ? v.done[k] : 0)),
    best: clean.best.map((_, k) => (whole(v.best?.[k], 1, 999999) ? v.best[k] : null)),
    solved: clean.solved.map((_, l) =>
      Array.isArray(v.solved?.[l]) ? [...new Set(v.solved[l].filter((n) => whole(n, 0, GRIDS[l].length - 1)))] : [],
    ),
    day: isDay(v.day) ? v.day : null,
  };
}
const keyOf = (id) => `${id || 'amari'}_crossword_v1`,
  store = () => {
    try {
      return globalThis.localStorage ?? null;
    } catch {
      return null;
    }
  };
export function readWords(id, storage = store()) {
  try {
    return mendWords(JSON.parse(storage?.getItem(keyOf(id)) ?? 'null'));
  } catch {
    return empty();
  }
}
export function writeWords(id, value, storage = store()) {
  try {
    storage.setItem(keyOf(id), JSON.stringify(value));
  } catch {
    // It is played all the same.
  }
  return value;
}
export const waiting = (save, who, level, day = null) => save.games[slot(who, level, day)];
export const keepGame = (save, who, level, game, day = game?.day) => ({
  ...save,
  games: save.games.map((one, k) => (k === slot(who, level, day) ? game : one)),
});
export function finishGame(save, { who, level, n, secs, day }) {
  const k = slot(who, level),
    best = save.best[k],
    record = best === null || secs < best,
    all = who === 'big' ? [...new Set([...save.solved[level], n])] : [];
  return {
    save: {
      ...keepGame(save, who, level, null, day),
      done: save.done.map((v, i) => (i === k ? v + 1 : v)),
      best: save.best.map((v, i) => (i === k && record ? Math.max(1, secs) : v)),
      // When he has solved every one of them, they begin again.
      solved: save.solved.map((v, l) => (who === 'big' && l === level ? (all.length === GRIDS[l].length ? [] : all) : v)),
      day: day ?? save.day,
    },
    record: record && best !== null,
    best: record ? Math.max(1, secs) : best,
    done: save.done[k] + 1,
  };
}
