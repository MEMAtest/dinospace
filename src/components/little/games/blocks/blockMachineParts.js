// What the moving parts look like. Their front is along +x, and so is every shaft, half way up.
// `axis<deg>`: goes round the shaft, and starts that far round. `shaft`: a round thing on the shaft itself.
import { each } from './blockKitParts.js';
import { DARK, GOLD, STEEL } from './blockPaint.js';

const CREAM = '#f5ecdf';
const NAVY = '#5d76ad';
const AMBER = '#f7b52c';
const MID = 0.49;
const round = (n, make, from = 0) => Array.from({ length: n }, (_, i) => make(from + (i * 360) / n)).flat();
const BRASS = '#f2b632';
const INK = '#3d4663';
// A wire goes on to each of its sides where there is something: +x, -x, up, down, +z, -z. The seventh is a little foot.
const ARMS = [
  ['drum', 0.27, 0.5, 0, 0.26, 0.5, 0.26, '', 'lie'],
  ['drum', -0.27, 0.5, 0, 0.26, 0.5, 0.26, '', 'lie'],
  ['drum', 0, 0.77, 0, 0.26, 0.5, 0.26, ''],
  ['drum', 0, 0.24, 0, 0.26, 0.5, 0.26, ''],
  ['drum', 0, 0.5, 0.27, 0.26, 0.5, 0.26, '', 'dial'],
  ['drum', 0, 0.5, -0.27, 0.26, 0.5, 0.26, '', 'dial'],
];
const wire = (sides) => [
  ...ARMS.filter((_, n) => Math.floor(sides / 2 ** n) % 2),
  ['bulb', 0, 0.5, 0, 0.42, 0.42, 0.42, '#b98d3c', 'live'],
  ...(sides >= 64
    ? [
        ['drum', 0, 0.2, 0, 0.12, 0.4, 0.12, STEEL],
        ['drum', 0, 0.04, 0, 0.44, 0.08, 0.44, STEEL],
      ]
    : []),
];
const WIRES = Object.fromEntries(Array.from({ length: 128 }, (_, n) => [`wire.${n}`, wire(n)]));

// An arrow on the top, to where the front is.
const arrow = (x, y, size, colour) => ['fang', x, y, 0, 0.1, size, size * 1.15, colour, 'lie'];
const spot = (x, wide, size, colour) => ['drum', x, MID, 0, size, wide, size, colour, 'shaft'];

const gear = (from) => [
  spot(0, 0.3, 0.86, ''),
  ...round(8, (a) => [['box', 0, MID + 0.47, 0, 0.28, 0.2, 0.2, '', `axis${a}`]], from),
  ...round(4, (a) => [['drum', 0, MID + 0.27, 0, 0.15, 0.33, 0.15, NAVY, `hole${a}`]], from),
  spot(0, 0.42, 0.26, CREAM),
  spot(0, 1, 0.14, STEEL),
];

