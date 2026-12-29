// A small battle against the dinosaur on a small board: who gets a pawn across first, or takes everything, wins.
// Cells hold null, 'wp', 'br' …: white is his and walks up, blue is the other one's and walks down.
import { movesFor } from './starChess.js';

const TYPES = { p: 'pawn', r: 'rook', n: 'knight', b: 'bishop', q: 'queen', k: 'king' };
const WORTH = { p: 10, n: 30, b: 32, r: 50, q: 90, k: 40 };
export const other = (side) => (side === 'w' ? 'b' : 'w');
const LONGEST = 60; // moves of both together

// `back` and `front` are the rows of one side as text; the other side gets the same, so that it is fair.
export function layWar({ size, back = '', front = '', blue = null }) {
  const cells = Array(size * size).fill(null),
    put = (row, text, side) =>
      [...text.padEnd(size, '.')].forEach((one, x) => {
        if (one !== '.') cells[row * size + x] = side + one;
      });
  put(size - 1, back || front, 'w');
  if (back) put(size - 2, front, 'w');
  const [theirBack, theirFront] = blue ?? [back, front];
  put(0, theirBack || theirFront, 'b');
  if (theirBack) put(1, theirFront, 'b');
  return { size, cells, turn: 'w', count: 0 };
}
export function warMoves({ size, cells }, from) {
  const one = cells[from];
  if (!one) return [];
  const side = one[0],
    x = from % size,
    y = Math.floor(from / size);
  if (one[1] === 'p') {
    const row = y + (side === 'w' ? -1 : 1),
      out = [];
    if (row < 0 || row >= size) return out;
    if (!cells[row * size + x]) out.push(row * size + x);
    for (const s of [-1, 1])
      if (x + s >= 0 && x + s < size && cells[row * size + x + s]?.[0] === other(side)) out.push(row * size + x + s);
    return out;
  }
  const rocks = [],
    stars = [];
  cells.forEach((two, i) => {
    if (two && i !== from) (two[0] === side ? rocks : stars).push(i);
  });
  return movesFor({ size, piece: TYPES[one[1]], rocks, stars }, from);
}
export function allMoves(war, side = war.turn) {
  return war.cells.flatMap((one, from) => (one?.[0] === side ? warMoves(war, from).map((to) => ({ from, to })) : []));
}
export function warStep(war, { from, to }) {
  const cells = [...war.cells];
  cells[to] = cells[from];
  cells[from] = null;
  return { ...war, cells, turn: other(war.turn), count: war.count + 1 };
}
const worth = (war, side) => war.cells.reduce((sum, one) => sum + (one?.[0] === side ? WORTH[one[1]] : 0), 0);
// Who has won: 'w', 'b', 'draw' or null. `why` is 'across', 'all' or 'stuck'.
export function warResult(war) {
  const { size, cells } = war,
    across = (side, row) => cells.slice(row * size, row * size + size).includes(`${side}p`);
  if (across('w', 0)) return { who: 'w', why: 'across' };
  if (across('b', size - 1)) return { who: 'b', why: 'across' };
  for (const side of ['w', 'b']) if (!cells.some((one) => one?.[0] === side)) return { who: other(side), why: 'all' };
  if (war.count < LONGEST && allMoves(war).length) return null;
  // Nobody can go on: whoever has more left has won.
  const more = worth(war, 'w') - worth(war, 'b');
  return { who: more > 0 ? 'w' : more < 0 ? 'b' : 'draw', why: 'stuck' };
}
function score(war, side, deep) {
  const end = warResult(war);
  if (end) return end.who === 'draw' ? 0 : (end.who === side ? 1 : -1) * (1000 + deep);
  let sum = worth(war, side) - worth(war, other(side));
  war.cells.forEach((one, i) => {
    if (one?.[1] !== 'p') return;
    const row = Math.floor(i / war.size),
      gone = one[0] === 'w' ? war.size - 1 - row : row;
    sum += (one[0] === side ? 1 : -1) * gone * gone * 0.8;
  });
  return sum;
}
function search(war, side, deep, low, high) {
  if (deep === 0 || warResult(war)) return score(war, side, deep);
  const mine = war.turn === side;
  let best = mine ? -Infinity : Infinity;
  for (const move of allMoves(war)) {
    const v = search(warStep(war, move), side, deep - 1, low, high);
    if (mine) {
      best = Math.max(best, v);
      low = Math.max(low, v);
    } else {
      best = Math.min(best, v);
      high = Math.min(high, v);
    }
    if (high <= low) break;
  }
  return best;
}
const DEEP = [1, 2, 3, 4];
// What the dinosaur does. At level 0 it often just strolls about; at the top it thinks four moves ahead.
// `kind` is for a very small player: then it strolls about nearly always.
export function warAnswer(war, level = 0, random = Math.random, kind = false, from = null) {
  const all = allMoves(war).filter((one) => from === null || one.from === from);
  if (!all.length) return null;
  if (random() < (kind ? [0.92, 0.7] : [0.6, 0.25, 0.08, 0])[level]) return all[Math.floor(random() * all.length)];
  let best = [],
    top = -Infinity;
  for (const move of all) {
    const v = search(warStep(war, move), war.turn, DEEP[level] - 1, -Infinity, Infinity);
    if (v > top + 0.01) {
      top = v;
      best = [move];
    } else if (v > top - 0.01) best.push(move);
  }
  return best[Math.floor(random() * best.length)];
}
// What the hand shows him: a good move, never a silly one.
// `from` is the piece that he holds already.
export const warHint = (war, from = null) => warAnswer(war, 2, () => 0.99, false, from);
