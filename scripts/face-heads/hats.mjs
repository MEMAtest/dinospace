// Who he can be with his own face: superhero, astronaut, pirate, knight, pharaoh, king and wizard. And a robot.
import { ball, both, coats, cut, egg, hose, inside, ink, limb, melt, mix, moved, noise, part, shell, step } from './clay.mjs';
import { locks } from './beast.mjs';

const side = (f) => (p) => f([Math.abs(p[0]), p[1], p[2]]);
// His own head, as the tracker sees it. Whatever he wears lies outside of it.
const face = side(melt(0.1, egg([0, 0.08, -0.12], [0.8, 0.97, 0.66]), limb([0, 0.3, 0.46], [0, -0.08, 0.64], 0.07, 0.15))),
  skull = egg([0, 0.28, -0.34], [0.92, 1.02, 0.9]),
  GOLD = '#f2b632',
  hinge = [0, -0.3, -0.05];
const box =
  ([x, y, z], [a, b, c], r) =>
  (p) => {
    const u = Math.abs(p[0] - x) - a + r,
      v = Math.abs(p[1] - y) - b + r,
      w = Math.abs(p[2] - z) - c + r;
    return Math.hypot(Math.max(u, 0), Math.max(v, 0), Math.max(w, 0)) + Math.min(Math.max(u, v, w), 0) - r;
  };
// A ring that lies flat; `tilt` turns it about x.
const ring = ([x, y, z], wide, thick, tilt = 0, deep = 1) =>
  moved((p) => (Math.hypot(Math.hypot(p[0], p[2] / deep) - wide, p[1]) - thick) * 0.9, [x, y, z], [tilt, 0, 0]);
const star =
  ([x, y], r, n = 5) =>
  (p) => {
    const u = p[0] - x,
      v = p[1] - y,
      a = Math.atan2(u, v),
      k = (Math.PI * 2) / n,
      m = Math.abs(((a + Math.PI * 2 + k / 2) % k) - k / 2) / (k / 2);
    return Math.hypot(u, v) - r * mix(1, 0.42, m ** 0.8);
  };
// A round golden cord along the line where two surfaces meet. A painted edge would be ragged there.
const cord = (a, b, r, more = {}) =>
  part({
    name: 'cord',
    kind: 'metal',
    shape: (p) => Math.hypot(a(p), b(p)) - r,
    colour: coats(GOLD),
    cell: 0.026,
    low: [-1.9, -1.6, -1.6],
    high: [1.9, 2.1, 1.7],
    reach: 0.1,
    ...more,
  });
const wideBox = { low: [-2, -1.8, -1.2], high: [2, 2.6, 1.7] };

