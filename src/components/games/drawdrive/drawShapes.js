// Everything he can draw, as strokes in school order and direction. y goes down the page.
import { LETTER_STROKES, LINE_STROKES } from '../../little/games/letters/tracePaths.js';

const arc = (cx, cy, rx, ry, from, to) => {
  const steps = Math.max(2, Math.ceil(Math.abs(to - from) / 10));
  return Array.from({ length: steps + 1 }, (_, i) => {
    const a = ((from + ((to - from) * i) / steps) * Math.PI) / 180;
    return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)];
  });
};
const curve = (a, b, c, d) =>
  Array.from({ length: 17 }, (_, i) => {
    const t = i / 16,
      u = 1 - t;
    return [0, 1].map((k) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]);
  });
const join = (...parts) => parts.flat();
const starLine = () =>
  Array.from({ length: 11 }, (_, i) => {
    const a = (-90 + i * 36) * (Math.PI / 180),
      r = i % 2 ? 24 : 54;
    return [50 + Math.cos(a) * r, 50 + Math.sin(a) * r];
  });

// Roads to begin with: across, over the hills, round the bends.
export const ROADS = Object.freeze({
  road: LINE_STROKES.road,
  hills: LINE_STROKES.hills,
  steps: LINE_STROKES.steps,
  zigzag: [
    [
      [0, 70],
      [40, 10],
      [80, 70],
      [120, 10],
      [160, 70],
      [200, 10],
    ],
  ],
  snail: [
    Array.from({ length: 73 }, (_, i) => {
      const a = ((90 + i * 12.5) * Math.PI) / 180,
        r = 62 - i * 0.68;
      return [70 + Math.cos(a) * r, 60 + Math.sin(a) * r];
    }),
  ],
  loop: [
    join(
      curve([0, 80], [40, 80], [70, 76], [96, 50]),
      curve([96, 50], [124, 18], [92, -14], [72, 8]),
      curve([72, 8], [54, 30], [100, 84], [200, 78]),
    ),
  ],
});
export const SHAPES = Object.freeze({
  circle: LINE_STROKES.circle,
  square: LINE_STROKES.square,
  triangle: LINE_STROKES.triangle,
  cross: LINE_STROKES.cross,
  diamond: [
    [
      [50, 0],
      [0, 50],
      [50, 100],
      [100, 50],
      [50, 0],
    ],
  ],
  heart: [
    join(
      curve([50, 26], [44, -8], [-4, -6], [0, 36]),
      curve([0, 36], [2, 62], [34, 78], [50, 98]),
      curve([50, 98], [66, 78], [98, 62], [100, 36]),
      curve([100, 36], [104, -6], [56, -8], [50, 26]),
    ),
  ],
  star: [starLine()],
  house: [
    [
      [12, 44],
      [12, 100],
      [88, 100],
      [88, 44],
    ],
    [
      [0, 48],
      [50, 0],
      [100, 48],
    ],
  ],
});
export const NUMBERS = Object.freeze({
  0: [arc(50, 50, 32, 50, -70, -430)],
  1: [
    [
      [50, 0],
      [50, 100],
    ],
  ],
  2: [join(arc(50, 28, 28, 28, -170, 40), curve([71, 46], [60, 62], [36, 78], [22, 100]), [[80, 100]])],
  3: [join(arc(48, 25, 26, 25, -150, 90), arc(48, 75, 29, 25, -90, 150))],
  4: [
    [
      [58, 0],
      [18, 64],
      [84, 64],
    ],
    [
      [62, 36],
      [62, 100],
    ],
  ],
  5: [
    join(
      [
        [28, 0],
        [26, 44],
      ],
      arc(48, 69, 29, 31, -125, 145),
    ),
    [
      [28, 0],
      [76, 0],
    ],
  ],
  6: [join(curve([70, 2], [36, 14], [20, 46], [22, 72]), arc(50, 72, 28, 28, 180, -180))],
  7: [
    [
      [20, 0],
      [80, 0],
      [42, 100],
    ],
  ],
  8: [
    join(
      curve([74, 20], [68, -8], [26, -4], [26, 24]),
      curve([26, 24], [28, 50], [80, 46], [80, 74]),
      curve([80, 74], [78, 108], [22, 108], [20, 74]),
      curve([20, 74], [20, 48], [76, 48], [74, 20]),
    ),
  ],
  9: [join(arc(50, 28, 28, 28, -20, -360), [[78, 100]])],
});
// The capitals he has not met yet. The rest come from the little tracing paths.
const CAPITALS = {
  ...Object.fromEntries('ASKI'.split('').map((c) => [c, LETTER_STROKES[c]])),
  B: [
    [
      [24, 0],
      [24, 100],
    ],
    join([[24, 0]], arc(50, 24, 24, 24, -90, 90), [[24, 48]], arc(52, 74, 27, 26, -90, 90), [[24, 100]]),
  ],
  C: [arc(54, 50, 38, 50, -50, -310)],
  D: [
    [
      [24, 0],
      [24, 100],
    ],
    join([[24, 0]], arc(38, 50, 42, 50, -90, 90), [[24, 100]]),
  ],
  E: [
    [
      [26, 0],
      [26, 100],
      [78, 100],
    ],
    [
      [26, 0],
      [76, 0],
    ],
    [
      [26, 50],
      [68, 50],
    ],
  ],
  F: [
    [
      [28, 0],
      [28, 100],
    ],
    [
      [28, 0],
      [78, 0],
    ],
    [
      [28, 48],
      [68, 48],
    ],
  ],
  G: [
    join(arc(52, 50, 38, 50, -50, -360), [
      [90, 58],
      [58, 58],
    ]),
  ],
  H: [
    [
      [20, 0],
      [20, 100],
    ],
    [
      [80, 0],
      [80, 100],
    ],
    [
      [20, 50],
      [80, 50],
    ],
  ],
  J: [
    join(
      [
        [66, 0],
        [66, 74],
      ],
      arc(43, 74, 23, 26, 0, 160),
    ),
  ],
  L: [
    [
      [28, 0],
      [28, 100],
      [78, 100],
    ],
  ],
  M: [
    [
      [14, 0],
      [14, 100],
    ],
    [
      [14, 0],
      [50, 62],
      [86, 0],
      [86, 100],
    ],
  ],
  N: [
    [
      [20, 0],
      [20, 100],
    ],
    [
      [20, 0],
      [80, 100],
      [80, 0],
    ],
  ],
  O: [arc(50, 50, 42, 50, -90, -450)],
  P: [
    [
      [26, 0],
      [26, 100],
    ],
    join([[26, 0]], arc(48, 27, 28, 27, -90, 90), [[26, 54]]),
  ],
  Q: [
    arc(50, 50, 42, 50, -90, -450),
    [
      [60, 70],
      [92, 106],
    ],
  ],
  R: [
    [
      [26, 0],
      [26, 100],
    ],
    join([[26, 0]], arc(48, 26, 28, 26, -90, 90), [
      [28, 52],
      [78, 100],
    ]),
  ],
  T: [
    [
      [50, 0],
      [50, 100],
    ],
    [
      [14, 0],
      [86, 0],
    ],
  ],
  U: [
    join(
      [
        [20, 0],
        [20, 68],
      ],
      arc(50, 68, 30, 32, 180, 0),
      [[80, 0]],
    ),
  ],
  V: [
    [
      [16, 0],
      [50, 100],
      [84, 0],
    ],
  ],
  W: [
    [
      [6, 0],
      [28, 100],
      [50, 24],
      [72, 100],
      [94, 0],
    ],
  ],
  X: [
    [
      [18, 0],
      [82, 100],
    ],
    [
      [82, 0],
      [18, 100],
    ],
  ],
  Y: [
    [
      [16, 0],
      [50, 48],
    ],
    [
      [84, 0],
      [50, 48],
      [50, 100],
    ],
  ],
  Z: [
    [
      [18, 0],
      [82, 0],
      [18, 100],
      [84, 100],
    ],
  ],
};
export const LETTERS = Object.freeze({
  ...CAPITALS,
  ...Object.fromEntries(Object.entries(LETTER_STROKES).filter(([c]) => c === c.toLowerCase())),
});
