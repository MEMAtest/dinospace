// What he can drive: things that he built in the Block Builder and that can go, and a few ready-made ones.
import { GRID, PIECE } from '../../little/games/blocks/blockCatalog.js';
import { extent } from '../../little/games/blocks/blockLife.js';
import { LAB, STARTS } from '../../little/games/blocks/blockPlans.js';
import { onShelf, readSave, withNames } from '../../little/games/blocks/blockStore.js';

const GOES = new Set(['jet', 'wing', 'prop', 'sail']);
// Standing about, not part of what drives.
const SCENERY = new Set([
  'tree',
  'pine',
  'palm',
  'bush',
  'flower',
  'mushroom',
  'rock',
  'snowman',
  'campfire',
  'fence',
  'lamp',
  'switch',
]);
const moving = (k) => GOES.has(k) || Boolean(PIECE[k]?.rides || PIECE[k]?.rolls);
// More than this would be too slow to drive about on a small tablet.
export const MOST_BLOCKS = 90;

// The one thing on the board that can go: the biggest bunch of touching blocks with a moving piece in it.
export function vehicleIn(blocks) {
  const solid = blocks.filter((b) => !PIECE[b.k].flat && (!SCENERY.has(b.k) || (b.k === 'lamp' && b.y > 0))),
    at = new Map(solid.map((b, i) => [`${b.x},${b.y},${b.z}`, i])),
    seen = new Set();
  let best = null;
  for (let i = 0; i < solid.length; i += 1) {
    if (seen.has(i)) continue;
    const bunch = [i];
    seen.add(i);
    for (const j of bunch) {
      const b = solid[j];
      for (let dx = -1; dx <= 1; dx += 1)
        for (let dy = -2; dy <= 2; dy += 1)
          for (let dz = -1; dz <= 1; dz += 1) {
            // Beside it, above it or under it; not only corner to corner.
            if (Math.abs(dx) + Math.abs(dz) > 1 && dy !== 0) continue;
            const next = at.get(`${b.x + dx},${b.y + dy},${b.z + dz}`);
            if (next !== undefined && !seen.has(next)) {
              seen.add(next);
              bunch.push(next);
            }
          }
    }
    const made = bunch.map((j) => solid[j]),
      wide = (key) => Math.max(...made.map((b) => b[key])) - Math.min(...made.map((b) => b[key]));
    if (!made.some((b) => moving(b.k)) || made.length > MOST_BLOCKS || wide('x') > 8 || wide('z') > 8) continue;
    // One lone wheel is not a vehicle; a car piece is.
    if (made.length < 2 && !PIECE[made[0].k].rides) continue;
    if (!best || made.length > best.length) best = made;
  }
  return best;
}

// How long and wide it is, and which way it looks (`noseOf` and `axleOf` in blockLife.js read this).
export function standOf(blocks) {
  const box = extent(
    blocks,
    blocks.map((_, i) => i),
  );
  return blocks.length === 1 ? { ...box, r: blocks[0].r } : box;
}
const pictured = (id) => () => LAB.find((one) => one.id === id)?.blocks ?? [];
const started = (id) => () => STARTS.find((one) => one.id === id)?.make() ?? [];
export const READY = Object.freeze([
  { id: 'start:rover', word: 'Rover', make: pictured('rescuerover') },
  { id: 'start:digger', word: 'Digger', make: pictured('digger') },
  { id: 'start:car', word: 'Car', make: started('car') },
  { id: 'start:copter', word: 'Helicopter', make: started('copter') },
]);

// His newest builds that can go come first, then the ready-made ones.
export function buildsFor(playerId, bigKid, storage) {
  const save = readSave(playerId, bigKid ? GRID.big : GRID.little, storage),
    mine = onShelf({ ...save, ...withNames(save) })
      .map((item) => ({ id: item.id, mine: true, word: item.name, blocks: vehicleIn(item.blocks) }))
      .filter((one) => one.blocks)
      .slice(0, 5);
  const ready = READY.map(({ id, word, make }) => ({ id, word, mine: false, blocks: vehicleIn(make()) ?? make() }));
  return [...mine, ...ready];
}
