import { Group } from 'three';

// Skeletons, seen from the side: they face +x and stand on y = 0, about three high.
const BONE = '#fff6df',
  SHADE = '#eadcb8';

const joint = (k, g, a, b, r) => {
  k.limb(g, BONE, a, b, r);
  for (const [x, y, z] of [a, b]) k.egg(g, BONE, [x, y, z], [r * 3.4, r * 3, r * 3]);
};
// A row of back bones along a line, getting smaller.
const spine = (k, g, points, from, to) => {
  k.hose(g, SHADE, points, [from * 0.55, to * 0.55], 8, 16);
  const n = Math.max(4, Math.round(points.length * 2.6));
  for (let i = 0; i <= n; i += 1) {
    const t = (i / n) * (points.length - 1),
      j = Math.min(points.length - 2, Math.floor(t)),
      f = t - j,
      r = from + (to - from) * (i / n),
      at = [0, 1, 2].map((a) => points[j][a] + (points[j + 1][a] - points[j][a]) * f);
    k.egg(g, BONE, at, [r * 1.5, r * 2.5, r * 2]);
  }
};
const ribs = (k, g, list) =>
  list.forEach(([x, y, deep, wide]) => {
    for (const s of [-1, 1])
      k.hose(
        g,
        BONE,
        [
          [x, y, s * 0.05],
          [x + 0.05, y - deep * 0.45, s * wide],
          [x + 0.2, y - deep, s * wide * 0.35],
        ],
        [0.075, 0.085, 0.045],
        6,
        10,
      );
  });
const limbs = (k, g, points, r, foot) => {
  for (const s of [-1, 1]) {
    const at = points.map(([x, y, z]) => [x + (s > 0 ? 0.12 : -0.12), y, z * s]);
    for (let i = 0; i < at.length - 1; i += 1) joint(k, g, at[i], at[i + 1], r * (1 - i * 0.18));
    const [x, y, z] = at.at(-1);
    for (const d of [-1, 0, 1]) k.limb(g, BONE, [x, y, z], [x + foot, Math.max(0.05, y - 0.06), z + d * foot * 0.4], r * 0.5);
  }
};
const skull = (k, g, x, y, { long, high, jaw = 0.28, teeth = 0 }) => {
  k.egg(g, BONE, [x, y, 0], [high * 1.2, high, high * 0.85]);
  k.egg(g, BONE, [x + long * 0.42, y - high * 0.1, 0], [long, high * 0.62, high * 0.55]);
  k.limb(g, BONE, [x, y - high * 0.42, 0], [x + long * 0.72, y - high * 0.42 - jaw, 0], high * 0.13);
  for (const s of [-1, 1]) {
    k.egg(g, '#3b2f24', [x + high * 0.2, y + high * 0.1, s * high * 0.34], [high * 0.36, high * 0.36, high * 0.22]);
    k.egg(g, '#3b2f24', [x + long * 0.78, y + high * 0.04, s * high * 0.2], [high * 0.14, high * 0.12, high * 0.12]);
    for (let i = 0; i < teeth; i += 1) {
      const t = k.cone(g, 0.05, 0.19, '#ffffff', x + long * (0.3 + i * 0.14), y - high * 0.42, s * high * 0.17, 5);
      t.rotation.x = Math.PI;
    }
  }
};

