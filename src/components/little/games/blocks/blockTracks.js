// Track, roads and water: how the pieces join up, and which shape each one is drawn as.
// `l` on a flat block says which sides it is joined on: 1 for +x, 2 for +z, 4 for -x, 8 for -z.
import { MAX_BLOCKS, PIECE } from './blockCatalog.js';
import { canPlace, flatKey, occupied } from './blockLogic.js';

export const WAYS = Object.freeze([
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
]);
const back = (d) => (d + 2) % 4;
const has = (b, d) => Boolean((b.l ?? 0) & (1 << d));
const isLine = (b) => PIECE[b?.k]?.flat && b.k !== 'water';

// The piece next door on side d: level with it, one step up or one step down.
function nextTo(blocks, used, b, d) {
  const [dx, dz] = WAYS[d];
  for (const dy of [0, 1, -1]) {
    const j = used.get(flatKey(b.x + dx, b.y + dy, b.z + dz));
    if (j !== undefined && blocks[j].k === b.k) return j;
  }
  return undefined;
}

// Which neighbours a piece really leads to: [the one on +x, +z, -x, -z], undefined where there is none.
export function joins(blocks, i, used = occupied(blocks)) {
  const b = blocks[i];
  return WAYS.map((_, d) => {
    const j = nextTo(blocks, used, b, d);
    if (j === undefined) return undefined;
    if (b.k === 'water') return blocks[j].y === b.y ? j : undefined;
    return has(b, d) && has(blocks[j], back(d)) ? j : undefined;
  });
}
const count = (list) => list.filter((j) => j !== undefined).length;

// Joins piece i to whatever it should lead to: the piece his finger came from, then any
// loose end beside it. A line never joins one it only runs alongside.
export function join(blocks, i, { from, ends = true } = {}) {
  if (!isLine(blocks[i])) return blocks;
  const used = occupied(blocks),
    next = blocks.slice();
  const tie = (d, j) => {
    next[i] = { ...next[i], l: (next[i].l ?? 0) | (1 << d) };
    next[j] = { ...next[j], l: (next[j].l ?? 0) | (1 << back(d)) };
  };
  const sides = WAYS.map((_, d) => [d, nextTo(next, used, next[i], d)]).filter(([, j]) => j !== undefined);
  const came = sides.find(([, j]) => j === from);
  if (came) tie(...came);
  if (!ends) return next;
  const now = () => joins(next, i, used);
  // Straight on is best, then a bend; two joins make a line.
  const open = sides.filter(([d, j]) => now()[d] === undefined && count(joins(next, j, used)) < 2);
  open.sort(([a], [b]) => Number(now()[back(b)] !== undefined) - Number(now()[back(a)] !== undefined));
  for (const [d, j] of open) if (count(now()) < 2) tie(d, j);
  // Only next to the middle of a line: that makes a junction.
  if (!count(now()) && sides.length) tie(...sides[0]);
  return next;
}

// Joins the end of a line to another loose end, if either one points straight at the other.
export function close(blocks, i) {
  const used = occupied(blocks);
  if (!isLine(blocks[i])) return blocks;
  const mine = joins(blocks, i, used);
  if (count(mine) > 1) return blocks;
  const free = WAYS.map((_, d) => [d, nextTo(blocks, used, blocks[i], d)]).filter(([d, j]) => {
    if (j === undefined || mine[d] !== undefined) return false;
    const theirs = joins(blocks, j, used);
    if (count(theirs) > 1) return false;
    return !count(theirs) || theirs[d] !== undefined || mine[back(d)] !== undefined;
  });
  const [best] = free.sort(([a], [z]) => Number(mine[back(z)] !== undefined) - Number(mine[back(a)] !== undefined));
  if (!best) return blocks;
  const [d, j] = best,
    next = blocks.slice();
  next[i] = { ...next[i], l: (next[i].l ?? 0) | (1 << d) };
  next[j] = { ...next[j], l: (next[j].l ?? 0) | (1 << back(d)) };
  return next;
}

// Puts one block down, and joins it up if it is flat.
export function add(blocks, b, size) {
  if (!canPlace(blocks, b, size)) return null;
  const next = [...blocks, b];
  return isLine(b) ? join(next, next.length - 1) : next;
}

