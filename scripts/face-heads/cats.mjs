// Lion and tiger.
import { coats, egg, inside, ink, limb, melt, mix, noise, step } from './clay.mjs';
import { beast, ears, locks, wavy } from './beast.mjs';

const catSkull = melt(
  0.16,
  egg([0, 0.3, -0.22], [1.0, 0.95, 0.92]),
  egg([0.52, -0.16, 0.1], [0.44, 0.46, 0.5]),
  egg([0, 0.62, 0.38], [0.5, 0.34, 0.36]),
  limb([0, 0.42, 0.56], [0, 0.02, 0.94], 0.2, 0.16),
  melt(0.05, egg([0.17, -0.25, 0.84], [0.235, 0.215, 0.27]), egg([0, -0.1, 0.9], [0.17, 0.15, 0.2])),
  egg([0, -0.58, 0.62], [0.3, 0.2, 0.28]),
  egg([0, -0.62, 0.22], [0.54, 0.36, 0.52]),
  limb([0.24, 0.5, 0.58], [0.6, 0.56, 0.38], 0.1, 0.1),
);
const catNose = melt(
  0.05,
  egg([0, 0.02, 1.09], [0.155, 0.075, 0.09]),
  egg([0.085, -0.01, 1.07], [0.07, 0.06, 0.08]),
  limb([0, -0.02, 1.1], [0, -0.13, 1.08], 0.035, 0.016),
);
const catEye = { at: [0.38, 0.26, 0.6], r: 0.215 };
const catLips = {
  y: -0.4,
  // Like a flat w: up under the nose, down under the two pads, and up again at the corners.
  at: (x) => -0.335 - 0.115 * step(0.0, 0.17, x) + 0.2 * step(0.2, 0.48, x),
};
const fangs = {
  up: [
    limb([0.19, -0.36, 0.84], [0.185, -0.57, 0.86], 0.045, 0.012),
    ...[0.035, 0.1].map((x) => egg([x, -0.44, 0.9], [0.033, 0.06, 0.028])),
  ],
  low: [limb([0.14, -0.58, 0.76], [0.145, -0.47, 0.78], 0.038, 0.012)],
};
const dots = (p) => {
  const q = [Math.abs(p[0]), p[1], p[2]];
  let d = 0;
  for (const [x, y] of [
    [0.16, -0.17],
    [0.22, -0.24],
    [0.3, -0.18],
    [0.14, -0.28],
    [0.3, -0.29],
    [0.37, -0.23],
  ])
    d = Math.max(d, step(0.024, 0.014, Math.hypot(q[0] - x, q[1] - y)));
  return p[2] > 0.72 ? d : 0;
};
export function lion() {
  const gold = '#e0973a';
  const coat = coats(
    gold,
    ['#f0b55e', (p) => step(0.5, -0.3, p[1]) * 0.5],
    ['#c97a27', (p) => step(0.35, 0.95, p[1]) * 0.7 * (1 - step(0.25, 0.1, Math.abs(p[0])) * 0.3)],
    ['#fdf1da', (p) => inside(egg([0.18, -0.27, 0.9], [0.26, 0.2, 0.34]), 0.07)([Math.abs(p[0]), p[1], p[2]])],
    ['#fdf1da', (p) => inside(egg([0, -0.66, 0.62], [0.34, 0.24, 0.4]), 0.08)(p)],
    ['#fbe9c8', (p) => inside(egg([0.38, 0.06, 0.72], [0.2, 0.1, 0.25]), 0.07)([Math.abs(p[0]), p[1], p[2]]) * 0.9],
    ['#fbe3b6', (p) => inside(egg([0.34, 0.53, 0.68], [0.15, 0.07, 0.2]), 0.05)([Math.abs(p[0]), p[1], p[2]]) * 0.9],
    ['#5b3018', dots],
  );
  const list = [];
  let seed = 7;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // Three wreaths of locks, the last one the darkest and the longest.
  for (const [many, start, z, long, thick] of [
    [24, 0.9, 0.2, 0.5, 0.15],
    [25, 0.98, -0.1, 0.72, 0.19],
    [23, 0.92, -0.45, 0.95, 0.24],
  ])
    for (let i = 0; i < many; i += 1) {
      const a = ((i + r() * 0.7) / many) * Math.PI * 2,
        c = Math.cos(a),
        s = Math.sin(a),
        l = long * (0.82 + r() * 0.36) * (s < -0.2 ? 1.1 : 1),
        side = (r() - 0.5) * 0.35,
        x = c * start * 0.98,
        y = 0.16 + s * start * (s > 0 ? 0.98 : 0.95),
        out = (t, f) => [
          x + (c + -s * side * t) * l * t,
          y + (s + c * side * t) * l * t - 0.34 * l * t * t * (1 - Math.max(0, s) * 0.3),
          z - 0.16 * t * t + f,
        ];
      list.push({
        points: [
          [...out(0, 0), thick],
          [...out(0.4, 0.09), thick * 0.98],
          [...out(0.75, 0.05), thick * 0.7],
          [...out(1, -0.02), thick * 0.16],
        ],
      });
    }
  const mane = locks({
    list,
    length: (p) => 0.16 + 0.05 * step(0.8, 1.5, Math.hypot(p[0], p[1] - 0.1)),
    coat: (p) => {
      const d = Math.hypot(p[0], p[1] - 0.15),
        n = noise(p[0] * 4, p[1] * 4, p[2] * 4),
        a = ink('#d9812c'),
        b = ink('#8a3f15'),
        c = ink('#4f2110'),
        t = step(0.85, 1.45, d + (n - 0.5) * 0.4 - p[2] * 0.25),
        u = step(1.25, 1.85, d + (n - 0.5) * 0.3 - p[2] * 0.3);
      return a.map((v, i) => mix(mix(v, b[i], t), c[i], u));
    },
    cell: 0.072,
    low: [-2.1, -2.1, -1.2],
    high: [2.1, 2.1, 1],
    around: (p) => catSkull([Math.abs(p[0]), p[1], p[2]]),
  });
  return beast({
    skull: catSkull,
    coat,
    length: (p) => 0.035 + 0.05 * step(0.5, 0.0, p[2]) + 0.03 * step(-0.3, -0.7, p[1]),
    eye: { ...catEye, look: { iris: ['#f2b32c', '#8a4a0c'], lid: '#c98432' } },
    nose: { shape: catNose, colour: '#5c2e2a', mid: [0, -0.02, 1.05] },
    lips: catLips,
    thin: 0.026,
    cell: 0.037,
    teeth: fangs,
    more: [
      ...ears({
        at: [0.72, 0.98, -0.06],
        shape: melt(0.05, egg([0.78, 1.14, -0.04], [0.28, 0.29, 0.13], [0, 0, -0.5])),
        hollow: egg([0.77, 1.13, 0.12], [0.18, 0.2, 0.14], [0, 0, -0.5]),
        coat: coats('#c9782a', ['#3a2016', (p) => step(0.0, -0.1, p[2]) * 0.8]),
        inner: '#f6dcb8',
        length: () => 0.1,
      }),
      mane,
    ],
    words: {
      whiskers: [
        [0.26, -0.2, 1.0],
        [0.28, -0.26, 1.0],
        [0.26, -0.32, 0.98],
      ],
      whisker: '#fff8ea',
    },
  });
}
export function tiger() {
  const base = coats(
    '#ee7d1c',
    ['#f99a3a', (p) => step(0.5, -0.2, p[1]) * 0.5],
    ['#c95f12', (p) => step(0.5, 1.1, p[1]) * 0.6],
    ['#fffaf1', (p) => inside(egg([0.18, -0.27, 0.9], [0.27, 0.2, 0.36]), 0.06)([Math.abs(p[0]), p[1], p[2]])],
    ['#fffaf1', (p) => inside(egg([0, -0.72, 0.5], [0.6, 0.34, 0.6]), 0.1)(p)],
    ['#fffaf1', (p) => inside(egg([0.8, -0.32, 0.25], [0.34, 0.32, 0.42]), 0.1)([Math.abs(p[0]), p[1], p[2]])],
    ['#fffaf1', (p) => inside(egg([0.37, 0.5, 0.66], [0.2, 0.13, 0.22]), 0.05)([Math.abs(p[0]), p[1], p[2]])],
    ['#fffaf1', (p) => inside(egg([0.42, 0.05, 0.7], [0.2, 0.09, 0.25]), 0.05)([Math.abs(p[0]), p[1], p[2]])],
  );
  const s = (a, b, ra, rb) => limb(a, b, ra, rb),
    lines = [
      s([0.0, 1.3, 0.1], [0.0, 0.84, 0.6], 0.07, 0.02),
      s([0.34, 1.2, 0.1], [0.09, 0.8, 0.64], 0.06, 0.018),
      s([0.56, 1.0, 0.2], [0.14, 0.68, 0.7], 0.052, 0.016),
      s([0.2, 0.62, 0.76], [0.0, 0.58, 0.8], 0.03, 0.014),
      s([1.0, 0.7, -0.02], [0.62, 0.62, 0.52], 0.07, 0.016),
      s([1.1, 0.42, -0.02], [0.68, 0.36, 0.54], 0.075, 0.016),
      s([1.1, 0.12, 0.0], [0.66, 0.12, 0.6], 0.075, 0.016),
      s([1.06, -0.18, 0.1], [0.62, -0.08, 0.58], 0.07, 0.016),
      s([0.96, -0.48, 0.15], [0.56, -0.26, 0.58], 0.065, 0.016),
      s([0.76, -0.74, 0.2], [0.48, -0.46, 0.56], 0.055, 0.016),
    ],
    black = ink('#1d1414');
  const coat = (p, n) => {
    const c = base(p, n),
      q = wavy([Math.abs(p[0]), p[1], p[2]], 0.045, 6),
      d = Math.min(...lines.map((l) => l(q))),
      t = step(0.03, 0.0, d - 0.03),
      e = dots(p);
    return c.map((v, i) => mix(mix(v, black[i], t), black[i], e));
  };
  return beast({
    skull: catSkull,
    coat,
    length: (p) => 0.045 + 0.12 * step(0.45, 0.05, p[2]) * step(0.45, -0.3, p[1]) + 0.05 * step(-0.4, -0.8, p[1]),
    eye: { ...catEye, look: { iris: ['#e8c53a', '#6f7d16'], lid: '#e27a20' } },
    nose: { shape: catNose, colour: '#d9747a', mid: [0, -0.02, 1.05] },
    lips: catLips,
    thin: 0.026,
    cell: 0.037,
    teeth: fangs,
    more: ears({
      at: [0.66, 0.98, -0.1],
      shape: egg([0.72, 1.14, -0.08], [0.29, 0.31, 0.13], [0, 0, -0.45]),
      hollow: egg([0.71, 1.12, 0.09], [0.19, 0.21, 0.14], [0, 0, -0.45]),
      coat: coats('#e8781c', ['#1d1414', (p) => step(-0.02, -0.1, p[2]) * 0.95 + step(1.32, 1.4, p[1])]),
      inner: '#fff1e2',
      length: () => 0.085,
    }),
    words: {
      whiskers: [
        [0.26, -0.2, 1.0],
        [0.28, -0.26, 1.0],
        [0.26, -0.32, 0.98],
      ],
      whisker: '#ffffff',
    },
  });
}
