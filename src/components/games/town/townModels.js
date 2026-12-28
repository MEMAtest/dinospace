import { CanvasTexture, Group, SRGBColorSpace } from 'three';
import { starShape } from '../../little/games/train/trainModels.js';
import { buildKid } from '../worldquest/crewModels.js';
import { buildThing } from '../worldquest/questModels.js';
import { INK } from '../worldquest/questKit.js';

// Every building is the same size, so any floor fits on any other. Fronts look towards +z.
export const WIDE = 4.7,
  DEEP = 3.4,
  HIGH = 1.25,
  BASE = 1.9,
  SPACE = 0.84,
  PAD = -6.5, // where the lorry puts things down
  LIFT = WIDE / 2 + 1.05,
  GLASS = '#8fdcff',
  LIT = '#ffe27a';
export const windowX = (i) => (i - 2) * SPACE + 0.12;
const WHITE = '#ffffff',
  WOOD = '#c98a4b',
  GOLD = '#ffcf2e';
export const COLOURS = Object.freeze({
  bakery: ['#ffc58a', '#ffb06b', '#d9582b'],
  toys: ['#ffe066', '#ffd23c', '#ef476f'],
  school: ['#ff9f93', '#f7837a', '#3565cf'],
  hotel: ['#9ad1ff', '#7cc0fb', '#1f5fc4'],
  music: ['#cdb6ff', '#b99cfb', '#6d42d8'],
  clinic: ['#ffffff', '#e3f5f1', '#12a594'],
  library: ['#bfe8a4', '#a6db86', '#2c8a56'],
  flats: ['#ffb9cc', '#ff9fb9', '#cf3d74'],
});
export const FOLK_MODEL = Object.freeze({
  fox: ['redfox', 1.25],
  dog: ['shiba', 1.2],
  hedgehog: ['hedgehog', 1.2],
  penguin: ['emperor', 1.05],
  monkey: ['monkey', 1.05],
  cub: ['cub', 0.95],
  squirrel: ['squirrel', 1.2],
  parrot: ['macaw', 1.1],
  sheep: ['sheep', 0.95],
  elephant: ['calf', 0.62],
  jaguar: ['jagcub', 0.9],
  frog: ['treefrog', 1.5],
});

