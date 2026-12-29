// Has he done what the mission asks? Anything he builds will do, as long as it works.
//
// These can be seen on the board:
//   fill   there is a block (or the right kind of block) in every one of these squares
//   have   so many different pieces of these kinds
//   high   something that shines stands at least this high
//   roof   somebody has a roof over his head, and walls
//   safe   there is no way through from one of them to the other
// And these only once it is alive:
//   ride   somebody rides on the water, on the road, in the air, on the track, or round and round
//   use    somebody uses a thing
//   visit  something that goes comes by
//   act    something he built walks, flies, sails...
//   pop    a cannon or a volcano goes off
import { PIECE } from './blockCatalog.js';
import { flatKey, occupied, tall } from './blockLogic.js';
import { WAYS } from './blockTracks.js';

export const isLive = ({ do: what }) => ['ride', 'use', 'visit', 'act', 'pop'].includes(what);
const at = (x, y, z) => `${x},${y},${z}`;
const solid = (b) => b && !PIECE[b.k].flat && !PIECE[b.k].friend;

const SEEN = {
  fill: ({ cells, k }, blocks, used) => {
    const found = cells.filter((cell) => {
      const b = blocks[used.get(at(...cell))];
      return b && (!k || k.includes(b.k));
    });
    return [found.length, cells.length];
  },
  have: ({ k, n, each }, blocks) => {
    const all = blocks.filter((b) => k.includes(b.k)).map((b) => b.k);
    return [Math.min(n, each ? new Set(all).size : all.length), n];
  },
  high: ({ y }, blocks) => [blocks.some((b) => PIECE[b.k].works === 'lamp' && b.y + tall(b.k) > y) ? 1 : 0, 1],
  roof: ({ who }, blocks, used) => {
    const { x, z } = blocks.find((b) => b.k === who) ?? {};
    const over = [1, 2, 3, 4].some((y) => solid(blocks[used.get(at(x, y, z))]));
    const walls = WAYS.filter(([dx, dz]) => solid(blocks[used.get(at(x + dx, 0, z + dz))])).length;
    return [Number(over) + Math.min(2, walls), 3];
  },
  safe: ({ who, from }, blocks, used, size) => {
    const start = blocks.find((b) => b.k === who);
    if (!start) return [0, 1];
    const seen = new Set([`${start.x},${start.z}`]),
      open = [[start.x, start.z]];
    for (const [x, z] of open) {
      if (blocks[used.get(at(x, 0, z))]?.k === from) return [0, 1];
      for (const [dx, dz] of WAYS) {
        const nx = x + dx,
          nz = z + dz,
          name = `${nx},${nz}`;
        if (nx < 0 || nz < 0 || nx >= size || nz >= size || seen.has(name)) continue;
        if (solid(blocks[used.get(at(nx, 0, nz))]) || blocks[used.get(flatKey(nx, 0, nz))]?.k === 'water') continue;
        seen.add(name);
        open.push([nx, nz]);
      }
    }
    return [1, 1];
  },
};

// What can already be seen on the board: [how much, out of how much], or null if it has to be alive first.
export const progress = (goal, blocks, size) => (isLive(goal) ? null : SEEN[goal.do](goal, blocks, occupied(blocks), size));

const WAY = { sail: 'water', drive: 'road', fly: 'air', hover: 'air', turn: 'round' };
export const wayOf = (group) => (group.act === 'ride' ? group.car.train?.kind : WAY[group.act]);

const HAPPENS = {
  ride: ({ who, on }, blocks, life) =>
    life.folk.folk.some(
      (f) =>
        blocks[f.i].k === who &&
        ((f.state === 'ride' && wayOf(f.plan.seat.group) === on) ||
          (on === 'round' && f.state === 'use' && f.plan.thing.b.k === 'spin')),
    ) ||
    // Or he put him in it himself.
    (life.clock > 2.5 && life.groups.some((g) => wayOf(g) === on && g.list.some((i) => blocks[i].k === who))),
  use: ({ who, thing }, blocks, life) =>
    life.folk.folk.some((f) => blocks[f.i].k === who && f.state === 'use' && f.plan.thing.b.k === thing),
  visit: ({ k, cell: [x, z] }, blocks, life) =>
    life.groups.some(
      (g) =>
        g.act === 'ride' &&
        blocks[g.car.i].k === k &&
        Math.hypot(g.box.cx + g.pose.dx - x - 0.5, g.box.cz + g.pose.dz - z - 0.5) < 0.7,
    ),
  act: ({ on }, blocks, life) =>
    life.clock > 2.5 && life.groups.some((g) => (on === 'walk' ? g.act === 'walk' : wayOf(g) === on)),
  pop: ({ k }, blocks, life) => blocks.some((b, i) => b.k === k && life.motion(i)?.pop > 0.5),
};
export const happens = (goal, blocks, life) => isLive(goal) && HAPPENS[goal.do](goal, blocks, life);

// Somebody with something to do in a mission goes and does that first.
export const eagerFor = (goal, blocks) => {
  if (!goal || (goal.do !== 'ride' && goal.do !== 'use')) return undefined;
  return (i, { group, thing }) =>
    blocks[i].k === goal.who &&
    (goal.do === 'use'
      ? thing?.b.k === goal.thing
      : group
        ? wayOf(group) === goal.on
        : goal.on === 'round' && thing?.b.k === 'spin');
};