export function hero() {
  const suit = melt(
      0.05,
      (p) => face(p) - 0.05,
      (p) => skull(p) - 0.03,
    ),
    eyes = side(egg([0.35, 0.27, 0.6], [0.23, 0.125, 0.5], [0, 0, 0.22])),
    chin = egg([0, -0.66, 0.66], [0.52, 0.56, 0.8]),
    fins = side(
      both(
        0.03,
        (p) => Math.abs(p[0] - 0.96 - (p[1] - 0.3) * 0.16) - 0.045,
        cut(
          0.03,
          egg([0.95, 0.62, -0.16], [0.3, 0.72, 0.42], [-0.35, 0, 0]),
          egg([0.95, 0.7, -0.56], [0.5, 0.75, 0.4], [-0.35, 0, 0]),
        ),
      ),
    ),
    mask = melt(0.03, cut(0.035, cut(0.03, suit, eyes), chin), fins),
    bolt = (p) =>
      Math.min(
        star([0, 0.78], 0.2)(p),
        limb([0.06, 0.84, 0], [0.52, 1.22, 0], 0.085, 0.004)([p[0], p[1], 0]),
        limb([0.1, 0.74, 0], [0.62, 0.98, 0], 0.06, 0.004)([p[0], p[1], 0]),
      );
  return {
    parts: [
      part({
        name: 'mask',
        kind: 'smooth',
        shape: cut(0.02, mask, (p) => face(p) + 0.05),
        colour: coats(
          '#1d4fd8',
          ['#0f2f96', (p) => step(0.2, -0.5, p[1]) * 0.8],
          ['#e8263a', (p) => step(0.02, -0.02, Math.abs(p[0]) - 0.17 - step(0.55, 1.3, p[1]) * 0.16) * step(0.42, 0.5, p[1])],
          [GOLD, (p) => step(0.05, 0.02, fins(p))],
          [GOLD, (p) => (p[2] > 0 ? step(0.018, -0.012, bolt(p)) : 0)],
        ),
        cell: 0.027,
        ...wideBox,
        reach: 0.25,
      }),
      cord(suit, eyes, 0.034, { low: [-0.8, 0, 0], high: [0.8, 0.6, 1.3], cell: 0.02 }),
      cord(suit, chin, 0.034, { name: 'cord2', low: [-0.8, -1.3, 0], high: [0.8, 0.1, 1.3], cell: 0.022 }),
    ],
    words: {},
  };
}
export function astro() {
  const round = ball(0, 0.16, -0.16, 1.44),
    hole = egg([0, 0.14, 1.1], [1.06, 0.96, 1.2]),
    shellOf = cut(0.03, shell(round, 0.075), hole),
    collar = ring([0, -1.12, -0.1], 1.02, 0.17),
    cups = side(melt(0.04, egg([1.47, 0.12, -0.1], [0.14, 0.4, 0.4]), egg([1.6, 0.12, -0.1], [0.1, 0.24, 0.24]))),
    stalk = hose(
      [
        [1.56, 0.4, -0.1, 0.035],
        [1.6, 1.3, -0.14, 0.022],
      ],
      0.02,
    ),
    bulb = ball(1.6, 1.36, -0.14, 0.085);
  return {
    parts: [
      part({
        name: 'helmet',
        kind: 'smooth',
        without: (p, n) =>
          Math.hypot(p[0], p[1] - 0.16, p[2] + 0.16) < 1.44 && n[0] * p[0] + n[1] * (p[1] - 0.16) + n[2] * (p[2] + 0.16) < 0,
        shape: cut(0.03, shellOf, (p) => p[1] + 1.12),
        colour: coats(
          '#f7f8fa',
          // Dark inside, or it would outshine his face.
          ['#3a4964', (p) => step(1.43, 1.4, Math.hypot(p[0], p[1] - 0.16, p[2] + 0.16))],
          ['#d9dee6', (p) => step(0, -1, p[1]) * 0.6],
          ['#e33a3f', (p) => step(0.02, -0.02, Math.abs(Math.abs(p[0]) - 0.3) - 0.07) * step(0.9, 1.0, p[1])],
          ['#2c64d6', (p) => step(0.02, -0.02, Math.abs(p[0]) - 0.13) * step(0.9, 1.0, p[1])],
        ),
        cell: 0.04,
        low: [-1.7, -1.4, -1.0],
        high: [1.7, 1.8, 1.5],
      }),
      cord(round, hole, 0.095, { low: [-1.5, -1.4, -0.6], cell: 0.034 }),
      part({
        name: 'collar',
        kind: 'metal',
        shape: melt(0.02, collar, ring([0, -0.98, -0.1], 1.04, 0.05)),
        colour: coats('#c9d1dc', ['#e33a3f', (p) => step(0.02, -0.02, p[1] + 1.22)]),
        cell: 0.04,
        low: [-1.4, -1.5, -1.3],
        high: [1.4, -0.7, 1.2],
        reach: 0.2,
      }),
      part({
        name: 'cups',
        kind: 'smooth',
        shape: melt(0.01, cups, stalk, bulb),
        colour: coats(
          '#eef1f5',
          ['#2c64d6', (p) => step(1.56, 1.6, Math.abs(p[0]))],
          ['#b8c0cb', (p) => step(0.45, 0.5, p[1])],
          ['#ff3b3b', (p) => step(1.24, 1.28, p[1])],
        ),
        cell: 0.029,
        low: [-1.9, -0.5, -0.7],
        high: [1.9, 1.6, 0.5],
        reach: 0.2,
      }),
    ],
    words: { glass: { at: [0, 0.16, -0.16], r: 1.44 } },
  };
}
const beardOf = ({ colour, tip, long, name = 'jaw', wide = 0.72, thick = 0.15, seed = 5, curl = 0 }) => {
  let n = seed;
  const r = () => (n = (n * 16807) % 2147483647) / 2147483647,
    list = [];
  for (const [many, z, y0, l] of [
    [13, 0.0, -0.3, 0.7],
    [11, 0.06, -0.62, 1],
  ])
    for (let i = 0; i < many; i += 1) {
      const a = (i / (many - 1) - 0.5) * 2,
        x = a * wide * (y0 < -0.5 ? 0.68 : 1),
        front = 0.62 - a * a * 0.5 - (y0 < -0.5 ? 0.02 : 0.05),
        y = y0 - (1 - a * a) * (y0 < -0.5 ? 0.16 : 0.32),
        d = long * l * (0.8 + r() * 0.35) * (1 - Math.abs(a) * 0.35);
      list.push({
        points: [
          [x, y, front + z, thick],
          [x * 0.97 + (r() - 0.5) * 0.08, y - d * 0.45, front + z + 0.1, thick * 0.95],
          [x * 0.7 + (r() - 0.5) * 0.12 + curl * a, y - d * 0.8, front + z + 0.07, thick * 0.62],
          [x * 0.45 + (r() - 0.5) * 0.16 + curl * 2 * a, y - d * 1.05, front + z, thick * 0.14],
        ],
      });
    }
  return locks({
    name,
    at: hinge,
    list,
    length: () => 0.1,
    coat: (p) =>
      ink(colour).map((v, i) => mix(v, ink(tip)[i], step(-0.5, -1.4, p[1] + (noise(p[0] * 6, p[1] * 3, p[2] * 6) - 0.5) * 0.4))),
    cell: 0.04,
    low: [-1.2, -2.3, -0.3],
    high: [1.2, 0.1, 1.3],
    around: face,
  });
};
const tash = ({ colour, points, thick = 0.1 }) =>
  locks({
    name: 'tash',
    list: [-1, 1].flatMap((s) =>
      [0, 0.035].map((d) => ({
        points: points.map(([x, y, z, r], i) => [x * s, y + d * i * 0.6, z + d, (r ?? thick) * (d ? 0.8 : 1)]),
      })),
    ),
    length: () => 0.07,
    coat: (p) => ink(colour).map((v) => v * (0.85 + 0.3 * noise(p[0] * 8, p[1] * 8, 1))),
    cell: 0.026,
    low: [-1, -0.9, 0.2],
    high: [1, 0.2, 1.2],
    around: face,
  });
