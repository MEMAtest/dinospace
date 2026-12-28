import { Group } from 'three';
import { buildAny } from '../critters/things.js';
import { DINO_IDS, buildDino } from '../dinos/dinos.js';
import { TAU } from '../worldquest/questKit.js';
import { buildThing } from '../worldquest/questModels.js';
import { odd } from '../dinos/stage.js';

// The snow has a penguin chick, not the yellow one from the farm.
export const buildAnimalFor = (k, id) =>
  DINO_IDS.includes(id) ? buildDino(k, id) : id === 'chick' ? buildThing(k, id) : buildAny(k, id);

// The eagle, looking towards +x. The wings are parts that swing.
export function buildEagle(k) {
  const g = new Group(),
    dark = '#6b4226',
    deep = '#54321c',
    gold = '#ffb51e';
  k.egg(g, dark, [0, 0, 0], [1.5, 1.05, 1], -0.12);
  k.egg(g, '#8a5a34', [0.2, -0.14, 0], [1.05, 0.8, 0.82], -0.1);
  k.egg(g, '#ffffff', [0.72, 0.46, 0], [0.82, 0.86, 0.8]);
  k.egg(g, '#ffffff', [0.5, 0.18, 0], [0.8, 0.62, 0.86], 0.5);
  for (let i = -1; i <= 1; i += 1) k.egg(g, '#ffffff', [0.48, 0.8 - Math.abs(i) * 0.12, i * 0.16], [0.4, 0.16, 0.16], -0.6);
  k.egg(g, gold, [1.17, 0.4, 0], [0.5, 0.26, 0.28], -0.1);
  k.egg(g, '#f09a10', [1.36, 0.28, 0], [0.16, 0.26, 0.18], 0.1);
  // Flying goggles, pushed over two big eyes.
  k.eyes(g, 0.98, 0.54, 0.24, 0.13);
  for (const s of [-1, 1]) {
    k.hoop(g, 0.2, 0.05, '#e5388a', 1.02, 0.54, s * 0.25).rotation.set(0, Math.PI / 2 - s * 0.24, 0);
  }
  k.hose(
    g,
    '#e5388a',
    [
      [0.9, 0.58, 0.4],
      [0.6, 0.62, 0.43],
      [0.32, 0.6, 0],
      [0.6, 0.62, -0.43],
      [0.9, 0.58, -0.4],
    ],
    [0.05, 0.05],
    6,
    20,
  );
  // The tail is a fan of white feathers.
  for (let i = -2; i <= 2; i += 1) {
    const f = k.egg(g, i % 2 ? '#f1e7d8' : '#ffffff', [-0.98, -0.02, i * 0.17], [0.95, 0.09, 0.27]);
    f.rotation.y = i * 0.17;
  }
  for (const s of [-1, 1]) {
    k.limb(g, gold, [0.05, -0.42, s * 0.24], [0.02, -0.66, s * 0.24], 0.06);
    for (let i = -1; i <= 1; i += 1) k.limb(g, gold, [0.02, -0.68, s * 0.24], [0.22, -0.74, s * 0.24 + i * 0.1], 0.045);
    const wing = k.part(g, [0.06, 0.18, s * 0.38], ['x', 0.62 * s, 7, 0]);
    k.egg(wing, dark, [0, 0.02, s * 0.5], [0.95, 0.17, 1.25]);
    for (let i = 0; i < 5; i += 1) {
      const f = k.egg(wing, i % 2 ? deep : dark, [-0.12 - i * 0.12, 0, s * (1.42 - i * 0.2)], [0.36, 0.08, 1 - i * 0.07]);
      f.rotation.y = s * (0.24 + i * 0.16);
    }
  }
  return g;
}
export function buildBalloon(k, colour) {
  const g = new Group();
  k.limb(g, '#ffffff', [0, 0, 0], [0, 1.02, 0], 0.022);
  k.egg(g, colour, [0, 1.5, 0], [0.82, 1, 0.82]);
  k.egg(g, colour, [0, 0.98, 0], [0.18, 0.14, 0.18]);
  k.egg(g, '#ffffff', [0.18, 1.68, 0.3], [0.16, 0.24, 0.1], -0.4);
  return g;
}

