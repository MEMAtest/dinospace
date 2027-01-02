// What he builds robots and dinosaurs from. Everything looks along +x, as a car does.
// The last word of a part says which limb it belongs to (blockLimbs.js): `step0` and `step1` are the two legs of a
// pair, `arm` swings from the shoulder, `jaw` opens, `wag` is a tail, `flap0` and `flap1` are wings.
import { each } from './blockKitParts.js';
import { STEEL, WHITE } from './blockPaint.js';

const INK = '#3d4663',
  GLOW = '#6fe3ff',
  CREAM = '#fdf0cf',
  HORN = '#fff3d6';
const PAIR = [
  [-0.25, 0],
  [0.25, 1],
];
// Two big friendly eyes, looking a little forward.
const eyes = (x, y, z, size) =>
  each([-z, z], (side) => [
    ['ball', x, y, side, size, size * 1.1, size, WHITE],
    ['bead', x + size * 0.3, y, side * 1.12, size * 0.6, size * 0.72, size * 0.6, '#2b2140'],
    ['chip', x + size * 0.55, y + size * 0.2, side * 1.14, size * 0.2, size * 0.2, size * 0.2, WHITE],
  ]);

export const LIMB_PARTS = {
  // ---- robots ----
  rhead: [
    ['peg', 0, 0.06, 0, 0.42, 0.14, 0.42, STEEL],
    ['seam', 0, 0.47, 0, 0.86, 0.72, 0.9, ''],
    ['seam', 0.36, 0.47, 0, 0.2, 0.46, 0.72, INK],
    ...each([-0.18, 0.18], (z) => [['bulb', 0.45, 0.52, z, 0.1, 0.2, 0.18, GLOW, 'lit']]),
    ['glow', 0.465, 0.35, 0, 0.02, 0.04, 0.2, GLOW],
    ...each([-0.47, 0.47], (z) => [['peg', 0, 0.47, z, 0.32, 0.12, 0.32, STEEL, 'dial']]),
    ['peg', 0, 0.9, 0, 0.07, 0.2, 0.07, STEEL],
    ['bulb', 0, 1.02, 0, 0.16, 0.16, 0.16, '#ffb02e', 'lit'],
  ],
  rbody: [
    ['seam', 0, 0.5, 0, 0.9, 0.94, 0.94, ''],
    ['seam', 0.38, 0.54, 0, 0.18, 0.6, 0.66, CREAM],
    ['peg', 0.47, 0.64, 0, 0.3, 0.06, 0.3, INK, 'lie'],
    ['bulb', 0.495, 0.64, 0, 0.06, 0.2, 0.2, '#ff7a66', 'blink0'],
    ...each([-0.2, 0, 0.2], (z, n) => [
      ['bulb', 0.475, 0.36, z, 0.05, 0.09, 0.09, ['#7bd88f', '#ffd24a', '#6fb8ff'][n], `blink${n % 2}`],
    ]),
    ...each([-0.3, 0.3], (z) => [['peg', -0.44, 0.5, z, 0.16, 0.6, 0.16, STEEL]]),
  ],
  rarm: [
    ['peg', 0, 0.74, 0, 0.3, 1, 0.3, STEEL, 'dial'],
    ['orb', 0, 0.74, 0, 0.5, 0.5, 0.54, '', 'arm'],
    ['peg', 0, 0.46, 0, 0.22, 0.4, 0.22, STEEL, 'arm'],
    ['box', 0, 0.22, 0, 0.34, 0.36, 0.36, '', 'arm'],
    ['bead', 0, 0.02, 0, 0.26, 0.18, 0.26, INK, 'arm'],
    ...each([-0.12, 0.12], (x) => [['box', x, -0.08, 0, 0.09, 0.2, 0.2, STEEL, 'arm']]),
  ],
  rclaw: [
    ['seam', -0.26, 0.5, 0, 0.44, 0.62, 0.62, ''],
    ['peg', 0.04, 0.5, 0, 0.3, 0.24, 0.3, STEEL, 'lie'],
    ['peg', 0.2, 0.5, 0, 0.44, 0.14, 0.62, INK],
    ...each([-0.24, 0.24], (z) => [
      ['box', 0.38, 0.5, z, 0.44, 0.2, 0.13, '', 'grip'],
      ['box', 0.62, 0.5, z * 0.72, 0.2, 0.2, 0.13, STEEL, 'grip'],
    ]),
  ],
  rleg: [
    ['seam', 0, 0.86, 0, 0.7, 0.28, 0.92, ''],
    ...PAIR.flatMap(([z, n]) => [
      ['ball', 0, 0.72, z, 0.34, 0.3, 0.34, STEEL, `step${n}`],
      ['peg', 0, 0.5, z, 0.22, 0.44, 0.22, INK, `step${n}`],
      ['box', 0, 0.32, z, 0.38, 0.28, 0.38, '', `step${n}`],
      ['box', 0.09, 0.1, z, 0.6, 0.2, 0.42, INK, `step${n}`],
    ]),
  ],
  radar: [
    ['peg', 0, 0.08, 0, 0.56, 0.16, 0.56, INK],
    ['peg', 0, 0.32, 0, 0.12, 0.4, 0.12, STEEL],
    ['bowl', 0, 0.62, 0, 0.84, 0.26, 0.84, '', 'turn'],
    ['peg', 0, 0.8, 0, 0.05, 0.3, 0.05, STEEL],
    ['bulb', 0, 0.96, 0, 0.16, 0.16, 0.16, '#ff7a66', 'blink0'],
  ],
  // ---- dinosaurs ----
  dhead: [
    ['orb', -0.12, 0.5, 0, 0.84, 0.86, 0.82, ''],
    ['orb', 0.3, 0.56, 0, 0.68, 0.46, 0.62, ''],
    ['orb', 0.26, 0.3, 0, 0.66, 0.24, 0.54, '', 'jaw'],
    ['ball', 0.28, 0.36, 0, 0.5, 0.16, 0.4, '#f0849a', 'jaw'],
    ...each([-0.18, -0.06, 0.06, 0.18], (z) => [['fang', 0.55 - Math.abs(z) * 0.5, 0.36, z, 0.08, 0.13, 0.08, WHITE]]),
    ...each([-0.09, 0.09], (z) => [['bead', 0.6, 0.68, z, 0.06, 0.05, 0.06, INK]]),
    ...eyes(0.12, 0.8, 0.27, 0.24),
  ],
  // Round and smooth, so that several of them in a row are one long neck, or one long back.
  dneck: [
    ['pipe', 0, 0.5, 0, 0.7, 1.02, 0.68, ''],
    ['pipe', 0.09, 0.5, 0, 0.58, 1.02, 0.5, CREAM],
    ['orb', 0, 1, 0, 0.7, 0.5, 0.68, ''],
    ['bead', -0.3, 0.3, 0, 0.16, 0.2, 0.2, CREAM],
    ['bead', -0.3, 0.74, 0, 0.14, 0.17, 0.17, CREAM],
  ],
  dbody: [
    ['pipe', 0, 0.52, 0, 0.98, 1, 0.98, '', 'lie'],
    ['pipe', 0, 0.37, 0, 0.82, 1, 0.84, CREAM, 'lie'],
    ...each([-0.5, 0.5], (x) => [
      ['orb', x, 0.52, 0, 0.56, 0.98, 0.98, ''],
      ['orb', x * 1.06, 0.38, 0, 0.56, 0.78, 0.8, CREAM],
    ]),
    ...each([-0.42, 0.42], (z) => [
      ['bead', -0.24, 0.78, z, 0.28, 0.24, 0.12, CREAM],
      ['bead', 0.2, 0.72, z * 1.07, 0.19, 0.18, 0.1, CREAM],
    ]),
  ],
  dleg: [
    ['orb', 0, 0.98, 0, 0.86, 0.5, 0.92, ''],
    ...PAIR.flatMap(([z, n]) => [
      ['orb', -0.02, 0.68, z, 0.66, 0.74, 0.48, '', `step${n}`],
      ['cone', 0, 0.32, z, 0.5, 0.5, 0.42, '', `step${n}`],
      ['orb', 0.08, 0.13, z, 0.6, 0.3, 0.46, '', `step${n}`],
      ...[-0.11, 0, 0.11].map((side) => ['bead', 0.33, 0.08, z + side * 1.15, 0.16, 0.15, 0.12, HORN, `step${n}`]),
    ]),
  ],
  dtail: [
    ['orb', 0.42, 0.52, 0, 0.5, 0.96, 0.96, ''],
    ['cone', 0.08, 0.52, 0, 0.94, 0.84, 0.94, '', 'wag1'],
    ['cone', -0.58, 0.52, 0, 0.42, 0.5, 0.42, '', 'wag1'],
    ['bead', -0.82, 0.52, 0, 0.22, 0.19, 0.19, '', 'wag0'],
    ...each([-0.34, 0.34], (z) => [['bead', 0.14, 0.72, z * 0.92, 0.2, 0.18, 0.12, CREAM, 'wag0']]),
  ],
  dplate: [
    ['orb', 0, 0.04, 0, 1.1, 0.3, 0.6, ''],
    ...[
      [-0.3, 0.66],
      [0.04, 0.9],
      [0.36, 0.62],
    ].map(([x, h]) => ['tip', x, h / 2, 0, 0.42, h, 0.16, '#ff9d5c']),
  ],
  dwing: [
    ['orb', 0, 0.1, 0, 0.94, 0.4, 0.7, ''],
    ...PAIR.flatMap(([side, n]) => {
      const z = Math.sign(side);
      return [
        ['ball', 0.28, 0.28, z * 0.78, 0.2, 0.2, 1.5, '', `flap${n}`],
        ['orb', -0.02, 0.27, z * 0.6, 0.8, 0.1, 0.9, '#ffd9a0', `flap${n}`],
        ['orb', 0.02, 0.27, z * 1.02, 0.62, 0.09, 0.86, '#ffd9a0', `flap${n}`],
        ['ball', 0.14, 0.28, z * 1.4, 0.36, 0.1, 0.5, '', `flap${n}`],
      ];
    }),
  ],
};
