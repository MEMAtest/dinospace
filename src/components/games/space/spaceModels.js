import { CanvasTexture, Group, SRGBColorSpace } from 'three';
import { buildKid } from '../worldquest/crewModels.js';
import { INK, TAU } from '../worldquest/questKit.js';

const WHITE = '#ffffff',
  GREY = '#aab4c8',
  DARK = '#39425f',
  GOLD = '#ffcf2e',
  RED = '#ef4d4d',
  BLUE = '#3b9ef0';
// How each place looks underfoot and overhead. `sky` is what hangs up there: [who, size, x, y, z].
export const LOOK = Object.freeze({
  moon: {
    soil: '#c3c7d1',
    dark: '#9aa0b0',
    rock: '#a4a9b8',
    far: '#8d93a5',
    sky: ['#05071c', '#1b2046'],
    stars: 1,
    light: '#ffffff',
    up: ['earth', 10, -34, 36, -92],
  },
  mars: {
    soil: '#d9764a',
    dark: '#b4532f',
    rock: '#a44a2c',
    far: '#b95c38',
    sky: ['#c98058', '#f4c79c'],
    stars: 0,
    light: '#ffe6cf',
    up: ['sun', 3, 40, 44, -100],
  },
  mercury: {
    soil: '#b9a896',
    dark: '#8f7f70',
    rock: '#7d6f62',
    far: '#8a7a6b',
    sky: ['#07060f', '#33241f'],
    stars: 1,
    light: '#fff0d0',
    up: ['sun', 15, 36, 38, -96],
  },
  venus: {
    soil: '#d8a04c',
    dark: '#a8672a',
    rock: '#8c5426',
    far: '#b4762f',
    sky: ['#e0a03c', '#ffe3a0'],
    stars: 0,
    light: '#ffeab8',
    up: null,
  },
  jupiter: {
    soil: '#e6f1fa',
    dark: '#bfd6e8',
    rock: '#cfe4f4',
    far: '#c4d9ea',
    sky: ['#060a24', '#1d2c5c'],
    stars: 1,
    light: '#fff4e4',
    up: ['jupiter', 27, -30, 42, -96],
  },
  saturn: {
    soil: '#f1f8ff',
    dark: '#c8def0',
    rock: '#d8ebf9',
    far: '#cfe2f2',
    sky: ['#070a22', '#26305e'],
    stars: 1,
    light: '#fffaf0',
    up: ['saturn', 17, 24, 42, -96],
  },
  uranus: {
    soil: '#b9c6cf',
    dark: '#8d9ba8',
    rock: '#94a3b1',
    far: '#8798a7',
    sky: ['#04081a', '#17304a'],
    stars: 1,
    light: '#dff4ff',
    up: ['uranus', 17, -30, 38, -92],
  },
  neptune: {
    soil: '#e9d3d6',
    dark: '#c4a5b0',
    rock: '#c9b2bf',
    far: '#b79dac',
    sky: ['#040720', '#1a2360'],
    stars: 1,
    light: '#e4ecff',
    up: ['neptune', 18, 30, 38, -92],
  },
  pluto: {
    soil: '#ecd9bf',
    dark: '#b98c6b',
    rock: '#a87f63',
    far: '#b08d73',
    sky: ['#04061a', '#252447'],
    stars: 1,
    light: '#fff1e0',
    up: ['star', 1.5, 30, 40, -100],
  },
});
// Finds that are up in the sky are looked at through a telescope.
export const UP = new Set([
  'earthview',
  'bigsun',
  'redspot',
  'giant',
  'rings',
  'manymoons',
  'sideways',
  'thinrings',
  'wind',
  'faraway',
  'smallsun',
]);

