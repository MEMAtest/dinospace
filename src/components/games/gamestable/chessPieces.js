// The chess pieces: turned, glossy and round, with gold rings. Ivory for him, royal blue for the other side.
import { Shape, Vector2 } from 'three';
import { thick, turnedShape } from './softShapes.js';

export const PAINTS = Object.freeze({ w: '#f0dcb8', b: '#2467e6' });
const GOLD = '#ffbe2e',
  INK = '#22305e';
// [how wide, how high] from the foot up; each is about one square wide.
const BODY = {
  p: [
    [0.29, 0.15],
    [0.23, 0.2],
    [0.15, 0.31],
    [0.115, 0.44],
    [0.125, 0.5],
    [0, 0.5],
  ],
  r: [
    [0.3, 0.15],
    [0.25, 0.21],
    [0.2, 0.36],
    [0.19, 0.5],
    [0.21, 0.56],
    [0.28, 0.6],
    [0.29, 0.66],
    [0.285, 0.73],
    [0.21, 0.735],
    [0.2, 0.68],
    [0, 0.68],
  ],
  b: [
    [0.29, 0.15],
    [0.22, 0.21],
    [0.135, 0.38],
    [0.105, 0.55],
    [0.12, 0.62],
    [0, 0.62],
  ],
  q: [
    [0.31, 0.15],
    [0.25, 0.21],
    [0.155, 0.42],
    [0.115, 0.66],
    [0.13, 0.74],
    [0, 0.74],
  ],
  k: [
    [0.32, 0.15],
    [0.26, 0.21],
    [0.165, 0.44],
    [0.125, 0.7],
    [0.14, 0.78],
    [0, 0.78],
  ],
};
const HEAD = {
  b: [
    [0, 0.63],
    [0.1, 0.64],
    [0.17, 0.75],
    [0.155, 0.88],
    [0.075, 1.01],
    [0, 1.05],
  ],
  q: [
    [0.1, 0.75],
    [0.135, 0.82],
    [0.24, 1],
    [0.225, 1.02],
    [0.16, 0.99],
    [0.1, 1.05],
    [0, 1.08],
  ],
  k: [
    [0.11, 0.79],
    [0.145, 0.86],
    [0.235, 1.03],
    [0.225, 1.06],
    [0.16, 1.1],
    [0.08, 1.16],
    [0, 1.17],
  ],
};
// A horse from the side, looking to the right.
const HORSE = [
  [-0.21, 0.13],
  [-0.24, 0.32],
  [-0.22, 0.55],
  [-0.15, 0.77],
  [-0.03, 0.93],
  [0.07, 0.93],
  [0.16, 0.85],
  [0.27, 0.72],
  [0.38, 0.59],
  [0.385, 0.5],
  [0.31, 0.455],
  [0.2, 0.5],
  [0.1, 0.52],
  [0.09, 0.44],
  [0.17, 0.32],
  [0.22, 0.13],
];
const horse = () => {
  const s = new Shape();
  s.moveTo(...HORSE[0]);
  s.splineThru(HORSE.slice(1).map(([x, y]) => new Vector2(x, y)));
  s.closePath();
  return thick(s, 0.3, 0.115, { bends: 7, along: 44 });
};

// `g` takes what is painted, `rich` what is gold.
export function chessPiece(k, g, rich, type, side) {
  const paint = PAINTS[side],
    turn = (id, points, into = g, colour = paint) =>
      k.put(
        into,
        k.shape(`chess-${id}`, () => turnedShape(points)),
        colour,
        0,
        0,
        0,
      ),
    ring = (y, r, t = 0.032) => {
      k.hoop(rich, r, t, GOLD, 0, y, 0).rotation.x = Math.PI / 2;
    };
  turn('foot', [
    [0, 0],
    [0.35, 0],
    [0.39, 0.035],
    [0.385, 0.09],
    [0.33, 0.145],
    [0, 0.16],
  ]);
  ring(0.15, 0.3, 0.034);
  if (BODY[type]) turn(`${type}-body`, BODY[type]);
  if (HEAD[type]) turn(`${type}-head`, HEAD[type]);
  if (type === 'p') {
    ring(0.5, 0.135);
    turn('p-ball', [
      [0, 0.49],
      [0.13, 0.53],
      [0.193, 0.68],
      [0.13, 0.82],
      [0, 0.87],
    ]);
  }
  if (type === 'r') {
    ring(0.57, 0.225, 0.028);
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2,
        block = k.box(g, 0.085, 0.13, 0.155, paint, Math.cos(a) * 0.245, 0.775, Math.sin(a) * 0.245, 0.03);
      block.rotation.y = -a;
    }
  }
  if (type === 'b') {
    ring(0.62, 0.135);
    const cut = k.box(rich, 0.034, 0.2, 0.27, GOLD, 0.088, 0.9, 0, 0.014);
    cut.rotation.z = -0.62;
    k.ball(rich, 0.058, GOLD, 0, 1.07, 0);
  }
  if (type === 'q') {
    ring(0.74, 0.15);
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      k.ball(rich, 0.052, GOLD, Math.cos(a) * 0.222, 1.045, Math.sin(a) * 0.222);
    }
    k.ball(rich, 0.085, GOLD, 0, 1.12, 0);
  }
  if (type === 'k') {
    ring(0.78, 0.16);
    ring(1.05, 0.215, 0.024);
    k.box(rich, 0.085, 0.29, 0.085, GOLD, 0, 1.3, 0, 0.03);
    k.box(rich, 0.23, 0.085, 0.085, GOLD, 0, 1.33, 0, 0.03);
  }
  if (type === 'n') {
    k.put(g, k.shape('chess-horse', horse), paint, 0, 0.02, 0);
    // The mane, from between the ears down to the foot.
    k.hose(
      rich,
      GOLD,
      [
        [0.06, 0.97, 0],
        [-0.06, 0.94, 0],
        [-0.17, 0.79, 0],
        [-0.24, 0.56, 0],
        [-0.255, 0.32, 0],
      ],
      [0.03, 0.06, 0.065, 0.055, 0.03],
      10,
      20,
    );
    for (const s of [-1, 1]) {
      const ear = k.cone(g, 0.058, 0.17, paint, 0.03, 1.02, s * 0.085, 14);
      ear.rotation.set(s * 0.18, 0, -0.12);
      k.ball(g, 0.036, INK, 0.175, 0.755, s * 0.137);
      k.ball(g, 0.012, '#ffffff', 0.186, 0.768, s * 0.168, true);
      k.ball(g, 0.018, INK, 0.345, 0.575, s * 0.125);
    }
    // A bridle.
    const strap = k.hoop(rich, 0.115, 0.018, GOLD, 0.262, 0.615, 0);
    strap.rotation.set(0, Math.PI / 2, 0);
    strap.rotation.order = 'ZYX';
    strap.rotation.z = -0.75;
    strap.scale.set(1.36, 1.02, 1);
  }
}