// Lays a line under his finger, from one square to another. Returns { blocks, at } or null.
export function lay(blocks, piece, from, to, size) {
  let next = blocks;
  let last = from ? next.findIndex((b) => b.k === piece.k && b.x === from[0] && b.y === from[1] && b.z === from[2]) : -1;
  const cells = [];
  if (!from) cells.push(to);
  else {
    let [x, y, z] = from;
    const far = Math.abs(to[0] - x) + Math.abs(to[2] - z);
    if (!far || Math.abs(to[1] - y) > 1) return null;
    const wide = Math.abs(to[0] - x) >= Math.abs(to[2] - z);
    // A fence stands along the way he draws it.
    const along = (axis) => ({ ...(piece.k === 'fence' ? { r: axis ? 1 : 0 } : {}) });
    if (piece.k === 'fence') next = next.map((b, i) => (i === last ? { ...b, ...along(wide ? 0 : 2) } : b));
    const step = (axis) => {
      if (axis === 0) x += Math.sign(to[0] - x);
      else z += Math.sign(to[2] - z);
      // Down at once, but up only at the very end.
      if (to[1] < y || (x === to[0] && z === to[2])) y = to[1];
      cells.push([x, y, z, along(axis)]);
    };
    while (x !== to[0] || z !== to[2]) step((wide && x !== to[0]) || z === to[2] ? 0 : 2);
  }
  for (const [x, y, z, way] of cells) {
    let i = next.findIndex((b) => b.k === piece.k && b.x === x && b.y === y && b.z === z);
    if (i < 0) {
      if (next.length >= MAX_BLOCKS || !canPlace(next, { ...piece, x, y, z }, size))
        return next === blocks ? null : { blocks: next, at: last };
      next = [...next, { ...piece, x, y, z, ...way, ...(isLine(piece) ? { l: 0 } : {}) }];
      i = next.length - 1;
    }
    next = join(next, i, { from: last >= 0 ? last : undefined, ends: false });
    // Now that the line has a direction, its beginning can join what is behind it.
    if (last >= 0) next = close(next, last);
    last = i;
  }
  return { blocks: next, at: last };
}

// The shape to draw: straight, bend, three ways, four ways or a slope, and which way round.
export function formOf(blocks, i, used) {
  const b = blocks[i];
  if (b.k === 'water') return { k: 'water', r: 0 };
  const list = joins(blocks, i, used);
  const sides = [0, 1, 2, 3].filter((d) => list[d] !== undefined);
  const up = sides.find((d) => blocks[list[d]].y > b.y);
  if (up !== undefined) return { k: `${b.k}.slope`, r: up };
  if (!sides.length) return { k: b.k, r: b.r };
  if (sides.length === 1) return { k: b.k, r: sides[0] };
  if (sides.length === 4) return { k: `${b.k}.cross`, r: 0 };
  if (sides.length === 3) return { k: `${b.k}.three`, r: ([0, 1, 2, 3].find((d) => !sides.includes(d)) + 1) % 4 };
  if (sides[1] - sides[0] === 2) return { k: b.k, r: sides[0] };
  return { k: `${b.k}.bend`, r: sides[0] === 0 && sides[1] === 3 ? 3 : sides[0] };
}

// Turning a piece of track turns its joins with it.
export const turnJoins = (l = 0, q = 1) => {
  let next = l;
  for (let i = 0; i < q; i += 1) next = ((next << 1) | (next >> 3)) & 15;
  return next;
};

// Which way a train, car or boat should face on the piece under it, or null if there is none.
export function facing(blocks, b, used = occupied(blocks)) {
  const rides = PIECE[b.k]?.rides;
  const i = rides ? used.get(flatKey(b.x, b.y, b.z)) : undefined;
  if (i === undefined || blocks[i].k !== rides) return null;
  const list = joins(blocks, i, used);
  const ways = [0, 1, 2, 3].filter((d) => list[d] !== undefined);
  if (!ways.length) return blocks[i].r;
  // Coupled up behind the next one along, it faces the same way.
  for (const d of ways) {
    const other = blocks.find(
      (o) => PIECE[o.k].rides === rides && o.x === blocks[list[d]].x && o.y === blocks[list[d]].y && o.z === blocks[list[d]].z,
    );
    if (other) return other.r % 2 === d % 2 ? other.r : d;
  }
  return ways[0];
}
