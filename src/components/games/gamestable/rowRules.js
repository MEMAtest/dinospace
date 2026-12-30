// Rows on any board: how big it is, how many in a row win, and whether old pieces melt away.
// `rules`: { size, need, keep }. A game: { board, order, turn, moves }: `order` lists the pieces from the oldest to the newest.
import { dinoMove } from './threeRow.js';

const known = new Map();
export function rowsOf({ size, need }) {
  const id = `${size}-${need}`;
  if (known.has(id)) return known.get(id);
  const out = [];
  for (let y = 0; y < size; y += 1)
    for (let x = 0; x < size; x += 1)
      for (const [dx, dy] of [
        [1, 0],
        [0, 1],
        [1, 1],
        [-1, 1],
      ]) {
        const ex = x + dx * (need - 1),
          ey = y + dy * (need - 1);
        if (ex < 0 || ex >= size || ey >= size) continue;
        out.push(Array.from({ length: need }, (_, i) => (y + dy * i) * size + x + dx * i));
      }
  known.set(id, out);
  return out;
}
export const newRow = ({ size }, first = 1) => ({ board: Array(size * size).fill(0), order: [], turn: first, moves: 0 });
export const freeOf = ({ board }) => board.flatMap((v, i) => (v ? [] : [i]));
const LONG = 60; // a game where pieces melt could go on for ever
// Who has won, and with which row. `who` 0: nobody can.
export function rowOver(rules, game) {
  const line = rowsOf(rules).find((row) => game.board[row[0]] && row.every((i) => game.board[i] === game.board[row[0]]));
  if (line) return { who: game.board[line[0]], line };
  return !game.board.includes(0) || game.moves >= LONG ? { who: 0, line: [] } : null;
}
// The piece of `who` that melts when he puts down another one.
export const oldest = (rules, { board, order }, who) => {
  const mine = order.filter((i) => board[i] === who);
  return rules.keep && mine.length >= rules.keep ? mine[0] : null;
};
export function playRow(rules, game, i) {
  const who = game.turn,
    gone = oldest(rules, game, who);
  return {
    board: game.board.map((v, j) => (j === i ? who : j === gone ? 0 : v)),
    order: [...game.order.filter((j) => j !== gone), i],
    turn: 3 - who,
    moves: game.moves + 1,
  };
}
// The place where `who` would win now.
export const winAt = (rules, game, who) =>
  freeOf(game).find((i) => rowOver(rules, playRow(rules, { ...game, turn: who }, i))?.who === who) ?? null;
// How much a place is worth: rows that are still open, the fuller the better.
function good(rules, { board }, i) {
  let sum = 0;
  for (const row of rowsOf(rules)) {
    if (!row.includes(i)) continue;
    const mine = row.filter((j) => board[j] === 2).length,
      his = row.filter((j) => board[j] === 1).length;
    if (!his) sum += 1 + 4 ** mine;
    if (!mine) sum += 0.9 * 4 ** his;
  }
  return sum;
}
// What the friend on the other side does. 0: it only plays. 1: it sees rows. 2: it thinks, but not always.
export function friendMove(rules, game, level, random = Math.random) {
  const free = freeOf(game),
    any = (list) => list[Math.floor(random() * list.length)];
  if (!free.length) return null;
  if (rules.size === 3 && !rules.keep) return dinoMove(game.board, level, random);
  if (level === 0) return any(free);
  const win = winAt(rules, game, 2),
    stop = winAt(rules, game, 1);
  if (win !== null) return win;
  if (stop !== null && (level === 2 || random() < 0.7)) return stop;
  const best = free.map((i) => [i, good(rules, game, i)]).sort((a, b) => b[1] - a[1]);
  return any(best.slice(0, level === 2 ? 2 : Math.ceil(best.length / 2)).map(([i]) => i));
}
