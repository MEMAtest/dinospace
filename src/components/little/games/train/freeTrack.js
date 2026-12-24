// "My own" railway without any drawing: a 14 x 10 board where each square
// remembers which of its sides are joined, plus whatever the child has put
// down. Every shape is allowed. Nothing here touches the screen.
export const COLS = 14;
export const ROWS = 10;
export const CELL = 2;
export const SIZE = COLS * ROWS;
export const cellOf = (row, col) => row * COLS + col;
export const rowOf = (cell) => Math.floor(cell / COLS);
export const colOf = (cell) => cell % COLS;
export const centre = (cell) => ({ x: (colOf(cell) - (COLS - 1) / 2) * CELL, z: (rowOf(cell) - (ROWS - 1) / 2) * CELL });
export const cellAt = (x, z) => {
  const col = Math.round(x / CELL + (COLS - 1) / 2), row = Math.round(z / CELL + (ROWS - 1) / 2);
  return col >= 0 && col < COLS && row >= 0 && row < ROWS ? cellOf(row, col) : -1;
};

// Sides are north, east, south, west.
export const SIDES = Object.freeze([{ x: 0, z: -1 }, { x: 1, z: 0 }, { x: 0, z: 1 }, { x: -1, z: 0 }]);
export const bit = (side) => 1 << side;
export const opposite = (side) => (side + 2) % 4;
export const sidesOf = (mask) => [0, 1, 2, 3].filter((side) => mask & bit(side));
export function neighbour(cell, side) {
  const row = rowOf(cell) + SIDES[side].z, col = colOf(cell) + SIDES[side].x;
  return col >= 0 && col < COLS && row >= 0 && row < ROWS ? cellOf(row, col) : -1;
}
export const sideTowards = (a, b) => [0, 1, 2, 3].find((side) => neighbour(a, side) === b) ?? -1;

// Things which stand on a railway rather than beside it.
export const ON_TRACK = Object.freeze(['station', 'bridge', 'tunnel', 'crossing']);
// These only snap onto straight track when they are put down.
const STRAIGHT = ['tunnel', 'crossing'];
export const isStraight = (mask) => mask === (bit(0) | bit(2)) || mask === (bit(1) | bit(3));
export const THINGS = Object.freeze({
  city: ['tower', 'house', 'shop', 'park', 'lights', 'road'],
  meadow: ['tree', 'house', 'mill', 'sheep', 'flowers', 'barn'],
  dino: ['tree', 'volcano', 'dinosaur', 'rocks', 'eggs'],
  snow: ['tree', 'igloo', 'snowman', 'house', 'penguin'],
  beach: ['tree', 'umbrella', 'castle', 'hut', 'boat', 'lighthouse'],
  jungle: ['tree', 'temple', 'hut', 'flowers', 'tiger', 'monkey'],
  moon: ['crater', 'dome', 'rocket', 'crystal', 'rover', 'alien'],
  candy: ['tree', 'gumdrops', 'gingerbread', 'icecream', 'cane'],
});
export const thingsFor = (land) => [...ON_TRACK, ...(THINGS[land] ?? [])];
// A road is ground: rails may run over it and make a level crossing.
export const blocks = (kind) => Boolean(kind) && kind !== 'road' && !ON_TRACK.includes(kind);

// `over` remembers, for a square where two lines cross on a bridge, which of
// the two is on top: 0 for north to south, 1 for east to west. A crossing
// without it is flat, as every crossing in an older save is.
export const emptyBoard = () => ({ mask: Array(SIZE).fill(0), things: {}, over: {} });

// ---- bridges over other track -------------------------------------------
export const LIFT = 1.85; // high enough for a train to pass underneath
const FLAT = 0.6, FOOT = 3; // from the middle of the bridge: deck, then ramp
const ramp = (distance) => LIFT * Math.max(0, Math.min(1, (FOOT - distance) / (FOOT - FLAT)));
const highSide = (over, cell, side) => over[cell] === side % 2;
// A square with a ramp on it, or the bridge itself.
export const isRaised = (board, cell) => board.over?.[cell] !== undefined
  || sidesOf(board.mask[cell]).some((side) => { const next = neighbour(cell, side); return next >= 0 && highSide(board.over ?? {}, next, side); });
