// What the Games Table remembers for each boy, and how the games grow with him. No pictures here.
import { replayChessHistory } from '../../../data/chessGameRules.js';
import { result } from './threeRow.js';
import { BOARDS, PIECES } from './starChess.js';
import { GRIDS, makeGrid } from './toyGrid.js';

const VERSION = 1,
  TOP = 2,
  whole = (n, low = 0, high = 99999) => Number.isInteger(n) && n >= low && n <= high;
export const DEPTH = Object.freeze(['beginner', 'growing', 'challenge']);
// Askia has the small grids, Amari starts one step up and goes on to the big ones.
export const gridRange = (little) => (little ? [0, 2] : [1, GRIDS.length - 1]);
export const emptyTable = (little = false) => ({
  v: VERSION,
  rival: 'dino', // or 'friend': the other boy
  games: 0,
  row: { level: 0, run: 0, first: 1, board: null },
  grid: { level: gridRange(little)[0], run: 0, now: null },
  stars: {},
  chess: { level: 0, run: 0, moves: [], rival: 'dino' },
});
// Two good games make it harder, two hard ones make it easier.
function step(level, run, good, top) {
  const next = good > 0 ? Math.max(0, run) + 1 : good < 0 ? Math.min(0, run) - 1 : run;
  if (next >= 2) return { level: Math.min(top, level + 1), run: 0 };
  if (next <= -2) return { level: Math.max(0, level - 1), run: 0 };
  return { level, run: next };
}
// `who` won: 1 is him, 2 the other one, 0 nobody.
export function endRow(save, who, little) {
  const alone = save.rival === 'dino',
    change = alone ? step(save.row.level, save.row.run, who === 1 ? 1 : who === 2 ? -1 : 0, little ? 1 : TOP) : {};
  // Askia always begins. With Amari they take turns.
  return {
    ...save,
    games: save.games + 1,
    row: { ...save.row, ...change, board: null, first: little && alone ? 1 : 3 - save.row.first },
  };
}
export function endGrid(save, slips, little) {
  const [low, high] = gridRange(little),
    { level, run } = step(save.grid.level, save.grid.run, slips <= 2 ? 1 : slips > 6 ? -1 : 0, high);
  return { ...save, games: save.games + 1, grid: { level: Math.max(low, level), run, now: null } };
}
export const startGrid = (save, random) =>
  save.grid.now ? save : { ...save, grid: { ...save.grid, now: makeGrid(save.grid.level, random) } };
export const endStars = (save, piece) => ({
  ...save,
  games: save.games + 1,
  stars: { ...save.stars, [piece]: Math.min(BOARDS, (save.stars[piece] ?? 0) + 1) },
});
export const knows = (save, piece) => (save.stars[piece] ?? 0) >= BOARDS;
// The piece to learn next, or null when he knows them all.
export const nextPiece = (save) => PIECES.find((piece) => !knows(save, piece)) ?? null;
export function endChess(save, who) {
  const change =
    save.chess.rival === 'dino' ? step(save.chess.level, save.chess.run, who === 1 ? 1 : who === 2 ? -1 : 0, TOP) : {};
  return { ...save, games: save.games + 1, chess: { ...save.chess, ...change, moves: [] } };
}

// ---- the save ----------------------------------------------------------------------------------
const list = (v, n, ok) => Array.isArray(v) && v.length === n && v.every(ok);
function mendGrid(now) {
  const shape = GRIDS[now?.level],
    n = shape ? shape.size * shape.size : 0;
  if (!shape || !list(now.full, n, (v) => whole(v, 1, shape.size)) || !list(now.cells, n, (v, i) => v === 0 || v === now.full[i]))
    return null;
  return now.cells.includes(0) ? { level: now.level, full: now.full, cells: now.cells } : null;
}
export function mendTable(v, little = false) {
  const clean = emptyTable(little);
  if (!v || typeof v !== 'object' || v.v !== VERSION) return null;
  const { row, grid, stars, chess } = v,
    [low, high] = gridRange(little);
  if (v.rival === 'friend') clean.rival = 'friend';
  if (whole(v.games)) clean.games = v.games;
  if (whole(row?.level, 0, little ? 1 : TOP)) clean.row.level = row.level;
  if (whole(row?.run, -1, 1)) clean.row.run = row.run;
  if (whole(row?.first, 1, 2)) clean.row.first = row.first;
  if (list(row?.board, 9, (one) => whole(one, 0, 2)) && !result(row.board)) {
    const gap = row.board.filter((one) => one === 1).length - row.board.filter((one) => one === 2).length;
    // Whoever began has as many toys as the other one, or one more.
    if (gap === 0 || gap === (clean.row.first === 1 ? 1 : -1)) clean.row.board = row.board;
  }
  if (whole(grid?.level, low, high)) clean.grid.level = grid.level;
  if (whole(grid?.run, -1, 1)) clean.grid.run = grid.run;
  clean.grid.now = mendGrid(grid?.now);
  for (const piece of PIECES) if (whole(stars?.[piece], 1, BOARDS)) clean.stars[piece] = stars[piece];
  if (whole(chess?.level, 0, TOP)) clean.chess.level = chess.level;
  if (whole(chess?.run, -1, 1)) clean.chess.run = chess.run;
  if (chess?.rival === 'friend') clean.chess.rival = 'friend';
  const game = replayChessHistory(chess?.moves);
  if (game.ok && !game.game.isGameOver()) clean.chess.moves = game.moves;
  return clean;
}
const keyOf = (id) => `${id || 'amari'}_games_table_v1`,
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
// The first time, a game of chess that he had not finished comes with him. The old saves are only read.
export function readTable(id, little = false, storage = store()) {
  let mine = null,
    old = null;
  try {
    mine = mendTable(parse(storage?.getItem(keyOf(id))), little);
    if (!mine) old = parse(storage?.getItem(`${id}_chess_game_v1`))?.match;
  } catch {
    return emptyTable(little);
  }
  if (mine) return mine;
  const save = emptyTable(little);
  if (!little && old?.humanColor === 'white' && !old.result) {
    const game = replayChessHistory(old.history);
    if (game.ok && !game.game.isGameOver()) save.chess.moves = game.moves;
  }
  return save;
}
export function writeTable(id, value, storage = store()) {
  try {
    storage.setItem(keyOf(id), JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
