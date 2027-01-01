// The chess kingdom: an island for each piece, one with real chess puzzles for Amari, and the castle.
// What each boy has done there, and which mission comes next. No pictures here.
import { dice } from '../../../data/dice.js';
import { replayChessHistory } from '../../../data/chessGameRules.js';
import { layWar } from './miniWar.js';
import { PUZZLES } from './matePuzzles.js';
import { PIECES } from './starChess.js';

const VERSION = 1,
  whole = (n, low = 0, high = 99999) => Number.isInteger(n) && n >= low && n <= high;
export const MISSIONS = 5; // on every island

// How hard the board is: 0, 1 or 2. The last mission of a piece is always the exciting one.
const quest = (kind, hard) => Object.freeze({ kind, hard });
const LEARN = Object.freeze([quest('stars', 0), quest('eat', 0), quest('stars', 2), quest('sneak', 0), quest('battle', 0)]);
const PLAN = Object.freeze({
  king: Object.freeze([quest('stars', 0), quest('escape', 0), quest('sneak', 0), quest('escape', 1), quest('sneak', 2)]),
  pawn: Object.freeze([quest('stars', 0), quest('eat', 0), quest('battle', 0), quest('eat', 2), quest('battle', 0)]),
  check: Object.freeze(['check', 'save', 'mate', 'mate', 'mate'].map((kind, i) => quest(kind, Math.max(0, i - 2)))),
});
// The first is always the gentle one and the last the exciting one. What comes between has another order on every island
// and for every player (`luck`), only never the harder one of a kind before the easy one.
export function missionsOf(id, luck = 0) {
  const all = PLAN[id] ?? LEARN;
  if (!luck || id === 'check') return all;
  const middle = dice(luck * 31 + PIECES.indexOf(id)).mix(all.slice(1, -1)),
    easy = Object.fromEntries(
      middle.map(({ kind }) => [kind, middle.filter((one) => one.kind === kind).sort((a, b) => a.hard - b.hard)]),
    );
  return [all[0], ...middle.map(({ kind }) => easy[kind].shift()), all.at(-1)];
}
export const islandsFor = (little) => [...PIECES, ...(little ? [] : ['check']), 'castle'];

// The armies of the small battles: the golden back row and front row. The blue ones have the same.
const ARMIES = {
  rook: { back: 'r...r', front: '.ppp.' },
  bishop: { back: '.b.b.', front: 'ppppp' },
  knight: { back: '.n.n.', front: 'ppppp' },
  queen: { back: '..q..', front: 'ppppp' },
  pawn: { front: 'ppppp' },
  mixed: { back: 'rnqbr', front: 'ppppp' },
};
// Askia's castle has a new army every time.
const TOURS = ['pawn', 'rook', 'knight', 'bishop', 'queen', 'mixed'];
export const tourOf = (save, luck = 0) => TOURS[(save.castle + luck) % TOURS.length];
export const armyFor = (id) => layWar({ size: 5, ...ARMIES[id] });

export const emptyLand = () => ({
  v: VERSION,
  done: {}, // island → missions done there
  games: 0,
  castle: 0, // Askia's battles in the castle
  battle: { level: 0, run: 0 },
  chess: { moves: [], rival: 'dino' }, // a whole game that is not finished
});
export const doneOn = (save, id) => save.done[id] ?? 0;
export const crowned = (save, id) => doneOn(save, id) >= MISSIONS;
// The island that shines: the first one where there is something left to do, and then the castle.
export const nextIsland = (save, little) => islandsFor(little).find((id) => id !== 'castle' && !crowned(save, id)) ?? 'castle';
// The mission that comes now. After the five, any of them may come again, harder than before.
export function missionFor(save, id, luck = 0) {
  const n = doneOn(save, id),
    all = missionsOf(id, luck);
  if (n < MISSIONS) return { ...all[n], n };
  const one = all[(n * 2 + save.games) % MISSIONS];
  return { ...one, n, hard: 2 };
}
const LINES = { check: 'check', save: 'save', mate: 'mate' };
export function puzzleFor(save, { kind, n }) {
  const all = PUZZLES[LINES[kind]];
  return all[(n < MISSIONS ? n : n * 3 + save.games) % all.length];
}
export const endMission = (save, id) => ({
  ...save,
  games: save.games + 1,
  done: { ...save.done, [id]: doneOn(save, id) + 1 },
});
// Two good games make it harder, two hard ones make it easier.
function change({ level, run }, who, top) {
  const good = who === 1 ? 1 : who === 2 ? -1 : 0,
    next = good > 0 ? Math.max(0, run) + 1 : good < 0 ? Math.min(0, run) - 1 : run;
  if (next >= 2) return { level: Math.min(top, level + 1), run: 0 };
  if (next <= -2) return { level: Math.max(0, level - 1), run: 0 };
  return { level, run: next };
}
// `who` won: 1 is him, 2 the dinosaur, 0 nobody. A battle that is lost counts for how hard the next one is, not as done.
export function endBattle(save, id, who, little) {
  const after = { ...save, battle: change(save.battle, who, little ? 1 : 3) };
  if (id === 'castle') return { ...after, games: save.games + 1, castle: save.castle + (who === 1 ? 1 : 0) };
  return who === 2 ? { ...after, games: save.games + 1 } : endMission(after, id);
}
export const endChess = (save) => ({ ...save, games: save.games + 1, chess: { ...save.chess, moves: [] } });

// ---- the save ----------------------------------------------------------------------------------
export function mendLand(v) {
  if (!v || typeof v !== 'object' || v.v !== VERSION) return null;
  const clean = emptyLand();
  for (const id of [...PIECES, 'check']) if (whole(v.done?.[id], 1)) clean.done[id] = v.done[id];
  if (whole(v.games)) clean.games = v.games;
  if (whole(v.castle)) clean.castle = v.castle;
  if (whole(v.battle?.level, 0, 3)) clean.battle.level = v.battle.level;
  if (whole(v.battle?.run, -1, 1)) clean.battle.run = v.battle.run;
  if (v.chess?.rival === 'friend') clean.chess.rival = 'friend';
  const game = replayChessHistory(v.chess?.moves);
  if (game.ok && !game.game.isGameOver()) clean.chess.moves = game.moves;
  return clean;
}
const keyOf = (id) => `${id || 'amari'}_chess_land_v1`,
  store = () => {
    try {
      return globalThis.localStorage ?? null;
    } catch {
      return null;
    }
  },
  parse = (text) => {
    try {
      return JSON.parse(text ?? 'null');
    } catch {
      return null;
    }
  };
// The first time, what he had learned at the old table and the game he was playing come with him. The old saves are only read.
export function readLand(id, storage = store()) {
  try {
    const mine = mendLand(parse(storage?.getItem(keyOf(id))));
    if (mine) return mine;
    const table = parse(storage?.getItem(`${id}_games_table_v1`)),
      match = parse(storage?.getItem(`${id}_chess_game_v1`))?.match,
      save = emptyLand();
    // Three boards of stars were a whole piece then. Now they are its first missions.
    for (const piece of PIECES) if (whole(table?.stars?.[piece], 1)) save.done[piece] = Math.min(3, table.stars[piece]);
    const before = table?.chess ?? (match?.humanColor === 'white' && !match.result ? { moves: match.history } : null);
    return before ? mendLand({ ...save, chess: before }) : save;
  } catch {
    return emptyLand();
  }
}
export function writeLand(id, value, storage = store()) {
  try {
    storage.setItem(keyOf(id), JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