export const MACHINE_PARTS = {
  hinge: [
    ['box', -0.06, 0.13, 0, 0.86, 0.26, 0.96, CREAM],
    ['box', -0.3, 0.44, 0, 0.36, 0.5, 0.9, ''],
    ...each([-0.34, 0.34], (z) => [
      ['box', 0.04, 0.42, z, 0.5, 0.5, 0.2, ''],
      ['drum', 0.2, 0.5, z, 0.52, 0.2, 0.52, '', 'dial'],
    ]),
    arrow(-0.29, 0.69, 0.36, CREAM),
    ['drum', 0.2, 0.5, 0, 0.2, 1.02, 0.2, AMBER, 'dial'],
    ['drum', 0.2, 0.5, 0, 0.4, 0.44, 0.4, CREAM, 'dial'],
    ['box', 0.38, 0.5, 0, 0.28, 0.3, 0.42, CREAM],
  ],
  motor: [
    ['box', -0.1, MID, 0, 0.72, 0.92, 0.92, AMBER],
    ['box', -0.46, MID, 0, 0.1, 0.66, 0.66, CREAM],
    ...each([-0.47, 0.47], (z) => each([0.3, 0.49, 0.68], (y) => [['box', -0.1, y, z, 0.42, 0.07, 0.03, DARK]])),
    arrow(-0.1, 0.955, 0.56, NAVY),
    spot(0.31, 0.14, 0.5, NAVY),
    spot(0.44, 0.24, 0.24, STEEL),
    ['box', 0.44, MID + 0.11, 0, 0.2, 0.08, 0.08, DARK, 'axis0'],
  ],
  axle: [
    spot(0, 0.9, 0.22, NAVY),
    ...each([-0.41, 0.41], (x) => [spot(x, 0.18, 0.46, CREAM)]),
    ...each([-0.41, 0.41], (x) => [['box', x, MID + 0.14, 0, 0.2, 0.1, 0.1, NAVY, 'axis0']]),
    ['box', 0, MID + 0.09, 0, 0.66, 0.07, 0.07, GOLD, 'axis0'],
  ],
  gear: gear(0),
  'gear.1': gear(22.5),
  fan: [
    spot(-0.2, 0.5, 0.2, STEEL),
    ...round(4, (a) => [['ball', 0.12, MID + 0.5, 0, 0.1, 0.84, 0.42, '', `axis${a}`]]),
    spot(0.14, 0.24, 0.32, AMBER),
    ['ball', 0.26, MID, 0, 0.2, 0.28, 0.28, AMBER],
  ],
  glowlamp: [
    ['box', 0, 0.2, 0, 0.96, 0.4, 0.96, ''],
    ['drum', 0, 0.43, 0, 0.74, 0.1, 0.74, DARK],
    ['dome', 0, 0.68, 0, 0.62, 0.5, 0.62, '#ffd24a', 'lit'],
  ],
  pulley: [
    ['box', 0, 0.9, 0, 0.8, 0.18, 0.8, ''],
    ...each([-0.28, 0.28], (z) => [['box', 0, 0.62, z, 0.42, 0.66, 0.12, '']]),
    ['peg', 0, 0.55, 0, 0.56, 0.3, 0.56, AMBER, 'dial'],
    ['peg', 0, 0.55, 0, 0.16, 0.74, 0.16, STEEL, 'dial'],
    ...each([-0.16, 0.16], (x) => [['chip', x, 0.55, 0, 0.1, 0.1, 0.34, CREAM, 'reel']]),
    ['peg', 0, 0.55, 0, 0.1, 1, 0.1, '#8d7355', 'rope'],
    ['bead', 0, 0.06, 0, 0.26, 0.2, 0.26, AMBER, 'hook'],
  ],
  belt: [
    ['box', 0, 0.42, 0, 0.98, 0.5, 0.78, NAVY],
    ...each([-0.44, 0.44], (z) => [['box', 0, 0.74, z, 1, 0.34, 0.1, AMBER]]),
    ...each([-0.3, 0.3], (x) => each([-0.47, 0.47], (z) => [['peg', x, 0.74, z, 0.2, 0.08, 0.2, INK, 'dial']])),
    ...each([-0.36, 0.36], (x) => each([-0.3, 0.3], (z) => [['chip', x, 0.1, z, 0.16, 0.2, 0.16, INK]])),
    ['box', 0, 0.86, 0, 1, 0.2, 0.78, INK],
    ...each([0, 1, 2, 3], (n) => [['chip', 0, 0.962, 0, 0.1, 0.04, 0.7, '#f5ecdf', `slat${n}`]]),
  ],
  crate: [
    ['box', 0, 0.38, 0, 0.72, 0.72, 0.72, ''],
    ...each([-0.3, 0.3], (x) => [['box', x, 0.38, 0, 0.14, 0.76, 0.76, CREAM]]),
    ['box', 0, 0.38, 0, 0.76, 0.14, 0.76, CREAM],
    ['chip', 0, 0.75, 0, 0.3, 0.04, 0.2, INK],
  ],
  battery: [
    ['drum', 0, 0.44, 0, 0.84, 0.86, 0.84, AMBER],
    ['drum', 0, 0.2, 0, 0.87, 0.3, 0.87, INK],
    ['peg', 0, 0.92, 0, 0.36, 0.14, 0.36, STEEL],
    ...each([-0.43, 0.43], (z) => [
      ['chip', 0, 0.6, z, 0.3, 0.09, 0.06, CREAM],
      ['chip', 0, 0.6, z, 0.09, 0.3, 0.06, CREAM],
    ]),
    ...each([-0.43, 0.43], (x) => [
      ['chip', x, 0.6, 0, 0.06, 0.09, 0.3, CREAM],
      ['chip', x, 0.6, 0, 0.06, 0.3, 0.09, CREAM],
    ]),
  ],
  wire: [...wire(3)],
  ...WIRES,
  sensor: [
    ['box', 0, 0.16, 0, 0.72, 0.32, 0.72, ''],
    ['peg', 0, 0.4, 0, 0.2, 0.2, 0.2, STEEL],
    ['ball', 0, 0.66, 0, 0.56, 0.5, 0.56, CREAM],
    ...each([0, 1, 2, 3], (n) => {
      const a = (n * Math.PI) / 2;
      return [['bulb', Math.cos(a) * 0.22, 0.68, Math.sin(a) * 0.22, 0.24, 0.24, 0.24, '#ff6a5c', 'eye']];
    }),
  ],
  bulb: [
    ['peg', 0, 0.1, 0, 0.6, 0.2, 0.6, INK],
    ['peg', 0, 0.27, 0, 0.4, 0.2, 0.4, STEEL],
    ['bulb', 0, 0.62, 0, 0.72, 0.72, 0.72, '', 'shine'],
  ],
  disco: [
    ['peg', 0, 0.06, 0, 0.56, 0.12, 0.56, INK],
    ['peg', 0, 0.22, 0, 0.12, 0.3, 0.12, STEEL],
    ['ball', 0, 0.64, 0, 0.62, 0.62, 0.62, '#6e5aa8'],
    ...each([-1, 0, 1], (row) =>
      each([0, 1, 2, 3, 4, 5], (n) => {
        const a = ((n + row / 2) * Math.PI) / 3,
          far = row ? 0.24 : 0.3;
        return [
          [
            'bulb',
            Math.cos(a) * far,
            0.64 + row * 0.19,
            Math.sin(a) * far,
            0.16,
            0.16,
            0.16,
            '#ffffff',
            `party${n + row * 2 + 2}`,
          ],
        ];
      }),
    ),
  ],
  bell: [
    ['box', 0, 0.05, 0, 0.7, 0.1, 0.5, INK],
    ...each([-0.38, 0.38], (x) => [['chip', x, 0.48, 0, 0.1, 0.92, 0.16, INK]]),
    ['chip', 0, 0.92, 0, 0.86, 0.1, 0.18, INK],
    ['dome', 0, 0.62, 0, 0.5, 0.44, 0.5, BRASS, 'ding'],
    ['peg', 0, 0.38, 0, 0.6, 0.09, 0.6, BRASS, 'ding'],
    ['bead', 0, 0.3, 0, 0.16, 0.16, 0.16, '#b9791f', 'ding'],
  ],
};
