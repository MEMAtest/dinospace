// The peg wall without any drawing: a grid of squares, the parts that snap on
// to it, and which neighbours join up. Everything here is pure.
export const SIZES = Object.freeze({ little: Object.freeze({ cols: 5, rows: 5 }), big: Object.freeze({ cols: 7, rows: 6 }) });
// The wall for building whatever he likes has more room.
export const OWN_SIZES = Object.freeze({ little: Object.freeze({ cols: 6, rows: 6 }), big: Object.freeze({ cols: 8, rows: 7 }) });
export const sizeFor = (big, own = false) => (own ? OWN_SIZES : SIZES)[big ? 'big' : 'little'];

// Askia has eight of them. Amari has them all. (Saved by their place in this list: new ones go at the end.)
export const KINDS = Object.freeze(['ramp', 'loop', 'music', 'bell', 'funnel', 'bouncer', 'wheel', 'splitter', 'tunnel', 'boost', 'balloon', 'cannon']);
const LITTLE = Object.freeze(['ramp', 'loop', 'music', 'bell', 'funnel', 'bouncer', 'tunnel', 'balloon']);
export const kindsFor = (big) => (big ? KINDS : LITTLE);
// These hold the marble while it rolls along. Side by side, and leaning the
// same way, they join into one long slope.
const CARRIES = new Set(['ramp', 'loop', 'music', 'tunnel', 'boost']);
export const carries = (part) => Boolean(part) && CARRIES.has(part.kind);
// A tap turns these round. A tap on the others plays them instead.
const TURNS = new Set([...CARRIES, 'bouncer', 'wheel', 'splitter', 'balloon', 'cannon']);
export const turns = (kind) => TURNS.has(kind);

export const cellOf = (size, row, col) => row * size.cols + col;
export const rowOf = (size, cell) => Math.floor(cell / size.cols);
export const colOf = (size, cell) => cell % size.cols;
export const inside = (size, row, col) => row >= 0 && row < size.rows && col >= 0 && col < size.cols;
// One square is one unit. The middle of the wall is the middle of the world.
export const xOf = (size, col) => col - (size.cols - 1) / 2;
export const yOf = (size, row) => (size.rows - 1) / 2 - row;
export const middle = (size, cell) => ({ x: xOf(size, colOf(size, cell)), y: yOf(size, rowOf(size, cell)) });
export const cellAt = (size, x, y) => {
  const col = Math.round(x + (size.cols - 1) / 2), row = Math.round((size.rows - 1) / 2 - y);
  return inside(size, row, col) ? cellOf(size, row, col) : -1;
};

export const bare = (size) => Object.freeze(Array(size.cols * size.rows).fill(null));
export const part = (kind, dir = 1) => Object.freeze({ kind, dir: dir < 0 ? -1 : 1 });
export const same = (a, b) => a === b || Boolean(a && b && a.kind === b.kind && (a.dir === b.dir || !turns(a.kind)));
export const put = (parts, cell, next) => Object.freeze(parts.map((old, i) => (i === cell ? next : old)));
export const count = (parts) => parts.reduce((n, one) => n + (one ? 1 : 0), 0);

// The whole slope that a square belongs to, from its high end to its low end.
export function laneAt(size, parts, cell) {
  const { dir } = parts[cell], row = rowOf(size, cell), here = colOf(size, cell);
  const joins = (col) => inside(size, row, col) && carries(parts[cellOf(size, row, col)]) && parts[cellOf(size, row, col)].dir === dir;
  let first = here, last = here;
  while (joins(first - dir)) first -= dir;
  while (joins(last + dir)) last += dir;
  return { row, dir, first, last, n: Math.abs(last - first) + 1 };
}

// The way a new part should face, before anybody turns it: carry on a slope
// that is already there, otherwise send the marble towards the open side.
export function facing(size, parts, cell, kind, { from = 0, towards = null } = {}) {
  const row = rowOf(size, cell), col = colOf(size, cell);
  if (CARRIES.has(kind)) {
    for (const side of [-1, 1]) { const next = inside(size, row, col + side) ? parts[cellOf(size, row, col + side)] : null; if (carries(next)) return next.dir; }
    if (from) return from > 0 ? -1 : 1;
  }
  const goal = towards ?? (size.cols - 1) / 2;
  if (Math.abs(goal - col) > 0.6) return goal > col ? 1 : -1;
  return from > 0 ? -1 : 1;
}
