import { CanvasTexture, Group, SRGBColorSpace } from 'three';
import { buildThing } from '../worldquest/questModels.js';

export const odd = (n) => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};
export const LOOP = { a: 37, b: 27, out: 10.4, homes: 12 };
// The road is a gentle loop. Homes stand outside it and look in.
export function makeRoad(steps = 720) {
  const at = [],
    fine = 2880,
    raw = Array.from({ length: fine }, (_, i) => {
      const t = (i / fine) * Math.PI * 2,
        w = 1 + Math.sin(t * 3 + 0.6) * 0.045;
      return [Math.cos(t) * LOOP.a * w, Math.sin(t) * LOOP.b * w];
    });
  const run = [0];
  for (let i = 1; i <= fine; i += 1) {
    const p = raw[i - 1],
      q = raw[i % fine];
    run.push(run[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1]));
  }
  const long = run[fine];
  let j = 0;
  for (let i = 0; i < steps; i += 1) {
    const s = (i / steps) * long;
    while (run[j + 1] < s) j += 1;
    const f = (s - run[j]) / (run[j + 1] - run[j]),
      p = raw[j % fine],
      q = raw[(j + 1) % fine];
    at.push([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]);
  }
  // Where the road is after `s` metres, and which way it goes. `side` is to the outside.
  const spot = (s, side = 0) => {
    const u = ((((s % long) + long) % long) / long) * steps,
      i = Math.floor(u),
      f = u - i,
      get = (n) => at[(n + steps) % steps],
      [ax, az] = get(i),
      [bx, bz] = get(i + 1),
      [px, pz] = get(i - 3),
      [nx, nz] = get(i + 4),
      x = ax + (bx - ax) * f,
      z = az + (bz - az) * f;
    let dx = nx - px,
      dz = nz - pz;
    const n = Math.hypot(dx, dz);
    dx /= n;
    dz /= n;
    return { x: x + dz * side, z: z - dx * side, dx, dz };
  };
  return { long, spot };
}

