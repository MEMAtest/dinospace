// My World: one big land on this tablet that both boys fill with what they have made. Pure data and rules.
// What stands in it: { id, name, by, from, x, z, r, blocks }: `blocks` are counted from its own corner and already turned,
// and `from` is the build on the shelf of `by` it was made from, so that it can grow along.
import { PIECE, WORLD } from './blockCatalog.js';
import { ownMates } from './blockBundles.js';
import { together } from './blockLogic.js';
import { pack, unpack } from './blockStore.js';

export const WORLD_SIZE = 24;
export const MAX_THINGS = 30;
export const ROOM = 620; // blocks he can bring; the land itself takes the rest
const KEY = 'dinospace_blocks_world_v1';
const at = (x, z) => `${x},${z}`;

// ---- the land ------------------------------------------------------------------
const RIVER = { wide: 3, x: (z) => Math.round(5.4 + 1.9 * Math.sin(z * 0.27 + 0.5)) };
const ROAD = { x0: 12, x1: 21, z0: 5, z1: 17 };
// What grows along the edge, and here and there inside, in each kind of world.
const WILD = {
  meadow: ['tree', 'flower', 'bush', 'tree', 'rock'],
  river: ['tree', 'bush', 'rock', 'pine', 'flower'],
  dino: ['palm', 'bush', 'palm', 'rock', 'mushroom'],
  castle: ['pine', 'flower', 'tree', 'rock', 'bush'],
  city: ['tree', 'bush', 'flower', 'bush', 'tree'],
  sea: ['palm', 'rock', 'palm', 'flower', 'bush'],
  snow: ['pine', 'rock', 'pine', 'snowman', 'pine'],
  moon: ['rock', 'rock', 'rock', 'rock', 'rock'],
  globe: ['tree', 'flower', 'bush', 'flower', 'tree'],
  blank: ['bush', 'tree', 'rock', 'flower', 'tree'],
};
const SPOTS = [
  [1, 1], [13, 1], [19, 0], [23, 2], [23, 10], [22, 20], [23, 16], [15, 23], [20, 22], [10, 21], [1, 22], [0, 10], [0, 16], [10, 2],
]; // prettier-ignore
// Stones and bushes on the banks, as if the river had always been there.
const BANKS = [
  [0, -1], [3, 1], [6, -1], [9, 1], [13, -1], [16, 1], [19, -1], [22, 1],
]; // prettier-ignore
const tint = ['pink', 'yellow', 'purple', 'white'];

export function landOf(look) {
  const blocks = [];
  for (let z = 0; z < WORLD_SIZE; z += 1) {
    const x0 = RIVER.x(z);
    for (let x = x0; x < x0 + RIVER.wide; x += 1) blocks.push({ k: 'water', x, y: 0, z, c: 'sky', r: 0 });
  }
  const { x0, x1, z0, z1 } = ROAD,
    road = (x, z, l) => blocks.push({ k: 'road', x, y: 0, z, c: 'black', r: 0, l });
  road(x0, z0, 3);
  road(x1, z0, 6);
  road(x1, z1, 12);
  road(x0, z1, 9);
  for (let x = x0 + 1; x < x1; x += 1) [z0, z1].forEach((z) => road(x, z, 5));
  for (let z = z0 + 1; z < z1; z += 1) [x0, x1].forEach((x) => road(x, z, 10));
  const grow = WILD[look] ?? WILD.meadow;
  SPOTS.forEach(([x, z], i) => {
    const k = grow[i % grow.length];
    blocks.push({ k, x, y: 0, z, c: PIECE[k].fixed ?? tint[i % tint.length], r: i % 4 });
  });
  BANKS.forEach(([z, side], i) => {
    const k = i % 3 === 1 && look !== 'moon' ? 'bush' : 'rock';
    blocks.push({ k, x: RIVER.x(z) + (side < 0 ? -1 : RIVER.wide), y: 0, z, c: PIECE[k].fixed, r: i % 4 });
  });
  return blocks;
}
const isLine = (b) => PIECE[b.k].flat;
const LAND = new Map(landOf('meadow').filter(isLine).map((b) => [at(b.x, b.z), b.k])); // prettier-ignore
export const landAt = (x, z) => LAND.get(at(x, z));

// ---- turning and standing -------------------------------------------------------
// Counted from its own corner.
export function trimmed(blocks) {
  const x0 = Math.min(...blocks.map((b) => b.x)),
    z0 = Math.min(...blocks.map((b) => b.z));
  return blocks.map((b) => ({ ...b, x: b.x - x0, z: b.z - z0 }));
}
export function quarter(blocks) {
  const deep = Math.max(...blocks.map((b) => b.z));
  return blocks.map((b) => ({
    ...b,
    x: deep - b.z,
    z: b.x,
    r: (b.r + 1) % 4,
    ...(b.l === undefined ? {} : { l: ((b.l << 1) | (b.l >> 3)) & 15 }),
  }));
}
export const turnedBy = (blocks, r) => Array.from({ length: r }).reduce((list) => quarter(list), trimmed(blocks));
export const wideOf = (blocks) => [Math.max(...blocks.map((b) => b.x)) + 1, Math.max(...blocks.map((b) => b.z)) + 1];