// One floor: walls, five windows and a ledge. Its feet are at y = 0.
export function buildFloor(k, g, kind, i = 0, bright = false) {
  const [wall, other, trim] = COLOURS[kind],
    body = i % 2 ? other : wall;
  k.box(g, WIDE, HIGH - 0.1, DEEP, body, 0, HIGH / 2, 0, 0.05);
  k.box(g, WIDE + 0.22, 0.14, DEEP + 0.22, trim, 0, 0.07, 0, 0.03);
  for (let w = 0; w < 5; w += 1) {
    const x = windowX(w),
      z = DEEP / 2;
    k.box(g, 0.66, 0.86, 0.1, WHITE, x, 0.7, z + 0.01, 0.03);
    k.pane(g, 0.5, 0.7, 0.05, bright ? k.paint((w * 3 + i * 5) % 7 < 4 ? '#ffedb0' : '#b5e8ff', true) : GLASS, x, 0.7, z + 0.05);
    k.box(g, 0.74, 0.08, 0.2, WHITE, x, 0.25, z + 0.07, 0.02);
  }
  for (const s of [-1, 1])
    for (const z of [-0.8, 0.8]) {
      k.box(g, 0.1, 0.8, 0.72, WHITE, (s * WIDE) / 2, 0.7, z, 0.03);
      k.pane(g, 0.05, 0.64, 0.56, bright ? k.paint('#ffedb0', true) : GLASS, s * (WIDE / 2 + 0.05), 0.7, z);
    }
  return g;
}
const SIGN = {
  bakery: (k, g) => {
    const one = buildThing(k, 'cupcake');
    one.scale.setScalar(0.72);
    g.add(one);
  },
  toys: (k, g) => {
    const one = buildThing(k, 'teddy');
    one.scale.setScalar(0.62);
    g.add(one);
  },
  library: (k, g) => {
    for (const [i, c] of ['#ef476f', '#ffd23c', '#3b82f6'].entries())
      k.box(g, 0.24, 0.8 - i * 0.08, 0.5, c, i * 0.28 - 0.28, 0.4 - i * 0.04, 0, 0.04);
  },
  school: (k, g) => {
    const b = k.turned(
      g,
      'schoolbell',
      GOLD,
      [
        [0, 0.62],
        [0.2, 0.58],
        [0.3, 0.2],
        [0.46, 0],
        [0, 0],
      ],
      20,
    );
    b.position.y = 0.16;
    k.ball(g, 0.11, '#b7791f', 0, 0.12, 0);
  },
  hotel: (k, g) => {
    const s = k.put(g, k.shape('hotelstar', starShape), GOLD, 0, 0.42, 0);
    s.geometry.computeBoundingSphere();
    s.scale.setScalar(0.46 / s.geometry.boundingSphere.radius);
  },
  music: (k, g) => {
    k.egg(g, INK, [-0.2, 0.14, 0], [0.36, 0.28, 0.2]);
    k.egg(g, INK, [0.34, 0.24, 0], [0.36, 0.28, 0.2]);
    k.box(g, 0.08, 0.72, 0.1, INK, -0.06, 0.48, 0, 0.02);
    k.box(g, 0.08, 0.72, 0.1, INK, 0.48, 0.58, 0, 0.02);
    k.box(g, 0.62, 0.16, 0.1, INK, 0.21, 0.88, 0, 0.02).rotation.z = 0.18;
  },
  clinic: (k, g) => {
    k.box(g, 0.8, 0.27, 0.2, '#ef3b45', 0, 0.42, 0, 0.05);
    k.box(g, 0.27, 0.8, 0.2, '#ef3b45', 0, 0.42, 0, 0.05);
  },
  flats: (k, g) => {
    for (const s of [-1, 1]) k.ball(g, 0.27, '#ff4d7d', s * 0.2, 0.52, 0);
    const tip = k.box(g, 0.42, 0.42, 0.4, '#ff4d7d', 0, 0.36, 0, 0.08);
    tip.rotation.z = Math.PI / 4;
  },
};
// The bottom of a building: a door, a shop window, a striped awning and its sign.
export function buildBase(k, g, kind) {
  const [wall, , trim] = COLOURS[kind],
    z = DEEP / 2 + 0.15;
  k.box(g, WIDE + 0.7, 0.16, DEEP + 1.5, '#e9e2d2', 0, 0.08, 0.3, 0.04);
  k.box(g, WIDE + 0.3, BASE - 0.1, DEEP + 0.3, wall, 0, BASE / 2, 0, 0.06);
  k.box(g, 1, 1.42, 0.12, WHITE, -1.45, 0.86, z, 0.04);
  k.box(g, 0.78, 1.28, 0.12, trim, -1.45, 0.8, z + 0.04, 0.04);
  k.ball(g, 0.07, GOLD, -1.2, 0.8, z + 0.13);
  k.box(g, 2.3, 1.05, 0.12, WHITE, 0.72, 0.86, z, 0.04);
  k.pane(g, 2.08, 0.84, 0.06, k.paint('#c9efff', true), 0.72, 0.86, z + 0.06);
  for (let i = 0; i < 8; i += 1) {
    const a = k.box(
      g,
      (WIDE + 0.2) / 8,
      0.1,
      0.9,
      i % 2 ? WHITE : trim,
      -WIDE / 2 + ((i + 0.35) * (WIDE + 0.2)) / 8,
      1.56,
      z + 0.36,
      0.03,
    );
    a.rotation.x = 0.42;
  }
  const sign = new Group();
  SIGN[kind](k, sign);
  sign.position.set(0.72, 0.42, z + 0.42);
  g.add(sign);
  for (const x of [-2.3, 2.3]) {
    k.ball(g, 0.3, '#4fb04a', x, 0.36, z + 0.3);
    k.ball(g, 0.1, '#ff6fa3', x + 0.12, 0.58, z + 0.48);
  }
  return g;
}
const tree = (k, g, x, z, s, top = '#4fb04a') => {
  k.drum(g, 0.07 * s, 0.09 * s, 0.6 * s, '#8a5a34', x, 0.3 * s, z, 8);
  k.ball(g, 0.42 * s, top, x, 0.85 * s, z);
};
const ROOF = {
  point: (k, g, trim) => {
    const top = k.cone(g, 3.2, 2.1, trim, 0, 1.15, 0, 4);
    top.rotation.y = Math.PI / 4;
    top.scale.z = (DEEP / WIDE) * 1.06;
    k.box(g, 0.5, 1.2, 0.5, WHITE, 1.3, 1.1, -0.3, 0.05);
    k.drum(g, 0.04, 0.04, 1, WHITE, 0, 2.5, 0, 8);
    k.box(g, 0.62, 0.36, 0.05, GOLD, 0.34, 2.8, 0, 0.02);
  },
  dome: (k, g, trim) => {
    k.drum(g, 1.75, 1.85, 0.5, WHITE, 0, 0.35, 0, 26);
    const d = k.ball(g, 1.66, trim, 0, 0.6, 0);
    d.scale.y = 0.95;
    k.ball(g, 0.2, GOLD, 0, 2.3, 0);
    k.drum(g, 0.05, 0.08, 0.5, GOLD, 0, 2.55, 0, 8);
  },
  garden: (k, g, trim) => {
    k.box(g, WIDE, 0.3, DEEP, '#7cc455', 0, 0.2, 0, 0.06);
    for (const s of [-1, 1]) {
      k.box(g, WIDE + 0.1, 0.5, 0.14, WHITE, 0, 0.32, (s * DEEP) / 2, 0.03);
      k.box(g, 0.14, 0.5, DEEP, WHITE, (s * WIDE) / 2, 0.32, 0, 0.03);
    }
    tree(k, g, -1.5, -0.4, 1.7);
    tree(k, g, -0.4, -0.9, 1.3, '#ff9fc4');
    k.drum(g, 0.05, 0.05, 1.5, WHITE, 1.1, 0.95, 0.1, 8);
    k.cone(g, 1.05, 0.5, trim, 1.1, 1.85, 0.1, 10);
    for (const [i, c] of ['#ff6fa3', '#ffd23c', '#ff8a3c', '#b18cff'].entries()) k.ball(g, 0.15, c, i * 0.5 - 1.6, 0.48, 1.1);
  },
  rocket: (k, g, trim) => {
    k.box(g, WIDE, 0.3, DEEP, '#8a94ad', 0, 0.2, 0, 0.06);
    k.pill(g, 0.62, 1.4, WHITE, 0, 1.8, 0);
    k.cone(g, 0.6, 0.9, trim, 0, 3.02, 0);
    k.ball(g, 0.27, '#4fc3ee', 0, 2.1, 0.48);
    for (let i = 0; i < 3; i += 1) {
      const a = (i / 3) * Math.PI * 2 + Math.PI / 2,
        f = k.box(g, 0.7, 0.8, 0.12, trim, Math.cos(a) * 0.72, 0.85, Math.sin(a) * 0.72, 0.04);
      f.rotation.y = -a;
    }
    k.drum(g, 0.34, 0.5, 0.4, '#39425f', 0, 0.55, 0, 16);
  },
  star: (k, g, trim) => {
    k.box(g, 3.6, 0.6, 2.7, trim, 0, 0.35, 0, 0.08);
    k.box(g, 2.4, 0.6, 1.9, WHITE, 0, 0.9, 0, 0.08);
    k.drum(g, 0.08, 0.1, 0.8, WHITE, 0, 1.5, 0, 10);
    const s = k.put(g, k.shape('roofstar', starShape), k.paint('#ffdf3d', true), 0, 2.5, 0);
    s.geometry.computeBoundingSphere();
    s.scale.setScalar(0.95 / s.geometry.boundingSphere.radius);
  },
  castle: (k, g, trim) => {
    k.box(g, WIDE + 0.2, 0.5, DEEP + 0.2, WHITE, 0, 0.3, 0, 0.05);
    for (let i = 0; i < 6; i += 1)
      for (const s of [-1, 1]) k.box(g, 0.46, 0.5, 0.4, WHITE, i * 0.86 - 2.15, 0.74, (s * DEEP) / 2, 0.04);
    for (const x of [-1.5, 1.5]) {
      k.drum(g, 0.6, 0.64, 1.7, WHITE, x, 1.3, -0.2, 18);
      k.cone(g, 0.82, 1.2, trim, x, 2.7, -0.2);
      k.pane(g, 0.24, 0.5, 0.06, INK, x, 1.5, 0.42);
    }
  },
};
export function buildRoof(k, g, id, kind) {
  k.box(g, WIDE + 0.3, 0.16, DEEP + 0.3, WHITE, 0, 0.08, 0, 0.03);
  ROOF[id](k, g, COLOURS[kind][2]);
  return g;
}
// A finished building, all in one piece, with somebody home behind every window.
export function buildWhole(k, { k: kind, n, r }) {
  const g = buildBase(k, new Group(), kind);
  for (let i = 0; i < n; i += 1) {
    const f = buildFloor(k, new Group(), kind, i, true);
    f.position.y = BASE + i * HIGH;
    g.add(f);
  }
  if (r) {
    const roof = buildRoof(k, new Group(), r, kind);
    roof.position.y = BASE + n * HIGH;
    g.add(roof);
  }
  return g;
}

