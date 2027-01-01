// Elephant, unicorn, owl and monster.
import { coats, cut, egg, hose, inside, ink, limb, melt, mix, noise, part, step } from './clay.mjs';
import { beast, ears, locks } from './beast.mjs';

const side = (f) => (p) => f([Math.abs(p[0]), p[1], p[2]]);

export function elephant() {
  const skull = melt(
    0.16,
    egg([0, 0.34, -0.24], [0.98, 0.98, 0.92]),
    egg([0.34, 0.86, 0.02], [0.4, 0.36, 0.46]),
    egg([0.5, -0.12, 0.12], [0.44, 0.48, 0.5]),
    limb([0, 0.34, 0.56], [0, 0.0, 0.8], 0.3, 0.27),
    egg([0, -0.56, 0.46], [0.32, 0.22, 0.36]),
    limb([0.2, 0.5, 0.6], [0.54, 0.46, 0.5], 0.09, 0.08),
  );
  const coat = coats(
    '#8f97a6',
    ['#a9b0bd', (p) => step(0.4, 0.9, p[1]) * 0.5],
    ['#747c8c', (p) => step(-0.2, -0.9, p[1]) * 0.6],
    ['#d3a3a5', (p) => inside(egg([0, -0.2, 0.9], [0.3, 0.2, 0.3]), 0.2)(p) * 0.25],
  );
  const long = 1.5,
    // Straight down; on the tablet it is bent. Rings all the way, two nostrils at the end.
    body = (p) => {
      const t = -p[1] / long,
        r = mix(0.27, 0.125, step(0, 1, Math.min(1, t))) * (1 + 0.035 * Math.sin(p[1] * 42)),
        d = Math.hypot(p[0], p[2]) - r;
      return p[1] > 0 ? Math.hypot(p[0], p[1], p[2]) - 0.27 : t > 1 ? Math.hypot(p[0], p[1] + long, p[2]) - r * 0.98 : d;
    },
    tip = cut(
      0.02,
      cut(0.02, body, egg([0.05, -long - 0.12, 0.02], [0.036, 0.1, 0.045])),
      egg([-0.05, -long - 0.12, 0.02], [0.036, 0.1, 0.045]),
    );
  const trunk = part({
    name: 'trunk',
    kind: 'wrinkled',
    shape: tip,
    colour: coats('#8f97a6', ['#c99a9c', (p) => step(-1.3, -1.6, p[1]) * 0.7]),
    cell: 0.036,
    low: [-0.4, -1.8, -0.4],
    high: [0.4, 0.35, 0.4],
    reach: 0.14,
  });
  trunk.at = [0, -0.04, 0.86];
  const tusk = (s) =>
    part({
      name: s < 0 ? 'tuskL' : 'tuskR',
      kind: 'wet',
      shape: hose(
        [
          [0.34 * s, -0.24, 0.62, 0.075],
          [0.4 * s, -0.5, 0.86, 0.07],
          [0.4 * s, -0.6, 1.12, 0.05],
          [0.36 * s, -0.55, 1.34, 0.014],
        ],
        0.03,
      ),
      colour: coats('#fdf4de', ['#e0c498', (p) => step(0.85, 0.6, p[2])]),
      cell: 0.026,
      low: [-0.6, -0.9, 0.4],
      high: [0.6, 0, 1.5],
      reach: 0.15,
    });
  return beast({
    skull,
    kind: 'wrinkled',
    coat,
    eye: { at: [0.47, 0.3, 0.54], r: 0.19, look: { iris: ['#8a5a30', '#2c170a'], lid: '#8a92a2', out: 0.3 } },
    rim: '#4a4f5c',
    lips: { y: -0.4, at: (x) => -0.42 + 0.35 * x * x },
    hole: { at: [0, -0.5, 0.3], r: [0.24, 0.14, 0.3] },
    tongue: { z: 0.42, wide: 0.17, colour: '#e8788c' },
    more: [
      trunk,
      tusk(1),
      tusk(-1),
      ...ears({
        at: [0.86, 0.4, -0.2],
        kind: 'wrinkled',
        shape: (p) => {
          const w = 0.06 * Math.sin(p[1] * 5.5 + p[0] * 2) + 0.05 * Math.sin(p[0] * 7);
          return (
            melt(
              0.12,
              egg([1.4, 0.5, -0.22 + w], [0.66, 0.74, 0.075], [0, 0.16, 0.06]),
              egg([1.3, -0.06, -0.2 + w], [0.46, 0.5, 0.07], [0, 0.16, 0]),
            )(p) * 0.8
          );
        },
        coat: (p, n) => {
          const c = coat(p, n),
            t = step(1.08, 0.72, Math.hypot((p[0] - 1.4) / 0.5, (p[1] - 0.4) / 0.62)) * step(0.1, 0.5, n[2]) * 0.85;
          return c.map((v, i) => mix(v, ink('#dca3a6')[i], t));
        },
        box: 1.5,
        cell: 0.05,
      }),
    ],
    words: { ear: { lift: 0.06, loose: 0.3, flap: 1 } },
  });
}
export function unicorn() {
  const skull = melt(
    0.16,
    egg([0, 0.36, -0.2], [0.84, 0.94, 0.88]),
    egg([0.36, -0.06, 0.16], [0.44, 0.5, 0.5]),
    limb([0, 0.36, 0.44], [0, -0.16, 1.0], 0.34, 0.2),
    melt(0.08, egg([0.1, -0.2, 1.06], [0.15, 0.17, 0.2]), egg([0, -0.28, 1.06], [0.17, 0.12, 0.18])),
    limb([0, -0.52, 0.5], [0, -0.44, 0.98], 0.22, 0.15),
    egg([0, -0.5, 0.24], [0.46, 0.34, 0.5]),
  );
  const holes = egg([0.165, -0.13, 1.2], [0.022, 0.045, 0.05], [0, 0, -0.5]);
  const coat = coats(
    '#fbf6fa',
    ['#f2dcea', (p) => step(0.2, -0.7, p[1]) * 0.6],
    ['#f8d3e0', side(inside(egg([0, -0.28, 1.14], [0.3, 0.2, 0.26]), 0.16))],
    ['#f7c2d6', side(inside(egg([0.52, 0.0, 0.5], [0.16, 0.12, 0.3]), 0.12))],
    ['#8c4a63', side(inside(holes, 0.03))],
  );
  const rainbow = ['#ff6fa8', '#ff9a5a', '#ffd34d', '#6fdc8c', '#55c3f5', '#a07bf0'].map(ink);
  const list = [];
  let seed = 11;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // A fringe over the brow, and a mane that falls on both sides.
  for (let i = 0; i < 9; i += 1) {
    const s = (i - 4) / 4;
    list.push({
      tone: (i * 5) / 8,
      points: [
        [s * 0.2, 1.24, 0.1, 0.13],
        [s * 0.34, 1.16, 0.42, 0.13],
        [s * 0.5 + 0.03, 0.9, 0.62, 0.1],
        [s * 0.58 + 0.06, 0.62 + Math.abs(s) * 0.1, 0.72, 0.025],
      ],
    });
  }
  for (const s of [-1, 1])
    for (let i = 0; i < 15; i += 1) {
      const t = i / 14,
        y = 1.2 - t * 1.25,
        x = s * (0.52 + 0.42 * Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.55)),
        l = 0.75 + r() * 0.35;
      list.push({
        tone: t * 5,
        points: [
          [x * 0.8, y, -0.26 - t * 0.1, 0.16],
          [x * 1.12 + s * 0.14, y - l * 0.3, -0.2 + r() * 0.16, 0.16],
          [x * 1.2 + s * (0.16 + r() * 0.12), y - l * 0.75, -0.14 + r() * 0.16, 0.12],
          [x * 1.18 + s * (0.02 + r() * 0.2), y - l * 1.15, -0.08, 0.025],
        ],
      });
    }
  const made = list.map(({ tone, points }) => ({
    tone,
    one: melt(0.02, ...points.slice(1).map((b, i) => limb(points[i].slice(0, 3), b.slice(0, 3), points[i][3], b[3]))),
  }));
  const mane = locks({
    list,
    length: () => 0.1,
    coat: (p) => {
      let best = 0,
        near = 9;
      for (const { tone, one } of made) {
        const d = one(p);
        if (d < near) [near, best] = [d, tone];
      }
      // One colour runs softly into the next.
      const low1 = Math.floor(best),
        a = rainbow[low1].map((v, i) => mix(v, rainbow[Math.min(5, low1 + 1)][i], best - low1)),
        n = noise(p[0] * 7, p[1] * 2, p[2] * 7);
      return a.map((v) => v * (0.72 + 0.4 * n));
    },
    low: [-1.7, -1.5, -0.9],
    high: [1.7, 1.7, 1.1],
    around: side(skull),
  });
  const horn = part({
    name: 'horn',
    kind: 'metal',
    shape: (p) => {
      const t = (p[1] - 1.0) / 1.15,
        z = 0.42 + t * 0.34,
        r0 = mix(0.145, 0.012, Math.min(1, Math.max(0, t))),
        a = Math.atan2(p[2] - z, p[0]),
        w = 0.16 * r0 * Math.sin(a * 1 - p[1] * 26);
      return Math.max((Math.hypot(p[0], p[2] - z) - r0 - w) * 0.8, 0.85 - p[1], p[1] - 2.15);
    },
    colour: coats('#ffcf5a', ['#fff0b8', (p) => step(1.5, 2.1, p[1])]),
    cell: 0.03,
    low: [-0.3, 0.8, 0.1],
    high: [0.3, 2.2, 1.1],
    reach: 0.1,
  });
  return beast({
    skull: cut(0.03, skull, holes),
    coat,
    length: (p) => 0.03 + 0.05 * step(0.4, 0, p[2]),
    eye: { at: [0.45, 0.36, 0.47], r: 0.235, look: { iris: ['#a070ea', '#3a1a78'], lid: '#f3d3e6', big: 0.95, out: 0.34 } },
    rimWide: 0.06,
    rim: '#4b2950',
    wide: 0.3,
    lips: { y: -0.36, at: (x) => -0.345 + 1.1 * x * x },
    hole: { at: [0, -0.45, 0.56], r: [0.17, 0.11, 0.42] },
    tongue: { z: 0.8, wide: 0.13, deep: 0.12, colour: '#ef7c9a' },
    teeth: {
      up: [0.04, 0.12].map((x) => egg([x, -0.39, 1.02], [0.036, 0.055, 0.03])),
      low: [0.04, 0.11].map((x) => egg([x, -0.44, 0.94], [0.032, 0.045, 0.028])),
    },
    more: [
      mane,
      horn,
      ...ears({
        at: [0.5, 1.1, -0.1],
        shape: melt(
          0.05,
          egg([0.6, 1.3, -0.08], [0.16, 0.34, 0.12], [0, 0, -0.25]),
          limb([0.62, 1.4, -0.08], [0.7, 1.7, -0.06], 0.1, 0.02),
        ),
        hollow: egg([0.6, 1.32, 0.06], [0.1, 0.26, 0.1], [0, 0, -0.25]),
        coat,
        inner: '#f6b7cd',
        length: () => 0.04,
      }),
    ],
    words: { ear: { lift: 0.2, loose: 0.3 } },
  });
}
export function owl() {
  const disc = egg([0.38, 0.24, 0.5], [0.47, 0.53, 0.34]);
  const skull = melt(
    0.14,
    egg([0, 0.24, -0.22], [1.04, 1.06, 0.94]),
    disc,
    egg([0, -0.5, 0.2], [0.72, 0.5, 0.56]),
    limb([0.08, 0.62, 0.7], [0.56, 0.98, 0.36], 0.11, 0.08),
  );
  const brown = ink('#8a5a30'),
    dark = ink('#4a2c17'),
    cream = ink('#f4e0bd'),
    pale = ink('#fff6e2');
  const coat = (p) => {
    const q = [Math.abs(p[0]), p[1], p[2]],
      n = noise(p[0] * 9, p[1] * 5, p[2] * 9),
      spots = step(0.55, 0.72, n);
    let c = brown.map((v, i) => mix(v, dark[i], spots));
    c = c.map((v, i) => mix(v, cream[i], step(0.62, 0.8, noise(p[0] * 7 + 9, p[1] * 6, p[2] * 7)) * 0.7));
    const e = Math.hypot(q[0] - 0.38, q[1] - 0.24) / 0.44,
      d = p[2] > 0.3 ? step(1.02, 0.9, e) : 0;
    c = c.map((v, i) => mix(v, mix(pale[i], cream[i], step(0.4, 1, e)), d));
    const ring = p[2] > 0.3 ? step(0.1, 0.03, Math.abs(e - 1.02)) : 0;
    c = c.map((v, i) => mix(v, dark[i], ring * 0.9));
    const chest = step(-0.5, -0.7, p[1]);
    return c.map((v, i) => mix(v, cream[i], chest * 0.6 * (1 - spots)));
  };
  const beak = melt(
    0.05,
    limb([0, 0.16, 0.9], [0, 0.0, 1.13], 0.12, 0.1),
    limb([0, 0.0, 1.13], [0, -0.22, 1.1], 0.1, 0.018),
    egg([0.05, 0.06, 0.96], [0.09, 0.14, 0.16]),
  );
  const made = beast({
    skull,
    coat,
    length: (p) => 0.06 + 0.12 * step(0.5, 0.1, p[2]),
    comb: (p) => {
      if (p[2] < 0.35 || p[1] < -0.35) return [p[0] * 0.3, -1, 0];
      return [p[0] - Math.sign(p[0]) * 0.38, p[1] - 0.24, 0];
    },
    line1: 0,
    wide: 0.13,
    eye: { at: [0.38, 0.25, 0.61], r: 0.275, look: { iris: ['#ffb51f', '#d4650a'], lid: '#c99a63', big: 0.93, out: 0.1 } },
    rimWide: 0.03,
    nose: {
      shape: beak,
      colour: '#f0b23a',
      coat: coats('#eda62c', ['#7a5414', (p) => step(-0.08, -0.22, p[1]) * 0.7]),
      mid: [0, 0.1, 0.9],
    },
    lips: { y: -0.14, at: () => -0.13 },
    hole: { at: [0, -0.2, 0.62], r: [0.1, 0.08, 0.28] },
    hinge: [0, -0.1, 0.3],
    tongue: { z: 0.72, wide: 0.07, deep: 0.05, colour: '#ef7c8c' },
    more: ears({
      at: [0.56, 1.0, 0.06],
      shape: limb([0.56, 0.98, 0.08], [0.92, 1.62, -0.04], 0.2, 0.02),
      coat: (p) => brown.map((v, i) => mix(v, dark[i], step(1.1, 1.5, p[1]))),
      length: () => 0.15,
      lean: [0.5, 1, 0],
    }),
    words: { ear: { lift: 0.35, loose: 0.3 }, jawOpen: 0.5 },
  });
  return made;
}
export function monster() {
  const skull = melt(
    0.18,
    egg([0, 0.2, -0.2], [1.12, 1.12, 0.96]),
    egg([0.5, -0.5, 0.1], [0.62, 0.52, 0.66]),
    egg([0, 0.34, 0.5], [0.52, 0.5, 0.36]),
  );
  const a = ink('#1fb8b4'),
    b = ink('#1a5fc0'),
    c = ink('#8ff0d0');
  const coat = (p) => {
    const t = step(-0.3, 1.2, p[1] + (noise(p[0] * 3, p[1] * 3, p[2] * 3) - 0.5) * 0.5),
      u = step(0.0, -0.9, p[1]) * 0.7,
      s = step(0.68, 0.74, noise(p[0] * 2.3 + 4, p[1] * 2.3, p[2] * 2.3)) * (p[2] < 0.4 ? 1 : 0);
    const base = a.map((v, i) => mix(mix(v, b[i], t), c[i], u)),
      spot = ink('#7a3fd0');
    return base.map((v, i) => mix(v, spot[i], s));
  };
  const horns = [-1, 1].map((s) =>
    part({
      name: s < 0 ? 'hornL' : 'hornR',
      kind: 'wet',
      shape: (p) =>
        hose(
          [
            [0.52 * s, 0.9, 0.05, 0.19],
            [0.86 * s, 1.24, 0.1, 0.15],
            [0.98 * s, 1.62, 0.16, 0.09],
            [0.86 * s, 1.92, 0.22, 0.015],
          ],
          0.04,
        )(p) +
        0.008 * Math.sin(p[1] * 38),
      colour: coats('#ffe2a8', ['#c87a3a', (p) => step(1.3, 1.0, p[1])]),
      cell: 0.036,
      low: [-1.3, 0.6, -0.4],
      high: [1.3, 2.1, 0.6],
      reach: 0.2,
    }),
  );
  return beast({
    skull,
    coat,
    length: (p) => 0.14 + 0.14 * step(0.5, -0.1, p[2]),
    comb: (p) => [p[0] * 0.5, p[1] > 0.5 ? 0.8 : -0.9, 0.1],
    wide: 0.74,
    line1: 0.03,
    eye: { at: [0, 0.36, 0.55], r: 0.47, look: { iris: ['#ffcf3a', '#e8541f'], lid: '#1c93a8', big: 0.7 } },
    rimWide: 0.04,
    rim: '#0f3d55',
    lips: { y: -0.38, at: (x) => -0.44 + 0.34 * x * x },
    hole: { at: [0, -0.56, 0.36], r: [0.54, 0.22, 0.36] },
    tongue: { z: 0.5, wide: 0.32, deep: 0.22, colour: '#ff6f9a' },
    teeth: {
      up: [0.1, 0.28].map((x) => limb([x, -0.38, 0.78 - x * 0.15], [x, -0.52, 0.78 - x * 0.15], 0.07, 0.035)),
      low: [limb([0.38, -0.56, 0.66], [0.4, -0.22, 0.78], 0.085, 0.014)],
      cell: 0.03,
    },
    more: horns,
    cell: 0.056,
    words: { jawOpen: 0.4 },
  });
}
