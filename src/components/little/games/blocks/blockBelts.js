// Conveyor belts: where each one leads, and where the things on it are after a while. Pure.
import { PIECE } from './blockCatalog.js';
import { key, occupied, SIX, tall } from './blockLogic.js';

const AHEAD = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];
export const PACE = 0.9; // squares in a second
// After the last belt: to its edge, down, a rest there, and gone. Then it comes again at the beginning.
const EDGE = 0.6,
  DOWN = 1.1,
  REST = 2.1,
  GONE = 2.4,
  COME = 0.3;
const isBelt = (b) => b?.k === 'belt';
const light = ({ k }) => PIECE[k].friend || (PIECE[k].loose && !PIECE[k].flat && !PIECE[k].rides && k !== 'wire');

// Every line: { cells, back, drop, items }. `back`: a round trip, and where it joins itself again.
// `drop`: how far down it goes after the last belt, or null when something is in the way there.
export function beltsOf(blocks, used = occupied(blocks)) {
  const at = (x, y, z) => used.get(key(x, y, z)),
    belts = blocks.map((_, i) => i).filter((i) => isBelt(blocks[i]));
  const next = (i) => {
    const b = blocks[i],
      [dx, dz] = AHEAD[b.r % 4];
    for (const dy of [0, 1, -1]) {
      const j = at(b.x + dx, b.y + dy, b.z + dz);
      if (isBelt(blocks[j]) && (blocks[j].r + 2) % 4 !== b.r % 4) return j;
    }
    return undefined;
  };
  const fed = new Set(belts.map(next)),
    lineOf = new Map(),
    lines = [];
  const follow = (head) => {
    const cells = [head];
    let back;
    for (let j = next(head); j !== undefined; j = next(j)) {
      if (cells.includes(j)) {
        back = cells.indexOf(j);
        break;
      }
      cells.push(j);
    }
    const line = { cells, back, drop: null, items: [], gone: 0 };
    if (back === undefined) {
      const b = blocks[cells.at(-1)],
        [dx, dz] = AHEAD[b.r % 4],
        [x, z] = [b.x + dx, b.z + dz];
      if (at(x, b.y + 1, z) === undefined) {
        let y = b.y + 1;
        while (y > 0 && at(x, y - 1, z) === undefined) y -= 1;
        line.drop = b.y + 1 - y;
      }
    }
    cells.forEach((j) => lineOf.has(j) || lineOf.set(j, line));
    lines.push(line);
  };
  belts.filter((i) => !fed.has(i)).forEach(follow);
  belts.forEach((i) => lineOf.has(i) || follow(i));
  // What stands on a belt goes along: anything light, and one block that nothing else holds.
  const alone = (b) =>
    SIX.every(([dx, dy, dz]) => {
      const o = blocks[at(b.x + dx, b.y + dy, b.z + dz)];
      return dy || !o || light(o) || o.k === 'belt';
    });
  const goes = (b) => light(b) || (!PIECE[b.k].flat && !PIECE[b.k].rides && b.k !== 'belt' && tall(b.k) === 1 && alone(b));
  const items = new Map();
  for (const i of belts) {
    const b = blocks[i],
      line = lineOf.get(i);
    for (let y = b.y + 1; ;) {
      const j = at(b.x, y, b.z);
      if (j === undefined || !goes(blocks[j])) break;
      items.set(j, { line, from: line.cells.indexOf(i) });
      line.items.push(j);
      y += tall(blocks[j].k);
    }
  }
  return { lines, lineOf, items };
}

// How far item `i` has come from where he put it: [dx, dy, dz, size].
export function carriedOn(blocks, { line, from }) {
  const { cells, back, drop } = line,
    last = cells.length - 1,
    here = (n) => blocks[cells[n]],
    home = here(from);
  let s = from + line.gone;
  if (back !== undefined) {
    // Round and round.
    const round = cells.length - back;
    if (s >= cells.length) s = back + ((s - back) % round);
    const n = Math.floor(s),
      a = here(n),
      b = here(n === last ? back : n + 1),
      u = s - n;
    return [a.x + (b.x - a.x) * u - home.x, a.y + (b.y - a.y) * u - home.y, a.z + (b.z - a.z) * u - home.z, 1];
  }
  const all = last + GONE + COME;
  s = ((s + COME) % all) - COME;
  if (s < 0) return [here(0).x - home.x, here(0).y - home.y, here(0).z - home.z, 1 + s / COME];
  if (s < last) {
    const n = Math.floor(s),
      a = here(n),
      b = here(n + 1),
      u = s - n;
    return [a.x + (b.x - a.x) * u - home.x, a.y + (b.y - a.y) * u - home.y, a.z + (b.z - a.z) * u - home.z, 1];
  }
  const u = s - last,
    end = here(last),
    [dx, dz] = AHEAD[end.r % 4],
    fall = drop === null ? 0 : Math.min(1, Math.max(0, (u - EDGE) / (DOWN - EDGE))),
    along = drop === null ? 0 : Math.min(EDGE, u) + fall * (1 - EDGE),
    size = u < REST ? 1 : Math.max(0, 1 - (u - REST) / (GONE - REST));
  return [end.x + dx * along - home.x, end.y - fall * fall * (drop ?? 0) - home.y, end.z + dz * along - home.z, size];
}
