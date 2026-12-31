// A game of Solitaire: what is remembered, what can be taken back, and what the hint says. No pictures here.
import { DEALS } from './cardBank.js';
import { KINDS, bestPlace, deal, goesHome, goesOn, isTable, isWon, move, rankOf, suitOf, turn, whereIs } from './cardRules.js';

export const NAMES = Object.freeze(['Junior', 'One card', 'Three cards']);
const PAST = 120; // so many moves can be taken back
export const today = (now = new Date()) =>
  `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
export const dayNumber = (day) => Math.round(Date.parse(`${day}T00:00:00Z`) / 86400000);
// `day`: the same cards for everybody on that day.
export function newGame(kind, { random = Math.random, day = null } = {}) {
  const store = DEALS[kind],
    n = day ? (dayNumber(day) * 7) % store.length : Math.floor(random() * store.length);
  return { kind, seed: store[n], day, table: deal(kind, store[n]), past: [], moves: 0, secs: 0, tips: 0 };
}
const step = (game, table) =>
  table ? { ...game, table, moves: game.moves + 1, past: [...game.past, game.table].slice(-PAST) } : game;
// Each of these gives a new game, or the same one when it may not be.
export const putCard = (game, card, to) => step(game, move(game.kind, game.table, card, to));
export const turnCards = (game) => step(game, turn(game.kind, game.table));
export const tapCard = (game, card) => {
  const to = bestPlace(game.kind, game.table, card);
  return to === null ? game : putCard(game, card, to);
};
export const takeBack = (game) =>
  game.past.length ? { ...game, table: game.past.at(-1), past: game.past.slice(0, -1), moves: game.moves + 1 } : game;

// ---- the hint: { card, to } or { turn } or { back } ---------------------------------------------------
// `way` is a list of steps to the end, when one was found.
export function hintFrom(game, way) {
  const { kind, table } = game,
    next = way?.[0];
  if (next) return whereIs(table, next.card) ? { card: next.card, to: next.to, sure: true } : { turn: true, sure: true };
  // No way was found in time: something useful, at least.
  const tops = [table.waste.at(-1), ...table.up.map((pile) => pile.at(-1))].filter((card) => card !== undefined),
    home = tops.find((card) => goesHome(table, card));
  if (home !== undefined) return { card: home, to: 'home' };
  for (let c = 0; c < table.up.length; c += 1) {
    const card = table.up[c][0];
    if (card === undefined || !table.down[c].length) continue;
    const to = table.up.findIndex((_, i) => i !== c && goesOn(kind, table, card, i));
    if (to >= 0) return { card, to };
  }
  const waste = table.waste.at(-1),
    to = waste === undefined ? -1 : table.up.findIndex((_, i) => goesOn(kind, table, waste, i));
  if (to >= 0) return { card: waste, to };
  // Is there anything at all among the cards that he can still turn?
  const rest = [...table.stock, ...table.waste],
    some = rest.some((card) => goesHome(table, card) || table.up.some((_, i) => goesOn(kind, table, card, i)));
  return some ? { turn: true } : { back: true };
}
// The way is still good when he has done its first step.
export function followWay(way, before, after) {
  if (!way?.length) return null;
  const [{ card, to }] = way,
    was = whereIs(before, card),
    now = whereIs(after, card);
  if (was && now && was.from !== now.from && (to === 'home' ? now.from === `home${suitOf(card)}` : now.from === to))
    return way.slice(1);
  // Turning the stock changes nothing for the way.
  const same = (a, b) => a.homes.join() === b.homes.join() && a.up.every((pile, c) => pile.length === b.up[c].length);
  return same(before, after) ? way : null;
}
const RANKS = ['ace', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'jack', 'queen', 'king'],
  SUITS = ['spades', 'hearts', 'clubs', 'diamonds'];
export const nameOf = (card) => `${RANKS[rankOf(card)]} of ${SUITS[suitOf(card)]}`;
export function hintWords(game, hint) {
  if (!hint) return '';
  const { table } = game;
  if (hint.turn) return table.stock.length ? 'Turn some new cards.' : 'Turn the cards over and go through them again.';
  if (hint.back) return 'There is no way on from here. Take a few moves back.';
  if (hint.to === 'home') return `The ${nameOf(hint.card)} can go home.`;
  const on = table.up[hint.to].at(-1);
  return on === undefined
    ? `Put the ${nameOf(hint.card)} on the empty place.`
    : `Put the ${nameOf(hint.card)} on the ${nameOf(on)}.`;
}

export const DAILY = 1; // the cards of the day are turned one at a time

// ---- the save: one game of each kind and the one of the day, how many he has won, and his best times ---------------------------
const whole = (n, low, high) => Number.isInteger(n) && n >= low && n <= high,
  isDay = (v) => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v),
  empty = () => ({ v: 1, games: [null, null, null, null], done: [0, 0, 0], best: [null, null, null], day: null });
function mendGame(game, k) {
  const kind = k === 3 ? DAILY : k;
  if (!game || (k === 3) !== isDay(game.day) || !isTable(kind, game.table) || isWon(kind, game.table)) return null;
  const { down, up, stock, waste, homes } = game.table,
    past = Array.isArray(game.past) && game.past.every((one) => isTable(kind, one)) ? game.past.slice(-PAST) : [];
  return {
    kind,
    seed: whole(game.seed, 0, 1e9) ? game.seed : 0,
    day: isDay(game.day) ? game.day : null,
    table: { down, up, stock, waste, homes },
    past,
    moves: whole(game.moves, 0, 999999) ? game.moves : 0,
    secs: whole(game.secs, 0, 999999) ? game.secs : 0,
    tips: whole(game.tips, 0, 99999) ? game.tips : 0,
  };
}
export function mendCards(v) {
  const clean = empty();
  if (v?.v !== 1) return clean;
  return {
    v: 1,
    games: clean.games.map((_, k) => mendGame(v.games?.[k], k)),
    done: clean.done.map((_, i) => (whole(v.done?.[i], 0, 99999) ? v.done[i] : 0)),
    best: clean.best.map((_, i) => (whole(v.best?.[i], 1, 999999) ? v.best[i] : null)),
    day: isDay(v.day) ? v.day : null,
  };
}
const keyOf = (id) => `${id || 'amari'}_solitaire_v1`,
  store = () => {
    try {
      return globalThis.localStorage ?? null;
    } catch {
      return null;
    }
  };
export function readCards(id, storage = store()) {
  try {
    return mendCards(JSON.parse(storage?.getItem(keyOf(id)) ?? 'null'));
  } catch {
    return empty();
  }
}
export function writeCards(id, value, storage = store()) {
  try {
    storage.setItem(keyOf(id), JSON.stringify(value));
  } catch {
    // It is played all the same.
  }
  return value;
}
// The game of the day has a place of its own, so that it never takes the place of one he has begun.
const slot = (kind, day) => (day ? 3 : kind);
export const waiting = (save, kind, day = null) => save.games[slot(kind, day)];
export const keepGame = (save, kind, game, day = game?.day) => ({
  ...save,
  games: save.games.map((one, i) => (i === slot(kind, day) ? game : one)),
});
export function finishGame(save, { kind, secs, day }) {
  const best = save.best[kind],
    record = best === null || secs < best;
  return {
    save: {
      ...keepGame(save, kind, null, day),
      done: save.done.map((n, i) => (i === kind ? n + 1 : n)),
      best: save.best.map((one, i) => (i === kind && record ? Math.max(1, secs) : one)),
      day: day ?? save.day,
    },
    record: record && best !== null,
  };
}
