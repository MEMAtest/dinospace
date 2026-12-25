// Pure rules of the block board: placing, pointing at, grouping and copying.
// A block is { k: piece, x, y, z, c: colour, r: quarter turn } in grid cells.
import { MAX_BLOCKS, MAX_HEIGHT, PIECE } from './blockCatalog.js';

export const tall = (kind) => PIECE[kind]?.tall ?? 1;
const key = (x, y, z) => `${x},${y},${z}`;

export function occupied(blocks) {
  const map = new Map();
  blocks.forEach((b, i) => { for (let h = 0; h < tall(b.k); h += 1) map.set(key(b.x, b.y + h, b.z), i); });
  return map;
}

export function canPlace(blocks, b, size, used = occupied(blocks)) {
  if (!PIECE[b.k] || blocks.length >= MAX_BLOCKS) return false;
  if (![b.x, b.y, b.z].every(Number.isInteger)) return false;
  if (b.x < 0 || b.z < 0 || b.y < 0 || b.x >= size || b.z >= size || b.y + tall(b.k) > MAX_HEIGHT) return false;
  for (let h = 0; h < tall(b.k); h += 1) if (used.has(key(b.x, b.y + h, b.z))) return false;
  return true;
}

export const place = (blocks, b, size) => (canPlace(blocks, b, size) ? [...blocks, b] : null);
export const removeAt = (blocks, i) => (blocks[i] ? blocks.filter((_, j) => j !== i) : null);
export const paintAt = (blocks, i, c) => (
  blocks[i] && !PIECE[blocks[i].k].fixed && blocks[i].c !== c ? blocks.map((b, j) => (j === i ? { ...b, c } : b)) : null
);

// Quarter turns: 0 faces +x, 1 +z, 2 -x, 3 -z. A roof leans against whatever
// is next to it, or else toward the middle, so there is no turn button.
export function turnFor(blocks, kind, x, y, z, size) {
  if (!['roof', 'arch'].includes(kind)) return 0;
  const used = occupied(blocks);
  // An arch lines up with whatever stands on either side of it.
  if (kind === 'arch') { const at = (dx, dz) => used.has(key(x + dx, y, z + dz)); return (at(0, 1) || at(0, -1)) && !at(1, 0) && !at(-1, 0) ? 1 : 0; }
  const sides = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  const solid = sides.findIndex(([dx, dz]) => {
    const b = blocks[used.get(key(x + dx, y, z + dz))];
    return b && !PIECE[b.k].friend && b.k !== 'tree' && b.k !== 'roof';
  });
  if (solid >= 0) return solid;
  const mid = (size - 1) / 2;
  if (Math.abs(x - mid) >= Math.abs(z - mid)) return x <= mid ? 0 : 2;
  return z <= mid ? 1 : 3;
}

// Where a finger's line of sight meets the board. Returns the block it touches
// (or -1) and the empty cell just in front of the touched face, or null.
export function pick(blocks, origin, dir, size) {
  let best = Infinity, index = -1, face = null;
  blocks.forEach((b, i) => {
    const lo = [b.x, b.y, b.z], hi = [b.x + 1, b.y + tall(b.k), b.z + 1];
    let near = -Infinity, far = Infinity, side = null;
    for (let a = 0; a < 3; a += 1) {
      const d = dir[a] || 1e-9;
      let t1 = (lo[a] - origin[a]) / d, t2 = (hi[a] - origin[a]) / d;
      if (t1 > t2) [t1, t2] = [t2, t1];
      if (t1 > near) { near = t1; side = [a, d > 0 ? -1 : 1]; }
      far = Math.min(far, t2);
    }
    if (near <= far && near > 0 && near < best) { best = near; index = i; face = side; }
  });
  if (index >= 0) {
    const b = blocks[index];
    const p = [0, 1, 2].map((a) => origin[a] + dir[a] * best);
    const cell = [b.x, Math.max(b.y, Math.min(b.y + tall(b.k) - 1, Math.floor(p[1]))), b.z];
    if (face[0] === 1) cell[1] = face[1] > 0 ? b.y + tall(b.k) : b.y - 1;
    else cell[face[0]] += face[1];
    return { index, cell };
  }
  const t = -origin[1] / (dir[1] || 1e-9);
  if (t <= 0) return null;
  const x = Math.floor(origin[0] + dir[0] * t), z = Math.floor(origin[2] + dir[2] * t);
  return x >= 0 && z >= 0 && x < size && z < size ? { index: -1, cell: [x, 0, z] } : null;
}

// Blocks that touch move as one thing. Friends and trees never glue things
// together, but friends sitting on top ride along.
export function groups(blocks) {
  const used = occupied(blocks);
  const loose = (b) => PIECE[b.k].friend || b.k === 'tree';
  const seen = new Set();
  const out = [];
  const sides = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  blocks.forEach((first, start) => {
    if (seen.has(start) || loose(first)) return;
    const list = [start];
    seen.add(start);
    for (let n = 0; n < list.length; n += 1) {
      const b = blocks[list[n]];
      for (let h = 0; h < tall(b.k); h += 1) {
        for (const [dx, dy, dz] of sides) {
          const j = used.get(key(b.x + dx, b.y + h + dy, b.z + dz));
          if (j !== undefined && !seen.has(j) && !loose(blocks[j])) { seen.add(j); list.push(j); }
        }
      }
    }
    out.push(list);
  });
  blocks.map((b, i) => [b, i]).filter(([b]) => PIECE[b.k].friend).sort(([a], [b]) => a.y - b.y).forEach(([b, i]) => {
    const under = used.get(key(b.x, b.y - 1, b.z));
    const group = out.find((list) => list.includes(under));
    if (group) group.push(i);
  });
  return out.map((list) => {
    const kinds = new Set(list.map((i) => blocks[i].k));
    return { list, act: kinds.has('jet') ? 'fly' : kinds.has('prop') ? 'hover' : kinds.has('wheel') ? 'drive' : kinds.has('face') ? 'walk' : 'stay' };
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
  let best = null;
  for (let q = 0; q < 4; q += 1) {
    const shape = target.map((b) => turned(b, q));
    const xs = shape.map((b) => b.x), zs = shape.map((b) => b.z);
    const fits = (dx, dz) => dx + Math.min(...xs) >= 0 && dz + Math.min(...zs) >= 0 && dx + Math.max(...xs) < size && dz + Math.max(...zs) < size;
    const offsets = [[Math.floor((size - Math.min(...xs) - Math.max(...xs)) / 2), Math.floor((size - Math.min(...zs) - Math.max(...zs)) / 2)]];
    for (const t of shape) for (const b of built) if (same(b, t)) offsets.push([b.x - t.x, b.z - t.z]);
    for (const [dx, dz] of offsets) {
      if (!fits(dx, dz)) continue;
      const hits = new Set();
      const missing = [];
      for (const t of shape) {
        const at = { ...t, x: t.x + dx, z: t.z + dz };
        const j = used.get(key(at.x, at.y, at.z));
        if (same(built[j], at) && built[j].y === at.y) hits.add(j);
        else missing.push(at);
      }
      if (!best || hits.size > best.found) {
        best = { found: hits.size, total: target.length, missing: missing.sort((a, b) => a.y - b.y), extra: built.map((_, i) => i).filter((i) => !hits.has(i)) };
      }
    }
  }
  return { ...best, done: best.found === best.total && !best.extra.length };
}