// Two builds side by side must not grow together, or a house would fly away with the rocket next to it.
const holds = ({ k }) => !PIECE[k].loose && !PIECE[k].friend && !PIECE[k].flat;
const NEXT = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
// `roomy`: with a path all round it, and its feet dry.
function takenBy(things, roomy) {
  const all = new Set(),
    near = new Set();
  for (const { x, z, blocks } of things) {
    if (roomy) {
      // Nothing is put in between the parts of something else.
      const [wide, deep] = wideOf(blocks);
      for (let i = -1; i <= wide; i += 1) for (let j = -1; j <= deep; j += 1) all.add(at(x + i, z + j));
    }
    for (const b of blocks) {
      all.add(at(x + b.x, z + b.z));
      if (holds(b)) NEXT.forEach(([dx, dz]) => near.add(at(x + b.x + dx, z + b.z + dz)));
    }
  }
  return { all, near };
}
function stands(blocks, x, z, { all, near }, own, dry) {
  return blocks.every((b) => {
    const [bx, bz] = [x + b.x, z + b.z],
      spot = at(bx, bz);
    if (bx < 0 || bz < 0 || bx >= WORLD_SIZE || bz >= WORLD_SIZE || all.has(spot) || (holds(b) && near.has(spot))) return false;
    const under = LAND.get(spot);
    if (!under || b.y > 0) return true;
    if (PIECE[b.k].flat) return under === 'water';
    return own.has(at(b.x, b.z)) || (together(b.k, under) && !(dry && holds(b)));
  });
}
// The nearest place where it can stand. A car likes the road, and a boat the river.
export function spotFor(things, blocks, x, z, { near = WORLD_SIZE, roomy = false } = {}) {
  const taken = takenBy(things, roomy),
    own = new Set(blocks.filter(isLine).map((b) => at(b.x, b.z))),
    rides = blocks.length === 1 && PIECE[blocks[0].k].rides,
    far = (spot) => (spot[0] - x) ** 2 + (spot[1] - z) ** 2;
  let best = null,
    liked = null;
  for (let bx = Math.max(0, x - near); bx <= Math.min(WORLD_SIZE - 1, x + near); bx += 1)
    for (let bz = Math.max(0, z - near); bz <= Math.min(WORLD_SIZE - 1, z + near); bz += 1) {
      const spot = [bx, bz];
      if ((best && far(spot) >= far(best) && !rides) || !stands(blocks, bx, bz, taken, own, roomy)) continue;
      if (!best || far(spot) < far(best)) best = spot;
      if (rides && LAND.get(at(bx, bz)) === rides && (!liked || far(spot) < far(liked))) liked = spot;
    }
  // Dragged, a car only jumps onto the road when it is right beside it.
  return liked && (near === WORLD_SIZE || far(liked) <= 2) ? liked : best;
}

// ---- changing it ------------------------------------------------------------------
const count = (things) => things.reduce((sum, { blocks }) => sum + blocks.length, 0);
export const hasRoomFor = (things, blocks) => things.length < MAX_THINGS && count(things) + blocks.length <= ROOM;

// Good places for something new, when he is looking at all of it.
const PLACES = [[16, 11], [8, 19], [2, 7], [17, 20], [16, 2], [2, 19], [9, 9], [22, 20]]; // prettier-ignore

