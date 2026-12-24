import { playerStorageKey } from '../../../data/players.js';

// How the table is set: how many pairs, and whether two are playing. Pure, so
// it can be tested without a screen.
export const sizesFor = (little) => (little ? [2, 3, 4, 6] : [2, 3, 4, 6, 8, 10, 12]);

const key = (player) => playerStorageKey(player, 'memory_table_v1');
const store = () => { try { return globalThis.localStorage || null; } catch { return null; } };

export function readTable(player, little, storage = store()) {
  try {
    const saved = JSON.parse(storage.getItem(key(player)));
    return { size: sizesFor(little).includes(saved?.size) ? saved.size : null, two: saved?.two === true };
  } catch { return { size: null, two: false }; }
}
export function saveTable(player, table, storage = store()) {
  try { storage.setItem(key(player), JSON.stringify({ size: table.size ?? null, two: !!table.two })); return true; } catch { return false; }
}

// Pictures that look nothing like each other, to fill a board whose own theme
// does not have enough.
const SPARE = ['🐶', '🚒', '🍎', '🚀', '🦋', '🍌', '🚜', '🐳', '🎂', '🍓', '🚁', '🌳', '🐸', '🎈'];

const shuffled = (items, seed) => {
  const result = [...items];
  let state = (Number(seed) >>> 0) || 1;
  for (let i = result.length - 1; i > 0; i -= 1) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const j = Math.floor((state / 0x100000000) * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
};

// The board a theme makes with `size` pairs. At the theme's own size it is
// exactly the old board, so a half-finished game still deals the same way.
export function playLevel(theme, size, seed) {
  if (size === theme.emojis.length) return theme;
  const own = shuffled(theme.emojis, seed);
  const spare = shuffled(SPARE.filter((emoji) => !theme.emojis.includes(emoji)), seed ^ 0x5bd1e995);
  return { ...theme, emojis: [...own, ...spare].slice(0, size) };
}

export const defaultSize = (theme) => Math.min(12, theme.emojis.length);

// Saved stickers count tries against the theme's own number of pairs, so a
// smaller or bigger table is measured by the same ratio of tries to pairs.
export const boardMoves = (moves, pairs, boardPairs) => (
  pairs === boardPairs ? moves : Math.max(boardPairs, Math.ceil((moves * boardPairs) / pairs)));

// The number of columns that gives the biggest square card with no scrolling.
export function bestColumns(count, width, height, gap = 8) {
  let best = { columns: 1, size: 0 };
  for (let columns = 1; columns <= count; columns += 1) {
    const rows = Math.ceil(count / columns);
    const size = Math.floor(Math.min((width - gap * (columns - 1)) / columns, (height - gap * (rows - 1)) / rows));
    if (size > best.size) best = { columns, size };
  }
  return best;
}

export const other = (player) => (player === 'amari' ? 'askia' : 'amari');
export const winner = (scores) => (scores.amari === scores.askia ? null : scores.amari > scores.askia ? 'amari' : 'askia');