// What he chooses from: a small shop with its sign up on the roof, big enough to see.
export function buildShop(k, kind) {
  const g = buildWhole(k, { k: kind, n: 1, r: null }),
    sign = new Group();
  SIGN[kind](k, sign);
  sign.scale.setScalar(3);
  sign.position.set(0, BASE + HIGH, 0);
  g.add(sign);
  return g;
}

// The tower crane. The mast grows in pieces; the arm turns on top of it with the driver inside.
export const PIECE = 1.6;
export function buildPiece(k, g) {
  const s = 0.44,
    y = '#ffb81c';
  for (const x of [-s, s]) for (const z of [-s, s]) k.box(g, 0.13, PIECE, 0.13, y, x, PIECE / 2, z, 0.02);
  for (const [a, b] of [
    [
      [-s, 0, s],
      [s, PIECE, s],
    ],
    [
      [s, 0, -s],
      [-s, PIECE, -s],
    ],
    [
      [s, 0, s],
      [s, PIECE, -s],
    ],
    [
      [-s, 0, -s],
      [-s, PIECE, s],
    ],
  ])
    k.limb(g, y, a, b, 0.045);
  for (const z of [-s, s]) k.box(g, 0.9, 0.1, 0.1, y, 0, 0.05, z, 0.02);
  for (const x of [-s, s]) k.box(g, 0.1, 0.1, 0.9, y, x, 0.05, 0, 0.02);
  return g;
}
export const ARM = 9.6;
export function buildArm(k, g, driver) {
  const y = '#ffb81c',
    red = '#ef3b45';
  k.drum(g, 0.6, 0.6, 0.24, '#39425f', 0, 0.1, 0, 20);
  for (const z of [-0.3, 0.3]) k.box(g, ARM + 3.4, 0.12, 0.12, y, ARM / 2 - 1.7, 1.5, z, 0.02);
  k.box(g, ARM - 0.5, 0.11, 0.11, y, ARM / 2, 2.1, 0, 0.02);
  for (let i = 0; i < 9; i += 1)
    for (const z of [-0.3, 0.3]) {
      k.limb(g, y, [i + 0.3, 1.5, z], [i + 0.8, 2.1, 0], 0.035);
      k.limb(g, y, [i + 0.8, 2.1, 0], [i + 1.3, 1.5, z], 0.035);
    }
  k.box(g, 0.34, 2.9, 0.34, y, 0, 2.2, 0, 0.05);
  k.limb(g, '#39425f', [0, 3.6, 0], [ARM * 0.72, 2.1, 0], 0.03);
  k.limb(g, '#39425f', [0, 3.6, 0], [-3, 1.5, 0], 0.03);
  k.ball(g, 0.16, k.paint('#ff5a4d', true), 0, 3.74, 0);
  k.box(g, 1.2, 1.1, 1, '#8a94ad', -2.8, 1.1, 0, 0.08);
  k.box(g, 1.3, 0.2, 1.1, red, -2.8, 1.7, 0, 0.05);
  k.ball(g, 0.15, red, ARM, 1.5, 0);
  // The cab hangs beside the mast, with a big open window.
  k.box(g, 1.5, 0.16, 1.3, red, 0.86, 0.22, 0.98, 0.05);
  k.box(g, 1.5, 0.5, 1.3, y, 0.86, 0.5, 0.98, 0.08);
  k.box(g, 1.6, 0.16, 1.4, red, 0.86, 2, 0.98, 0.06);
  for (const x of [0.18, 1.54]) for (const z of [0.4, 1.56]) k.box(g, 0.09, 1.3, 0.09, y, x, 1.32, z, 0.02);
  const kid = buildKid(k, driver, true);
  kid.scale.setScalar(0.94);
  kid.position.set(0.86, 0.72, 0.98);
  kid.rotation.y = -1.2;
  const h = k.ball(kid, 0.42, GOLD, -0.05, 1.2, 0);
  h.scale.set(1, 0.62, 1);
  k.drum(kid, 0.5, 0.52, 0.06, GOLD, -0.02, 1.15, 0, 22);
  g.add(kid);
  return g;
}
export function buildTrolley(k, g) {
  k.box(g, 0.7, 0.2, 0.8, '#39425f', 0, 1.36, 0, 0.05);
  return g;
}
// The hook, with a bar and four short ropes to hold a floor by.
export function buildHook(k, g) {
  k.box(g, 0.5, 0.42, 0.4, '#ef3b45', 0, 1.3, 0, 0.08);
  k.hoop(g, 0.2, 0.06, '#39425f', 0, 1, 0);
  k.box(g, 3.6, 0.14, 0.16, '#39425f', 0, 0.8, 0, 0.03);
  for (const x of [-1.7, 1.7]) for (const z of [-1, 1]) k.limb(g, '#39425f', [x, 0.8, 0], [x, 0, z], 0.03);
  return g;
}
export function buildPad(k, g) {
  for (let i = 0; i < 5; i += 1) k.box(g, 5.1, 0.12, 0.62, i % 2 ? WOOD : '#d99f60', 0, 0.3, i * 0.78 - 1.56, 0.03);
  for (const x of [-2, 0, 2]) k.box(g, 0.34, 0.22, 3.8, '#a86f37', x, 0.12, 0, 0.03);
  for (const [x, z] of [
    [-2.9, 2.2],
    [2.9, 2.2],
  ]) {
    k.cone(g, 0.28, 0.8, '#ff7a2e', x, 0.45, z);
    k.drum(g, 0.2, 0.24, 0.16, WHITE, x, 0.42, z, 14);
    k.box(g, 0.66, 0.08, 0.66, '#ff7a2e', x, 0.04, z, 0.02);
  }
  return g;
}
export function buildLift(k, g) {
  const c = '#39425f';
  k.box(g, 1.5, 0.14, 1.5, c, 0, 0.07, 0, 0.03);
  k.box(g, 1.5, 0.14, 1.5, '#ef3b45', 0, 1.24, 0, 0.03);
  for (const x of [-0.68, 0.68]) for (const z of [-0.68, 0.68]) k.box(g, 0.08, 1.2, 0.08, c, x, 0.65, z, 0.02);
  return g;
}