// How high the rails are `t` of the way along a leg from side `a` to side `b`
// (null at a buffer), which is `length` long.
export function riseAt(board, cell, a, b, t, length) {
  const over = board.over;
  if (!over) return 0;
  if (over[cell] !== undefined) {
    const side = a ?? b;
    if (side % 2 !== over[cell]) return 0;
    const near = t < 0.5 ? a : b, next = near === null ? -1 : neighbour(cell, near);
    return next >= 0 && highSide(over, next, near) ? LIFT : ramp(Math.abs(t - 0.5) * 2);
  }
  let height = 0;
  for (const [side, away] of [[a, t], [b, 1 - t]]) {
    if (side === null) continue;
    const next = neighbour(cell, side);
    // A curve comes down to the ground by its far edge, however long it is.
    if (next >= 0 && highSide(over, next, side)) height = Math.max(height, ramp(1 + away * (a === null || b === null ? length : CELL)));
  }
  return height;
}
// Which line may go over at a square where four ways meet, or undefined if it
// has to stay flat. `first` is the line which was drawn last.
function overFor(board, mask, cell, first) {
  return [first, 1 - first].find((axis) => [0, 1, 2, 3].every((side) => {
    const next = neighbour(cell, side);
    if (next < 0 || !(mask[next] & bit(opposite(side)))) return true;
    if (board.over[next] !== undefined) return (side % 2 === axis) === highSide(board.over, next, side);
    // A ramp has no room for a platform, a tunnel or a crossing.
    return side % 2 !== axis || !ON_TRACK.includes(board.things[next]);
  }));
}
export const isEmpty = (board) => board.mask.every((mask) => !mask) && !Object.keys(board.things).length;

// Join two squares side by side. Returns the same board if nothing changed and
// null if something is in the way.
export function connect(board, a, b) {
  const side = sideTowards(a, b);
  if (side < 0) return null;
  const back = opposite(side);
  if (board.mask[a] & bit(side)) return board;
  for (const [cell, way] of [[a, side], [b, back]]) {
    const kind = board.things[cell];
    if (blocks(kind)) return null;
    // Stations, bridges and tunnels never grow points.
    if (ON_TRACK.includes(kind) && sidesOf(board.mask[cell] | bit(way)).length > 2) return null;
  }
  const mask = [...board.mask];
  mask[a] |= bit(side);
  mask[b] |= bit(back);
  const over = { ...board.over };
  // Drawing across another line carries the new one over it.
  for (const [cell, way] of [[a, side], [b, back]]) {
    if (mask[cell] !== 15 || board.mask[cell] === 15) continue;
    const axis = overFor(board, mask, cell, way % 2);
    if (axis !== undefined) over[cell] = axis;
  }
  return { mask, things: board.things, over };
}

// Lay track along a list of squares.
export const lay = (board, cells) => cells.reduce((made, cell, i) => (i ? connect(made, cells[i - 1], cell) ?? made : made), board);

export function erase(board, cell) {
  if (cell < 0 || (!board.mask[cell] && !board.things[cell])) return board;
  const mask = [...board.mask], things = { ...board.things }, over = { ...board.over };
  delete things[cell];
  delete over[cell];
  for (const side of sidesOf(mask[cell])) {
    const next = neighbour(cell, side);
    if (next < 0) continue;
    mask[next] &= ~bit(opposite(side));
    delete over[next];
    if (things[next] === 'crossing' && !isStraight(mask[next])) delete things[next];
    // A station or bridge goes with the last of its track.
    if (!mask[next] && ON_TRACK.includes(things[next])) delete things[next];
  }
  mask[cell] = 0;
  return { mask, things, over };
}

// The square a tap on `cell` really means for this thing, or -1.
export function spotFor(board, cell, kind) {
  if (cell < 0) return -1;
  if (ON_TRACK.includes(kind)) {
    const fits = (at) => {
      const n = sidesOf(board.mask[at]).length;
      if (STRAIGHT.includes(kind) ? !isStraight(board.mask[at]) : kind === 'station' ? n !== 1 && n !== 2 : n !== 2) return false;
      return !isRaised(board, at);
    };
    if (board.mask[cell]) return board.things[cell] === kind || fits(cell) ? cell : -1;
    // Beside the line counts, so small fingers need not be exact.
    return [0, 1, 2, 3].map((side) => neighbour(cell, side)).find((at) => at >= 0 && board.mask[at] && fits(at) && !ON_TRACK.includes(board.things[at])) ?? -1;
  }
  return board.mask[cell] && kind !== 'road' ? -1 : cell;
}
export function put(board, cell, kind) {
  const at = spotFor(board, cell, kind);
  if (at < 0) return null;
  return board.things[at] === kind ? board : { mask: board.mask, things: { ...board.things, [at]: kind }, over: board.over };
}

// ---- which squares hang together ----------------------------------------
export function lines(board) {
  const seen = new Set(), found = [];
  for (let start = 0; start < SIZE; start += 1) {
    if (!board.mask[start] || seen.has(start)) continue;
    const cells = [start];
    seen.add(start);
    for (let i = 0; i < cells.length; i += 1) for (const side of sidesOf(board.mask[cells[i]])) {
      const next = neighbour(cells[i], side);
      if (next >= 0 && board.mask[next] && !seen.has(next)) { seen.add(next); cells.push(next); }
    }
    found.push(cells);
  }
  return found.sort((a, b) => b.length - a.length);
}

// The squares a train can get to from here: it goes straight over where four
// ways meet, so the other line of a bridge or crossroad is not its own.
export function routeFrom(board, start) {
  const cells = new Set([start]), seen = new Set(), todo = sidesOf(board.mask[start] ?? 0).map((side) => [start, side]);
  while (todo.length) {
    const [cell, side] = todo.pop(), next = neighbour(cell, side);
    if (next < 0 || !(board.mask[next] & bit(opposite(side))) || seen.has(next * 4 + opposite(side))) continue;
    seen.add(next * 4 + opposite(side));
    cells.add(next);
    for (const way of board.mask[next] === 15 ? [side] : sidesOf(board.mask[next] & ~bit(opposite(side)))) todo.push([next, way]);
  }
  return cells;
}