export function pirate() {
  // A hat with three corners: a low crown, and a brim that is turned up on three sides.
  const crown = melt(0.1, egg([0, 0.98, -0.28], [0.86, 0.52, 0.84]), egg([0, 1.2, -0.3], [0.68, 0.38, 0.66]));
  const round = (p) => {
      // 1 at a corner, 0 in the middle between two: in front is a side, not a corner.
      const c = 0.5 - 0.5 * Math.cos(3 * Math.atan2(p[0], p[2] + 0.24));
      return { r: Math.hypot(p[0], p[2] + 0.24), reach: mix(1.06, 1.56, c ** 1.6), rise: mix(0.78, 0.2, c) };
    },
    leaf = (p) => {
      const { r, reach, rise } = round(p),
        t = Math.min(1, Math.max(0, (r - 0.74) / (reach - 0.74)));
      return (p[1] - 0.86 - rise * t ** 1.5) * 0.6;
    },
    rim = (p) => {
      const { r, reach } = round(p);
      return (r - reach) * 0.7;
    },
    brim = (p) => Math.max(Math.abs(leaf(p)) - 0.032, rim(p), 0.7 - round(p).r),
    bones = (p) => {
      const q = [Math.abs(p[0]), p[1]],
        at = [0, 1.37];
      const head = Math.hypot(q[0] - at[0], (q[1] - at[1]) * 0.95) - 0.13,
        jaw = Math.max(q[0] - 0.075, Math.abs(q[1] - 1.24) - 0.055),
        eye = Math.hypot(q[0] - 0.052, q[1] - 1.36) - 0.036,
        cross = Math.min(
          limb([-0.24, 1.08, 0], [0.24, 1.3, 0], 0.025)([p[0], p[1], 0]),
          limb([0.24, 1.08, 0], [-0.24, 1.3, 0], 0.025)([p[0], p[1], 0]),
          Math.hypot(q[0] - 0.255, q[1] - 1.325) - 0.04,
          Math.hypot(q[0] - 0.255, q[1] - 1.055) - 0.04,
        );
      return Math.max(Math.min(head, jaw, cross), -eye);
    };
  const cloth = (p) =>
      cut(
        0.02,
        both(
          0.02,
          (q) => Math.min(face(q), skull(q)) - 0.05,
          (q) => Math.abs(q[1] - 0.72 - q[2] * 0.06) - 0.16,
        ),
        (q) => Math.min(face(q), skull(q)) + 0.02,
      )(p),
    patch = both(
      0.02,
      shell((p) => face(p) - 0.045, 0.022),
      egg([0.35, 0.25, 0.5], [0.24, 0.21, 0.6]),
    ),
    strap = both(
      0.01,
      shell((p) => face(p) - 0.03, 0.016),
      (p) => Math.abs(p[1] - 0.3 - (0.35 - p[0]) * 0.42) - 0.024,
    );
  return {
    parts: [
      part({
        name: 'hat',
        kind: 'cloth',
        shape: melt(
          0.03,
          cut(0.02, crown, (p) => skull(p) + 0.02),
          brim,
        ),
        colour: coats(
          '#2a2233',
          ['#3d3048', (p) => noise(p[0] * 5, p[1] * 5, p[2] * 5) * 0.5],
          ['#fff8e8', (p) => (p[2] > 0.3 && p[1] > 0.95 ? step(0.008, -0.008, bones([p[0], p[1] + 0.09, p[2]])) : 0)],
        ),
        cell: 0.027,
        low: [-1.8, 0.4, -1.3],
        high: [1.8, 2.1, 1.6],
        reach: 0.4,
      }),
      cord(leaf, rim, 0.045, { low: [-1.9, 0.6, -2], high: [1.9, 2, 1.6] }),
      part({
        name: 'scarf',
        kind: 'cloth',
        shape: cloth,
        colour: coats('#d8263c', [
          '#fff3e0',
          (p) =>
            step(
              0.045,
              0.03,
              Math.hypot(((Math.atan2(p[0], p[2] + 0.3) * 4.5 + 20.5) % 1) - 0.5, (p[1] - 0.74 - p[2] * 0.06) * 3.4) * 0.3,
            ),
        ]),
        cell: 0.029,
        low: [-1.2, 0.4, -1],
        high: [1.2, 1.1, 0.8],
        reach: 0.2,
        around: crown,
      }),
      part({
        name: 'patch',
        kind: 'cloth',
        shape: melt(0.01, patch, strap),
        colour: coats('#17131b'),
        cell: 0.024,
        low: [-1, -0.2, -0.3],
        high: [1, 1, 1],
        reach: 0.1,
      }),
      part({
        name: 'ring',
        kind: 'metal',
        at: [-0.86, -0.12, -0.1],
        shape: moved((p) => Math.hypot(Math.hypot(p[0], p[1]) - 0.16, p[2]) - 0.032, [-0.88, -0.3, -0.06], [0, 0.5, 0]),
        colour: coats('#ffcf45'),
        cell: 0.024,
        low: [-1.2, -0.6, -0.4],
        high: [-0.5, 0.1, 0.3],
        reach: 0.1,
      }),
      beardOf({ colour: '#2b1a14', tip: '#4a2a1c', long: 0.52, thick: 0.13 }),
      tash({
        colour: '#2b1a14',
        points: [
          [0.03, -0.27, 0.72, 0.075],
          [0.22, -0.3, 0.7, 0.085],
          [0.44, -0.34, 0.56, 0.055],
          [0.64, -0.2, 0.44, 0.012],
        ],
      }),
    ],
    words: {},
  };
}
export function knight() {
  const helm = melt(
      0.06,
      (p) => skull(p) - 0.1,
      (p) => face(p) - 0.13,
    ),
    open1 = egg([0, 0.0, 0.9], [0.66, 0.62, 0.9]),
    steel = cut(
      0.03,
      cut(0.02, helm, (p) => Math.min(skull(p), face(p)) - 0.03),
      open1,
    ),
    comb = both(
      0.02,
      (p) => Math.max(Math.abs(p[0]) - 0.05, 0.64 - p[1]),
      shell((p) => skull(p) - 0.16, 0.09),
    ),
    neck = both(0.02, steel, (p) => -(p[1] + 1.05)),
    plate = both(
      0.02,
      shell((p) => melt(0.1, face, egg([0, 0.02, 0.2], [0.8, 0.62, 0.72]))(p) - 0.15, 0.03),
      both(
        0.03,
        (p) => Math.abs(p[1] - 0.06) - 0.52 + Math.abs(p[0]) * 0.2,
        (p) => 0.1 - p[2],
      ),
    ),
    slits = side((p) => {
      let d = Math.max(Math.abs(p[1] - 0.27) - 0.045, Math.abs(p[0] - 0.36) - 0.25);
      for (let i = 0; i < 3; i += 1)
        for (let j = 0; j < 3; j += 1) d = Math.min(d, Math.hypot(p[0] - 0.13 - i * 0.14, p[1] + 0.12 + j * 0.13) - 0.034);
      return d;
    }),
    studs = side(melt(0.01, ...[-0.1, 0.25, 0.6].map((y) => ball(0.98, y, -0.2, 0.05))));
  const plume = [];
  for (let i = 0; i < 20; i += 1) {
    const t = i / 19,
      a = -0.35 + t * 2.1,
      y = 0.28 + Math.cos(a) * 1.18,
      z = -0.34 - Math.sin(a) * 1.05;
    plume.push({
      points: [
        [0, y, z, 0.15],
        [((i % 3) - 1) * 0.07, y + 0.36 * Math.cos(a) + 0.12, z - 0.3 * Math.sin(a) - 0.1, 0.15],
        [((i % 3) - 1) * 0.13, y + 0.5 * Math.cos(a) + 0.02, z - 0.62 * Math.sin(a) - 0.3, 0.03],
      ],
    });
  }
  return {
    parts: [
      part({
        name: 'helm',
        kind: 'metal',
        shape: melt(0.02, neck, comb, studs),
        colour: coats('#aeb9c9', [GOLD, (p) => step(0.03, 0.0, comb(p))], [GOLD, (p) => step(0.02, 0, studs(p))]),
        cell: 0.04,
        ...wideBox,
      }),
      cord(helm, open1, 0.055, { low: [-0.9, -0.9, 0], high: [0.9, 0.9, 1.4] }),
      part({
        name: 'visor',
        kind: 'metal',
        at: [0, 0.24, -0.12],
        shape: cut(0.012, plate, slits),
        colour: coats('#c3cddb', [GOLD, (p) => step(-0.35, -0.38, p[1] - Math.abs(p[0]) * 0.2)]),
        cell: 0.03,
        low: [-1.2, -0.9, 0],
        high: [1.2, 0.9, 1.5],
        reach: 0.2,
      }),
      locks({
        name: 'plume',
        list: plume,
        length: () => 0.14,
        coat: (p) => ink('#d81e34').map((v, i) => mix(v, ink('#7d0c22')[i], noise(p[0] * 6, p[1] * 4, p[2] * 4))),
        cell: 0.055,
        low: [-0.6, 0.2, -2.1],
        high: [0.6, 2.4, 0.8],
      }),
    ],
    words: { visor: true },
  };
}
export function pharaoh() {
  // The striped cloth of Tutankhamun: round the head, out at the sides, and down to the shoulders.
  const over = melt(
      0.1,
      (p) => skull(p) - 0.08,
      side(egg([0.78, 0.2, -0.3], [0.42, 0.82, 0.42])),
      side(limb([0.92, -0.1, -0.24], [0.98, -1.0, -0.06], 0.3, 0.26)),
    ),
    hole = egg([0, -0.12, 0.74], [0.74, 0.86, 0.96]),
    lappets = side(melt(0.06, limb([0.94, -0.7, 0.0], [0.82, -1.5, 0.2], 0.22, 0.2))),
    cloth = cut(
      0.03,
      melt(0.05, over, lappets),
      melt(0.05, hole, (p) => Math.min(skull(p), face(p)) - 0.015),
    ),
    band = both(
      0.01,
      shell((p) => Math.min(skull(p), face(p)) - 0.09, 0.03),
      (p) => Math.abs(p[1] - 0.77 + Math.abs(p[0]) * 0.22) - 0.07,
    );
  const stripes = (p) => {
    const down = p[1] < 0.62 - Math.abs(p[0]) * 0.1 && Math.abs(p[0]) > 0.5,
      v = down ? p[1] * 8.2 + Math.abs(p[0]) * 1.2 : Math.atan2(p[0], p[1] - 0.2) * 7.5;
    return step(0.1, -0.1, Math.sin(v * (down ? 1.9 : 2.4)));
  };
  const cobra = melt(
      0.03,
      hose(
        [
          [0, 0.8, 0.6, 0.055],
          [0, 0.98, 0.78, 0.075],
          [0, 1.2, 0.76, 0.085],
          [0, 1.36, 0.86, 0.065],
          [0, 1.37, 1.0, 0.04],
        ],
        0.03,
      ),
      egg([0, 1.15, 0.76], [0.17, 0.2, 0.06]),
    ),
    bird = melt(
      0.03,
      hose(
        [
          [0.22, 0.8, 0.56, 0.05],
          [0.24, 1.0, 0.72, 0.065],
          [0.22, 1.14, 0.8, 0.06],
          [0.21, 1.1, 0.93, 0.02],
        ],
        0.03,
      ),
    );
  const chin = melt(
    0.03,
    hose(
      [
        [0, -0.94, 0.44, 0.1],
        [0, -1.3, 0.5, 0.085],
        [0, -1.6, 0.6, 0.085],
        [0, -1.7, 0.72, 0.05],
      ],
      0.03,
    ),
  );
  return {
    parts: [
      part({
        name: 'cloth',
        kind: 'metal',
        shape: cloth,
        colour: coats('#f3bb39', ['#1b3f9e', stripes]),
        cell: 0.034,
        low: [-1.6, -1.9, -1],
        high: [1.6, 1.6, 1],
        reach: 0.35,
      }),
      part({
        name: 'band',
        kind: 'metal',
        shape: band,
        colour: coats('#ffcf52', [
          '#1aa39a',
          (p) =>
            step(0.02, 0, Math.abs(((Math.atan2(p[0], p[2] + 0.34) * 7 + 20.5) % 1) - 0.5) - 0.16) *
            step(0.045, 0.035, Math.abs(p[1] - 0.77 + Math.abs(p[0]) * 0.22)),
        ]),
        cell: 0.03,
        low: [-1.2, 0.3, -0.9],
        high: [1.2, 1.1, 0.9],
        reach: 0.1,
      }),
      part({
        name: 'cobra',
        kind: 'metal',
        shape: melt(0.02, moved(cobra, [-0.1, 0, 0]), moved(bird, [0.02, 0, 0])),
        colour: coats(
          '#ffc843',
          ['#c8202f', (p) => step(0.02, 0, egg([-0.1, 1.13, 0.84], [0.06, 0.1, 0.05])(p))],
          [
            '#1b3f9e',
            (p) =>
              step(
                0.02,
                0,
                Math.min(egg([-0.2, 1.13, 0.82], [0.04, 0.1, 0.05])(p), egg([0.0, 1.13, 0.82], [0.04, 0.1, 0.05])(p)),
              ),
          ],
        ),
        cell: 0.024,
        low: [-0.6, 0.6, 0.3],
        high: [0.6, 1.6, 1.2],
        reach: 0.12,
      }),
      part({
        name: 'jaw',
        kind: 'metal',
        at: hinge,
        shape: chin,
        colour: coats('#f3bb39', ['#1b3f9e', (p) => step(0.1, -0.1, Math.sin(p[1] * 42))]),
        cell: 0.022,
        low: [-0.3, -2, 0.2],
        high: [0.3, -0.7, 1],
        reach: 0.15,
      }),
    ],
    words: {},
  };
}
export function king() {
  const round = (p) => Math.hypot(p[0], (p[2] + 0.3) * 1.02),
    zig = (p) => {
      const a = (Math.atan2(p[0], p[2] + 0.3) / (Math.PI * 2)) * 9,
        f = Math.abs(a - Math.round(a)) * 2;
      return 1.16 + 0.42 * (1 - f) ** 1.3;
    },
    band = (p) => Math.max(Math.abs(round(p) - 0.88 - (p[1] - 0.8) * 0.16) - 0.035, (p[1] - zig(p)) * 0.5, 0.74 - p[1]),
    roll = (p) => Math.hypot(round(p) - 0.9, p[1] - 0.8) - 0.06,
    roll2 = (p) => Math.hypot(round(p) - 0.94, p[1] - 1.02) - 0.03,
    at = (i, y, out) => {
      const a = (i / 9) * Math.PI * 2;
      return [Math.sin(a) * out, y, Math.cos(a) * out - 0.3];
    },
    pearls = [-3, -2, -1, 0, 1, 2, 3].map((i) => ball(...at(i, 1.62, 1.02), 0.075)),
    gems = [-3, -2, -1, 0, 1, 2, 3].map((i) => egg(at(i, 0.915, 0.92), [0.085, 0.07, 0.085])),
    velvet = egg([0, 1.0, -0.3], [0.8, 0.62, 0.78]),
    tone = ['#e0243c', '#2f6bea', '#1fae5c'].map(ink);
  return {
    parts: [
      part({
        name: 'crown',
        kind: 'metal',
        shape: melt(0.02, band, roll, roll2, ...pearls),
        colour: coats('#ffc63a', ['#fff6e6', (p) => step(0.02, 0, Math.min(...pearls.map((f) => f(p))))]),
        cell: 0.027,
        low: [-1.3, 0.6, -1],
        high: [1.3, 1.9, 1],
        reach: 0.25,
        around: velvet,
      }),
      part({
        name: 'gems',
        kind: 'wet',
        shape: melt(0.002, ...gems),
        colour: (p) => tone[((Math.round((Math.atan2(p[0], p[2] + 0.3) / (Math.PI * 2)) * 9) % 3) + 3) % 3],
        cell: 0.022,
        low: [-1.2, 0.7, -0.9],
        high: [1.2, 1.1, 0.9],
        reach: 0.05,
      }),
      part({
        name: 'velvet',
        kind: 'fur',
        shape: both(0.02, velvet, (p) => 0.8 - p[1]),
        colour: coats('#b0142f', ['#7c0a22', (p) => noise(p[0] * 5, p[1] * 5, p[2] * 5) * 0.7]),
        fur: () => 0.03,
        cell: 0.06,
        low: [-1, 0.6, -1.2],
        high: [1, 1.8, 0.7],
      }),
      part({
        name: 'collar',
        kind: 'fur',
        shape: melt(
          0.08,
          ring([0, -1.42, -0.2], 1.12, 0.27, 0.16, 0.9),
          side(limb([0.5, -1.56, 0.7], [0.22, -2.2, 0.8], 0.24, 0.2)),
        ),
        colour: coats('#fffdf8', [
          '#1d1a20',
          (p) => {
            const a = Math.atan2(p[0], p[2] + 0.16) * 5,
              i = Math.floor(a),
              y = -1.38 - (((i % 2) + 2) % 2) * 0.2 - (Math.abs(p[0]) < 0.5 && p[2] > 0.5 ? 0.3 : 0);
            return step(0.06, 0.03, Math.hypot((a - i - 0.5) * 0.2, (p[1] - y) * 0.6));
          },
        ]),
        fur: () => 0.13,
        comb: () => [0, -1, 0.2],
        cell: 0.06,
        low: [-1.7, -2.6, -1.4],
        high: [1.7, -0.9, 1.4],
      }),
    ],
    words: {},
  };
}
export function wizard() {
  const hat = melt(
      0.05,
      ...[
        [
          [0, 0.86, -0.3, 0.9],
          [0, 1.3, -0.3, 0.68],
        ],
        [
          [0, 1.3, -0.3, 0.68],
          [0.06, 1.85, -0.28, 0.42],
        ],
        [
          [0.06, 1.85, -0.28, 0.42],
          [0.3, 2.3, -0.22, 0.2],
        ],
        [
          [0.3, 2.3, -0.22, 0.2],
          [0.66, 2.44, -0.16, 0.05],
        ],
      ].map(([a, b]) => limb(a.slice(0, 3), b.slice(0, 3), a[3], b[3])),
    ),
    out = (p) => Math.hypot(p[0], p[2] + 0.28),
    leaf = (p) => {
      const r = out(p),
        wave = 0.07 * Math.sin(Math.atan2(p[0], p[2] + 0.28) * 3 + 1);
      return (p[1] - 0.76 - wave * r + (r - 0.9) * 0.14) * 0.85;
    },
    rim = (p) => out(p) - 1.56,
    brim = (p) => Math.max(Math.abs(leaf(p)) - 0.045, rim(p), 0.6 - out(p)),
    band = (p) => Math.max(Math.abs(hat(p)) - 0.035, Math.abs(p[1] - 0.92) - 0.09),
    marks = [
      [0.02, 1.34, 0.2],
      [-0.42, 1.12, 0.1],
      [0.5, 1.2, 0.12],
      [0.2, 1.82, 0.12],
      [-0.2, 1.66, 0.09],
      [0.36, 2.16, 0.07],
    ].map(([x, y, r]) => star([x, y], r));
  const brows = [-1, 1].flatMap((s) =>
    [0, 1, 2].map((i) => ({
      points: [
        [s * (0.14 + i * 0.13), 0.5 + i * 0.03, 0.62 - i * 0.06, 0.07],
        [s * (0.26 + i * 0.16), 0.56 + i * 0.02, 0.68 - i * 0.07, 0.065],
        [s * (0.44 + i * 0.16), 0.5 - i * 0.02, 0.62 - i * 0.1, 0.012],
      ],
    })),
  );
  const glasses = (p) => Math.hypot(Math.hypot(Math.abs(p[0]) - 0.35, p[1] - 0.2) - 0.25, p[2] - 0.74) - 0.022,
    bridge = hose(
      [
        [-0.1, 0.25, 0.75, 0.02],
        [0, 0.3, 0.78, 0.02],
        [0.1, 0.25, 0.75, 0.02],
      ],
      0.01,
    ),
    arms = side(limb([0.6, 0.24, 0.72], [0.9, 0.26, 0.0], 0.018, 0.018));
  return {
    parts: [
      part({
        name: 'hat',
        kind: 'cloth',
        shape: cut(0.02, melt(0.04, hat, brim), (p) => Math.min(skull(p), face(p)) - 0.005),
        colour: coats(
          '#4a2fb0',
          ['#2b1a78', (p) => step(0.9, 2.3, p[1]) * 0.8],
          ['#6a4bd8', (p) => noise(p[0] * 3, p[1] * 3, p[2] * 3) * 0.5],
          ['#ffd34d', (p) => (p[2] > -0.3 ? step(0.012, -0.012, Math.min(...marks.map((f) => f(p)))) : 0)],
        ),
        cell: 0.03,
        low: [-1.7, 0.4, -1.3],
        high: [1.7, 2.6, 1.4],
      }),
      cord(leaf, rim, 0.055, { low: [-1.8, 0.3, -2], high: [1.8, 1.3, 1.5] }),
      part({
        name: 'band',
        kind: 'metal',
        shape: melt(0.01, band, box([0, 0.92, 0.6], [0.14, 0.13, 0.06], 0.04)),
        colour: coats('#ffcb3e'),
        cell: 0.027,
        low: [-1.1, 0.7, -1],
        high: [1.1, 1.1, 0.8],
        reach: 0.1,
      }),
      part({
        name: 'glasses',
        kind: 'metal',
        shape: melt(0.01, glasses, bridge, arms),
        colour: coats('#ffd873'),
        cell: 0.02,
        low: [-1, -0.2, -0.2],
        high: [1, 0.6, 0.9],
        reach: 0.05,
      }),
      locks({
        name: 'brows',
        list: brows,
        length: () => 0.08,
        coat: () => ink('#f4f1ea'),
        cell: 0.03,
        low: [-1, 0.2, 0],
        high: [1, 0.9, 1.1],
        around: face,
      }),
      beardOf({ colour: '#fbf8f0', tip: '#dfe3ea', long: 1.3, thick: 0.17 }),
      tash({
        colour: '#ffffff',
        points: [
          [0.03, -0.27, 0.74, 0.085],
          [0.24, -0.34, 0.74, 0.105],
          [0.5, -0.52, 0.64, 0.08],
          [0.66, -0.84, 0.56, 0.015],
        ],
      }),
    ],
    words: {},
  };
}
export function robot() {
  const head = box([0, 0.16, -0.1], [1.08, 0.98, 0.86], 0.42),
    hollow = box([0, 0.14, 0.86], [0.84, 0.66, 0.2], 0.22),
    jawBand = box([0, -0.86, -0.06], [0.72, 0.2, 0.66], 0.16),
    cups = side(melt(0.03, egg([1.14, 0.16, -0.1], [0.12, 0.34, 0.34]), egg([1.26, 0.16, -0.1], [0.09, 0.2, 0.2]))),
    stalk = hose(
      [
        [0, 1.1, -0.1, 0.09],
        [0, 1.24, -0.1, 0.045],
        [0, 1.56, -0.1, 0.035],
      ],
      0.03,
    );
  return {
    parts: [
      part({
        name: 'helmet',
        kind: 'smooth',
        shape: cut(0.05, head, hollow),
        colour: coats(
          '#f2f5f8',
          ['#ff8a1f', (p) => step(0.02, -0.02, Math.abs(p[0]) - 0.2) * step(1.0, 1.06, p[1])],
          ['#ff8a1f', (p) => step(-0.5, -0.56, p[1]) * step(0.62, 0.7, Math.abs(p[0]))],
          ['#1b2433', (p) => step(0.03, 0, hollow(p))],
        ),
        cell: 0.037,
        low: [-1.4, -1.1, -1.1],
        high: [1.4, 1.4, 1.1],
      }),
      part({
        name: 'iron',
        kind: 'metal',
        shape: melt(0.01, cups, stalk, jawBand, side(ball(0.86, 0.86, 0.6, 0.06))),
        colour: coats('#aab6c6', ['#4b5668', (p) => (p[1] < -0.7 ? step(0.1, -0.1, Math.sin(p[1] * 60)) * 0.8 : 0)]),
        cell: 0.029,
        low: [-1.5, -1.2, -1],
        high: [1.5, 1.7, 1],
        reach: 0.2,
      }),
    ],
    words: { screen: { at: [0, 0.14, 0.72], size: [1.62, 1.26] }, lamp: [0, 1.66, -0.1] },
  };
}
