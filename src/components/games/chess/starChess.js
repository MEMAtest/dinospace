// How each chess piece moves, learned by collecting stars on a small board.
export const PIECES = Object.freeze(['rook', 'bishop', 'queen', 'king', 'knight', 'pawn']);
export const BOARDS = 3; // for each piece
const STRAIGHT = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
  ],
  SLANT = [
    [1, -1],
    [1, 1],
    [-1, 1],
    [-1, -1],
  ],
  WAYS = {
    rook: [STRAIGHT, 9],
    bishop: [SLANT, 9],
    queen: [[...STRAIGHT, ...SLANT], 9],
    king: [[...STRAIGHT, ...SLANT], 1],
    knight: [
      [
        [1, -2],
        [2, -1],
        [2, 1],
        [1, 2],
        [-1, 2],
        [-2, 1],
        [-2, -1],
        [-1, -2],
      ],
      1,
    ],
  };
// Everywhere the piece at `from` can go. A star is something to take, a rock is in the way.
export function movesFor({ size, piece, stars = [], rocks = [] }, from) {
  const x = from % size,
    y = Math.floor(from / size),
    on = (a, b) => a >= 0 && b >= 0 && a < size && b < size,
    out = [];
  if (piece === 'pawn') {
    // Forward when the way is free, slanting only to take something.
    if (on(x, y - 1) && !stars.includes(from - size) && !rocks.includes(from - size)) out.push(from - size);
    for (const s of [-1, 1]) if (on(x + s, y - 1) && stars.includes(from - size + s)) out.push(from - size + s);
    return out;
  }
  const [ways, far] = WAYS[piece];
  for (const [dx, dy] of ways)
    for (let n = 1; n <= far && on(x + dx * n, y + dy * n); n += 1) {
      const to = (y + dy * n) * size + x + dx * n;
      if (rocks.includes(to)) break;
      out.push(to);
      if (stars.includes(to)) break;
    }
  return out;
}
const SIZES = { small: [4, 4, 5], big: [5, 5, 6] };
// A board that can always be finished: the stars lie on a way that the piece can really go.
export function makeBoard(piece, n, little, random = Math.random) {
  const size = SIZES[little ? 'small' : 'big'][n],
    many = Math.min(size - 1, (little ? 2 : 3) + n),
    any = (list) => list[Math.floor(random() * list.length)];
  for (let go = 0; go < 200; go += 1) {
    const start = piece === 'pawn' ? size * (size - 1) + Math.floor(random() * size) : Math.floor(random() * size * size),
      stars = [];
    let at = start;
    if (piece === 'pawn') {
      // Up the board to the last row; a star wherever it goes slanting.
      for (let y = size - 1; y > 0; y -= 1) {
        const x = at % size,
          ways = [-1, 1].filter((s) => x + s >= 0 && x + s < size);
        if (stars.length < many && (random() < 0.7 || y <= many - stars.length)) {
          at += any(ways) - size;
          stars.push(at);
        } else at -= size;
      }
      // No star may stand right in front of it on the way.
      const board = { size, piece, stars, rocks: [], start };
      if (stars.length === many && solve(board)) return board;
      continue;
    }
    const seen = [start];
    for (let i = 0; i < many; i += 1) {
      const to = movesFor({ size, piece, stars: [], rocks: [] }, at).filter((one) => !seen.includes(one));
      if (!to.length) break;
      // Not always the place next door.
      const farther = to.filter((one) => Math.abs((one % size) - (at % size)) > 1 || Math.abs(one - at) >= size * 2);
      at = any(farther.length && random() < 0.75 ? farther : to);
      seen.push(at);
      stars.push(at);
    }
    if (stars.length < many) continue;
    const spare = Array.from({ length: size * size }, (_, i) => i).filter((i) => !seen.includes(i)),
      rocks = n === 2 && !little ? [any(spare)] : [],
      board = { size, piece, stars, rocks, start };
    if (reachesAll(board)) return board;
  }
  return { size, piece, start: size * size - 1 - Math.floor(size / 2), stars: [Math.floor(size / 2) + size], rocks: [] };
}
// Every star can be fetched, in whatever order he likes: a piece that is no pawn can always go back.
export function reachesAll(board) {
  const open = { ...board, stars: [] },
    seen = new Set([board.start]);
  for (const at of seen) movesFor(open, at).forEach((to) => seen.add(to));
  return board.stars.every((one) => seen.has(one));
}
// The first step of the shortest way to a star, or null when there is none.
export function solve(board, from = board.start, stars = board.stars) {
  const all = { ...board, stars };
  if (board.piece === 'pawn') {
    // It cannot go back, so every star must still be ahead of it.
    if (!stars.length) return { to: movesFor(all, from)[0] ?? null };
    for (const to of movesFor(all, from)) {
      const left = stars.filter((one) => one !== to);
      if (!left.length || solve(board, to, left)) return { to };
    }
    return null;
  }
  const back = new Map([[from, null]]),
    line = [from];
  while (line.length) {
    const at = line.shift();
    if (stars.includes(at)) {
      let step = at;
      while (back.get(step) !== from) step = back.get(step);
      return { to: step };
    }
    for (const to of movesFor(all, at)) {
      if (back.has(to)) continue;
      back.set(to, at);
      line.push(to);
    }
  }
  return null;
}
