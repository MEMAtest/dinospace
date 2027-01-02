// Pure rules of the block board: placing, pointing at, grouping and copying.
// A block is { k: piece, x, y, z, c: colour, r: quarter turn } in grid cells. A flat
// piece also has { l: which sides it is joined on }, see blockTracks.js.
import { MAX_BLOCKS, MAX_HEIGHT, PIECE } from './blockCatalog.js';

export const tall = (kind) => PIECE[kind]?.tall ?? 1;
export const FLAT = 0.12; // how thick a flat piece is
export const key = (x, y, z) => `${x},${y},${z}`;
// Flat pieces have a layer of their own, so a train can stand on its track.
export const flatKey = (x, y, z) => `~${x},${y},${z}`;
const shares = (kind) => Boolean(PIECE[kind]?.rides || PIECE[kind]?.open);
// Anything can be built on water, and it floats. Only friends who cannot swim stay out of it.
export const together = (kind, flat) => shares(kind) || (flat === 'water' && (!PIECE[kind].friend || Boolean(PIECE[kind].swims)));

export function occupied(blocks) {
  const map = new Map();
  blocks.forEach((b, i) => {
    if (PIECE[b.k]?.flat) map.set(flatKey(b.x, b.y, b.z), i);
    else for (let h = 0; h < tall(b.k); h += 1) map.set(key(b.x, b.y + h, b.z), i);
  });
  return map;
}

// Room for this block, whatever else is on the board.
export function fits(blocks, b, size, used = occupied(blocks)) {
  const piece = PIECE[b.k];
  if (!piece || piece.cells || ![b.x, b.y, b.z].every(Number.isInteger)) return false;
  if (b.x < 0 || b.z < 0 || b.y < 0 || b.x >= size || b.z >= size || b.y + tall(b.k) > MAX_HEIGHT) return false;
  if (piece.flat) {
    const there = blocks[used.get(key(b.x, b.y, b.z))];
    return !used.has(flatKey(b.x, b.y, b.z)) && (!there || (there.y === b.y && together(there.k, b.k)));
  }
  for (let h = 0; h < tall(b.k); h += 1) {
    if (used.has(key(b.x, b.y + h, b.z))) return false;
    const under = used.get(flatKey(b.x, b.y + h, b.z));
    if (under !== undefined && (h > 0 || !together(b.k, blocks[under]?.k))) return false;
  }
  return true;
}
export const canPlace = (blocks, b, size, used) => blocks.length < MAX_BLOCKS && fits(blocks, b, size, used);

export const place = (blocks, b, size) => (canPlace(blocks, b, size) ? [...blocks, b] : null);
export const removeAt = (blocks, i) => (blocks[i] ? blocks.filter((_, j) => j !== i) : null);
export const paintAt = (blocks, i, c) =>
  blocks[i] && !PIECE[blocks[i].k].fixed && blocks[i].c !== c ? blocks.map((b, j) => (j === i ? { ...b, c } : b)) : null;

// Quarter turns: 0 faces +x, 1 +z, 2 -x, 3 -z. A roof leans against whatever is
// next to it, or else toward the middle, until he turns it himself.
export function turnFor(blocks, kind, x, y, z, size) {
  if (!['roof', 'arch', 'fence', 'stairs'].includes(kind)) return 0;
  const used = occupied(blocks);
  // An arch or a fence lines up with whatever stands on either side of it.
  if (kind === 'arch' || kind === 'fence') {
    const at = (dx, dz) => used.has(key(x + dx, y, z + dz));
    return (at(0, 1) || at(0, -1)) && !at(1, 0) && !at(-1, 0) ? 1 : 0;
  }
  const sides = [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ];
  const solid = sides.findIndex(([dx, dz]) => {
    const b = blocks[used.get(key(x + dx, y, z + dz))];
    return b && !PIECE[b.k].friend && !PIECE[b.k].loose && b.k !== kind;
  });
  if (solid >= 0) return solid;
  const mid = (size - 1) / 2;
  if (Math.abs(x - mid) >= Math.abs(z - mid)) return x <= mid ? 0 : 2;
  return z <= mid ? 1 : 3;
}

