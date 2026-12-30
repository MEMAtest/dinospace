// Three in a row. A board is nine places: 0 is empty, 1 is him, 2 is whoever sits opposite.
export const ROWS = Object.freeze([
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
]);
export const emptyRow = () => Array(9).fill(0);
export const places = (board) => board.flatMap((v, i) => (v ? [] : [i]));
// Who has three in a row, and where. `who` 0 means that nobody can go on.
export function result(board) {
  const line = ROWS.find(([a, b, c]) => board[a] && board[a] === board[b] && board[a] === board[c]);
  if (line) return { who: board[line[0]], line };
  return places(board).length ? null : { who: 0, line: [] };
}
export const turnOf = (board, first) => {
  const mine = board.filter((v) => v === 1).length,
    other = board.filter((v) => v === 2).length;
  return mine === other ? first : mine > other ? 2 : 1;
};
const put = (board, i, who) => board.map((v, j) => (j === i ? who : v));
// The place where `who` would finish a row now.
export const winning = (board, who) => places(board).find((i) => result(put(board, i, who))?.who === who) ?? null;

// How good a board is for the dinosaur, with everybody playing as well as they can. Each board is worked out once.
const known = new Map();
function worth(board, turn) {
  const id = `${turn}${board.join('')}`;
  if (known.has(id)) return known.get(id);
  const end = result(board),
    all = end ? [end.who === 2 ? 1 : end.who ? -1 : 0] : places(board).map((i) => worth(put(board, i, turn), 3 - turn)),
    value = turn === 2 ? Math.max(...all) : Math.min(...all);
  known.set(id, value);
  return value;
}
// All the places that are equally good for `who`, if everybody plays as well as they can.
export function bestPlaces(board, who) {
  const mine = who === 2 ? board : board.map((v) => (v ? 3 - v : 0)),
    all = places(mine).map((i) => ({ i, v: worth(put(mine, i, 2), 1) })),
    best = Math.max(...all.map(({ v }) => v));
  return all.filter(({ v }) => v === best).map(({ i }) => i);
}
// What the dinosaur does when it is easy to win against. 0: it only plays. 1: it sees rows, but not always.
export function dinoMove(board, level, random = Math.random) {
  const free = places(board),
    any = (list) => list[Math.floor(random() * list.length)];
  if (!free.length) return null;
  if (level === 0) return any(free);
  const win = winning(board, 2),
    stop = winning(board, 1);
  if (win !== null) return win;
  return stop !== null && random() < 0.7 ? stop : any(free);
}
