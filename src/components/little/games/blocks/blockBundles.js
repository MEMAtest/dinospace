// The bigger pieces: a beam, a corner, a square. Each one is made of single blocks that hold on to each other, so
// everything that can be done with a block can be done with them. Blocks with the same `g` belong together.
import { MAX_BLOCKS, PIECE } from './blockCatalog.js';
import { canPlace, occupied } from './blockLogic.js';

export const mates = (blocks, i) => {
  const g = blocks[i]?.g;
  return g === undefined ? [i] : blocks.flatMap((b, j) => (b.g === g ? [j] : []));
};
export const withMates = (blocks, list) => [...new Set(list.flatMap((i) => mates(blocks, i)))];
const freeName = (blocks) => blocks.reduce((high, { g = 0 }) => Math.max(high, g), 0) + 1;

// Copies hold on to each other, and not to the ones they were copied from.
export function ownMates(blocks, list) {
  const names = new Map();
  let next = freeName(blocks);
  return list.map((b) => {
    if (b.g === undefined) return b;
    if (!names.has(b.g)) names.set(b.g, next++);
    return { ...b, g: names.get(b.g) };
  });
}

const turned = (cells, r) => {
  let out = cells;
  for (let i = 0; i < r; i += 1) out = out.map(([x, y, z]) => [-z, y, x]);
  return out;
};
// The blocks of a bigger piece with one of them where he points: so that it lies on as much as it can, and if there is no
// room, the other way round. `r`: how he turned the last one.
export function bundle(blocks, piece, [x, y, z], c, size, r = 0) {
  if (blocks.length + PIECE[piece].cells.length > MAX_BLOCKS) return null;
  const g = freeName(blocks),
    used = occupied(blocks),
    held = (b) => b.y === 0 || used.has(`${b.x},${b.y - 1},${b.z}`);
  for (const way of [r, (r + 1) % 4, (r + 2) % 4, (r + 3) % 4]) {
    const cells = turned(PIECE[piece].cells, way);
    let best = null,
      most = -1;
    for (const [ax, ay, az] of cells) {
      const list = cells.map(([cx, cy, cz]) => ({ k: 'block', x: x + cx - ax, y: y + cy - ay, z: z + cz - az, c, r: 0, g }));
      if (!list.every((b) => canPlace(blocks, b, size, used))) continue;
      const firm = list.filter(held).length;
      if (firm > most) [best, most] = [list, firm];
    }
    if (best) return best;
  }
  return null;
}

// On which sides a block goes on without a gap: 1 to +x, 2 up, 4 to +z.
const SIDES = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];
export function joined(blocks) {
  if (!blocks.some((b) => b.g !== undefined)) return blocks;
  const at = new Map(blocks.filter((b) => b.g !== undefined).map((b) => [`${b.x},${b.y},${b.z}`, b.g]));
  return blocks.map((b) => {
    if (b.g === undefined || b.k !== 'block') return b;
    const sides = SIDES.reduce((sum, [x, y, z], n) => sum + (at.get(`${b.x + x},${b.y + y},${b.z + z}`) === b.g ? 2 ** n : 0), 0);
    return sides ? { ...b, k: `block.${sides}`, r: 0 } : b;
  });
}