// What stands on a wagon, a bed or a table is drawn lower, so it rests on it.
export function sinks(blocks, used = occupied(blocks)) {
  const low = new Map();
  blocks.forEach((b, i) => {
    const { bed } = PIECE[b.k];
    if (bed === undefined) return;
    for (let y = b.y + 1; ;) {
      const j = used.get(key(b.x, y, b.z));
      if (j === undefined || blocks[j].y !== y || PIECE[blocks[j].k].bed !== undefined) return;
      low.set(j, { by: 1 - bed, on: i });
      y += tall(blocks[j].k);
    }
  });
  return low;
}

// Where a finger's line of sight meets the board. Returns the block it touches
// (or -1) and the empty cell just in front of the touched face, or null.
export function pick(blocks, origin, dir, size) {
  let best = Infinity,
    index = -1,
    face = null;
  const low = blocks.some((b) => PIECE[b.k].bed !== undefined) ? sinks(blocks) : null;
  blocks.forEach((b, i) => {
    const down = low?.get(i)?.by ?? 0;
    const high = PIECE[b.k].flat ? FLAT : (PIECE[b.k].bed ?? tall(b.k));
    const lo = [b.x, b.y - down, b.z],
      hi = [b.x + 1, b.y - down + high, b.z + 1];
    let near = -Infinity,
      far = Infinity,
      side = null;
    for (let a = 0; a < 3; a += 1) {
      const d = dir[a] || 1e-9;
      let t1 = (lo[a] - origin[a]) / d,
        t2 = (hi[a] - origin[a]) / d;
      if (t1 > t2) [t1, t2] = [t2, t1];
      if (t1 > near) {
        near = t1;
        side = [a, d > 0 ? -1 : 1];
      }
      far = Math.min(far, t2);
    }
    if (near <= far && near > 0 && near < best) {
      best = near;
      index = i;
      face = side;
    }
  });
  if (index >= 0) {
    const b = blocks[index];
    if (PIECE[b.k].flat) return { index, cell: [b.x, b.y, b.z], flat: true };
    const p = [0, 1, 2].map((a) => origin[a] + dir[a] * best);
    const cell = [b.x, Math.max(b.y, Math.min(b.y + tall(b.k) - 1, Math.floor(p[1]))), b.z];
    if (face[0] === 1) cell[1] = face[1] > 0 ? b.y + tall(b.k) : b.y - 1;
    else cell[face[0]] += face[1];
    return { index, cell };
  }
  const t = -origin[1] / (dir[1] || 1e-9);
  if (t <= 0) return null;
  const x = Math.floor(origin[0] + dir[0] * t),
    z = Math.floor(origin[2] + dir[2] * t);
  return x >= 0 && z >= 0 && x < size && z < size ? { index: -1, cell: [x, 0, z] } : null;
}

export const SIX = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
  [0, 0, 1],
  [0, 0, -1],
];
// Everything reached from `start` by touching, through blocks that `glue` allows.
export function touching(blocks, start, glue = () => true, used = occupied(blocks)) {
  const list = [start],
    seen = new Set(list);
  const add = (j) => {
    if (j !== undefined && !seen.has(j) && glue(blocks[j])) {
      seen.add(j);
      list.push(j);
    }
  };
  for (let n = 0; n < list.length; n += 1) {
    const b = blocks[list[n]];
    for (let h = 0; h < tall(b.k); h += 1) {
      const y = b.y + h;
      add(used.get(key(b.x, y, b.z)));
      add(used.get(flatKey(b.x, y, b.z)));
      for (const [dx, dy, dz] of SIX) {
        add(used.get(key(b.x + dx, y + dy, b.z + dz)));
        if (!dy) add(used.get(flatKey(b.x + dx, y, b.z + dz)));
      }
    }
  }
  return list;
}

