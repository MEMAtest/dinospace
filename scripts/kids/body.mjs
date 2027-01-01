// What the two brothers wear: a top, trousers, arms and legs, in the sizes of the games (a boy is about 1.75 tall). Every part
// is one thing that gets its colour in the game (zone), so the same shapes are an explorer's suit, pyjamas or a school uniform.
// Here they look towards +z; bake.mjs turns them round.
import { ball, both, cut, egg, hose, limb, melt, part } from '../face-heads/clay.mjs';

const side = (f) => (p) => f([Math.abs(p[0]), p[1], p[2]]);
// A round cord about a body: how wide, how deep, how thick.
const ring = (y, a, b, r) => (p) => {
  const t = Math.atan2(p[2] / b, p[0] / a);
  return Math.hypot(p[0] - Math.cos(t) * a, p[1] - y, p[2] - Math.sin(t) * b) - r;
};
const white = () => [1, 1, 1];
const one = (zone, shape, low, high, cell, reach = 0.16) => ({
  zone,
  ...part({ name: zone, shape, colour: white, cell, low, high, reach, back: -9 }),
});

const chest = melt(0.1, egg([0, 0.74, 0], [0.275, 0.22, 0.225]), egg([0, 0.92, -0.01], [0.235, 0.17, 0.175])),
  hips = melt(0.06, egg([0, 0.56, 0], [0.272, 0.15, 0.225]), side(egg([0.145, 0.5, 0], [0.125, 0.12, 0.135])));

export const torso = () => [
  one(
    'top',
    both(0.03, chest, (p) => 0.585 - p[1]),
    [-0.35, 0.5, -0.3],
    [0.35, 1.15, 0.3],
    0.036,
  ),
  one(
    'legs',
    both(0.03, hips, (p) => p[1] - 0.62),
    [-0.35, 0.34, -0.3],
    [0.35, 0.7, 0.3],
    0.036,
  ),
  one('skin', limb([0, 1.0, -0.01], [0, 1.16, -0.01], 0.1), [-0.2, 0.85, -0.2], [0.2, 1.3, 0.2], 0.036),
  one('collar', ring(1.045, 0.15, 0.135, 0.042), [-0.25, 0.95, -0.25], [0.25, 1.14, 0.25], 0.026),
  one('belt', ring(0.6, 0.268, 0.222, 0.036), [-0.35, 0.53, -0.3], [0.35, 0.67, 0.3], 0.026),
];
// His right and left arm hang from the shoulder: the origin. `s` is the side.
const arm = (s, [elbow, wrist, hand], turn) => {
  const at = (v) => [v[0] * s, v[1], v[2]],
    sleeve = hose(
      [
        [0, 0, 0, 0.088],
        [...at(elbow), 0.08],
        [...at(wrist), 0.066],
      ],
      0.05,
    ),
    cuff = egg(at(wrist.map((v, i) => v + (hand[i] - v) * 0.1)), [0.092, 0.036, 0.092], turn(s)),
    d = hand.map((v, i) => v - wrist[i]),
    long = Math.hypot(...d),
    way = d.map((v) => v / long),
    // Across the palm, and out of it.
    flat = [0, 0, 1],
    fingers = [-1, 0, 1].map((f) => {
      const from = hand.map((v, i) => v + way[i] * 0.03 + flat[i] * f * 0.036);
      return limb(at(from), at(from.map((v, i) => v + way[i] * 0.07 + flat[i] * f * 0.008)), 0.026, 0.022);
    }),
    thumb = limb(
      at(hand.map((v, i) => v - way[i] * 0.02 + flat[i] * 0.04)),
      at(hand.map((v, i) => v + way[i] * 0.03 + flat[i] * 0.088)),
      0.027,
      0.021,
    ),
    palm = melt(0.03, ball(...at(hand), 0.058), limb(at(wrist), at(hand), 0.045));
  const low = [-0.5, -0.55, -0.3],
    high = [0.5, 0.2, 0.55];
  return [
    one('top', sleeve, low, high, 0.034, 0.1),
    one('cuff', cuff, low, high, 0.022, 0.05),
    one('skin', melt(0.016, palm, thumb, ...fingers), low, high, 0.022, 0.05),
  ];
};
export const hanging = (s) =>
  arm(
    s,
    [
      [0.1, -0.14, 0.01],
      [0.15, -0.27, 0.05],
      [0.17, -0.35, 0.075],
    ],
    (q) => [0.2, 0, 0.3 * q],
  );
// His hands on a steering wheel.
export const reaching = (s) =>
  arm(
    s,
    [
      [0.08, -0.15, 0.05],
      [0.0, -0.14, 0.2],
      [-0.03, -0.11, 0.28],
    ],
    () => [1.4, 0, 0],
  );
export const leg = (bare = false) => {
  const low = [-0.2, -0.56, -0.24],
    high = [0.2, 0.18, 0.34],
    shoe = cut(
      0.02,
      melt(0.05, egg([0, -0.385, 0.075], [0.105, 0.078, 0.135]), egg([0, -0.355, -0.03], [0.095, 0.095, 0.095])),
      (p) => p[1] + 0.43,
    ),
    sole = both(
      0.012,
      (p) => melt(0.05, egg([0, -0.43, 0.08], [0.122, 0.1, 0.152]), egg([0, -0.43, -0.03], [0.108, 0.1, 0.11]))(p),
      (p) => Math.abs(p[1] + 0.442) - 0.026,
    );
  return [
    one('legs', limb([0, 0, 0], [0, bare ? -0.12 : -0.27, 0], 0.122, bare ? 0.12 : 0.102), low, high, 0.036, 0.1),
    ...(bare
      ? [
          one(
            'skin',
            melt(0.04, limb([0, -0.1, 0], [0, -0.36, 0], 0.082, 0.062), egg([0, -0.415, 0.06], [0.08, 0.05, 0.13])),
            low,
            high,
            0.032,
            0.08,
          ),
        ]
      : [
          one('cuff', egg([0, -0.28, 0], [0.126, 0.04, 0.126]), low, high, 0.03, 0.05),
          one('shoe', shoe, low, high, 0.03, 0.08),
          one('sole', sole, low, high, 0.024, 0.05),
          one(
            'lace',
            side(
              hose(
                [
                  [0, -0.3, 0.085, 0.012],
                  [0.045, -0.315, 0.09, 0.012],
                ],
                0.005,
              ),
            ),
            low,
            high,
            0.014,
            0.02,
          ),
        ]),
  ];
};