export const GROUND_TOP = {
  grass: '#8ccf56',
  sand: '#f3cf8d',
  ice: '#d3e8f8',
  jungle: '#4fa64a',
  woods: '#7fae52',
  sea: '#f0dca4',
  bare: '#a9cf6a',
};
export const GROUND_PIC = { grass: 'acacia', sand: 'palm', ice: 'iceberg', jungle: 'bigleaf', woods: 'oak', sea: 'coral' };
export const FOOD_MODEL = {
  grass: 'grass',
  leaves: 'leaves',
  meat: 'meat',
  fish: 'bluefish',
  nuts: 'nuts',
  fruit: 'mango',
  seagrass: 'seagrass',
};
const DRESS = {
  grass: [
    ['acacia', -4.6, -3.4, 0.8],
    ['grass', 4.8, -2.9, 1],
    ['grass', 3.6, -3.5, 0.9],
    ['grass', -5, 1.8, 0.8],
    ['stone', 5, -0.6, 0.9],
  ],
  sand: [
    ['palm', -4.6, -3.3, 0.85],
    ['palm', 4.7, -3.6, 0.7],
    ['stone', 5, 0.4, 1.1],
    ['stone', -5, 1.4, 0.8],
    ['reeds', 3.7, -3.4, 0.7],
  ],
  ice: [
    ['icepeak', -4, -4.6, 0.55],
    ['iceberg', 4.4, -4.2, 0.5],
    ['icecube', 5, 0.8, 0.9],
    ['icecube', -5.1, 1.2, 0.7],
  ],
  jungle: [
    ['bigtree', -4.6, -4, 0.62],
    ['bigleaf', 4.6, -3.2, 1],
    ['fern', 5, -0.8, 0.9],
    ['bloom', -5, 1, 0.9],
    ['bigleaf', 1.6, -4, 0.8],
  ],
  woods: [
    ['oak', -4.5, -3.8, 0.7],
    ['pine', 4.6, -3.9, 0.7],
    ['logpile', 4.7, -0.9, 0.8],
    ['stone', -5, 1.2, 0.9],
  ],
  sea: [
    ['coral', -4.7, -3.2, 0.9],
    ['fancoral', 4.6, -3.3, 0.9],
    ['seagrass', 3.4, -3.6, 0.9],
    ['starfish', -5, 1.6, 0.8],
  ],
};
// Gives back what stands beside the animals: it goes away when a job needs the room.
export function dressHome(k, g, ground) {
  const beside = new Group();
  k.box(g, 12, 0.3, 9, GROUND_TOP[ground], 0, -0.02, 0.1, 0.12);
  for (const [id, x, z, size] of DRESS[ground] ?? []) {
    const one = buildThing(k, id);
    one.userData.wheels = undefined;
    one.position.set(x, 0.12, z);
    one.scale.setScalar(size);
    one.rotation.y = odd(x * 7 + z) * 5;
    (z > -2.5 ? beside : g).add(one);
  }
  if (ground !== 'bare')
    for (let i = 0; i < 12; i += 1) {
      const x = -5.7 + i * (11.4 / 11);
      if (Math.abs(x) > 1.6)
        k.egg(g, i % 2 ? '#4f9a44' : '#5cab4e', [x, 0.5, -4.55 + odd(i) * 0.16], [0.72, 0.62 + odd(i + 7) * 0.16, 0.5]);
    }
  if (ground === 'bare') {
    for (let i = 0; i < 5; i += 1) k.rock(g, 0.16 + odd(i) * 0.14, '#b9b0a0', odd(i + 3) * 9 - 4.5, 0.2, odd(i + 9) * 6 - 3);
    k.limb(g, '#8a5a34', [0, 0.1, 1], [0, 1.9, 1], 0.09);
    k.box(g, 2, 1.3, 0.16, '#ffcf2e', 0, 2.1, 1.05, 0.1);
  }
  if (ground === 'sea')
    for (const [x, z, w, d] of [
      [0, 4.1, 11.4, 0.5],
      [0, -2.9, 11.4, 0.4],
      [-5.6, 0.6, 0.4, 7],
      [5.6, 0.6, 0.4, 7],
    ])
      k.box(g, w, 0.62, d, '#e6eef8', x, 0.28, z, 0.12);
  return beside;
}
// Ten pieces: four along the front and three on each side.
export const PANELS = Object.freeze([
  ...[-4.65, -1.55, 1.55, 4.65].map((x) => [x, 4.75, 0]),
  ...[3.2, 0.2, -2.8].map((z) => [6.2, z, 1]),
  ...[3.2, 0.2, -2.8].map((z) => [-6.2, z, 1]),
]);
export function buildPanel(k, g) {
  for (const x of [-1.42, 1.42]) {
    k.box(g, 0.2, 1.24, 0.2, '#a8672f', x, 0.62, 0, 0.06);
    k.ball(g, 0.15, '#ffcf2e', x, 1.3, 0);
  }
  for (const y of [0.42, 0.92]) k.box(g, 2.9, 0.19, 0.11, '#d9914a', 0, y, 0, 0.05);
}
export function buildGate(k, g) {
  for (const x of [-3.7, 3.7]) {
    k.box(g, 0.9, 5, 0.9, '#a8672f', x, 2.5, 0, 0.14);
    k.box(g, 1.2, 0.4, 1.2, '#7b4a22', x, 5.1, 0, 0.1);
  }
  k.box(g, 9.4, 1.5, 0.5, '#2f9e6b', 0, 5.9, 0, 0.2);
  k.box(g, 9.8, 0.28, 0.7, '#ffcf2e', 0, 6.75, 0, 0.1);
  for (const [x, c] of [
    [-3, '#ff7a2e'],
    [-1, '#ffffff'],
    [1, '#ffcf2e'],
    [3, '#ff7ab0'],
  ]) {
    k.egg(g, c, [x, 5.8, 0.28], [0.52, 0.44, 0.16]);
    for (const [a, b] of [
      [-0.27, 0.32],
      [0, 0.42],
      [0.27, 0.32],
    ])
      k.ball(g, 0.12, c, x + a, 5.8 + b, 0.3);
  }
}
// A bed of flowers for the roadside.
export function buildFlowers(k, g, seed) {
  k.egg(g, '#5fb04a', [0, 0.1, 0], [1.9, 0.5, 1.3]);
  for (let i = 0; i < 9; i += 1) {
    const c = ['#ff7ab0', '#ffcf2e', '#ffffff', '#b58bff', '#ff8a4c'][(seed + (i % 2)) % 5];
    k.ball(g, 0.15 + odd(i) * 0.06, c, odd(i + seed) * 1.6 - 0.8, 0.36 + odd(i + 4) * 0.16, odd(i + seed + 9) * 1 - 0.5);
  }
}
export function buildHut(k, g) {
  k.drum(g, 3.1, 3.3, 0.4, '#d9c7a0', 0, 0.2, 0, 28);
  k.drum(g, 2.5, 2.6, 2.3, '#fff1d6', 0, 1.5, 0, 28);
  k.cone(g, 3.5, 2.2, '#2f9e6b', 0, 3.75, 0, 28);
  k.ball(g, 0.34, '#ffcf2e', 0, 5, 0);
  for (const a of [0, 1, 2, 3]) {
    const t = (a * Math.PI) / 2,
      p = new Group();
    p.rotation.y = t;
    g.add(p);
    if (a % 2) {
      k.drum(p, 0.62, 0.62, 0.14, '#8fe0ff', 0, 1.7, 2.5, 24).rotation.x = Math.PI / 2;
    } else {
      k.box(p, 1.3, 1.9, 0.16, '#a8672f', 0, 1.35, 2.52, 0.2);
      k.ball(p, 0.09, '#ffcf2e', 0.42, 1.3, 2.64);
    }
  }
  for (const [x, z, c] of [
    [2.8, 2, '#ff7ab0'],
    [-2.7, 2.2, '#ffcf2e'],
    [3.1, -1.8, '#b58bff'],
  ]) {
    k.limb(g, '#4fa64a', [x, 0.1, z], [x, 0.8, z], 0.06);
    for (let i = 0; i < 5; i += 1) k.ball(g, 0.17, c, x + Math.cos(i * 1.26) * 0.2, 0.95 + Math.sin(i * 1.26) * 0.2, z);
    k.ball(g, 0.13, '#fff3b0', x, 0.95, z + 0.1);
  }
}
export function skyMap() {
  const c = document.createElement('canvas');
  c.width = 8;
  c.height = 512;
  const g = c.getContext('2d'),
    p = g.createLinearGradient(0, 0, 0, 512);
  p.addColorStop(0, '#3fa9f2');
  p.addColorStop(0.62, '#c9edff');
  p.addColorStop(1, '#eafbe0');
  g.fillStyle = p;
  g.fillRect(0, 0, 8, 512);
  const map = new CanvasTexture(c);
  map.colorSpace = SRGBColorSpace;
  return map;
}