const MAKE = {
  trex: {
    body(k, g) {
      spine(
        k,
        g,
        [
          [-0.7, 1.95, 0],
          [0, 2.15, 0],
          [0.75, 2.25, 0],
          [1.1, 2.55, 0],
        ],
        0.13,
        0.11,
      );
      ribs(k, g, [
        [0.05, 2.1, 0.85, 0.42],
        [0.32, 2.15, 0.95, 0.46],
        [0.59, 2.18, 0.85, 0.4],
      ]);
      k.egg(g, BONE, [-0.6, 1.8, 0], [0.72, 0.4, 0.5]);
    },
    tail: (k, g) =>
      spine(
        k,
        g,
        [
          [-0.95, 1.92, 0],
          [-1.8, 1.86, 0],
          [-2.6, 2.02, 0],
          [-3.2, 2.3, 0],
        ],
        0.12,
        0.035,
      ),
    legs: (k, g) =>
      limbs(
        k,
        g,
        [
          [-0.55, 1.7, 0.3],
          [-0.2, 1, 0.34],
          [-0.7, 0.45, 0.34],
          [-0.5, 0.1, 0.34],
        ],
        0.12,
        0.42,
      ),
    arms: (k, g) =>
      limbs(
        k,
        g,
        [
          [0.85, 1.75, 0.3],
          [1.02, 1.45, 0.34],
          [1.3, 1.42, 0.34],
        ],
        0.07,
        0.18,
      ),
    head: (k, g) => skull(k, g, 1.45, 2.85, { long: 1.15, high: 0.72, teeth: 5 }),
  },
  trike: {
    body(k, g) {
      spine(
        k,
        g,
        [
          [-1, 1.75, 0],
          [-0.2, 1.95, 0],
          [0.55, 1.85, 0],
          [0.9, 1.75, 0],
        ],
        0.13,
        0.12,
      );
      ribs(k, g, [
        [-0.45, 1.9, 0.95, 0.5],
        [-0.12, 1.94, 1.05, 0.56],
        [0.21, 1.92, 1.05, 0.56],
        [0.54, 1.86, 0.9, 0.48],
      ]);
      k.egg(g, BONE, [-0.95, 1.62, 0], [0.7, 0.42, 0.62]);
    },
    tail: (k, g) =>
      spine(
        k,
        g,
        [
          [-1.3, 1.65, 0],
          [-1.9, 1.35, 0],
          [-2.5, 0.95, 0],
        ],
        0.11,
        0.035,
      ),
    legs: (k, g) =>
      limbs(
        k,
        g,
        [
          [-0.95, 1.5, 0.36],
          [-0.75, 0.85, 0.42],
          [-1, 0.12, 0.42],
        ],
        0.13,
        0.26,
      ),
    arms: (k, g) =>
      limbs(
        k,
        g,
        [
          [0.7, 1.4, 0.36],
          [0.5, 0.78, 0.46],
          [0.72, 0.12, 0.46],
        ],
        0.12,
        0.24,
      ),
    head(k, g) {
      skull(k, g, 1.55, 1.6, { long: 0.95, high: 0.62, jaw: 0.1 });
      const frill = k.egg(g, BONE, [1.12, 2.2, 0], [0.22, 1.35, 1.5], 0.35);
      frill.castShadow = true;
      for (let i = 0; i < 7; i += 1) {
        const a = -0.2 + (i / 6) * 3.54;
        k.egg(g, SHADE, [1.06 - Math.sin(a) * 0.2, 2.24 + Math.sin(a) * 0.6, Math.cos(a) * 0.72], [0.16, 0.24, 0.24]);
      }
      for (const s of [-1, 1])
        k.hose(
          g,
          BONE,
          [
            [1.6, 1.85, s * 0.22],
            [2.05, 2.35, s * 0.3],
            [2.6, 2.55, s * 0.3],
          ],
          [0.12, 0.09, 0.015],
          8,
          10,
        );
      k.hose(
        g,
        BONE,
        [
          [2.2, 1.68, 0],
          [2.36, 1.88, 0],
          [2.4, 2.04, 0],
        ],
        [0.1, 0.06, 0.012],
        7,
        8,
      );
    },
  },
  stego: {
    body(k, g) {
      const line = [
        [-0.95, 1.95, 0],
        [-0.35, 2.1, 0],
        [0.3, 1.8, 0],
        [0.85, 1.35, 0],
      ];
      spine(k, g, line, 0.12, 0.1);
      ribs(k, g, [
        [-0.5, 2.04, 1, 0.42],
        [-0.2, 2.02, 1.05, 0.46],
        [0.1, 1.9, 0.95, 0.44],
        [0.4, 1.7, 0.8, 0.36],
      ]);
      k.egg(g, BONE, [-0.95, 1.82, 0], [0.62, 0.4, 0.52]);
      for (const [x, y, s, t] of [
        [-0.95, 2.4, 0.72, 0.15],
        [-0.42, 2.6, 0.9, 0],
        [0.12, 2.42, 0.78, -0.35],
        [0.58, 2, 0.56, -0.6],
      ]) {
        const plate = k.cone(g, s * 0.52, s, SHADE, x, y, 0, 4);
        plate.scale.z = 0.2;
        plate.rotation.z = t;
      }
    },
    tail(k, g) {
      spine(
        k,
        g,
        [
          [-1.25, 1.85, 0],
          [-1.9, 1.45, 0],
          [-2.7, 1.2, 0],
        ],
        0.11,
        0.045,
      );
      for (const [x, y] of [
        [-2.25, 1.36],
        [-2.6, 1.24],
      ])
        for (const s of [-1, 1])
          k.hose(
            g,
            BONE,
            [
              [x, y, 0],
              [x - 0.22, y + 0.34, s * 0.2],
              [x - 0.5, y + 0.66, s * 0.32],
            ],
            [0.08, 0.06, 0.012],
            6,
            8,
          );
    },
    legs: (k, g) =>
      limbs(
        k,
        g,
        [
          [-0.95, 1.7, 0.32],
          [-0.75, 0.95, 0.36],
          [-0.95, 0.12, 0.36],
        ],
        0.12,
        0.26,
      ),
    arms: (k, g) =>
      limbs(
        k,
        g,
        [
          [0.62, 1.05, 0.32],
          [0.45, 0.6, 0.4],
          [0.62, 0.12, 0.4],
        ],
        0.11,
        0.22,
      ),
    head: (k, g) => {
      spine(
        k,
        g,
        [
          [1.05, 1.28, 0],
          [1.35, 1.3, 0],
          [1.6, 1.4, 0],
        ],
        0.09,
        0.08,
      );
      skull(k, g, 1.82, 1.38, { long: 0.62, high: 0.34, jaw: 0.05 });
    },
  },
  brachio: {
    body(k, g) {
      spine(
        k,
        g,
        [
          [-1, 1.5, 0],
          [-0.35, 1.75, 0],
          [0.35, 1.95, 0],
          [0.75, 2.05, 0],
        ],
        0.13,
        0.13,
      );
      ribs(k, g, [
        [-0.45, 1.7, 0.95, 0.46],
        [-0.12, 1.8, 1.05, 0.52],
        [0.21, 1.9, 1.05, 0.52],
        [0.54, 1.98, 0.9, 0.44],
      ]);
      k.egg(g, BONE, [-0.95, 1.4, 0], [0.62, 0.42, 0.56]);
    },
    tail: (k, g) =>
      spine(
        k,
        g,
        [
          [-1.3, 1.4, 0],
          [-1.95, 1.05, 0],
          [-2.7, 0.9, 0],
        ],
        0.11,
        0.03,
      ),
    legs: (k, g) =>
      limbs(
        k,
        g,
        [
          [-0.95, 1.25, 0.32],
          [-0.78, 0.7, 0.36],
          [-0.92, 0.12, 0.36],
        ],
        0.13,
        0.22,
      ),
    arms: (k, g) =>
      limbs(
        k,
        g,
        [
          [0.62, 1.55, 0.32],
          [0.48, 0.85, 0.4],
          [0.62, 0.12, 0.4],
        ],
        0.13,
        0.22,
      ),
    head: (k, g) => {
      spine(
        k,
        g,
        [
          [0.98, 2.2, 0],
          [1.35, 2.8, 0],
          [1.6, 3.5, 0],
          [1.7, 4.05, 0],
        ],
        0.13,
        0.07,
      );
      skull(k, g, 1.82, 4.2, { long: 0.52, high: 0.4, jaw: 0.08 });
    },
  },
};
export const buildBone = (k, dino, bone) => {
  const g = new Group();
  MAKE[dino][bone](k, g);
  return g;
};