export const CAR = ['#ef476f', '#ffd23c', '#3b82f6', '#22c55e', '#a855f7', '#ff8a3c'];
export function buildCar(k, g, colour) {
  k.box(g, 1.9, 0.5, 1, colour, 0, 0.5, 0, 0.16);
  k.box(g, 1.1, 0.5, 0.88, colour, -0.1, 0.9, 0, 0.16);
  k.box(g, 0.94, 0.32, 0.92, '#d7f3ff', -0.1, 0.94, 0, 0.06);
  for (const x of [-0.58, 0.58])
    for (const z of [-0.46, 0.46]) k.drum(g, 0.24, 0.24, 0.16, '#2f3654', x, 0.26, z, 14).rotation.x = Math.PI / 2;
  for (const z of [-0.3, 0.3]) k.ball(g, 0.1, '#fff7b8', 0.94, 0.54, z);
  return g;
}

export const LOOK = Object.freeze({
  meadow: {
    ground: '#86cb58',
    ring: '#a8db78',
    road: '#8f98ad',
    sky: ['#5cb8f2', '#d8f1f4'],
    hill: ['#79bd52', '#8acb62'],
    trees: ['oak', 'pine', 'oak'],
    middle: '#57bdf0',
  },
  beach: {
    ground: '#f3dba2',
    ring: '#f9e8bd',
    road: '#a9a08e',
    sky: ['#38b6e8', '#e3f8f6'],
    hill: ['#6fc7a0', '#8bd6b0'],
    trees: ['palm', 'palm', 'fern'],
    middle: '#35c4dc',
  },
  snow: {
    ground: '#eaf4fc',
    ring: '#ffffff',
    road: '#8d9bb5',
    sky: ['#7db4e6', '#eaf4ff'],
    hill: ['#d3e5f5', '#e6f1fb'],
    trees: ['pine', 'pine', 'pine'],
    middle: '#a9dcf7',
  },
  blossom: {
    ground: '#a8d987',
    ring: '#c5e8a8',
    road: '#9a93ad',
    sky: ['#8fb6f5', '#ffe9f2'],
    hill: ['#9fd08a', '#f4b9d0'],
    trees: ['sakura', 'sakura', 'oak'],
    middle: '#6cc7ee',
  },
});
export function plateMap(n) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const p = c.getContext('2d');
  p.fillStyle = WHITE;
  p.beginPath();
  p.arc(64, 64, 62, 0, Math.PI * 2);
  p.fill();
  p.strokeStyle = GOLD;
  p.lineWidth = 12;
  p.beginPath();
  p.arc(64, 64, 56, 0, Math.PI * 2);
  p.stroke();
  p.fillStyle = INK;
  p.font = `900 ${n > 9 ? 66 : 84}px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif`;
  p.textAlign = 'center';
  p.textBaseline = 'middle';
  p.fillText(n, 64, 69);
  const map = new CanvasTexture(c);
  map.colorSpace = SRGBColorSpace;
  return map;
}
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
