// A friendly doll. It wears the hats when there is no camera, and in the small pictures.
import { coats, egg, inside, limb, melt, noise, step } from './clay.mjs';
import { beast } from './beast.mjs';

const side = (f) => (p) => f([Math.abs(p[0]), p[1], p[2]]);
export function doll() {
  const skull = melt(
    0.1,
    egg([0, 0.12, -0.12], [0.82, 0.97, 0.66]),
    egg([0, 0.3, -0.3], [0.88, 0.94, 0.8]),
    egg([0.4, -0.22, 0.26], [0.32, 0.3, 0.3]),
    egg([0, -0.06, 0.6], [0.14, 0.12, 0.14]),
    egg([0, -0.52, 0.12], [0.56, 0.42, 0.54]),
    egg([0, -0.7, 0.34], [0.24, 0.16, 0.2]),
    egg([0.86, 0.06, -0.16], [0.12, 0.2, 0.13]),
  );
  const hair = (p) => step(0.0, 0.1, p[1] - 0.72 + Math.max(0, 0.25 - p[2]) * 1.05);
  return beast({
    skull,
    kind: 'fur',
    coat: coats(
      '#8d5a3b',
      ['#a86a4a', (p) => step(0.2, -0.3, p[1]) * 0.35],
      ['#b5604a', side(inside(egg([0.46, -0.16, 0.5], [0.17, 0.12, 0.2]), 0.14))],
      [
        '#a8503f',
        (p) =>
          step(0.05, 0.02, Math.abs(p[1] + 0.42 - 0.3 * p[0] * p[0])) * step(0.3, 0.24, Math.abs(p[0])) * step(0.3, 0.4, p[2]),
      ],
      ['#1d1310', side(inside(limb([0.2, 0.5, 0.5], [0.48, 0.5, 0.42], 0.035, 0.025), 0.03))],
      ['#1b1210', hair],
    ),
    length: (p) => 0.13 * hair(p) * (0.7 + 0.5 * noise(p[0] * 9, p[1] * 9, p[2] * 9)),
    comb: (p) => [p[0] * 0.4, 0.5, 0.1],
    eye: { at: [0.33, 0.24, 0.36], r: 0.165, look: { iris: ['#6a4024', '#21100a'], lid: '#84523a', big: 0.72, out: 0.1 } },
    rimWide: 0.02,
    rim: '#3a2018',
    wide: 0.32,
    line1: 0.012,
    thin: 0.012,
    lips: { y: -0.42, at: (x) => -0.44 + 0.4 * x * x },
    hole: { at: [0, -0.48, 0.28], r: [0.24, 0.12, 0.2] },
    tongue: { z: 0.34, wide: 0.14, deep: 0.1, colour: '#e8717f' },
    teeth: { up: [0.04, 0.12].map((x) => egg([x, -0.42, 0.5 - x * 0.2], [0.04, 0.045, 0.025])) },
    cell: 0.036,
  });
}
