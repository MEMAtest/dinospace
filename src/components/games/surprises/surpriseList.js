// Surprises: toys that lie somewhere else on every ride. Which ones come, and where? Pure: no 3D here.
import { dice } from '../../../data/dice.js';

// How much room each one needs around it.
export const ROOM = Object.freeze({
  ball: 4,
  egg: 3.5,
  stones: 6.5,
  balloons: 3,
  bubbles: 3.5,
  puddle: 4,
  popcorn: 3.5,
  visitor: 4,
  present: 3,
  dominoes: 6.5,
  pinwheels: 5,
  skittles: 4.5,
  hoop: 4.5,
  rocket: 3,
  peek: 4.5,
});
// How thick the middle of it is, for those that nobody can walk through.
export const THICK = Object.freeze({ egg: 1.5, balloons: 0.8, bubbles: 1.5, popcorn: 1.5, visitor: 1.9, present: 1.6, rocket: 1 });
export const KINDS = Object.freeze(Object.keys(ROOM));
// What can stand beside a railway, and what belongs on another planet.
export const BESIDE = Object.freeze(['balloons', 'bubbles', 'popcorn', 'visitor', 'present', 'pinwheels', 'rocket', 'peek']);
export const OUT_THERE = Object.freeze(KINDS.filter((id) => !['puddle', 'visitor', 'dominoes', 'pinwheels'].includes(id)));

// On a road: these he drives over or through, and the rest stand beside it.
const ROAD = Object.freeze(['ball', 'stones', 'puddle', 'dominoes', 'skittles', 'hoop']);
const ACROSS = Object.freeze(['dominoes', 'stones']); // these lie along the road, so that he drives down the whole row
// Where they come between `from` and `to` on a road, all the way along it. `side`: how far from its middle.
// `free(s, side)` says whether there is room beside the road, or a fence.
export function alongRoad(kinds, { seed, from, to, out = 3.9, free = () => true }) {
  const { next, below } = dice(seed * 3 + 1),
    step = Math.max(7.5, Math.min(15, (to - from) / kinds.length)),
    room = Math.max(1, Math.floor((to - from) / step + 0.001));
  return kinds.slice(0, room).map((id, i) => {
    const road = ROAD.includes(id),
      s = from + (i + 0.35 + next() * 0.3) * step,
      side = out * (i % 2 ? 1 : -1);
    return {
      id,
      s,
      side: road ? 0 : free(s, side) ? side : -side,
      reach: road ? 1 : 0.6, // he only passes by: it must feel him from further away
      road,
      quarter: !road || ACROSS.includes(id) ? 0 : 1,
      seed: 1 + below(9999),
    };
  });
}
// `many` kinds. The ones of last time only come back when all the others are there already.
export function pickKinds(seed, many, last = [], from = KINDS) {
  const { mix } = dice(seed),
    all = mix(from);
  return [...all.filter((id) => !last.includes(id)), ...all.filter((id) => last.includes(id))].slice(0, many);
}
// Places for them on open land. `free(x, z, room)` says whether something else stands there. The first one lies near `start`,
// so that he meets something at once. When there is no room left, there are fewer of them.
export function layOut(kinds, { seed, edge, free, start, apart = 17, big = 1 }) {
  const { next, below } = dice(seed * 7 + 5),
    out = [];
  kinds.forEach((id, n) => {
    const room = ROOM[id] * big;
    for (let go = 0; go < 90; go += 1) {
      const a = next() * Math.PI * 2,
        far = 14 + next() * 12,
        near = n === 0 && start && go < 60,
        x = near ? start[0] + Math.cos(a) * far : edge[0] + room + next() * (edge[1] - edge[0] - room * 2),
        z = near ? start[1] + Math.sin(a) * far : edge[2] + room + next() * (edge[3] - edge[2] - room * 2),
        inside = x > edge[0] + room && x < edge[1] - room && z > edge[2] + room && z < edge[3] - room;
      if (!inside || !free(x, z, room) || out.some((one) => Math.hypot(one.x - x, one.z - z) < apart)) continue;
      out.push({ id, x, z, seed: 1 + below(9999) });
      return;
    }
  });
  return out;
}