// Brings one in, as near as it can to `at`, or where there is still room. Null when there is no place left.
export function added(things, { name, by, from, blocks }, at, now = Date.now()) {
  const list = trimmed(blocks);
  if (!hasRoomFor(things, list)) return null;
  const [wide, deep] = wideOf(list);
  let best = null;
  for (const roomy of [true, false]) {
    for (const [cx, cz] of at ? [at] : PLACES) {
      const x = Math.round(cx - wide / 2),
        z = Math.round(cz - deep / 2),
        spot = spotFor(things, list, x, z, { roomy }),
        far = spot && Math.hypot(spot[0] - x, spot[1] - z);
      if (spot && (!best || far < best.far)) best = { spot, far };
      if (best?.far < 2.5) break;
    }
    if (best) break;
  }
  if (!best) return null;
  const [x, z] = best.spot,
    id = `w${now.toString(36)}${things.length}`;
  return [...things, { id, name, by, from, x, z, r: 0, blocks: list }];
}
const others = (things, id) => things.filter((t) => t.id !== id);
// It slides to the nearest free place beside the finger. The same list when it cannot move.
export function moved(things, id, x, z) {
  const thing = things.find((t) => t.id === id),
    spot = spotFor(others(things, id), thing.blocks, x, z, { near: 5 });
  if (!spot || (spot[0] === thing.x && spot[1] === thing.z)) return things;
  return things.map((t) => (t === thing ? { ...t, x: spot[0], z: spot[1] } : t));
}
// On the spot, or as near to it as there is room.
export function spunRound(things, id) {
  const thing = things.find((t) => t.id === id);
  let { blocks, x, z, r } = thing;
  for (let n = 1; n < 4; n += 1) {
    const [wide, deep] = wideOf(blocks),
      // Its middle can fall between two squares: then it goes half a square one way, and with the next turn back again.
      half = (wide + deep) % 2 ? (r % 2 ? 1 : -1) : 0;
    x += (wide - deep + half) / 2;
    z += (deep - wide + half) / 2;
    r = (r + 1) % 4;
    blocks = quarter(blocks);
    const spot = spotFor(others(things, id), blocks, x, z, { near: 4 });
    if (spot) return things.map((t) => (t === thing ? { ...thing, blocks, r, x: spot[0], z: spot[1] } : t));
  }
  return things;
}
export const removed = others;

// What he has changed on his shelf since then changes here too, if there is room for it.
export function refreshed(things, saves) {
  return things.reduce((list, thing) => {
    const now = saves[thing.by]?.items[thing.from]?.blocks;
    if (!now?.length) return list;
    const blocks = turnedBy(now, thing.r);
    if (JSON.stringify(pack(blocks)) === JSON.stringify(pack(thing.blocks))) return list;
    const rest = others(list, thing.id),
      spot = count(rest) + blocks.length <= ROOM && spotFor(rest, blocks, thing.x, thing.z, { near: 6 });
    return spot ? list.map((t) => (t === thing ? { ...t, blocks, x: spot[0], z: spot[1] } : t)) : list;
  }, things);
}

// ---- drawing it --------------------------------------------------------------------
// All of it as one list of blocks, and whose each one is (undefined for the land).
export function laidOutWorld(things, look) {
  const taken = new Set(),
    flat = new Set(),
    blocks = [],
    owner = [];
  for (const { x, z, blocks: list } of things) for (const b of list) (PIECE[b.k].flat ? flat : taken).add(at(x + b.x, z + b.z));
  for (const b of landOf(look)) {
    const spot = at(b.x, b.z);
    if (PIECE[b.k].flat ? flat.has(spot) : taken.has(spot) || flat.has(spot)) continue;
    blocks.push(b);
    owner.push(undefined);
  }
  for (const thing of things) {
    const list = thing.blocks.map((b) => ({ ...b, x: b.x + thing.x, z: b.z + thing.z }));
    blocks.push(...ownMates(blocks, list));
    owner.push(...list.map(() => thing.id));
  }
  return { blocks, owner };
}

// ---- keeping it --------------------------------------------------------------------
const isId = (id) => typeof id === 'string' && /^[a-z0-9-]{1,40}$/.test(id);
const isSpot = (v) => Number.isInteger(v) && v >= 0 && v < WORLD_SIZE;
export function readWorld(players, storage = globalThis.localStorage) {
  let raw = null;
  try {
    raw = JSON.parse(storage.getItem(KEY));
  } catch {
    // An empty land is always safe.
  }
  const world = { look: Object.hasOwn(WORLD, raw?.look) ? raw.look : 'meadow', things: [] };
  for (const t of Array.isArray(raw?.things) ? raw.things.slice(0, MAX_THINGS) : []) {
    if (!isId(t?.id) || !isSpot(t.x) || !isSpot(t.z) || world.things.some(({ id }) => id === t.id)) continue;
    const blocks = unpack(t.blocks, WORLD_SIZE);
    if (!blocks.length || !hasRoomFor(world.things, blocks)) continue;
    const list = trimmed(blocks),
      // Just where he left it, if that is still possible.
      [x, z] = spotFor(world.things, list, t.x, t.z, { near: 0 }) ?? spotFor(world.things, list, t.x, t.z) ?? [];
    if (x === undefined) continue;
    const by = players.includes(t.by) ? t.by : undefined;
    world.things.push({
      id: t.id,
      name: /^[A-Za-z ]{1,24}$/.test(t.name) ? t.name : '',
      by,
      from: by && isId(t.from) ? t.from : undefined,
      x,
      z,
      r: [0, 1, 2, 3].includes(t.r) ? t.r : 0,
      blocks: list,
    });
  }
  return world;
}
export function writeWorld({ look, things }, storage = globalThis.localStorage) {
  try {
    storage.setItem(KEY, JSON.stringify({ v: 1, look, things: things.map((t) => ({ ...t, blocks: pack(t.blocks) })) }));
    return true;
  } catch {
    return false;
  }
}
