// The track of the test drive, as pure numbers: a round road with a little hill, a bridge, crystals, cones and a flag.
// A car on it is { s, d, v, lean, ... }: how far along it is, how far beside the middle, and how fast it goes.
import { PIECE } from './blockCatalog.js';
import { groups } from './blockLogic.js';
import { kindOf } from './blockNames.js';
import { loadOn } from './blockRides.js';

const TAU = Math.PI * 2;
export const WIDE = 3; // from the middle of the road to its edge
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const mod = (v, n) => ((v % n) + n) % n;
const soft = (u) => u * u * (3 - 2 * u);

// The road as a list of points the same distance apart.
const STEPS = 720;
function lay() {
  const fine = Array.from({ length: 4000 }, (_, i) => {
    const a = (i / 4000) * TAU,
      r = 18.5 + 2.6 * Math.sin(2 * a + 0.4) + 1.1 * Math.sin(3 * a + 2);
    return [Math.cos(a) * r * 1.12, Math.sin(a) * r * 0.94];
  });
  let long = 0;
  const far = fine.map(([x, z], i) => {
    const [px, pz] = fine[(i || fine.length) - 1];
    if (i) long += Math.hypot(x - px, z - pz);
    return long;
  });
  const whole = long + Math.hypot(fine[0][0] - fine.at(-1)[0], fine[0][1] - fine.at(-1)[1]);
  let j = 0;
  const points = Array.from({ length: STEPS }, (_, i) => {
    while (j < fine.length - 1 && far[j] < (i / STEPS) * whole) j += 1;
    return fine[j];
  });
  return { points, whole };
}
const { points: POINTS, whole } = lay();
export const LONG = whole;
export const BRIDGE = { from: LONG * 0.5, to: LONG * 0.5 + 17, high: 2.3 };
const HILL = { from: LONG * 0.2, to: LONG * 0.2 + 13, high: 1.1 };
export const START = LONG * 0.015;
export const FLAG = LONG * 0.93;

const bump = (s, { from, to, high }) =>
  s <= from || s >= to ? 0 : high * soft(1 - Math.abs(((s - from) / (to - from)) * 2 - 1));
export const heightAt = (s) => bump(mod(s, LONG), BRIDGE) + bump(mod(s, LONG), HILL);
export const onBridge = (s) => mod(s, LONG) > BRIDGE.from && mod(s, LONG) < BRIDGE.to;

// Where that is: the spot, its height, which way the road goes (from +x to +z), and how steep it is.
export function placeAt(s, d = 0) {
  const at = (mod(s, LONG) / LONG) * STEPS,
    i = Math.floor(at),
    u = at - i,
    p = POINTS[i % STEPS],
    q = POINTS[(i + 1) % STEPS],
    a = POINTS[mod(i - 5, STEPS)],
    b = POINTS[mod(i + 6, STEPS)],
    way = Math.atan2(b[1] - a[1], b[0] - a[0]);
  return {
    x: p[0] + (q[0] - p[0]) * u - Math.sin(way) * d,
    z: p[1] + (q[1] - p[1]) * u + Math.cos(way) * d,
    y: heightAt(s),
    way,
    steep: Math.atan2(heightAt(s + 0.4) - heightAt(s - 0.4), 0.8),
  };
}

// Crystals lie now on one side and now on the other, so that he has to steer.
export const CRYSTALS = Object.freeze(
  [[0.1, -1.5], [0.17, 1.6], [0.33, 0], [0.42, -1.7], [0.64, 1.5], [0.74, -1.5]].map(([s, d]) => ({ s: s * LONG, d })),
); // prettier-ignore
export const CONES = Object.freeze(
  [[0.38, 1.1], [0.385, 1.9], [0.69, -0.9], [0.695, 0], [0.7, 0.9], [0.83, -1.6], [0.835, 1.6]].map(([s, d]) => ({ s: s * LONG, d })),
); // prettier-ignore

// ---- driving ----------------------------------------------------------------------
const TOP = 8,
  FAST = 12,
  BACK = -3.5;
export const parked = () => ({
  s: START,
  d: 0,
  v: 0,
  lean: 0, // how far it is turned away from the road
  rolled: 0,
  went: false,
  got: [],
  hit: [],
  bridge: false,
  flag: false,
});
const near = (a, b) => {
  const gap = mod(a - b, LONG);
  return Math.min(gap, LONG - gap);
};
// `keys`: { go, up, down, left, right }. `go`: he has pressed Drive. Without a finger on an arrow it follows the road.
// `half`: half as wide as the car. Returns the car and what has just happened.
export function drive(car, keys, dt, half = 0.8) {
  const want = keys.down ? BACK : keys.up ? FAST : keys.go ? TOP : 0;
  if (!want && !car.v) return [car, []];
  const pull = want === 0 || (car.v > 0 && want < 0) ? 11 : 6,
    v = car.v + clamp(want - car.v, -pull * dt, pull * dt),
    side = (keys.right ? 1 : 0) - (keys.left ? 1 : 0),
    moving = clamp(Math.abs(v) / 4, 0, 1),
    lean = car.lean + (side * 0.5 * moving - car.lean) * Math.min(1, dt * 6),
    edge = WIDE - Math.min(half, 1.7) - 0.15;
  const s = mod(car.s + Math.cos(lean) * v * dt, LONG),
    d = clamp(car.d + Math.sin(lean) * v * dt, -edge, edge),
    next = { ...car, s, d, v, lean, rolled: car.rolled + v * dt, went: car.went || Math.abs(v) > 1 },
    news = [];
  if (next.went && !car.went) news.push('went');
  const reach = half * 0.7 + 0.25;
  CRYSTALS.forEach((c, i) => {
    if (next.got.includes(i) || near(s, c.s) > 1.5 || Math.abs(d - c.d) > reach) return;
    next.got = [...next.got, i];
    news.push('crystal');
  });
  CONES.forEach((c, i) => {
    if (next.hit.some((h) => h.i === i) || near(s, c.s) > 1.3 || Math.abs(d - c.d) > half + 0.3) return;
    next.hit = [...next.hit, { i, v: Math.max(3, Math.abs(v)), side: Math.sign(c.d - d) || 1 }];
    news.push('cone');
  });
  const over = (at) => near(s, at) < 2 && v > 0;
  if (!car.bridge && over(BRIDGE.to)) {
    next.bridge = true;
    news.push('bridge');
  }
  if (!car.flag && next.bridge && over(FLAG)) {
    next.flag = true;
    news.push('flag');
  }
  return [next, news];
}
export const finished = (car) => car.went && car.bridge && car.flag;

// What stands in the middle of the track: his own houses and towers, the newest first, or else two of ours.
export function besideOf(items, spare) {
  const fair = ({ blocks }) => blocks.length > 5 && blocks.length < 70 && kindOf(blocks) === 'building';
  return [...items.filter(fair).map(({ blocks }) => blocks), ...spare].slice(0, 5);
}

// What of his build can go for a drive: the biggest thing with wheels, or one that flies. Null when nothing goes.
export function vehicleOf(blocks) {
  const all = groups(blocks).filter(({ act }) => act === 'drive' || act === 'fly' || act === 'hover'),
    big = all.sort((a, b) => b.list.length - a.list.length)[0];
  const list =
    big?.list ?? [blocks.findIndex((b) => PIECE[b.k].rides === 'road')].flatMap((i) => (i < 0 ? [] : loadOn(blocks, i)));
  if (!list.length) return null;
  return { blocks: list.map((i) => blocks[i]), flies: Boolean(big) && big.act !== 'drive' };
}
