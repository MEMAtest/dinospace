import { TAU, eyes, smile, turned } from './goodsTools.js';

// What the ice cream shop sells. Each stands on y = 0 and faces the child, like all goods.
const WAFER = '#e2a75c',
  CHERRY = '#e8323c';
const cherry = (k, g, x, y, z) => {
  k.ball(g, 0.085, CHERRY, x, y, z);
  const stalk = k.drum(g, 0.012, 0.012, 0.15, '#5a9a3c', x + 0.03, y + 0.12, z, 6);
  stalk.rotation.z = -0.35;
};
const scoop = (k, g, r, colour, x, y, z) => {
  k.ball(g, r, colour, x, y, z);
  for (let i = 0; i < 9; i += 1) {
    const a = (i / 9) * TAU + r;
    k.ball(g, r * 0.3, colour, x + Math.cos(a) * r * 0.82, y - r * 0.48, z + Math.sin(a) * r * 0.82);
  }
};

export const COLD = {
  cone(k, g) {
    k.drum(g, 0.2, 0.26, 0.12, '#ffffff', 0, 0.06, 0, 24);
    k.cone(g, 0.24, 0.56, WAFER, 0, 0.31, 0, 22).rotation.x = Math.PI;
    for (const [y, r] of [
      [0.26, 0.105],
      [0.4, 0.165],
      [0.53, 0.222],
    ])
      k.hoop(g, r, 0.016, '#c4853d', 0, y, 0).rotation.x = Math.PI / 2;
    scoop(k, g, 0.26, '#ff8fbf', 0, 0.7, 0);
    scoop(k, g, 0.2, '#8fe3cf', 0, 0.98, 0);
    cherry(k, g, 0, 1.18, 0.02);
    const flake = k.box(g, 0.08, 0.34, 0.08, '#7a4526', 0.23, 1.0, 0.02, 0.02);
    flake.rotation.z = -0.5;
  },
  lolly(k, g) {
    k.box(g, 0.1, 0.36, 0.06, '#e9c48a', 0, 0.18, 0, 0.03);
    ['#ffd23c', '#ff9a2e', '#ff4f6d'].forEach((colour, i) =>
      k.box(
        g,
        0.5 - i * 0.012,
        i === 2 ? 0.34 : 0.24,
        0.24,
        colour,
        0,
        0.42 + i * 0.22 + (i === 2 ? 0.05 : 0),
        0,
        i === 2 ? 0.11 : 0.05,
      ),
    );
    for (const x of [-0.12, 0.12]) k.pill(g, 0.026, 0.44, '#fff3e0', x, 0.66, 0.112);
  },
  sundae(k, g) {
    k.put(
      g,
      turned(
        k,
        'sundae',
        [
          [0.24, 0],
          [0.22, 0.05],
          [0.06, 0.09],
          [0.05, 0.2],
          [0.2, 0.28],
          [0.36, 0.52],
          [0.38, 0.56],
        ],
        28,
      ),
      '#a9e4ff',
      0,
      0,
      0,
    );
    scoop(k, g, 0.21, '#ff9fc6', -0.16, 0.64, 0.05);
    scoop(k, g, 0.21, '#fff1cf', 0.17, 0.64, 0.05);
    scoop(k, g, 0.22, '#8a5230', 0, 0.82, 0);
    cherry(k, g, 0, 1.03, 0.04);
    for (const s of [-1, 1]) {
      const wafer = k.box(g, 0.13, 0.42, 0.035, WAFER, s * 0.27, 0.92, -0.08, 0.01);
      wafer.rotation.z = -s * 0.42;
    }
  },
  shake(k, g) {
    k.drum(g, 0.27, 0.2, 0.62, '#ff9fc6', 0, 0.33, 0, 28);
    k.drum(g, 0.24, 0.24, 0.05, '#ffffff', 0, 0.03, 0, 28);
    k.hoop(g, 0.27, 0.022, '#ffffff', 0, 0.64, 0).rotation.x = Math.PI / 2;
    for (const s of [-1, 1]) k.pill(g, 0.022, 0.36, '#ffd6e6', s * 0.13, 0.36, 0.215).rotation.x = 0.1;
    k.ball(g, 0.24, '#fffaf2', 0, 0.68, 0).scale.y = 0.7;
    k.ball(g, 0.16, '#fffaf2', 0, 0.82, 0).scale.y = 0.8;
    cherry(k, g, -0.02, 0.98, 0.03);
    for (let i = 0; i < 6; i += 1) {
      const piece = k.drum(g, 0.036, 0.036, 0.1, i % 2 ? '#ffffff' : '#2f9bff', 0.13 + i * 0.024, 0.66 + i * 0.09, -0.06, 12);
      piece.rotation.z = -0.26;
    }
  },
  waffle(k, g) {
    const one = k.drum(g, 0.44, 0.44, 0.14, '#d9953f', 0, 0.48, 0, 34);
    one.rotation.x = Math.PI / 2;
    k.hoop(g, 0.42, 0.065, '#eab165', 0, 0.48, 0.03);
    for (const at of [-0.24, -0.08, 0.08, 0.24]) {
      const long = Math.sqrt(0.42 ** 2 - at ** 2) * 2;
      k.box(g, 0.055, long, 0.1, '#eab165', at, 0.48, 0.065, 0.02);
      k.box(g, long, 0.055, 0.1, '#eab165', 0, 0.48 + at, 0.066, 0.02);
    }
    k.ball(g, 0.17, '#fffaf2', 0.02, 0.58, 0.15).scale.set(1.2, 0.95, 0.6);
    k.ball(g, 0.1, '#f0344a', -0.07, 0.63, 0.25);
    k.ball(g, 0.075, '#4a63d8', 0.1, 0.59, 0.26);
    k.ball(g, 0.075, '#4a63d8', 0.03, 0.5, 0.27);
  },
  jelly(k, g) {
    k.drum(g, 0.5, 0.42, 0.06, '#ffffff', 0, 0.03, 0, 34);
    k.put(
      g,
      turned(
        k,
        'jelly',
        [
          [0, 0.06],
          [0.4, 0.07],
          [0.42, 0.16],
          [0.35, 0.42],
          [0.26, 0.58],
          [0.1, 0.63],
          [0, 0.63],
        ],
        28,
      ),
      '#ff4f8f',
      0,
      0,
      0,
    );
    for (let i = 0; i < 10; i += 1) {
      const a = (i / 10) * TAU + 0.31,
        rib = k.pill(g, 0.07, 0.3, '#ff6ba3', Math.sin(a) * 0.36, 0.3, Math.cos(a) * 0.36);
      rib.rotation.set(-0.24, a, 0, 'YXZ');
    }
    k.ball(g, 0.15, '#fffaf2', 0, 0.68, 0).scale.y = 0.7;
    cherry(k, g, 0, 0.81, 0.02);
    eyes(k, g, 0.12, 0.42, 0.37, 0.07);
    smile(k, g, 0.055, 0, 0.3, 0.44);
  },
};
