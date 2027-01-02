// What he can do with the blocks he has picked. `picks` is a list of places in `blocks`.
// Each of these returns { blocks, picks }, or null when there is no room.
import { MAX_BLOCKS, MAX_HEIGHT, PIECE } from './blockCatalog.js';
import { mates, ownMates, withMates } from './blockBundles.js';
import { fits, flatKey, occupied, tall, touching } from './blockLogic.js';
import { facing, join, joins, turnJoins } from './blockTracks.js';

const mark = (used, b, i) => {
  if (PIECE[b.k].flat) used.set(flatKey(b.x, b.y, b.z), i);
  else for (let h = 0; h < tall(b.k); h += 1) used.set(`${b.x},${b.y + h},${b.z}`, i);
};

// Do all of these fit, together, among the rest?
function roomFor(rest, list, size) {
  const all = [...rest],
    used = occupied(rest);
  for (const b of [...list].sort((a, z) => Number(Boolean(PIECE[z.k].flat)) - Number(Boolean(PIECE[a.k].flat)))) {
    if (!fits(all, b, size, used)) return false;
    mark(used, b, all.push(b) - 1);
  }
  return true;
}

// The height it settles at: where it was if it can rest there, or else down from the top.
function settle(rest, list, size) {
  const used = occupied(rest);
  const at = (dy) => list.map((b) => ({ ...b, y: b.y + dy }));
  const rests = (set) => {
    const own = new Set(set.map((b) => `${b.x},${b.y},${b.z}`));
    return set.some((b) => b.y === 0 || (used.has(`${b.x},${b.y - 1},${b.z}`) && !own.has(`${b.x},${b.y - 1},${b.z}`)));
  };
  // Track and road must have something under every piece; they are never left in the air.
  const held = (set, dy) => {
    if (!dy) return true;
    const own = occupied(set);
    return set.every((b) => {
      if (!PIECE[b.k].flat || b.y === 0) return true;
      const below = `${b.x},${b.y - 1},${b.z}`;
      return used.has(below) || own.has(below);
    });
  };
  if (roomFor(rest, list, size) && rests(list)) return list;
  const low = Math.min(...list.map((b) => b.y)),
    high = Math.max(...list.map((b) => b.y + tall(b.k)));
  let found = null;
  for (let dy = MAX_HEIGHT - high; dy >= -low; dy -= 1) {
    const set = at(dy);
    if (roomFor(rest, set, size) && held(set, dy)) found = set;
    else if (found) break;
  }
  return found;
}

const put = (blocks, picks, list) => {
  let next = blocks.slice();
  picks.forEach((i, n) => {
    next[i] = list[n];
  });
  // Loose ends of track join up where they land.
  picks.forEach((i) => {
    if (PIECE[next[i].k].flat) next = join(next, i, { ends: true });
  });
  return { blocks: next, picks };
};
const others = (blocks, picks) => {
  const mine = new Set(picks);
  return blocks.filter((_, i) => !mine.has(i));
};

export function moved(blocks, picks, dx, dz, size) {
  if (!picks.length || (!dx && !dz)) return null;
  const list = settle(
    others(blocks, picks),
    picks.map((i) => ({ ...blocks[i], x: blocks[i].x + dx, z: blocks[i].z + dz })),
    size,
  );
  return list && put(blocks, picks, list);
}

// Small steps away, nearest first, for things that almost fit.
const NUDGES = [];
for (let x = -14; x <= 14; x += 1) for (let z = -14; z <= 14; z += 1) NUDGES.push([x, z]);
NUDGES.sort((a, b) => Math.hypot(...a) - Math.hypot(...b));

export function turned(blocks, picks, size) {
  if (!picks.length) return null;
  const mine = picks.map((i) => blocks[i]),
    xs = mine.map((b) => b.x),
    zs = mine.map((b) => b.z);
  const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  // It turns on the spot: the middle stays where it is. When that falls between two squares it goes half a square one way,
  // and with the next turn back again, so that it never wanders off.
  const half = (x1 - x0 + z1 - z0) % 2 ? (mine[0].r % 2 ? 1 : -1) : 0,
    left = (x0 + x1 - (z1 - z0) + half) / 2,
    back = (z0 + z1 - (x1 - x0) + half) / 2;
  const round = mine.map((b) => ({
    ...b,
    x: left + (z1 - b.z),
    z: back + (b.x - x0),
    r: (b.r + 1) % 4,
    ...(b.l === undefined ? {} : { l: turnJoins(b.l) }),
  }));
  const rest = others(blocks, picks);
  for (const [dx, dz] of NUDGES.slice(0, 25)) {
    const set = round.map((b) => ({ ...b, x: b.x + dx, z: b.z + dz }));
    const list = roomFor(rest, set, size) ? set : null;
    if (list) return put(blocks, picks, list);
  }
  return null;
}

export function copied(blocks, picks, size) {
  if (!picks.length || blocks.length + picks.length > MAX_BLOCKS) return null;
  const mine = ownMates(
    blocks,
    picks.map((i) => blocks[i]),
  );
  // Beside it on the ground first; on top of things only when there is no other room.
  for (const level of [true, false]) {
    for (const [dx, dz] of NUDGES.slice(1)) {
      const set = mine.map((b) => ({ ...b, x: b.x + dx, z: b.z + dz }));
      const list = level ? roomFor(blocks, set, size) && set : settle(blocks, set, size);
      if (list)
        return put(
          [...blocks, ...list],
          list.map((_, n) => blocks.length + n),
          list,
        );
    }
  }
  return null;
}

export function painted(blocks, picks, c) {
  const mine = new Set(picks);
  let changed = false;
  const next = blocks.map((b, i) => {
    if (!mine.has(i) || PIECE[b.k].fixed || b.c === c) return b;
    changed = true;
    return { ...b, c };
  });
  return changed ? { blocks: next, picks } : null;
}

export const removed = (blocks, picks) => (picks.length ? { blocks: others(blocks, picks), picks: [] } : null);

// Everything joined to what he has picked, so one tap takes a whole house or railway.
export function whole(blocks, picks) {
  const used = occupied(blocks),
    all = new Set(picks);
  picks.forEach((i) => touching(blocks, i, undefined, used).forEach((j) => all.add(j)));
  return [...all];
}

// A bigger piece with everything that stands on it.
function loaded(blocks, list) {
  const used = occupied(blocks),
    all = new Set(list);
  for (const i of all) {
    const { k, x, y, z } = blocks[i];
    for (const on of [used.get(`${x},${y + tall(k)},${z}`), used.get(flatKey(x, y + tall(k), z))])
      if (on !== undefined) withMates(blocks, [on]).forEach((j) => all.add(j));
  }
  return [...all];
}

// One block, or one bigger piece, a quarter turn. On its track a train turns right round, not across the rails.
export function spun(blocks, i, size) {
  const b = blocks[i];
  if (!b) return null;
  const way = PIECE[b.k].rides ? facing(blocks, b) : null;
  if (way === null) return turned(blocks, b.g === undefined ? [i] : loaded(blocks, mates(blocks, i)), size)?.blocks ?? null;
  const flat = occupied(blocks).get(flatKey(b.x, b.y, b.z));
  const list = joins(blocks, flat);
  const ways = [0, 1, 2, 3].filter(
    (d) => list[d] !== undefined || list[(d + 2) % 4] !== undefined || (list.every((j) => j === undefined) && d % 2 === way % 2),
  );
  const r = [1, 2, 3].map((q) => (b.r + q) % 4).find((d) => ways.includes(d)) ?? (b.r + 2) % 4;
  return blocks.map((o, j) => (j === i ? { ...o, r } : o));
}
