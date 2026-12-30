import { TAU } from './questKit.js';

const BARK = '#e9dfcc',
  BARK2 = '#c3a88b',
  LEAF = ['#6f9f6a', '#86b57b', '#5a8a5c'],
  RED = ['#c4552d', '#d86a3a', '#a94424'];
// One long, thin gum leaf.
const leaf = (k, g, [x, y, z], size, turn, colour, way = 0) => {
  const m = k.egg(g, colour, [x, y, z], [size * 0.3, size, size * 0.09], turn);
  m.rotation.y = way;
  return m;
};
const crown = (k, g, [x, y, z], s, i = 0) => {
  for (const [dx, dy, dz, w, n] of [
    [0, 0.12, 0, 1.5, 0],
    [0.56, -0.04, 0.24, 1.05, 1],
    [-0.56, -0.02, -0.16, 1.1, 2],
    [0.06, -0.06, -0.52, 1, 1],
    [-0.1, 0.4, 0.1, 0.9, 1],
  ])
    k.egg(g, LEAF[(n + i) % 3], [x + dx * s, y + dy * s, z + dz * s], [w * s, w * 0.56 * s, w * 0.9 * s]);
};
// A tall, pale tree. Its branches fork, and its leaves are at the top.
const gum = (k, g, at = 1) => {
  k.hose(
    g,
    BARK,
    [
      [0, 0, 0],
      [0.06, 1.1 * at, 0],
      [-0.06, 2.2 * at, 0.02],
      [0.06, 3.1 * at, 0],
    ],
    [0.34, 0.24, 0.2, 0.12],
    14,
    18,
  );
  for (const [y, s] of [
    [0.5, 1],
    [1.3, -1],
    [1.9, 1],
  ])
    k.egg(g, BARK2, [s * 0.1, y * at, 0.17], [0.16, 0.5, 0.1]);
  for (const [a, b, c] of [
    [
      [0, 1.7 * at, 0],
      [0.62, 2.3 * at, 0.12],
      [1.05, 2.86 * at, 0.2],
    ],
    [
      [-0.04, 2 * at, 0],
      [-0.56, 2.5 * at, -0.12],
      [-0.92, 3.04 * at, -0.2],
    ],
  ])
    k.hose(g, BARK, [a, b, c], [0.14, 0.1, 0.06], 10, 10);
  crown(k, g, [0.08, 3.5 * at, 0], 1.05);
  crown(k, g, [1.1, 3.05 * at, 0.2], 0.8, 1);
  crown(k, g, [-0.98, 3.24 * at, -0.2], 0.84, 2);
};
const daisy = (k, g, x, y, z, s, colour, middle = '#ffcf2e') => {
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * TAU;
    k.egg(g, colour, [x + Math.cos(a) * 0.14 * s, y, z + Math.sin(a) * 0.14 * s], [0.19 * s, 0.07 * s, 0.19 * s]);
  }
  k.egg(g, middle, [x, y + 0.03 * s, z], [0.16 * s, 0.12 * s, 0.16 * s]);
};
const flower = (k, g, x, z, h, s, colour, middle) => {
  k.limb(g, '#5f9a4c', [x, 0.04, z], [x + 0.03, h, z], 0.03 * s);
  k.egg(g, '#74b45c', [x + 0.09 * s, h * 0.45, z], [0.24 * s, 0.07, 0.11 * s], 0.5);
  daisy(k, g, x + 0.03, h, z, s, colour, middle);
};
// Dry, cracked ground. After the rain it is full of flowers.
const land = (wet) => (k, g) => {
  k.egg(g, wet ? '#b65a34' : '#c9683c', [0, -0.05, 0], [4.8, 0.44, 3.5]);
  k.egg(g, wet ? '#8fbf5c' : '#dc8650', [0, 0.02, 0], [4.1, 0.42, 2.9]);
  if (!wet) {
    for (const line of [
      [
        [-1.5, 0.2, 0.3],
        [-0.7, 0.225, -0.1],
        [0.1, 0.23, 0.2],
        [0.9, 0.225, -0.2],
        [1.6, 0.19, 0.1],
      ],
      [
        [-0.7, 0.22, -0.1],
        [-0.5, 0.21, -0.7],
        [-0.9, 0.17, -1.1],
      ],
      [
        [0.1, 0.225, 0.2],
        [0.3, 0.21, 0.7],
        [0, 0.17, 1.1],
      ],
      [
        [0.9, 0.22, -0.2],
        [1.1, 0.2, -0.7],
      ],
    ])
      k.hose(g, '#8d3f20', line, [0.03, 0.045, 0.04, 0.02], 6, 14);
    for (const [x, z, t] of [
      [-0.9, 0.55, 1],
      [0.6, -0.5, -1],
      [1.1, 0.6, 1],
    ]) {
      k.hose(
        g,
        '#a98a4e',
        [
          [x, 0.18, z],
          [x, 0.5, z],
          [x + t * 0.2, 0.62, z],
          [x + t * 0.34, 0.44, z],
        ],
        [0.035, 0.03, 0.026, 0.02],
        7,
        10,
      );
      k.egg(g, '#c2995a', [x + t * 0.36, 0.38, z], [0.18, 0.2, 0.18]);
    }
    return;
  }
  k.egg(g, '#5fc0ea', [0.1, 0.2, 0.75], [1.5, 0.1, 0.62]);
  const paint = ['#ff6fae', '#ffffff', '#ffd23c', '#b48bff', '#ff8a4c'];
  for (let i = 0; i < 19; i += 1) {
    const a = i * 2.4,
      r = 0.34 + Math.sqrt(i) * 0.39,
      x = Math.cos(a) * r * 1.02,
      z = Math.sin(a) * r * 0.66 - 0.18;
    if (Math.abs(x - 0.1) < 0.8 && Math.abs(z - 0.75) < 0.42) continue;
    flower(k, g, x, z, 0.46 + (i % 4) * 0.1, 0.9 + (i % 3) * 0.12, paint[i % 5], i % 5 === 2 ? '#ff8a4c' : undefined);
  }
};
// The big red rock, with soft folds down its sides.
const uluru = (k, g) => {
  for (let i = 0; i < 13; i += 1) {
    const t = (i - 6) / 6.6,
      high = 2.5 * (1 - t ** 4) + (i % 3) * 0.05,
      deep = 2.9 * Math.sqrt(1 - t * t * 0.8);
    k.egg(g, RED[[0, 1, 0, 2][i % 4]], [t * 3.1, high * 0.3, 0], [0.98, high * 1.4, deep]);
  }
  k.egg(g, RED[1], [0, 1.42, 0], [5, 1.3, 2]);
};

