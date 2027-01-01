// T. rex, shark and frog.
import { both, coats, cut, egg, inside, ink, limb, melt, mix, noise, part, step } from './clay.mjs';
import { beast, wavy } from './beast.mjs';

const side = (f) => (p) => f([Math.abs(p[0]), p[1], p[2]]);

export function dino() {
  const skull = melt(
    0.12,
    egg([0, 0.3, -0.24], [0.92, 0.9, 0.92]),
    egg([0.46, -0.1, 0.06], [0.44, 0.54, 0.56]),
    limb([0.2, 0.2, 0.5], [0.2, 0.06, 1.16], 0.28, 0.2),
    limb([0, 0.12, 0.5], [0, 0.02, 1.14], 0.3, 0.2),
    limb([0, -0.58, 0.3], [0, -0.48, 1.02], 0.2, 0.15),
    limb([0.3, -0.18, 0.4], [0.24, -0.14, 1.12], 0.23, 0.19),
    limb([0.26, -0.58, 0.3], [0.17, -0.48, 1.0], 0.2, 0.17),
    limb([0.24, 0.5, 0.74], [0.62, 0.68, 0.42], 0.11, 0.17),
    egg([0.15, 0.22, 1.2], [0.11, 0.09, 0.12]),
    ...[0, 1, 2, 3, 4].map((i) =>
      egg([0, 1.18 - i * 0.02 - (i > 2 ? (i - 2) * 0.1 : 0), 0.24 - i * 0.26], [0.05, 0.15 - Math.abs(i - 2) * 0.02, 0.11]),
    ),
  );
  const nostril = egg([0.15, 0.23, 1.33], [0.05, 0.035, 0.06], [0, 0, 0.4]),
    stripe = [
      limb([0, 1.3, 0.3], [0.5, 0.98, 0.1], 0.07, 0.015),
      limb([0, 1.3, 0.0], [0.72, 0.84, -0.06], 0.08, 0.015),
      limb([1.1, 0.5, -0.2], [0.72, 0.36, 0.36], 0.08, 0.012),
      limb([1.1, 0.16, -0.14], [0.74, 0.08, 0.36], 0.08, 0.012),
      limb([1.0, -0.2, -0.1], [0.72, -0.16, 0.36], 0.075, 0.012),
      limb([0, 0.42, 0.98], [0.28, 0.24, 0.92], 0.035, 0.012),
      limb([0, 0.55, 0.78], [0.2, 0.4, 0.8], 0.035, 0.012),
    ],
    base = coats(
      '#6a9a3e',
      ['#a9b950', (p) => step(0.3, -0.2, p[1]) * 0.75],
      ['#2f6a3c', (p) => step(0.35, 1.0, p[1]) * 0.9],
      ['#c98a3a', side(inside(limb([0.24, 0.5, 0.76], [0.62, 0.7, 0.44], 0.1, 0.14), 0.1))],
      ['#e8dfa4', (p) => step(-0.36, -0.62, p[1])],
      ['#d9c98a', side(inside(limb([0.3, -0.3, 0.6], [0.16, -0.32, 1.14], 0.07, 0.07), 0.08))],
    ),
    black = ink('#26402a'),
    teal = ink('#1d1a16');
  const coat = (p) => {
    const c = base(p),
      q = wavy([Math.abs(p[0]), p[1], p[2]], 0.05, 6),
      t = step(0.04, -0.01, Math.min(...stripe.map((s) => s(q)))) * 0.85,
      h = step(0.02, -0.01, nostril(q));
    return c.map((v, i) => mix(mix(v, black[i], t), teal[i], h));
  };
  const lip = (x) => -0.36 + 0.32 * x * x,
    row = (up) =>
      Array.from({ length: 8 }, (_, i) => {
        const t = i / 7,
          x = 0.07 + 0.33 * Math.sin(Math.min(1, t * 1.3) * Math.PI * 0.5),
          z = 1.2 - 0.72 * t * t - 0.04,
          l = (up ? 0.2 : 0.14) * (i % 2 ? 0.75 : 1) * (1 - t * 0.35);
        return up
          ? limb([x, lip(x) + 0.04, z], [x * 0.98, lip(x) - l, z + 0.012], 0.05, 0.006)
          : limb([x * 0.9, lip(x) - 0.1, z - 0.1], [x * 0.9, lip(x) + l * 0.35, z - 0.09], 0.032, 0.006);
      });
  return beast({
    skull: cut(0.02, skull, nostril),
    kind: 'scales',
    coat,
    wide: 0.5,
    eye: {
      at: [0.45, 0.38, 0.56],
      r: 0.215,
      look: { iris: ['#ffc425', '#c2500a'], lid: '#4f8a38', slit: 1, out: 0.3, slant: 0.22 },
    },
    rim: '#1f3320',
    lips: { y: -0.36, at: lip },
    hinge: [0, -0.2, -0.05],
    hole: { at: [0, -0.46, 0.62], r: [0.26, 0.15, 0.5] },
    tongue: { z: 0.78, wide: 0.17, deep: 0.16, colour: '#e0607a' },
    teeth: { up: row(true), low: row(false), cell: 0.02 },
    cell: 0.042,
    words: { jawOpen: 0.42 },
  });
}
export function shark() {
  const skull = melt(
    0.14,
    egg([0, 0.28, -0.22], [1.0, 1.0, 0.94]),
    egg([0.42, -0.28, 0.1], [0.54, 0.5, 0.58]),
    limb([0, 0.34, 0.5], [0, 0.2, 1.16], 0.48, 0.15),
    egg([0, -0.62, 0.36], [0.5, 0.26, 0.42]),
  );
  const belly = ink('#f6f8f8');
  const top = coats('#5b7f9e', ['#6f97b6', (p) => step(0.3, -0.1, p[1]) * 0.6], ['#3c5c78', (p) => step(0.5, 1.2, p[1])]),
    gills = [0, 1, 2].map((i) =>
      limb([0.98 - i * 0.015, 0.16, 0.06 - i * 0.16], [0.94 - i * 0.02, -0.26, 0.14 - i * 0.16], 0.03, 0.02),
    ),
    holes = egg([0.14, 0.24, 1.2], [0.03, 0.03, 0.05]);
  const coat = (p) => {
    const q = [Math.abs(p[0]), p[1], p[2]],
      edge = 0.0 + 0.1 * Math.sin(q[0] * 6) - 0.12 * step(0.7, 0, p[2]),
      t = step(0.05, -0.05, p[1] - edge),
      g = step(0.02, -0.02, Math.min(...gills.map((f) => f(q)), holes(q)));
    return top(p)
      .map((v, i) => mix(v, belly[i], t))
      .map((v, i) => mix(v, ink('#25384a')[i], g));
  };
  const lip = (x) => -0.32 + 0.42 * x * x,
    row = (up, back = 0) =>
      Array.from({ length: 6 }, (_, i) => {
        const a = ((i + 0.5 - (back ? 0.5 : 0)) / 6) * 1.2,
          x = Math.sin(a) * (0.5 - back * 0.07),
          z = 0.16 + Math.cos(a) * (0.64 - back * 0.1) + 0.03;
        return up
          ? limb([x, lip(x) + 0.03, z], [x * 0.98, lip(x) - 0.14, z + 0.01], 0.066, 0.004)
          : limb([x * 0.94, lip(x) - 0.17, z - 0.06], [x * 0.94, lip(x) - 0.02, z - 0.05], 0.05, 0.004);
      });
  const fin = part({
    name: 'fin',
    kind: 'skin',
    shape: both(
      0.05,
      (p) => (Math.hypot(p[0] * 6, 0) - 0.5) / 6 + 0.02 * Math.max(0, p[1] - 1),
      cut(0.04, limb([0, 1.0, 0.1], [0, 1.95, -0.62], 0.46, 0.06), egg([0, 1.55, -0.98], [0.5, 0.52, 0.5])),
    ),
    colour: top,
    cell: 0.042,
    low: [-0.3, 0.7, -1.2],
    high: [0.3, 2.1, 0.7],
    reach: 0.3,
  });
  return beast({
    skull,
    kind: 'skin',
    coat,
    wide: 0.6,
    eye: { at: [0.55, 0.34, 0.52], r: 0.2, look: { iris: ['#2c4b66', '#0a141d'], lid: '#4e7391', big: 1.0, out: 0.5 } },
    rim: '#1c2d3c',
    lips: { y: -0.3, at: lip },
    hinge: [0, -0.3, -0.2],
    hole: { at: [0, -0.48, 0.3], r: [0.46, 0.2, 0.44] },
    tongue: { z: 0.42, wide: 0.24, deep: 0.26, colour: '#d9607a' },
    teeth: { up: row(true), low: row(false), cell: 0.022 },
    more: [fin],
    words: { jawOpen: 0.46 },
  });
}
export function frog() {
  const skull = melt(
    0.14,
    egg([0, 0.1, -0.2], [1.08, 0.86, 0.9]),
    egg([0.44, -0.2, 0.2], [0.64, 0.46, 0.6]),
    egg([0, 0.02, 0.5], [0.56, 0.34, 0.4]),
    egg([0.52, 0.86, 0.16], [0.35, 0.35, 0.35]),
  );
  const holes = egg([0.1, 0.16, 0.89], [0.025, 0.02, 0.05]);
  const base = coats(
      '#62b53a',
      ['#8ed44c', (p) => step(0.4, 0.0, p[1]) * step(-0.1, 0.5, p[2])],
      ['#3c8f33', (p) => step(0.3, -0.5, p[2]) * 0.7],
      ['#f3f0c0', (p) => step(-0.24, -0.42, p[1])],
    ),
    dark = ink('#2b6a2a');
  const coat = (p) => {
    const q = [Math.abs(p[0]), p[1], p[2]],
      s = step(0.64, 0.7, noise(q[0] * 3.4 + 2, q[1] * 3.4, q[2] * 3.4)) * step(0, 0.2, p[1]) * 0.8,
      h = step(0.02, 0, holes(q));
    return base(p).map((v, i) => mix(mix(v, dark[i], s), 0.02, h));
  };
  return beast({
    skull,
    kind: 'skin',
    coat,
    eye: {
      at: [0.53, 0.88, 0.27],
      r: 0.27,
      look: { iris: ['#ffd23f', '#b8620c'], lid: '#58a834', big: 0.9, slit: 0, out: 0.22 },
    },
    rim: '#2a5a22',
    rimWide: 0.02,
    wide: 0.86,
    line1: 0.018,
    lips: { y: -0.22, at: (x) => -0.27 + 0.28 * x * x },
    hinge: [0, -0.16, -0.2],
    hole: { at: [0, -0.36, 0.2], r: [0.62, 0.13, 0.42] },
    tongue: { z: 0.5, wide: 0.3, deep: 0.17, colour: '#f2738c' },
    words: { jawOpen: 0.36 },
  });
}