// The astronaut: one of the boys in his own colours, with a pack on his back. The bubble is added by the world.
export function buildAstro(k, who) {
  const g = buildKid(k, who),
    trim = who === 'askia' ? '#22b5a4' : '#ff7a2e';
  k.box(g, 0.3, 0.56, 0.54, WHITE, -0.34, 0.86, 0, 0.1);
  k.box(g, 0.1, 0.14, 0.36, trim, -0.5, 0.98, 0, 0.03);
  for (const z of [-0.14, 0.14]) k.drum(g, 0.05, 0.05, 0.3, GREY, -0.34, 1.26, z, 10);
  k.ball(g, 0.05, RED, -0.34, 1.44, 0.14);
  const c = k.hoop(g, 0.3, 0.07, WHITE, 0, 1.02, 0);
  c.rotation.x = Math.PI / 2;
  return g;
}
const leg = (k, g, a, size = 1) => {
  const [c, s] = [Math.cos(a), Math.sin(a)];
  k.limb(g, GREY, [c * 0.7 * size, 1.5 * size, s * 0.7 * size], [c * 1.75 * size, 0.24, s * 1.75 * size], 0.09);
  k.drum(g, 0.36, 0.42, 0.14, DARK, c * 1.75 * size, 0.1, s * 1.75 * size, 16);
};
// The rocket stands on three legs with its feet at y = 0 and its nose up.
export function buildRocket(k, g, who) {
  const c = who === 'askia' ? '#22b5a4' : '#ff7a2e';
  k.turned(
    g,
    'spacerocket',
    WHITE,
    [
      [0, 1],
      [0.86, 1.02],
      [1.12, 1.9],
      [1.16, 3],
      [0.98, 4.3],
      [0.62, 5.3],
      [0, 6],
    ],
    32,
  );
  k.turned(
    g,
    'spacenose',
    c,
    [
      [0.9, 4.55],
      [0.63, 5.32],
      [0.3, 5.86],
      [0, 6.12],
    ],
    32,
  );
  k.turned(
    g,
    'spaceband',
    c,
    [
      [1.13, 1.9],
      [1.19, 2.05],
      [1.19, 2.25],
      [1.16, 2.4],
    ],
    32,
  );
  const w = k.hoop(g, 0.46, 0.1, c, 0, 3.4, 1.08);
  w.rotation.x = -0.06;
  k.ball(g, 0.42, '#9fe4ff', 0, 3.4, 0.98).scale.z = 0.36;
  k.box(g, 0.8, 1.15, 0.1, GREY, 0, 1.75, 1.08, 0.05).rotation.x = 0.14;
  k.ball(g, 0.06, GOLD, 0.24, 1.72, 1.18);
  for (let i = 0; i < 3; i += 1) {
    const a = (i / 3) * TAU + Math.PI / 6 + 0.52,
      f = k.box(g, 1.1, 1.5, 0.16, c, Math.cos(a) * 1.35, 1.75, Math.sin(a) * 1.35, 0.06);
    f.rotation.y = -a;
    f.rotation.z = 0;
  }
  k.drum(g, 0.5, 0.74, 0.5, DARK, 0, 0.82, 0, 22);
  for (let i = 0; i < 3; i += 1) leg(k, g, (i / 3) * TAU + Math.PI / 6 + 0.52 + TAU / 6);
  return g;
}
const rock = (k, g, c, x, y, z, s) => {
  const m = k.ball(g, s, c, x, y, z);
  m.scale.set(1.15, 0.78, 0.95);
  m.rotation.y = x * 7 + z;
  return m;
};
const pole = (k, g, h = 2) => {
  k.drum(g, 0.05, 0.06, h, GREY, 0, h / 2, 0, 10);
  k.drum(g, 0.24, 0.3, 0.12, DARK, 0, 0.06, 0, 14);
};

