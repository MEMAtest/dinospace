// The roads of the island and the cars on them. One long way round that never crosses itself: over the level crossing, round two
// roundabouts (on the left, as in Britain), and along the shops. Pure.

const TAU = Math.PI * 2;
export const RINGS = Object.freeze([
  { id: 'town', x: 8, z: 118, r: 8.6 },
  { id: 'green', x: 8, z: 57, r: 8.6 },
]);
export const LANE = 1.7; // from the middle of the road to where a car drives
export const CROSSING = Object.freeze({ x: 8, z: 88, line: 'south' });

const arc = (ring, from, to, n = 12) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / n;
    return [ring.x + Math.cos(a) * (ring.r - 1.4), ring.z + Math.sin(a) * (ring.r - 1.4)];
  });
// On paper z goes down, so an angle that grows turns with the clock, and so do the cars.
const [TOWN, GREEN] = RINGS,
  [E, S, W, N] = [0, Math.PI / 2, Math.PI, Math.PI * 1.5],
  lean = 0.42; // where a road leaves the ring, beside its middle
// Rounds off a way through some places.
function soft(points, times = 3) {
  let list = points;
  for (let go = 0; go < times; go += 1)
    list = [
      list[0],
      ...list.slice(0, -1).flatMap(([ax, az], i) => {
        const [bx, bz] = list[i + 1];
        return [[ax * 0.75 + bx * 0.25, az * 0.75 + bz * 0.25], [ax * 0.25 + bx * 0.75, az * 0.25 + bz * 0.75]]; // prettier-ignore
      }),
      list[list.length - 1],
    ];
  return list;
}
const last = (list) => list[list.length - 1];
function drawRoad() {
  // Down from the green, over the line, a quarter round the town ring and out to the shops in the east.
  const inTown = arc(TOWN, N + lean, TAU + E - lean),
    // Back from the west, a quarter round, and north again.
    outTown = arc(TOWN, W + lean, N - lean),
    inGreen = arc(GREEN, S + lean, W - lean),
    outGreen = arc(GREEN, N + lean, TAU + S - lean, 18);
  const shops = soft([last(inTown), [30, 114.6], [50, 116], [57, 128], [44, 141], [8, 143], [-28, 140], [-40, 128], [-32, 117], [-16, 121.4], outTown[0]]), // prettier-ignore
    up = soft([last(outTown), [8 - LANE, 104], [8 - LANE, 76], inGreen[0]]),
    farm = soft([last(inGreen), [-16, 53.6], [-34, 54], [-38, 42], [-24, 36], [-8, 38], [4, 42], outGreen[0]]),
    down = soft([last(outGreen), [8 + LANE, 72], [8 + LANE, 102], inTown[0]]);
  return [...inTown, ...shops.slice(1), ...outTown.slice(1), ...up.slice(1), ...inGreen.slice(1), ...farm.slice(1), ...outGreen.slice(1), ...down.slice(1, -1)]; // prettier-ignore
}
function measure(points) {
  // Even steps, so that a car drives smoothly.
  const list = [];
  let long = 0;
  const closed = [...points, points[0]],
    marks = closed.map(([x, z], i) => (i ? (long += Math.hypot(x - closed[i - 1][0], z - closed[i - 1][1])) : 0)),
    n = Math.round(long);
  let at = 0;
  for (let i = 0; i < n; i += 1) {
    const s = (i / n) * long;
    while (marks[at + 1] < s) at += 1;
    const f = (s - marks[at]) / (marks[at + 1] - marks[at] || 1);
    list.push([closed[at][0] + (closed[at + 1][0] - closed[at][0]) * f, closed[at][1] + (closed[at + 1][1] - closed[at][1]) * f]);
  }
  return { list, long };
}
export const ROAD = Object.freeze(measure(drawRoad()));
export function roadSpot(s, out = {}) {
  const { list, long } = ROAD,
    d = ((((s % long) + long) % long) / long) * list.length,
    i = Math.floor(d) % list.length,
    [ax, az] = list[i],
    [bx, bz] = list[(i + 1) % list.length],
    f = d - Math.floor(d),
    far = Math.hypot(bx - ax, bz - az) || 1;
  out.x = ax + (bx - ax) * f;
  out.z = az + (bz - az) * f;
  out.dx = (bx - ax) / far;
  out.dz = (bz - az) / far;
  return out;
}
// Where a car waits when the barriers are down: a little before the line, coming from each side.
export const HALTS = Object.freeze(
  ROAD.list.flatMap(([x, z], i) => {
    const [, z2] = ROAD.list[(i + 1) % ROAD.list.length],
      edge = Math.abs(x - CROSSING.x) > 3 ? null : z2 > z ? CROSSING.z - 5 : CROSSING.z + 5;
    return edge !== null && (z - edge) * (z2 - edge) <= 0 && z !== z2 ? [(i / ROAD.list.length) * ROAD.long] : [];
  }),
);
export const GAP = 5.6;
// The cars drive on. `cars`: [{ s, speed }], each behind the next. `shut`: the barriers are down.
export function driveCars(cars, dt, shut) {
  const { long } = ROAD,
    ahead = (from, to) => (((to - from) % long) + long) % long,
    was = cars.map(({ s }) => s);
  return cars.map(({ s, speed, top = 6 }, i) => {
    const room = cars.length > 1 ? Math.min(...was.flatMap((other, j) => (j === i ? [] : [ahead(s, other)]))) - GAP : 99,
      halt = shut ? Math.min(...HALTS.map((at) => ahead(s, at))) : 99,
      free = Math.max(0, Math.min(room, halt - 0.4)),
      want = Math.min(top, Math.sqrt(2 * 7 * free)),
      next = want < speed ? Math.max(want, speed - 14 * dt) : Math.min(want, speed + 4 * dt),
      go = Math.min(next * dt, free);
    return { s: (s + go) % long, speed: next, top };
  });
}
