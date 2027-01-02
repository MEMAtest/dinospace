// What he can drive: things that he built in the Block Builder and that can go, and a few ready-made ones.
import { GRID, PIECE } from '../../little/games/blocks/blockCatalog.js';
import { circuitOf } from '../../little/games/blocks/blockCircuit.js';
import { extent } from '../../little/games/blocks/blockLife.js';
import { LAB } from '../../little/games/blocks/blockPlans.js';
import { machineOf } from '../../little/games/blocks/blockMachine.js';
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
const moving = (k) => GOES.has(k) || Boolean(PIECE[k]?.rides || PIECE[k]?.rolls || PIECE[k]?.flaps);
const ROOM = 11; // pictures on the chooser, beside "Build one"
// More than this would be too slow to drive about on a small tablet.
export const MOST_BLOCKS = 90;

const spread = (made, key) => Math.max(...made.map((b) => b[key])) - Math.min(...made.map((b) => b[key]));
// The one thing on the board that can go: the biggest bunch of touching blocks with a moving piece in it.
export const vehicleIn = (blocks) =>
  biggest(
    blocks,
    // One lone wheel is not a vehicle; a car piece is.
    (made) => made.some((b) => moving(b.k)) && (made.length > 1 || PIECE[made[0].k].rides),
  );
// Something that stands still and moves: a drawbridge, a windmill, gears, a lift, a conveyor, lights on a battery.
// With the water or road that is under it.
const PARTS = new Set(['hinge', 'motor', 'pulley', 'belt', 'battery']);
export const works = (blocks) => {
  if (!blocks.some((b) => PARTS.has(b.k))) return false;
  const { arms, turns, belts } = machineOf(blocks);
  return arms.some((arm) => !arm.stuck) || turns.size > 1 || belts.lines.length > 0 || circuitOf(blocks).things.size > 0;
};
export function machineIn(blocks) {
  const found = biggest(blocks, (made) => !made.some((b) => moving(b.k)) && works(made), true);
  if (!found) return null;
  const inside = (b, key) => b[key] >= Math.min(...found.map((o) => o[key])) && b[key] <= Math.max(...found.map((o) => o[key]));
  return [...found, ...blocks.filter((b) => PIECE[b.k].flat && inside(b, 'x') && inside(b, 'z'))];
}
// `whole`: its buttons belong to it, and so does what stands under a pulley.
function biggest(blocks, good, whole = false) {
  const solid = blocks.filter(
      (b) => !PIECE[b.k].flat && (!SCENERY.has(b.k) || (b.k === 'lamp' && b.y > 0) || (b.k === 'switch' && whole)),
    ),
    at = new Map(solid.map((b, i) => [`${b.x},${b.y},${b.z}`, i])),
    seen = new Set();
  let best = null;
  for (let i = 0; i < solid.length; i += 1) {
    if (seen.has(i)) continue;
    const bunch = [i];
    seen.add(i);
    for (const j of bunch) {
      const b = solid[j];
      if (whole && b.k === 'pulley') {
        let y = b.y - 1;
        while (y > 0 && !at.has(`${b.x},${y},${b.z}`)) y -= 1;
        const load = at.get(`${b.x},${y},${b.z}`);
        if (load !== undefined && !seen.has(load)) {
          seen.add(load);
          bunch.push(load);
        }
      }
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
    const made = bunch.map((j) => solid[j]);
    if (made.length > MOST_BLOCKS || spread(made, 'x') > 8 || spread(made, 'z') > 8 || !good(made)) continue;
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
export const READY = Object.freeze([
  { id: 'start:rover', word: 'Rover', make: pictured('rescuerover') },
  { id: 'start:robot', word: 'Robot', make: pictured('mybot') },
  { id: 'start:dino', word: 'Dino', make: pictured('mydino') },
  { id: 'start:windmill', word: 'Windmill', make: pictured('windmill') },
  { id: 'start:digger', word: 'Digger', make: pictured('digger') },
  { id: 'start:drawbridge', word: 'Drawbridge', make: pictured('drawbridge') },
]);

// The machines that stand on the board when he drives something of his own: each time another one.
export const MACHINES = Object.freeze(['windmill', 'lift', 'drawbridge', 'factory', 'circuit'].map((id) => pictured(id)()));

// What can be programmed: { blocks, still, works }. `still`: a machine that stays where it is, and Pip drives up to
// start it. `works`: there is something in it to start.
export function codable(blocks) {
  const goes = vehicleIn(blocks);
  if (goes) return { blocks: goes, still: false, works: works(goes) };
  const stands = machineIn(blocks);
  return stands && { blocks: stands, still: true, works: true };
}
const MINE = 5;
// His newest builds come first, then the ready-made ones. `want`: one of his own that has to be there.
export function buildsFor(playerId, bigKid, { storage, want } = {}) {
  const save = readSave(playerId, bigKid ? GRID.big : GRID.little, storage),
    good = onShelf({ ...save, ...withNames(save) })
      .map((item) => ({ id: item.id, mine: true, word: item.name, ...codable(item.blocks) }))
      .filter((one) => one.blocks),
    mine = good.filter((one, i) => i < MINE || one.id === want);
  const ready = READY.map(({ id, word, make }) => ({ id, word, mine: false, ...codable(make()) }));
  return [...mine, ...ready].slice(0, ROOM + Math.max(0, mine.length - MINE));
}
