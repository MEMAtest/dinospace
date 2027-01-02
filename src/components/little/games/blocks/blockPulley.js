// A pulley lifts what stands under it: how much of it goes up, and how far. Pure.
import { PIECE } from './blockCatalog.js';
import { key, occupied, SIX, tall } from './blockLogic.js';

const MOST = 24; // more than this is a house, and far too heavy
const glued = ({ k }) => !PIECE[k].friend && !PIECE[k].loose && !PIECE[k].flat;
// Something on wheels or legs goes its own way.
const goes = ({ k }) => PIECE[k].rolls || PIECE[k].rides;
const carried = ({ k, y }) => (PIECE[k].friend ? y > 0 : PIECE[k].loose && !PIECE[k].flat && !PIECE[k].rides);

// { list, rise, stuck, rope }: the blocks that go up, by how many levels, and how long the rope is now. With nothing to
// lift the hook goes up and down by itself.
export function hoist(blocks, i, used = occupied(blocks)) {
  const me = blocks[i],
    at = (x, y, z) => used.get(key(x, y, z));
  let top = me.y - 1;
  while (top >= 0 && at(me.x, top, me.z) === undefined) top -= 1;
  const first = at(me.x, top, me.z),
    rope = me.y - 1 - top,
    empty = { list: [], rise: rope, stuck: rope < 1, rope };
  if (top < 0) return empty;
  // A mast or a wall that goes up as far as the pulley stays where it is.
  const mast = (b) => {
    let h = b.y + tall(b.k);
    for (let over = at(b.x, h, b.z); over !== undefined && glued(blocks[over]); over = at(b.x, h, b.z)) h += tall(blocks[over].k);
    return h > me.y;
  };
  const may = (b) => glued(b) && !goes(b) && !mast(b);
  // How many blocks away everything is from these ones.
  const away = (from) => {
    const far = new Map(from.map((j) => [j, 0]));
    for (const [j, n] of far) {
      const b = blocks[j];
      for (let h = 0; h < tall(b.k); h += 1)
        for (const [dx, dy, dz] of SIX) {
          const next = at(b.x + dx, b.y + h + dy, b.z + dz);
          if (next !== undefined && !far.has(next) && may(blocks[next])) far.set(next, n + 1);
        }
    }
    return far;
  };
  // Somebody under the hook stands on the thing that goes up.
  let on = first;
  while (on !== undefined && carried(blocks[on])) on = at(me.x, blocks[on].y - 1, me.z);
  let list = [];
  if (on !== undefined && may(blocks[on])) {
    const masts = blocks.map((_, j) => j).filter((j) => j !== i && glued(blocks[j]) && mast(blocks[j])),
      crane = away(masts);
    // The foot of the crane may touch the load: each block goes with what is nearer.
    list = [...away([on])].filter(([j, n]) => n <= (crane.get(j) ?? Infinity)).map(([j]) => j);
  }
  if (list.length > MOST) list = [];
  if (!list.length && carried(blocks[first])) list = [first];
  if (!list.length) return empty;
  const all = new Set(list);
  blocks
    .map((b, j) => [b, j])
    .filter(([b]) => carried(b))
    .sort(([a], [b]) => a.y - b.y)
    .forEach(([b, j]) => all.has(at(b.x, b.y - 1, b.z)) && all.add(j));
  // Nothing may be in its way.
  let rise = rope;
  for (const j of all) {
    const b = blocks[j];
    for (let n = 0; n < rise; n += 1) {
      const over = at(b.x, b.y + tall(b.k) + n, b.z);
      if (over !== undefined && !all.has(over)) rise = n;
    }
  }
  return { list: [...all], rise, stuck: rise < 1, rope };
}