// Three joined sides: a straight way through and one way off it.
export function pointsAt(mask) {
  const sides = sidesOf(mask);
  if (sides.length !== 3) return null;
  const branch = sides.find((side) => !(mask & bit(opposite(side))));
  return { through: sides.filter((side) => side !== branch), branch };
}

// ---- a finger on the board ----------------------------------------------
// The squares a finger goes through, one side step at a time. A row or column
// changes only once the finger is clearly past the edge, so a wobbly line along
// an edge does not make a tangle. `from` and `to` are places on the ground.
export function trace(last, from, to) {
  const cells = [], clear = 0.58;
  const steps = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.z - from.z) / (CELL * 0.12)));
  let at = last;
  for (let i = 1; i <= steps; i += 1) {
    const x = from.x + (to.x - from.x) * i / steps, z = from.z + (to.z - from.z) * i / steps;
    if (cellAt(x, z) < 0) continue;
    if (at < 0) { at = cellAt(x, z); cells.push(at); continue; }
    let row = rowOf(at), col = colOf(at);
    const across = x / CELL + (COLS - 1) / 2, down = z / CELL + (ROWS - 1) / 2;
    const wantCol = Math.abs(across - col) > clear ? Math.max(0, Math.min(COLS - 1, Math.round(across))) : col;
    const wantRow = Math.abs(down - row) > clear ? Math.max(0, Math.min(ROWS - 1, Math.round(down))) : row;
    // A jump across a corner is filled in along the longer way first.
    while (row !== wantRow || col !== wantCol) {
      if (Math.abs(wantCol - col) >= Math.abs(wantRow - row)) col += Math.sign(wantCol - col); else row += Math.sign(wantRow - row);
      at = cellOf(row, col);
      cells.push(at);
    }
  }
  return cells;
}

// ---- ready-made pieces --------------------------------------------------
const run = (...corners) => corners.slice(1).reduce((cells, [r, c]) => {
  let [row, col] = cells[cells.length - 1];
  while (row !== r || col !== c) { row += Math.sign(r - row); col += Math.sign(c - col); cells.push([row, col]); }
  return cells;
}, [corners[0]]);
// A number stands for one of the land's own things: a tower here, an igloo there.
export const PIECES = Object.freeze([
  { id: 'loop', rows: 4, cols: 5, way: run([0, 0], [0, 4], [3, 4], [3, 0], [0, 0]), things: [[1, 1, 0], [1, 2, 1], [1, 3, 0], [2, 1, 2], [2, 3, 3], [0, 2, 'station'], [3, 2, 'station'], [2, 4, 'tunnel'], [1, 0, 'crossing']] },
  // Round one way, over the bridge in the middle, round the other.
  { id: 'eight', rows: 5, cols: 5, way: run([2, 2], [0, 2], [0, 0], [2, 0], [2, 4], [4, 4], [4, 2], [2, 2]), things: [[1, 1, 3], [3, 3, 1]] },
  { id: 'halt', rows: 1, cols: 6, way: run([0, 0], [0, 5]), things: [[0, 1, 'station'], [0, 4, 'station']] },
]);

// Put a ready-made piece where there is nothing, keeping one square clear
// round it if possible. Returns { board, cells } or null.
export function addPiece(board, piece, land = 'meadow') {
  const free = (row, col) => row < 0 || col < 0 || row >= ROWS || col >= COLS || (!board.mask[cellOf(row, col)] && !board.things[cellOf(row, col)]);
  const inside = (row, col) => row >= 0 && col >= 0 && row < ROWS && col < COLS;
  for (const gap of [1, 0]) {
    const spots = [];
    for (let row = 0; row + piece.rows <= ROWS; row += 1) for (let col = 0; col + piece.cols <= COLS; col += 1) {
      let clear = true;
      for (let r = -gap; clear && r < piece.rows + gap; r += 1) for (let c = -gap; clear && c < piece.cols + gap; c += 1) clear = free(row + r, col + c) && (r < 0 || c < 0 || r >= piece.rows || c >= piece.cols || inside(row + r, col + c));
      if (clear) spots.push([row, col, Math.abs(row + (piece.rows - 1) / 2 - (ROWS - 1) / 2) * 1.4 + Math.abs(col + (piece.cols - 1) / 2 - (COLS - 1) / 2)]);
    }
    if (!spots.length) continue;
    const [row, col] = spots.sort((a, b) => a[2] - b[2])[0];
    const cells = piece.way.map(([r, c]) => cellOf(row + r, col + c));
    let made = lay(board, cells);
    for (const [r, c, kind] of piece.things) made = put(made, cellOf(row + r, col + c), typeof kind === 'number' ? THINGS[land][kind] : kind) ?? made;
    return { board: made, cells: [...new Set(cells)] };
  }
  return null;
}