// Everything stands on y = 0 and shows its front to +x and +z.
export const AUSTRALIA = {
  gum: (k, g) => gum(k, g),
  gumtree: (k, g) => gum(k, g, 0.86),
  uluru,
  redrock(k, g) {
    k.rock(g, 0.62, RED[0], 0, 0.3, 0);
    k.rock(g, 0.42, RED[1], 0.62, 0.2, 0.24);
    k.rock(g, 0.3, RED[2], -0.54, 0.14, 0.34);
  },
  // Round, golden desert grass.
  spinifex(k, g) {
    for (let i = 0; i < 15; i += 1) {
      const a = i * 2.4,
        r = 0.1 + (i % 5) * 0.1;
      k.hose(
        g,
        ['#e2c468', '#cfae4e', '#f0d888'][i % 3],
        [
          [Math.cos(a) * r * 0.4, 0, Math.sin(a) * r * 0.4],
          [Math.cos(a) * r * 1.3, 0.42, Math.sin(a) * r * 1.3],
          [Math.cos(a) * r * 2.2, 0.62 - r * 0.3, Math.sin(a) * r * 2.2],
        ],
        [0.045, 0.035, 0.008],
        5,
        6,
      );
    }
  },
  gumleaves(k, g) {
    k.hose(
      g,
      '#9a6f4a',
      [
        [-0.72, 0.2, 0],
        [-0.2, 0.42, 0],
        [0.34, 0.56, 0],
        [0.76, 0.86, 0],
      ],
      [0.05, 0.045, 0.035, 0.02],
      8,
      14,
    );
    for (const [x, y, t, c] of [
      [-0.42, 0.62, 0.35, 0],
      [-0.3, 0.12, 2.7, 1],
      [0.02, 0.8, 0.15, 1],
      [0.14, 0.24, 2.9, 2],
      [0.42, 0.94, -0.12, 0],
      [0.52, 0.42, 3.4, 1],
      [0.8, 1.16, -0.35, 2],
      [1.02, 0.78, -1.3, 0],
    ])
      leaf(k, g, [x, y, 0.04], 0.68, t, LEAF[c]);
    for (const [x, y] of [
      [0.2, 0.5],
      [0.3, 0.62],
      [0.1, 0.62],
    ])
      k.ball(g, 0.075, '#e9c46a', x, y, 0.08);
  },
  // A tunnel under a grassy bank.
  burrow(k, g) {
    k.egg(g, '#c9683c', [0, 0.1, -0.2], [4, 2.5, 2.8]);
    k.egg(g, '#dc8650', [-0.5, 0.2, 0], [2.7, 2.1, 2.7]);
    k.egg(g, '#8fae5a', [0, 0.95, -0.3], [3.2, 1.3, 2.3]);
    k.egg(g, '#2b1712', [0.45, 0.5, 1.02], [1.14, 1.1, 0.6]);
    const rim = k.hoop(g, 0.56, 0.15, '#a94f2b', 0.45, 0.5, 1.2);
    rim.rotation.x = -0.24;
    k.egg(g, '#e39a63', [0.5, 0.02, 1.7], [1.9, 0.24, 1.1]);
    for (const [x, z, s] of [
      [-0.5, 1.62, 0.17],
      [1.44, 1.5, 0.2],
      [1.24, 1.9, 0.13],
    ])
      k.rock(g, s, '#c9683c', x, 0.1, z);
    for (const [x, y, z] of [
      [-1.1, 1.24, 0.3],
      [-0.2, 1.56, 0.1],
      [0.9, 1.36, 0],
    ])
      for (let i = 0; i < 5; i += 1)
        k.hose(
          g,
          ['#cfae4e', '#7da052'][i % 2],
          [
            [x + i * 0.05, y - 0.12, z],
            [x + i * 0.1 - 0.1, y + 0.2, z + 0.04],
            [x + i * 0.2 - 0.32, y + 0.34, z + 0.08],
          ],
          [0.04, 0.03, 0.008],
          5,
          6,
        );
  },
  // A cool creek with rocks all round it.
  creek(k, g) {
    k.egg(g, '#b9704a', [0, -0.12, 0], [5, 0.5, 3.8]);
    k.egg(g, '#3fa6b8', [0, 0.05, 0], [4.1, 0.34, 2.9]);
    k.egg(g, '#a9e6e8', [-0.8, 0.205, 0.5], [1.3, 0.05, 0.42]);
    for (let i = 0; i < 13; i += 1) {
      const a = (i / 13) * TAU;
      k.rock(g, 0.3 + (i % 3) * 0.1, ['#b98a6a', '#d2a47e', '#9c7358'][i % 3], Math.cos(a) * 2.3, 0.12, Math.sin(a) * 1.68);
    }
    for (const [x, z] of [
      [-1.9, -1],
      [-1.6, -1.3],
      [1.7, -1.1],
    ])
      for (let i = 0; i < 4; i += 1)
        k.limb(g, ['#6f9f4a', '#8abf5c'][i % 2], [x + i * 0.1, 0.1, z], [x + i * 0.14 - 0.1, 0.95 + (i % 2) * 0.24, z], 0.035);
  },
  shrimp(k, g) {
    const c = '#ff9a6e',
      d = '#ffc2a0';
    for (let i = 0; i < 6; i += 1) {
      const a = 0.5 + i * 0.42;
      k.egg(
        g,
        i % 2 ? d : c,
        [Math.cos(a) * 0.46, 0.2 + Math.sin(a) * 0.46, 0],
        [0.4 - i * 0.03, 0.34 - i * 0.03, 0.36 - i * 0.035],
        a + 1.57,
      );
    }
    for (const s of [-1, 1]) {
      k.egg(g, c, [-0.52, 0.08, s * 0.1], [0.34, 0.08, 0.18], 0.4);
      k.hose(
        g,
        c,
        [
          [0.52, 0.42, s * 0.06],
          [0.86, 0.66, s * 0.12],
          [0.94, 1, s * 0.2],
        ],
        [0.02, 0.016, 0.008],
        6,
        10,
      );
      k.ball(g, 0.06, '#24305c', 0.6, 0.52, s * 0.14);
      for (let i = 0; i < 4; i += 1)
        k.limb(g, d, [0.3 - i * 0.2, 0.36 - Math.abs(i - 1) * 0.03, s * 0.08], [0.32 - i * 0.2, 0.06, s * 0.16], 0.025);
    }
  },
  dryland: land(false),
  desertbloom: land(true),
  flowers(k, g) {
    for (const [x, z, h, s, c] of [
      [-0.5, 0, 0.9, 1.7, '#ff6fae'],
      [0.06, 0.12, 1.24, 1.9, '#ffffff'],
      [0.58, -0.05, 0.82, 1.6, '#ffd23c'],
    ])
      flower(k, g, x, z, h, s, c, c === '#ffd23c' ? '#ff8a4c' : undefined);
    k.egg(g, '#c9683c', [0.04, 0.02, 0.02], [1.6, 0.16, 0.8]);
  },
};