// ---- where they hide -----------------------------------------------------------------------------------------------
// Each one is about 2.5 wide and 2 high, with its middle on the ground.
const heap = (k, g, colours, seed, more) => {
  for (let i = 0; i < 9; i += 1) {
    const a = (i / 8) * TAU + seed,
      r = i === 8 ? 0 : 0.72;
    k.egg(
      g,
      colours[i % colours.length],
      [Math.cos(a) * r, i === 8 ? 1.35 : 0.62 + odd(seed + i) * 0.35, Math.sin(a) * r * 0.62],
      [1.2, 1.25, 1],
    );
  }
  for (let i = 0; i < 9; i += 1)
    more?.(-0.95 + (i % 5) * 0.46 + odd(i + seed) * 0.12, 0.55 + Math.floor(i / 5) * 0.6 + odd(i * 3 + seed) * 0.2, i);
};
export const HIDERS = {
  bush: (k, g, seed) =>
    heap(k, g, ['#3fae55', '#57c25f', '#2f9d4b'], seed, (x, y, i) =>
      k.ball(g, 0.1, ['#ff5d8f', '#fff', '#ffd23c'][Math.floor(seed * 3 + i) % 3], x, y, 0.92),
    ),
  drybush: (k, g, seed) => {
    heap(k, g, ['#b9b04a', '#d1c25c', '#a59a3c'], seed);
    for (let i = 0; i < 9; i += 1)
      k.limb(g, '#e6d27a', [-1 + i * 0.25, 0.1, 0.72], [-1.15 + i * 0.29, 1.1 + odd(i + seed) * 0.6, 0.7], 0.045);
  },
  rock: (k, g, seed) => {
    k.rock(g, 1.15, '#a39d90', -0.1, 0.8, 0);
    k.rock(g, 0.85, '#8f8a80', 0.72, 0.5, 0.2);
    k.rock(g, 0.75, '#b3ada0', -0.88, 0.45, 0.25);
    k.egg(g, '#7dbf5b', [-0.1, 1.72, 0], [1.3, 0.32, 1.1], odd(seed) * 0.2);
  },
  hay: (k, g, seed) => {
    k.drum(g, 0.95, 0.95, 2.1, '#f2c94c', 0, 0.95, 0, 24).rotation.z = Math.PI / 2;
    for (const s of [-1, 1]) k.drum(g, 0.97, 0.97, 0.12, '#d9a52e', s * 0.55, 0.95, 0, 24).rotation.z = Math.PI / 2;
    k.egg(g, '#e8bb3b', [0, 0.1, 0.5], [2.6, 0.4, 1.5], odd(seed) * 0.05);
  },
  crate: (k, g, seed) => {
    k.box(g, 2, 1.7, 1.2, '#c98a4b', 0, 0.86, 0, 0.08);
    for (const y of [0.24, 0.86, 1.48]) k.box(g, 2.08, 0.3, 1.28, '#e2a765', 0, y, 0, 0.06);
    for (let i = 0; i < 5; i += 1)
      k.ball(g, 0.27, ['#e5484d', '#ff9326', '#e5484d'][(i + Math.floor(seed * 9)) % 3], -0.75 + i * 0.37, 1.76, 0.1);
  },
  coral: (k, g, seed) => {
    const colour = ['#ff7a9c', '#ff9f43', '#b57bff'][Math.floor(odd(seed) * 3)];
    k.egg(g, '#9a8f86', [0, 0.25, 0], [2.4, 0.9, 1.4]);
    for (let i = 0; i < 9; i += 1) {
      const x = -1 + i * 0.25,
        high = 1.2 + odd(i + seed) * 0.8;
      k.limb(g, colour, [x * 0.8, 0.3, 0.1], [x * 1.05, high, 0.1], 0.17);
      k.ball(g, 0.21, colour, x * 1.05, high, 0.1);
    }
  },
  weed: (k, g, seed) => {
    k.egg(g, '#d9c48a', [0, 0.05, 0], [2.4, 0.4, 1.3]);
    for (let i = 0; i < 12; i += 1) {
      const x = -1.05 + i * 0.19,
        high = 1.5 + odd(i * 2 + seed) * 0.7,
        lean = (odd(i + seed) - 0.5) * 0.5;
      k.hose(
        g,
        ['#2fae7a', '#46c98e', '#238f63'][i % 3],
        [
          [x, 0, (i % 2) * 0.3],
          [x + lean * 0.4, high * 0.5, (i % 2) * 0.3],
          [x + lean, high, (i % 2) * 0.3],
        ],
        [0.16, 0.2, 0.05],
        5,
        9,
      );
    }
  },
  fern: (k, g, seed) => {
    for (let i = 0; i < 13; i += 1) {
      const t = (i / 13) * TAU + seed,
        r = 1.15;
      const leaf = k.egg(
        g,
        ['#2f9d4b', '#3fb257', '#57c25f'][i % 3],
        [Math.cos(t) * r * 0.62, 0.72 + (i % 3) * 0.3, Math.sin(t) * r * 0.4],
        [1.45, 0.3, 0.75],
      );
      leaf.rotation.set(0, -t, 0.85, 'YXZ');
    }
    k.egg(g, '#2b8f46', [0, 0.7, 0], [1.6, 1.5, 0.9]);
    k.ball(g, 0.2, '#ff7043', 0.3, 1.25, 0.6);
    k.ball(g, 0.2, '#ffb02e', -0.4, 1, 0.62);
  },
  log: (k, g, seed) => {
    for (const [x, y] of [
      [-0.8, 0.42],
      [0, 0.42],
      [0.8, 0.42],
      [-0.4, 1.08],
      [0.4, 1.08],
      [0, 1.7],
    ]) {
      k.drum(g, 0.41, 0.41, 1.1, '#8a5a34', x, y, 0, 14).rotation.x = Math.PI / 2;
      k.drum(g, 0.34, 0.34, 1.14, '#e3b87c', x, y, 0, 14).rotation.x = Math.PI / 2;
    }
    k.egg(g, '#6fb457', [-0.3 + odd(seed) * 0.6, 2.04, 0], [0.9, 0.18, 0.9]);
  },
  toadstool: (k, g, seed) => {
    for (const [x, high, wide] of [
      [0, 1.35, 2],
      [-0.85, 0.75, 1.2],
      [0.9, 0.85, 1.25],
    ]) {
      k.drum(g, wide * 0.17, wide * 0.22, high, '#fff1d8', x, high / 2, 0.1, 14);
      k.egg(g, x ? '#ff8a4c' : '#e5484d', [x, high, 0.1], [wide, wide * 0.62, wide * 0.9]);
      for (let i = 0; i < 4; i += 1)
        k.ball(
          g,
          0.12,
          '#ffffff',
          x - wide * 0.3 + i * wide * 0.2,
          high + wide * (0.13 + odd(i + seed) * 0.08),
          0.1 + wide * 0.39,
        );
    }
    k.egg(g, '#5fb552', [0, 0.1, 0.1], [2.5, 0.5, 1.4]);
  },
  snowheap: (k, g, seed) => {
    k.egg(g, '#ffffff', [0, 0.45, 0], [2.7, 1.9, 1.5]);
    k.egg(g, '#eaf6ff', [-0.6, 0.85, 0.1], [1.4, 1.3, 1.1]);
    k.egg(g, '#ffffff', [0.45, 1.15, 0], [1.3, 1.4, 1.05], odd(seed) * 0.2);
  },
  ice: (k, g, seed) => {
    for (const [x, w, h, t] of [
      [0, 1.15, 2, 0.05],
      [-0.75, 0.85, 1.4, -0.12],
      [0.8, 0.9, 1.55, 0.14],
    ]) {
      const b = k.box(g, w, h, 0.95, ['#a9e4fb', '#c6f0ff', '#8fd6f5'][Math.floor(odd(seed + x) * 3)], x, h * 0.48, 0, 0.16);
      b.rotation.set(0, 0.3, t);
    }
  },
  bamboo: (k, g, seed) => {
    for (let i = 0; i < 10; i += 1) {
      const x = -1.05 + i * 0.235,
        high = 1.75 + odd(i + seed) * 0.6;
      k.drum(g, 0.11, 0.11, high, ['#6fbf4f', '#86cf5e'][i % 2], x, high / 2, (i % 2) * 0.16, 9);
      for (const f of [0.35, 0.7]) k.drum(g, 0.13, 0.13, 0.06, '#4f9a3a', x, high * f, (i % 2) * 0.16, 9);
    }
    k.box(g, 2.4, 0.14, 0.2, '#a8773f', 0, 0.8, 0.26, 0.05);
    k.egg(g, '#57b04a', [0, 0.1, 0.1], [2.5, 0.5, 1.2]);
  },
  fan: (k, g, seed) => {
    // A folding screen with a red sun.
    for (const s of [-1, 0, 1]) {
      const p = new Group();
      k.box(p, 0.86, 1.9, 0.09, '#8a4b2a', 0, 0.97, 0, 0.03);
      k.box(p, 0.72, 1.72, 0.1, '#fff6e0', 0, 0.97, 0.02, 0.02);
      p.position.set(s * 0.8, 0, s ? 0.14 : 0);
      p.rotation.y = -s * 0.36;
      g.add(p);
    }
    k.drum(g, 0.44, 0.44, 0.05, '#e5484d', 0, 1.15, 0.08, 26).rotation.x = Math.PI / 2;
    for (let i = 0; i < 6; i += 1) k.ball(g, 0.09, '#ffb3d0', -1 + i * 0.4, 0.5 + odd(i + seed) * 1.1, 0.24);
  },
};
// The basket that is turned over somebody who hides.
export function buildBasket(k, colour) {
  const g = new Group();
  k.drum(g, 0.72, 1.12, 1.75, '#e0a860', 0, 0.9, 0, 26);
  for (const y of [0.22, 0.75, 1.3]) k.drum(g, 1.13 - y * 0.23, 1.17 - y * 0.23, 0.2, '#c2843f', 0, y, 0, 26);
  k.drum(g, 1.0, 1.03, 0.24, colour, 0, 0.52, 0, 26);
  k.egg(g, '#c2843f', [0, 1.78, 0], [1.4, 0.3, 1.4]);
  k.ball(g, 0.2, colour, 0, 2, 0);
  return g;
}