const MODEL = {
  scope: (k, g) => {
    for (let i = 0; i < 3; i += 1) {
      const a = (i / 3) * TAU;
      k.limb(g, GREY, [0, 1.15, 0], [Math.cos(a) * 0.62, 0, Math.sin(a) * 0.62], 0.05);
    }
    const t = new Group();
    k.drum(t, 0.2, 0.24, 1.3, BLUE, 0, 0, 0, 18);
    k.drum(t, 0.28, 0.28, 0.18, GOLD, 0, 0.62, 0, 18);
    k.drum(t, 0.13, 0.13, 0.26, DARK, 0, -0.74, 0, 14);
    k.ball(t, 0.2, '#bff2ff', 0, 0.64, 0).scale.y = 0.4;
    t.position.set(0, 1.4, 0);
    t.rotation.x = -0.95;
    g.add(t);
  },
  prints: (k, g) => {
    for (let i = 0; i < 6; i += 1) {
      const m = k.egg(g, '#6d7385', [(i % 2) * 0.42 - 0.2, 0.03, i * 0.5 - 1.3], [0.28, 0.05, 0.5]);
      m.rotation.y = 0.1;
    }
  },
  flag: (k, g) => {
    pole(k, g, 2.5);
    k.box(g, 1.3, 0.8, 0.05, RED, 0.7, 2.06, 0, 0.03);
    const s = k.ball(g, 0.2, GOLD, 0.7, 2.06, 0.03);
    s.scale.z = 0.3;
  },
  redrock: (k, g) => {
    rock(k, g, '#b8492a', 0, 0.55, 0, 0.95);
    rock(k, g, '#d4663c', 0.95, 0.32, 0.35, 0.5);
    rock(k, g, '#93381f', -0.8, 0.28, 0.5, 0.42);
  },
  volcano: (k, g) => {
    k.turned(
      g,
      'volcano',
      '#8a4a30',
      [
        [1.9, 0],
        [1.2, 0.75],
        [0.62, 1.75],
        [0.46, 1.95],
        [0.3, 1.7],
      ],
      22,
    );
    k.drum(g, 0.42, 0.42, 0.08, k.paint('#ff8a2e', true), 0, 1.8, 0, 18);
    for (const a of [0.4, 2.5, 4.4])
      k.limb(
        g,
        k.paint('#ff7a1c', true),
        [Math.cos(a) * 0.5, 1.82, Math.sin(a) * 0.5],
        [Math.cos(a) * 1.28, 0.7, Math.sin(a) * 1.28],
        0.09,
      );
  },
  dust: (k, g) => {
    for (let i = 0; i < 7; i += 1) {
      const h = k.hoop(
        g,
        0.28 + i * 0.14,
        0.09,
        i % 2 ? '#eab08a' : '#d98f63',
        Math.sin(i) * 0.1,
        0.2 + i * 0.34,
        Math.cos(i) * 0.1,
      );
      h.rotation.x = Math.PI / 2 + 0.12;
    }
  },
  crater: (k, g) => {
    const r = k.hoop(g, 1.5, 0.32, '#a3937f', 0, 0.06, 0);
    r.rotation.x = Math.PI / 2;
    k.drum(g, 1.42, 1.42, 0.06, '#6f6154', 0, 0.03, 0, 30);
    rock(k, g, '#5d5046', 0.2, 0.24, 0, 0.42);
  },
  hotrock: (k, g) => {
    rock(k, g, '#8f4a35', -0.1, 0.5, 0, 0.85);
    for (const [x, y, z] of [
      [0.3, 0.9, 0.42],
      [-0.5, 0.72, 0.5],
      [0.1, 0.35, 0.78],
    ])
      k.ball(g, 0.15, k.paint('#ff9a3d', true), x, y, z);
    rock(k, g, '#a65b41', 0.95, 0.26, 0.3, 0.4);
  },
  clouds: (k, g) => {
    pole(k, g, 1.5);
    for (const [x, y, z, s] of [
      [0, 1.9, 0, 0.6],
      [0.6, 1.8, 0, 0.42],
      [-0.6, 1.82, 0.1, 0.45],
      [0.15, 2.25, 0, 0.42],
    ])
      k.ball(g, s, '#fff0b8', x, y, z);
  },
  lava: (k, g) => {
    const p = k.drum(g, 1.4, 1.4, 0.08, k.paint('#ff7a1c', true), 0, 0.04, 0, 28);
    p.scale.z = 0.8;
    for (let i = 0; i < 9; i += 1) {
      const a = (i / 9) * TAU;
      rock(k, g, '#6e3b1d', Math.cos(a) * 1.45, 0.14, Math.sin(a) * 1.16, 0.3);
    }
    k.ball(g, 0.22, k.paint('#ffd23c', true), 0.3, 0.1, 0.1);
    k.ball(g, 0.15, k.paint('#ffd23c', true), -0.5, 0.08, -0.2);
  },
  cracks: (k, g) => {
    for (const [x, z, l, t] of [
      [0, 0, 3.6, 0.3],
      [0.5, 0.7, 2.6, -0.5],
      [-0.6, -0.5, 2.8, 0.9],
    ])
      k.box(g, l, 0.05, 0.2, '#b0573e', x, 0.03, z, 0.02).rotation.y = t;
    for (const [x, z] of [
      [1.2, -0.6],
      [-1.3, 0.5],
    ])
      k.cone(g, 0.3, 1.1, '#e9f7ff', x, 0.5, z, 6);
  },
  fountain: (k, g) => {
    k.turned(
      g,
      'geyser',
      '#cfe6f6',
      [
        [1.2, 0],
        [0.7, 0.35],
        [0.42, 0.62],
        [0.26, 0.5],
      ],
      18,
    );
    k.drum(g, 0.26, 0.26, 0.08, k.paint('#8fdcff', true), 0, 0.55, 0, 14);
  },
  cliff: (k, g) => {
    k.box(g, 3, 4.6, 1.4, '#8d9dac', 0, 2.3, -0.6, 0.1);
    k.box(g, 2.3, 3.4, 0.7, '#a5b4c2', -0.2, 1.7, 0.35, 0.1);
    for (const [x, y] of [
      [0.7, 1],
      [-0.8, 2.2],
      [0.5, 3.2],
      [-0.2, 0.6],
    ])
      k.box(g, 0.9, 0.12, 0.2, '#76879a', x, y, y < 3 ? 0.74 : 0.14, 0.03);
  },
  backwards: (k, g) => {
    pole(k, g, 1.5);
    const h = k.hoop(g, 0.7, 0.09, GOLD, 0, 2.1, 0);
    h.rotation.y = 0.2;
    k.ball(g, 0.34, BLUE, 0, 2.1, 0);
    k.ball(g, 0.17, '#e9d3d6', -0.62, 2.44, 0.05);
    k.cone(g, 0.2, 0.36, RED, -0.34, 2.78, 0, 12).rotation.z = 1.9;
  },
  heart: (k, g) => {
    for (const s of [-1, 1]) {
      const c = k.drum(g, 0.78, 0.78, 0.12, '#fff6ea', s * 0.62, 0.06, -0.4, 30);
      c.scale.z = 1;
    }
    const b = k.box(g, 1.62, 0.12, 1.62, '#fff6ea', 0, 0.06, 0.18, 0.02);
    b.rotation.y = Math.PI / 4;
  },
  dwarf: (k, g) => {
    pole(k, g, 1.2);
    k.ball(g, 0.62, BLUE, 0, 1.75, 0);
    k.ball(g, 0.16, '#ecd9bf', 1, 1.75, 0);
    k.limb(g, GREY, [0.5, 1.75, 0], [0.86, 1.75, 0], 0.03);
  },
  // ---- things for the jobs
  moonrock: (k, g) => {
    rock(k, g, '#8f96aa', 0, 0.34, 0, 0.5);
    rock(k, g, '#b3b9c9', 0.42, 0.2, 0.2, 0.28);
    k.ball(g, 0.09, k.paint('#ffe27a', true), 0.05, 0.62, 0.32);
  },
  wheel: (k, g) => {
    const w = k.drum(g, 0.55, 0.55, 0.4, DARK, 0, 0.55, 0, 24);
    w.rotation.x = Math.PI / 2;
    const c = k.drum(g, 0.28, 0.28, 0.46, GOLD, 0, 0.55, 0, 16);
    c.rotation.x = Math.PI / 2;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * TAU;
      k.box(g, 0.12, 0.12, 0.44, GREY, Math.cos(a) * 0.55, 0.55 + Math.sin(a) * 0.55, 0, 0.02).rotation.z = a;
    }
  },
  shade: (k, g) => {
    k.drum(g, 0.04, 0.04, 1.3, GREY, 0, 0.65, 0, 8);
    k.cone(g, 1, 0.44, GOLD, 0, 1.4, 0, 12);
    k.ball(g, 0.08, RED, 0, 1.66, 0);
  },
  balloon: (k, g) => {
    k.ball(g, 0.72, '#ff7ab0', 0, 2, 0).scale.y = 1.15;
    k.box(g, 0.44, 0.34, 0.44, GOLD, 0, 0.5, 0, 0.06);
    for (const [x, z] of [
      [-0.18, 0],
      [0.18, 0],
    ])
      k.limb(g, WHITE, [x, 0.66, z], [x * 1.6, 1.4, z], 0.025);
  },
  drill: (k, g) => {
    for (let i = 0; i < 3; i += 1) {
      const a = (i / 3) * TAU;
      k.limb(g, GOLD, [0, 2.3, 0], [Math.cos(a) * 1.1, 0, Math.sin(a) * 1.1], 0.08);
    }
    k.box(g, 0.7, 0.6, 0.7, RED, 0, 2.4, 0, 0.1);
  },
  bit: (k, g) => {
    k.drum(g, 0.1, 0.1, 1.5, GREY, 0, 1.2, 0, 12);
    for (let i = 0; i < 6; i += 1) {
      const h = k.hoop(g, 0.17, 0.05, DARK, 0, 0.6 + i * 0.2, 0);
      h.rotation.set(Math.PI / 2, 0.3, 0);
    }
    k.cone(g, 0.2, 0.44, GREY, 0, 0.3, 0, 12).rotation.x = Math.PI;
  },
  icedrop: (k, g) => {
    const a = k.cone(g, 0.34, 0.6, '#9fe4ff', 0, 1.1, 0, 6),
      b = k.cone(g, 0.34, 0.5, '#d9f6ff', 0, 0.56, 0, 6);
    b.rotation.x = Math.PI;
    a.rotation.y = 0.2;
    k.ball(g, 0.07, WHITE, 0.1, 1.05, 0.22);
  },
  lamp: (k, g) => {
    pole(k, g, 1.7);
    k.ball(g, 0.38, '#7d8898', 0, 1.95, 0);
    k.drum(g, 0.2, 0.26, 0.16, DARK, 0, 1.62, 0, 14);
  },
  lampon: (k, g) => {
    pole(k, g, 1.7);
    k.ball(g, 0.42, k.paint('#ffe88a', true), 0, 1.95, 0);
    k.drum(g, 0.2, 0.26, 0.16, DARK, 0, 1.62, 0, 14);
  },
  flagpole: (k, g) => {
    k.drum(g, 0.3, 0.42, 0.3, DARK, 0, 0.15, 0, 18);
    k.drum(g, 0.14, 0.14, 0.34, k.paint('#ffe88a', true), 0, 0.2, 0, 14);
  },
  flagpoleon: (k, g) => {
    k.drum(g, 0.3, 0.42, 0.3, DARK, 0, 0.15, 0, 18);
    k.drum(g, 0.05, 0.05, 2.4, WHITE, 0, 1.3, 0, 10);
    for (const [i, c] of [RED, GOLD, BLUE].entries()) k.box(g, 1.2, 0.26, 0.05, c, 0.62, 2.34 - i * 0.26, 0, 0.01);
  },
  spinner: (k, g) => {
    k.drum(g, 0.1, 0.1, 0.3, DARK, 0, 1, 0, 12);
    for (let i = 0; i < 3; i += 1) {
      const a = (i / 3) * TAU;
      k.limb(g, GREY, [0, 1, 0], [Math.cos(a) * 0.6, 1, Math.sin(a) * 0.6], 0.04);
      k.ball(g, 0.22, i ? WHITE : RED, Math.cos(a) * 0.68, 1, Math.sin(a) * 0.68);
    }
  },
  rover: (k, g) => {
    k.box(g, 2.2, 0.42, 1.2, WHITE, 0, 1, 0, 0.1);
    k.box(g, 1.5, 0.08, 1.7, '#3565cf', -0.2, 1.34, 0, 0.02);
    k.drum(g, 0.06, 0.06, 1, GREY, 0.8, 1.7, 0, 10);
    k.box(g, 0.36, 0.3, 0.66, WHITE, 0.84, 2.24, 0, 0.08);
    for (const z of [-0.17, 0.17]) {
      k.ball(g, 0.13, INK, 1.02, 2.26, z);
      k.ball(g, 0.045, WHITE, 1.13, 2.3, z);
    }
    for (const [x, z] of [
      [-0.8, -0.8],
      [0, -0.8],
      [0.8, -0.8],
      [0, 0.8],
    ]) {
      const w = k.drum(g, 0.42, 0.42, 0.34, DARK, x, 0.42, z, 20);
      w.rotation.x = Math.PI / 2;
    }
    k.box(g, 0.24, 0.8, 0.24, GOLD, -0.8, 0.4, 0.62, 0.03);
    k.box(g, 0.24, 0.8, 0.24, GOLD, 0.8, 0.4, 0.62, 0.03);
  },
  probe: (k, g) => {
    k.box(g, 1.2, 0.9, 1, WHITE, 0, 1.2, 0, 0.16);
    k.box(g, 0.1, 0.4, 0.66, INK, 0.6, 1.3, 0, 0.04);
    for (const z of [-0.16, 0.16]) k.ball(g, 0.08, k.paint('#ff8a5c', true), 0.66, 1.32, z);
    for (const x of [-0.44, 0.44]) for (const z of [-0.36, 0.36]) k.limb(g, GREY, [x, 0.8, z], [x * 1.5, 0, z * 1.5], 0.06);
    k.box(g, 0.06, 0.5, 1.4, '#3565cf', -0.2, 1.4, 1.2, 0.02);
    k.box(g, 0.06, 0.5, 1.4, '#3565cf', -0.2, 1.4, -1.2, 0.02);
  },
  station: (k, g) => {
    k.box(g, 1.2, 0.7, 1, WHITE, 0, 0.6, 0, 0.1);
    k.box(g, 0.08, 0.36, 0.6, INK, 0.6, 0.66, 0, 0.03);
    k.ball(g, 0.08, k.paint('#7dff9a', true), 0.66, 0.66, 0.1);
    for (const z of [-0.7, 0.7]) {
      k.drum(g, 0.06, 0.08, 2.1, GREY, 0, 1.2, z, 12);
      k.box(g, 0.14, 0.14, 1.5, RED, 0, 1, 0, 0.03);
    }
  },
};
export const buildProp = (k, id) => {
  const g = new Group();
  MODEL[id](k, g);
  return g;
};
// Where each part goes on the machine it belongs to.
export const FITS = Object.freeze({
  rover: [
    [-0.8, -0.13, 0.8, 0],
    [0.8, -0.13, 0.8, 0],
  ],
  probe: [
    [-0.35, 1.5, -0.3, 0],
    [0.4, 1.5, 0.35, 0],
  ],
  station: [
    [0, 1.3, -0.7, 0],
    [0, 1.3, 0.7, 0],
  ],
});
export function skyMap([top, low]) {
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 256;
  const p = c.getContext('2d'),
    g = p.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, top);
  g.addColorStop(0.62, low);
  g.addColorStop(1, low);
  p.fillStyle = g;
  p.fillRect(0, 0, 4, 256);
  const map = new CanvasTexture(c);
  map.colorSpace = SRGBColorSpace;
  return map;
}
// The Moon has no picture of its own among the planets, so its craters are painted.
export function moonMap() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const p = c.getContext('2d');
  p.fillStyle = '#c9ccd6';
  p.fillRect(0, 0, 512, 256);
  const odd = (n) => {
    const x = Math.sin(n * 91.7 + 3.1) * 43758.5;
    return x - Math.floor(x);
  };
  for (let i = 0; i < 9; i += 1) {
    p.fillStyle = '#a7abba';
    p.globalAlpha = 0.55;
    p.beginPath();
    p.ellipse(odd(i) * 512, 70 + odd(i + 40) * 116, 26 + odd(i + 9) * 42, 18 + odd(i + 21) * 24, odd(i) * 3, 0, TAU);
    p.fill();
  }
  p.globalAlpha = 1;
  for (let i = 0; i < 90; i += 1) {
    const x = odd(i + 100) * 512,
      y = 14 + odd(i + 200) * 228,
      r = 2 + odd(i + 300) ** 3 * 15;
    p.fillStyle = '#9a9fb0';
    p.beginPath();
    p.arc(x, y, r, 0, TAU);
    p.fill();
    p.fillStyle = '#dfe2ea';
    p.beginPath();
    p.arc(x + r * 0.2, y + r * 0.22, r * 0.78, 0, TAU);
    p.fill();
    p.fillStyle = '#b6bac8';
    p.beginPath();
    p.arc(x + r * 0.08, y + r * 0.08, r * 0.66, 0, TAU);
    p.fill();
  }
  const map = new CanvasTexture(c);
  map.colorSpace = SRGBColorSpace;
  return map;
}