// Blocks that touch move as one thing. Friends, trees and trains never glue things
// together, but whatever stands on top rides along. What stands only on water sails.
export function groups(blocks) {
  const used = occupied(blocks);
  const glued = (b) => !PIECE[b.k].friend && !PIECE[b.k].loose;
  const seen = new Set();
  const out = [];
  const turners = new Map(), // what stands on a turner -> the turner
    lifted = new Set();
  const gather = (start, glue) => {
    const list = touching(blocks, start, glue, used).filter((i) => !seen.has(i));
    list.forEach((i) => seen.add(i));
    out.push(list);
    return list;
  };
  blocks.forEach((b, i) => {
    const start = b.k === 'spin' ? used.get(key(b.x, b.y + 1, b.z)) : undefined;
    if (start === undefined || seen.has(start) || blocks[start].k === 'spin') return;
    turners.set(
      gather(start, (o) => glued(o) && o.y > b.y),
      i,
    );
  });
  blocks.forEach((first, start) => {
    if (seen.has(start) || !glued(first)) return;
    gather(start, (o) => glued(o) && !lifted.has(o));
  });
  blocks
    .map((b, i) => [b, i])
    .filter(([b]) => PIECE[b.k].friend || (PIECE[b.k].loose && !PIECE[b.k].flat && !PIECE[b.k].rides))
    .sort(([a], [b]) => a.y - b.y)
    .forEach(([b, i]) => {
      if (seen.has(i)) return;
      const under = used.get(key(b.x, b.y - 1, b.z));
      const group = out.find((list) => list.includes(under));
      if (group) group.push(i);
    });
  const found = out.map((list) => {
    const kinds = new Set(list.map((i) => blocks[i].k)),
      low = Math.min(...list.map((i) => blocks[i].y));
    const afloat = list.every((i) => {
      const { x, y, z } = blocks[i];
      return y > low || blocks[used.get(flatKey(x, y, z))]?.k === 'water';
    });
    const act = kinds.has('jet')
      ? 'fly'
      : kinds.has('prop') || kinds.has('ufo') || [...kinds].some((k) => PIECE[k].flaps)
        ? 'hover'
        : turners.has(list)
          ? 'turn'
          : afloat
            ? 'sail'
            : [...kinds].some((k) => PIECE[k].rolls)
              ? 'drive'
              : kinds.has('face')
                ? 'walk'
                : 'stay';
    return { list, act, on: act === 'turn' ? turners.get(list) : undefined };
  });
  // On something that drives away, it goes along.
  return found.filter((group) => {
    const host = group.on === undefined ? null : found.find((g) => g.list.includes(group.on));
    if (!host || host.act === 'stay' || host === group) return true;
    host.list.push(...group.list);
    return false;
  });
}

const turned = (b, q) => {
  let { x, z } = b;
  for (let i = 0; i < q; i += 1) [x, z] = [-z, x];
  return { ...b, x, z };
};
const same = (a, b) => a && a.k === b.k && a.y === b.y && (PIECE[b.k].fixed || a.c === b.c);

// How much of the picture is built, wherever on the board and whichever way round.
export function compare(target, built, size) {
  const used = occupied(built);
  const at = (b) => used.get((PIECE[b.k].flat ? flatKey : key)(b.x, b.y, b.z));
  let best = null;
  for (let q = 0; q < 4; q += 1) {
    const shape = target.map((b) => turned(b, q));
    const xs = shape.map((b) => b.x),
      zs = shape.map((b) => b.z);
    const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
    const inside = (dx, dz) => dx + x0 >= 0 && dz + z0 >= 0 && dx + x1 < size && dz + z1 < size;
    const offsets = [[Math.floor((size - x0 - x1) / 2), Math.floor((size - z0 - z1) / 2)]];
    for (const t of shape) for (const b of built) if (same(b, t)) offsets.push([b.x - t.x, b.z - t.z]);
    for (const [dx, dz] of offsets) {
      if (!inside(dx, dz)) continue;
      const hits = new Set();
      const missing = [];
      for (const t of shape) {
        const want = { ...t, x: t.x + dx, z: t.z + dz };
        const j = at(want);
        if (same(built[j], want)) hits.add(j);
        else missing.push(want);
      }
      if (!best || hits.size > best.found) {
        const extra = built.map((_, i) => i).filter((i) => !hits.has(i));
        best = { found: hits.size, total: target.length, missing: missing.sort((a, b) => a.y - b.y), extra };
      }
    }
  }
  return { ...best, done: best.found === best.total && !best.extra.length };
}
