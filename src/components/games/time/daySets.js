import { Box3, Group, Vector3 } from 'three';
import { buildAny } from '../critters/things.js';
import { TAU } from '../worldquest/questKit.js';

const box3 = new Box3(),
  v = new Vector3();
// Something from the other games, made as big as it should be here, and standing on its feet.
export function thing(k, id, size = 1, turn = 0) {
  const out = new Group(),
    one = buildAny(k, id);
  out.add(one);
  out.updateMatrixWorld(true);
  box3.setFromObject(out);
  box3.getSize(v);
  const s = size / Math.max(v.x, v.y, v.z);
  one.scale.multiplyScalar(s);
  one.position.set(
    (one.position.x - (box3.min.x + box3.max.x) / 2) * s,
    (one.position.y - box3.min.y) * s,
    (one.position.z - (box3.min.z + box3.max.z) / 2) * s,
  );
  out.rotation.y = turn;
  return out;
}
const put = (k, g, id, size, x, y, z, turn = 0) => {
  const one = thing(k, id, size, turn);
  one.position.set(x, y, z);
  g.add(one);
  return one;
};
// A room of a doll's house: open towards whoever is looking.
// The walls and the roof throw no shadow, so that it is light inside.
function room(k, whole, { floor, wall, stripe, roof, tiles }) {
  const g = (whole.userData.shell = new Group());
  k.box(g, 9.6, 0.24, 5.2, floor, 0, 0.0, -1.2, 0.05);
  k.box(g, 9.6, 4.7, 0.24, wall, 0, 2.35, -3.8, 0.04);
  k.box(g, 9.62, 0.95, 0.3, stripe, 0, 0.55, -3.76, 0.04);
  for (const s of [-1, 1]) k.box(g, 0.24, 4.7, 3, wall, s * 4.8, 2.35, -2.36, 0.04);
  k.box(g, 10.4, 0.34, 3.8, roof, 0, 4.86, -2.4, 0.08);
  if (tiles)
    for (let i = 0; i < 9; i += 1)
      for (let j = 0; j < 4; j += 1) if ((i + j) % 2) k.box(g, 1, 0.04, 1, tiles, -4 + i, 0.13, -3 + j, 0.02);
}
// A window. Its glass shows what the sky is doing, and is lit from inside at night.
const pane = (k, g, x, y, w = 1.9, h = 1.5) => {
  k.box(g, w + 0.24, h + 0.24, 0.14, '#ffffff', x, y, -3.66, 0.05);
  const glass = k.box(g, w, h, 0.08, '#9fdcff', x, y, -3.58, 0.02);
  glass.userData.blink = true;
  glass.userData.sky = true;
  k.box(g, 0.08, h, 0.1, '#ffffff', x, y, -3.54, 0.02);
  k.box(g, w, 0.08, 0.1, '#ffffff', x, y, -3.54, 0.02);
};
// A lamp that is lit when it gets dark.
export const lamp = (k, g, x, y, z, r = 0.2) => {
  const bulb = k.ball(g, r, '#ffe9a0', x, y, z);
  bulb.userData.blink = true;
  bulb.userData.lamp = true;
  return bulb;
};
const patch = (k, g, colour, w = 15, d = 8.4, z = -1.6, x = 0) => k.egg(g, colour, [x, 0, z], [w, 0.12, d]);
const ring = (n, run) => Array.from({ length: n }, (_, i) => run((i / n) * TAU, i));
const bunting = (k, g, y = 3.7) => {
  const paint = ['#ff5d5d', '#ffd23c', '#4a90f0', '#5ec26a', '#e5388a'];
  for (const s of [-1, 1]) k.limb(g, '#ffffff', [s * 4.3, 0, -3], [s * 4.3, y + 0.5, -3], 0.07);
  for (let i = 0; i < 13; i += 1) {
    const t = (i - 6) / 6,
      flag = k.cone(g, 0.24, 0.5, paint[i % 5], t * 4.1, y - 0.1 - (1 - t * t) * 0.5, -3, 3);
    flag.rotation.x = Math.PI;
    flag.scale.z = 0.25;
  }
};
export const table = (k, g, { x = 0, z = 0.1, w = 5.4, d = 1.5, y = 0.92, top = '#d79a5b', leg = '#a8703f' } = {}) => {
  k.box(g, w, 0.14, d, top, x, y, z, 0.05);
  for (const a of [-1, 1])
    for (const b of [-1, 1]) k.box(g, 0.14, y, 0.14, leg, x + a * (w / 2 - 0.2), y / 2, z + b * (d / 2 - 0.18), 0.03);
};
const tree = (k, g, x, z, s = 1, apples = false) => {
  k.limb(g, '#8a5a34', [x, 0, z], [x, 1.7 * s, z], 0.17 * s);
  for (const [a, b, c, r] of [
    [0, 2.5, 0, 0.95],
    [-0.62, 2.1, 0.1, 0.68],
    [0.64, 2.15, 0, 0.7],
    [0.05, 2.1, 0.45, 0.66],
  ])
    k.ball(g, r * s, '#4fae57', x + a * s, b * s, z + c * s);
  if (apples)
    ring(7, (a, i) =>
      k.ball(g, 0.11 * s, '#e5383b', x + Math.cos(a) * 0.85 * s, (2.2 + (i % 3) * 0.33) * s, z + 0.62 * s + Math.sin(a) * 0.2),
    );
};
const pine = (k, g, x, z, s = 1, colour = '#3b8f5c', snow = true) => {
  k.limb(g, '#8a5a34', [x, 0, z], [x, 0.6 * s, z], 0.13 * s);
  for (let i = 0; i < 3; i += 1) {
    k.cone(g, (0.95 - i * 0.24) * s, 1.05 * s, colour, x, (0.95 + i * 0.62) * s, z, 12);
    if (snow) k.cone(g, (0.6 - i * 0.16) * s, 0.5 * s, '#ffffff', x, (1.27 + i * 0.62) * s, z, 12);
  }
};

