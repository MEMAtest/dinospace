// A game of the big Sudoku: what he may do, what he can take back, and what is kept. No pictures here.
import { BANK } from './sudokuBank.js';
import { SEES, bit, nextStep, notesFor, solve, takeStep } from './sudokuSolve.js';

export const LEVELS = Object.freeze(['Easy', 'Medium', 'Hard', 'Expert']);
const PAST = 80, // so many moves can be taken back tomorrow
  mix = (list, random) => {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i -= 1) {
      const j = Math.floor(random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };
// The same puzzle in another dress: other numbers, other rows, perhaps lying on its side. Just as hard, and never the same twice.
export function shuffled(text, random = Math.random) {
  const lines = () => mix([0, 1, 2], random).flatMap((band) => mix([0, 1, 2], random).map((i) => band * 3 + i)),
    rows = lines(),
    cols = lines(),
    names = [0, ...mix([1, 2, 3, 4, 5, 6, 7, 8, 9], random)],
    aside = random() < 0.5;
  return rows.flatMap((r) => cols.map((c) => names[Number(text[aside ? c * 9 + r : r * 9 + c].replace('.', '0'))]));
}
export function newGame(level, random = Math.random) {
  const given = shuffled(BANK[level][Math.floor(random() * BANK[level].length)], random);
  return {
    level,
    given,
    cells: [...given],
    notes: Array(81).fill(0),
    gone: Array(81).fill(0),
    past: [],
    secs: 0,
    slips: 0,
    tips: 0,
  };
}
export const answerOf = ({ given }) => solve(given, 1).first;
export const isDone = ({ cells }, answer) => cells.every((v, i) => v === answer[i]);

// ---- what he can do. Each of these gives a new game, or the same one when nothing changes. -------
function change(game, cells, notes, more) {
  const was = cells.flatMap((v, i) =>
    v !== game.cells[i] || notes[i] !== game.notes[i] ? [[i, game.cells[i], game.notes[i]]] : [],
  );
  return was.length ? { ...game, ...more, cells, notes, past: [...game.past, was].slice(-PAST) } : game;
}
const swap = (list, i, v) => list.map((one, j) => (j === i ? v : one));
export function putNumber(game, i, n, answer) {
  if (i === null || game.given[i]) return game;
  if (game.cells[i] === n) return rubOut(game, i);
  // The notes beside it tidy themselves.
  const notes = game.notes.map((mask, j) => (j === i ? 0 : SEES[i].includes(j) ? mask & ~bit(n) : mask));
  return change(game, swap(game.cells, i, n), notes, { slips: game.slips + (answer[i] === n ? 0 : 1) });
}
export function putNote(game, i, n) {
  if (i === null || game.given[i] || game.cells[i]) return game;
  return change(game, game.cells, swap(game.notes, i, game.notes[i] ^ bit(n)));
}
export function rubOut(game, i) {
  if (i === null || game.given[i]) return game;
  return change(game, swap(game.cells, i, 0), swap(game.notes, i, 0));
}
export function takeBack(game) {
  const was = game.past.at(-1);
  if (!was) return game;
  const cells = [...game.cells],
    notes = [...game.notes];
  was.forEach(([i, v, mask]) => {
    cells[i] = v;
    notes[i] = mask;
  });
  return { ...game, cells, notes, past: game.past.slice(0, -1) };
}
// All the numbers that may still go in every empty square, without the ones that a hint has ruled out.
export const allNotes = (game) => change(game, game.cells, notesFor(game.cells, game.gone));

// ---- the owl -----------------------------------------------------------------------------------
export function tipFor(game, answer) {
  const wrong = game.cells.findIndex((v, i) => v && v !== answer[i]);
  if (wrong >= 0)
    return {
      wrong: true,
      look: [],
      at: [wrong],
      words: `The ${game.cells[wrong]} here is not right. Take it out and try again.`,
    };
  return nextStep(game.cells, notesFor(game.cells, game.gone));
}
export function followTip(game, tip, answer) {
  const more = { ...game, tips: game.tips + 1 };
  if (tip.wrong) return rubOut(more, tip.at[0]);
  if (tip.put) return putNumber(more, tip.put.i, tip.put.n, answer);
  const gone = [...game.gone];
  tip.drop.forEach(([i, mask]) => (gone[i] |= mask));
  const { notes } = takeStep(game.cells, notesFor(game.cells, game.gone), tip);
  return { ...change(more, game.cells, notes), gone };
}
// A little push only: where to look now.
export function nudgeFor(tip) {
  if (!tip) return '';
  if (tip.wrong) return 'Something is not right yet. Tap here!';
  if (tip.drop) return 'This one is tricky. Tap here and I will show you!';
  return tip.where ? `Have a look at this ${tip.where}.` : 'Have a look at this square.';
}

// ---- the save: one game for each level, how many he has done, and his best times ------------------
const whole = (n, low, high) => Number.isInteger(n) && n >= low && n <= high,
  list = (v, high) => Array.isArray(v) && v.length === 81 && v.every((n) => whole(n, 0, high)),
  empty = () => ({ v: 1, games: [null, null, null, null], done: [0, 0, 0, 0], best: [null, null, null, null] });
function mendGame(game, level) {
  if (!game || !list(game.given, 9) || !list(game.cells, 9) || !list(game.notes, 511)) return null;
  if (!game.given.every((v, i) => !v || game.cells[i] === v) || solve(game.given, 2).found !== 1) return null;
  const past = Array.isArray(game.past)
    ? game.past.filter(
        (was) => Array.isArray(was) && was.every((one) => whole(one?.[0], 0, 80) && whole(one[1], 0, 9) && whole(one[2], 0, 511)),
      )
    : [];
  return {
    level,
    given: game.given,
    cells: game.cells,
    notes: game.notes,
    gone: list(game.gone, 511) ? game.gone : Array(81).fill(0),
    past: past.length === game.past?.length ? past : [],
    secs: whole(game.secs, 0, 999999) ? game.secs : 0,
    slips: whole(game.slips, 0, 9999) ? game.slips : 0,
    tips: whole(game.tips, 0, 9999) ? game.tips : 0,
  };
}
export function mendBig(v) {
  const clean = empty();
  if (v?.v !== 1) return clean;
  clean.games = clean.games.map((_, level) => mendGame(v.games?.[level], level));
  clean.done = clean.done.map((_, level) => (whole(v.done?.[level], 0, 99999) ? v.done[level] : 0));
  clean.best = clean.best.map((_, level) => (whole(v.best?.[level], 1, 999999) ? v.best[level] : null));
  return clean;
}
const keyOf = (id) => `${id || 'amari'}_sudoku_big_v1`,
  store = () => {
    try {
      return globalThis.localStorage ?? null;
    } catch {
      return null;
    }
  };
export function readBig(id, storage = store()) {
  try {
    return mendBig(JSON.parse(storage?.getItem(keyOf(id)) ?? 'null'));
  } catch {
    return empty();
  }
}
export function writeBig(id, value, storage = store()) {
  try {
    storage.setItem(keyOf(id), JSON.stringify(value));
  } catch {
    // It is played all the same.
  }
  return value;
}
export const keepGame = (save, level, game) => ({ ...save, games: save.games.map((one, i) => (i === level ? game : one)) });
export function finishGame(save, { level, secs }) {
  const best = save.best[level],
    record = best === null || secs < best;
  return {
    save: {
      ...keepGame(save, level, null),
      done: save.done.map((n, i) => (i === level ? n + 1 : n)),
      best: save.best.map((one, i) => (i === level && record ? Math.max(1, secs) : one)),
    },
    record: record && best !== null,
  };
}
export const clock = (secs) =>
  secs < 3600
    ? `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`
    : `${Math.floor(secs / 3600)}:${String(Math.floor(secs / 60) % 60).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`;
