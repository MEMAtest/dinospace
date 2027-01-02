// What the moving parts look like. Their front is along +x, and so is every shaft, half way up.
// `axis<deg>`: goes round the shaft, and starts that far round. `shaft`: a round thing on the shaft itself.
import { each } from './blockKitParts.js';
import { DARK, GOLD, STEEL } from './blockPaint.js';

const CREAM = '#f5ecdf';
const NAVY = '#5d76ad';
const AMBER = '#f7b52c';
const MID = 0.49;
const round = (n, make, from = 0) => Array.from({ length: n }, (_, i) => make(from + (i * 360) / n)).flat();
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
};