// ---- the places. The middle of each is at 0, and the road runs past in front of it. ------------------------------
export const SETS = {
  bedroom(k, g) {
    room(k, g, { floor: '#d79a5b', wall: '#8fb4f2', stripe: '#6f93dc', roof: '#e4504f' });
    pane(k, g, 1.9, 2.7);
    for (let i = 0; i < 7; i += 1) k.ball(g, 0.09, '#fff3b0', -4 + i * 0.72, 3.5 + (i % 2) * 0.5, -3.64);
    k.egg(g, '#ffd7e6', [1.7, 0.14, -0.4], [3.6, 0.06, 2.2]);
    // One big bed for two.
    k.box(g, 0.24, 1.7, 2.7, '#a8703f', -4.05, 0.95, -2, 0.09);
    k.box(g, 0.2, 0.9, 2.7, '#a8703f', -0.75, 0.55, -2, 0.08);
    k.box(g, 3.2, 0.34, 2.6, '#c98d52', -2.4, 0.36, -2, 0.06);
    k.box(g, 3.1, 0.26, 2.45, '#ffffff', -2.4, 0.62, -2, 0.1);
    for (const z of [-2.6, -1.45]) k.egg(g, '#fff3b0', [-3.5, 0.82, z], [0.85, 0.34, 0.95]);
    // The table beside it, and a shelf with toys.
    k.box(g, 0.95, 0.8, 0.8, '#e2ad70', 0.25, 0.5, -2.9, 0.06);
    k.box(g, 1.7, 0.12, 0.55, '#c98d52', 3.75, 2.1, -3.4, 0.03);
    k.box(g, 1.3, 1.1, 0.7, '#ffd23c', 3.8, 0.68, -3.1, 0.08);
    put(k, g, 'ball', 0.6, 3.5, 1.24, -3.1);
    put(k, g, 'robot', 0.8, 3.4, 2.16, -3.4, -1.2);
    put(k, g, 'dinosaur', 0.7, 4.1, 2.16, -3.4, -0.4);
  },
  kitchen(k, g) {
    room(k, g, { floor: '#fff6e4', wall: '#ffe3a6', stripe: '#ff9f6b', roof: '#2f9e8f', tiles: '#ffd0a6' });
    pane(k, g, 0, 3, 2.1, 1.2);
    k.box(g, 5.4, 1.2, 0.95, '#4db6ac', -0.9, 0.7, -3.2, 0.05);
    k.box(g, 5.5, 0.14, 1.05, '#ffffff', -0.9, 1.35, -3.2, 0.04);
    for (let i = 0; i < 4; i += 1) k.ball(g, 0.06, '#ffffff', -3.1 + i * 1.35, 1, -2.7);
    k.box(g, 1.3, 2.9, 1.15, '#eef4ff', 3.4, 1.55, -3.1, 0.12);
    k.box(g, 0.08, 0.8, 0.08, '#8fa4c8', 2.95, 2, -2.48, 0.03);
    k.box(g, 1.31, 0.04, 1.17, '#b7c6e2', 3.4, 1.35, -3.1, 0.01);
    // Pots on a shelf.
    k.box(g, 1.9, 0.1, 0.5, '#c98d52', -3.3, 2.7, -3.45, 0.03);
    for (const [x, c] of [
      [-3.9, '#ff5d5d'],
      [-3.3, '#ffd23c'],
      [-2.7, '#4a90f0'],
    ])
      k.drum(g, 0.2, 0.2, 0.42, c, x, 2.96, -3.45, 16);
    table(k, g);
  },
  bathroom(k, g) {
    room(k, g, { floor: '#e9f6ff', wall: '#aee3ee', stripe: '#ffffff', roof: '#4a90f0', tiles: '#bfe3f7' });
    pane(k, g, -2.9, 3, 1.5, 1.2);
    k.box(g, 1.1, 1.4, 0.1, '#ffffff', 3.3, 2.9, -3.6, 0.1);
    k.box(g, 0.9, 1.2, 0.12, '#d9f1ff', 3.3, 2.9, -3.57, 0.08);
    k.drum(g, 0.55, 0.32, 0.4, '#ffffff', 3.3, 1.35, -3.1, 24);
    k.drum(g, 0.16, 0.22, 1.1, '#ffffff', 3.3, 0.62, -3.1, 16);
    // The bath, full of foam.
    k.box(g, 5.6, 1.15, 2.1, '#ffffff', -0.6, 0.72, -1.5, 0.4);
    k.box(g, 5.1, 0.2, 1.7, '#7fd0f5', -0.6, 1.22, -1.5, 0.08);
    k.limb(g, '#c5cfdd', [-3.2, 1.2, -1.5], [-3.2, 2, -1.5], 0.09);
    k.limb(g, '#c5cfdd', [-3.2, 2, -1.5], [-2.75, 2, -1.5], 0.09);
    ring(12, (a, i) => k.ball(g, 0.2 + (i % 3) * 0.07, '#ffffff', -0.6 + Math.cos(a) * 2.35, 1.34, -1.5 + Math.sin(a) * 0.72));
  },
  busstop(k, g) {
    // The school, and the place where the bus stops.
    k.box(g, 7.4, 3.3, 1.8, '#f0a35e', 1.6, 1.65, -5.2, 0.06);
    k.box(g, 7.9, 0.34, 2.3, '#c94b3c', 1.6, 3.4, -5.2, 0.06);
    k.box(g, 2, 1.5, 1.9, '#f0a35e', 1.6, 4.1, -5.2, 0.06);
    k.cone(g, 1.7, 1.1, '#c94b3c', 1.6, 5.4, -5.2, 4).rotation.y = TAU / 8;
    k.drum(g, 0.5, 0.5, 0.1, '#ffffff', 1.6, 4.2, -4.22, 24).rotation.x = Math.PI / 2;
    for (const x of [-1.3, 0.1, 3.1, 4.5]) {
      const w = k.box(g, 0.9, 1, 0.08, '#ffe9a0', x, 1.9, -4.28, 0.03);
      w.userData.blink = w.userData.lamp = true;
    }
    k.box(g, 1, 1.7, 0.1, '#2f7df0', 1.6, 0.85, -4.27, 0.05);
    k.box(g, 14, 0.06, 2.6, '#6d7690', 1, 0.02, -1.9, 0.02);
    for (let i = 0; i < 7; i += 1) k.box(g, 0.9, 0.07, 0.14, '#ffffff', -4.4 + i * 1.9, 0.03, -1.9, 0.01);
    k.limb(g, '#ffffff', [-3.5, 0, -0.35], [-3.5, 2.8, -0.35], 0.07);
    k.drum(g, 0.45, 0.45, 0.1, '#ffd23c', -3.5, 2.9, -0.35, 24).rotation.x = Math.PI / 2;
    k.box(g, 0.5, 0.26, 0.12, '#ef3b3b', -3.5, 2.92, -0.33, 0.04);
  },
  picnic(k, g) {
    patch(k, g, '#a6dc7a');
    tree(k, g, -4, -3.4, 1.25);
    tree(k, g, 4.2, -3.8, 1.4);
    k.box(g, 5, 0.06, 0.1, '#ffffff', 0, 0.5, -4.6, 0.02);
    for (let i = 0; i < 9; i += 1) k.box(g, 0.2, 1, 0.1, '#ffffff', -2.4 + i * 0.6, 0.5, -4.6, 0.04);
    table(k, g, { top: '#e2ad70' });
    k.box(g, 5.2, 0.12, 0.5, '#c98d52', 0, 0.45, 1.25, 0.04);
  },
  park(k, g) {
    patch(k, g, '#a6dc7a');
    // A slide and a swing.
    for (const a of [-1, 1]) k.limb(g, '#ff5d5d', [-4.2, 0, -3.4 + a * 0.4], [-4.2, 2.6, -3.4 + a * 0.4], 0.08);
    for (let i = 0; i < 4; i += 1) k.limb(g, '#ffd23c', [-4.2, 0.5 + i * 0.6, -3.8], [-4.2, 0.5 + i * 0.6, -3], 0.05);
    k.box(g, 0.9, 0.1, 0.9, '#ffd23c', -3.75, 2.05, -3.4, 0.03);
    const slide = k.box(g, 3, 0.1, 0.9, '#4a90f0', -2.1, 1.1, -3.4, 0.03);
    slide.rotation.z = -0.68;
    for (const x of [1.4, 4.2]) for (const a of [-1, 1]) k.limb(g, '#5ec26a', [x, 0, -3.6 + a * 0.6], [x, 2.7, -3.6], 0.08);
    k.limb(g, '#5ec26a', [1.4, 2.7, -3.6], [4.2, 2.7, -3.6], 0.08);
    for (const x of [2.2, 3.4]) {
      for (const a of [-0.28, 0.28]) k.limb(g, '#ffffff', [x + a, 0.75, -3.6], [x + a, 2.7, -3.6], 0.025);
      k.box(g, 0.75, 0.09, 0.4, '#ff9326', x, 0.72, -3.6, 0.03);
    }
  },
  station(k, g) {
    k.box(g, 11, 0.4, 2.2, '#d9c7a8', -0.4, 0.1, -0.1, 0.05);
    k.box(g, 11, 0.42, 0.24, '#ffffff', -0.4, 0.1, -1.16, 0.03);
    k.box(g, 15, 0.1, 1.9, '#a39a8c', 0, 0.02, -2.4, 0.03);
    for (let i = 0; i < 15; i += 1) k.box(g, 0.28, 0.1, 1.7, '#8a5a34', -6.6 + i * 0.95, 0.08, -2.4, 0.02);
    for (const z of [-2.85, -1.95]) k.box(g, 15, 0.12, 0.12, '#7f8aa3', 0, 0.18, z, 0.02);
    k.box(g, 4.4, 2.4, 1.6, '#f6e2b8', -2.4, 1.2, -5, 0.05);
    k.box(g, 5, 0.28, 2.4, '#2f9e8f', -2.4, 2.5, -4.8, 0.05);
    for (const x of [-3.6, -1.2]) {
      const w = k.box(g, 0.8, 0.9, 0.08, '#ffe9a0', x, 1.4, -4.16, 0.03);
      w.userData.blink = w.userData.lamp = true;
    }
    k.limb(g, '#24305c', [3.9, 0, -0.6], [3.9, 2.8, -0.6], 0.07);
    k.drum(g, 0.5, 0.5, 0.14, '#ffffff', 3.9, 2.95, -0.6, 24).rotation.x = Math.PI / 2;
  },
  beach(k, g) {
    k.egg(g, '#45b7e8', [0, 0.02, -8], [46, 0.12, 12]);
    k.egg(g, '#dff6ff', [0, 0.04, -3.4], [19, 0.1, 1.7]);
    patch(k, g, '#f7dfa0', 17, 7.4, -0.6).position.y = 0.05;
    k.limb(g, '#ffffff', [3.7, 0, -1.9], [3.9, 2.9, -2], 0.06);
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * TAU,
        rib = k.egg(
          g,
          i % 2 ? '#ffffff' : '#ff5d5d',
          [3.9 + Math.cos(a) * 0.75, 2.85, -2 + Math.sin(a) * 0.75],
          [1.5, 0.2, 0.75],
        );
      rib.rotation.y = -a;
    }
    k.box(g, 1.9, 0.07, 1, '#4a90f0', 3.4, 0.14, -0.6, 0.02);
    put(k, g, 'starfish', 0.6, -4, 0.1, 0.9);
  },
  pier(k, g) {
    k.egg(g, '#45b7e8', [0, 0.02, -8], [46, 0.12, 12]);
    patch(k, g, '#f7dfa0', 17, 7.4, -0.6).position.y = 0.05;
    put(k, g, 'van', 4, -2.5, 0.1, -2.6, 0);
    k.box(g, 2.6, 0.14, 1, '#ff8fbb', -2.7, 2.9, -1.4, 0.04).rotation.x = 0.3;
    for (let i = 0; i < 5; i += 1) k.box(g, 0.28, 0.16, 1.01, '#ffffff', -3.7 + i * 0.54, 2.91, -1.4, 0.04).rotation.x = 0.3;
    // A very big cone on a stand.
    k.drum(g, 0.6, 0.75, 0.5, '#4a90f0', 2.2, 0.3, -1.2, 24);
    const cone = k.cone(g, 0.62, 1.5, '#e8a552', 2.2, 1.25, -1.2, 24);
    cone.rotation.x = Math.PI;
    k.hoop(g, 0.6, 0.07, '#c9853a', 2.2, 1.98, -1.2).rotation.x = Math.PI / 2;
  },
  snow(k, g) {
    patch(k, g, '#ffffff', 16, 8);
    pine(k, g, -4, -3.6, 1.3);
    pine(k, g, 4.2, -4, 1.6);
    pine(k, g, 2.4, -5, 1.1);
    k.ball(g, 0.95, '#ffffff', 0.6, 0.72, -1.7);
    for (const x of [-0.6, 1.8]) k.egg(g, '#ffffff', [x, 0.05, -1.4], [1.2, 0.4, 0.9]);
  },
  hill(k, g) {
    patch(k, g, '#ffffff', 16, 8);
    k.egg(g, '#ffffff', [-4.4, -0.2, -5.6], [13, 6.4, 5]);
    k.egg(g, '#eef7ff', [4.6, -0.2, -6.4], [12, 4.2, 5]);
    pine(k, g, 4.3, -3.4, 1.4);
    pine(k, g, -4.6, -2.9, 1);
    for (const [x, c] of [
      [-1.5, '#ff5d5d'],
      [3.2, '#4a90f0'],
    ]) {
      k.limb(g, '#ffffff', [x, 0, -3.2], [x, 1.5, -3.2], 0.05);
      k.box(g, 0.6, 0.4, 0.04, c, x + 0.32, 1.3, -3.2, 0.02);
    }
  },
  party(k, g) {
    patch(k, g, '#a6dc7a');
    bunting(k, g);
    tree(k, g, -4.6, -5, 1.3);
    tree(k, g, 4.7, -5.2, 1.5);
    table(k, g, { top: '#ffffff', leg: '#ff8fbb' });
    k.box(g, 5.5, 0.36, 1.56, '#ffd6e8', 0, 0.78, 0.1, 0.04);
  },
  farmyard(k, g) {
    patch(k, g, '#d9c088');
    k.box(g, 4, 2.7, 2.4, '#d8433b', -2.3, 1.35, -4.6, 0.06);
    for (const s of [-1, 1]) k.box(g, 2.6, 0.2, 2.8, '#8a4a34', -2.3 + s * 1.02, 3.3, -4.6, 0.05).rotation.z = -s * 0.62;
    k.box(g, 1.5, 1.8, 0.1, '#ffffff', -2.3, 0.9, -3.37, 0.03);
    k.box(g, 1.26, 1.62, 0.12, '#a8302a', -2.3, 0.86, -3.35, 0.03);
    // Where the hens live.
    k.box(g, 5, 0.5, 1.2, '#e8c26a', 1.9, 0.26, -2.2, 0.1);
    for (const [x, t] of [
      [0.3, -0.9],
      [1.9, -1.5],
      [3.5, -2.3],
    ])
      put(k, g, 'hen', 1.15, x, 0.5, -2.4, t);
  },
  orchard(k, g) {
    patch(k, g, '#a6dc7a');
    tree(k, g, -3.3, -3, 1.5, true);
    tree(k, g, 0.4, -3.5, 1.6, true);
    tree(k, g, 4, -3, 1.45, true);
  },
  field(k, g) {
    patch(k, g, '#e9cf74', 17, 9);
    for (let i = 0; i < 6; i += 1) k.egg(g, '#d3b255', [0, 0.04, -5.6 + i * 1.15], [15 - Math.abs(i - 2.5) * 1.6, 0.14, 0.3]);
    put(k, g, 'windmill', 4.6, 4.8, 0, -6.4, -1.2);
  },
  meadow(k, g) {
    patch(k, g, '#a6dc7a');
    for (let i = 0; i < 13; i += 1) k.box(g, 0.18, 1, 0.14, '#ffffff', -5.1 + i * 0.85, 0.5, -3.9, 0.03);
    for (const y of [0.4, 0.78]) k.box(g, 10.6, 0.13, 0.07, '#ffffff', 0, y, -3.88, 0.02);
    tree(k, g, 4.7, -5.4, 1.4);
    for (let i = 0; i < 12; i += 1)
      k.ball(g, 0.09, ['#ffffff', '#ffd23c', '#ff8fbb'][i % 3], -5 + i * 0.93, 0.12, 0.7 + (i % 3) * 0.35);
  },
  lake(k, g) {
    k.egg(g, '#45b7e8', [1, 0.02, -4.4], [26, 0.12, 8.6]);
    k.egg(g, '#8fdcf7', [1, 0.05, -4.6], [21, 0.1, 6.4]);
    k.box(g, 1.3, 0.16, 2.8, '#c98d52', -2.6, 0.3, -1, 0.04);
    for (const z of [-2.2, 0]) for (const x of [-3.15, -2.05]) k.limb(g, '#8a5a34', [x, -0.1, z], [x, 0.6, z], 0.09);
    pine(k, g, -5.2, -7.6, 1.6, '#3b8f5c', false);
    pine(k, g, 5.6, -8.6, 1.8, '#3b8f5c', false);
    for (const [x, z] of [
      [4.2, -1.5],
      [4.9, -2],
      [5.3, -1.3],
    ]) {
      k.limb(g, '#6f9f45', [x, 0, z], [x, 1.1, z], 0.04);
      k.limb(g, '#7a4c2c', [x, 0.95, z], [x, 1.3, z], 0.08);
    }
  },
  camp(k, g) {
    patch(k, g, '#8fcf6b');
    pine(k, g, -4.5, -3.8, 1.6, '#3b8f5c', false);
    pine(k, g, -2.8, -5, 1.3, '#4a9e66', false);
    pine(k, g, 4.6, -4, 1.7, '#3b8f5c', false);
    put(k, g, 'logpile', 1.5, 4, 0, -0.9, 0.4);
  },
  campfire(k, g) {
    patch(k, g, '#7fbf62');
    pine(k, g, -4.6, -4, 1.5, '#3b8f5c', false);
    pine(k, g, 4.7, -4.2, 1.8, '#3b8f5c', false);
    put(k, g, 'tent', 3, 3, 0, -3.6, -0.4);
    ring(10, (a) => k.rock(g, 0.24, '#8f97a8', Math.cos(a) * 1.05, 0.1, -0.9 + Math.sin(a) * 0.8));
    for (const x of [-2.6, 2.6]) k.drum(g, 0.26, 0.26, 1.7, '#8a5a34', x, 0.28, -0.9, 14).rotation.x = Math.PI / 2;
  },
  starhill(k, g) {
    k.egg(g, '#5f9f66', [0, -0.1, -4.4], [17, 2.2, 6]);
    patch(k, g, '#6fae6a');
    pine(k, g, -5, -3.6, 1.5, '#2f7a50', false);
    pine(k, g, 5.1, -3.8, 1.6, '#2f7a50', false);
    // Something to look through.
    for (const [x, z] of [
      [-0.5, 0.3],
      [0.5, 0.3],
      [0, -0.6],
    ])
      k.limb(g, '#8a5a34', [2.6 + x, 0, -1 + z], [2.6, 1.3, -1], 0.06);
    k.limb(g, '#4a90f0', [2.2, 1.1, -1], [3.3, 2.1, -1.3], 0.22);
    k.limb(g, '#ffd23c', [3.2, 2, -1.27], [3.4, 2.19, -1.33], 0.27);
  },
};
export const buildSet = (k, id) => {
  const g = new Group();
  SETS[id](k, g);
  return g;
};
