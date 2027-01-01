// The four cars of the garage. Each is one smooth body that is cut into six panels with seams between them, because he paints
// them one by one. They look along +x and stand on y = 0, open at the top, with the same places for wheels and seats as before.
import { both, cut, egg, hose, limb, melt } from '../face-heads/clay.mjs';
import { box, disc, zone } from '../street/street.mjs';

const side = (f) => (p) => f([p[0], p[1], Math.abs(p[2])]),
  any =
    (...all) =>
    (p) =>
      Math.min(...all.map((f) => f(p)));
const LOW = [-1.95, 0.05, -1.1],
  HIGH = [1.95, 2.1, 1.1],
  X = [0.88, -0.86];
// Where he and his friend sit.
const cockpit = (floor, from = -0.74, to = 0.5, wide = 0.58) =>
  box([(from + to) / 2, floor + 0.9, 0], [to - from, 1.8, wide * 2], 0.12);
// A bulge over each wheel.
const wings = (r, w, h, out = 0.66, deep = 0.19) => side(any(...X.map((x) => egg([x, r + 0.2, out], [w, h, deep]))));

const BODY = {
  beetle: cut(
    0.07,
    melt(
      0.13,
      box([-0.02, 0.62, 0], [2.5, 0.5, 1.5], 0.2),
      egg([0.8, 0.68, 0], [0.74, 0.37, 0.6]),
      egg([-0.9, 0.74, 0], [0.66, 0.44, 0.64]),
      wings(0.38, 0.54, 0.34),
    ),
    cockpit(0.53),
  ),
  pickup: cut(
    0.06,
    melt(
      0.07,
      box([0, 0.72, 0], [2.84, 0.5, 1.5], 0.13),
      box([0.93, 0.84, 0], [0.94, 0.4, 1.36], 0.17),
      box([-0.56, 0.96, 0], [0.16, 0.5, 1.46], 0.07),
      wings(0.42, 0.56, 0.3, 0.68, 0.16),
    ),
    any(cockpit(0.59, -0.48, 0.5), box([-1.0, 1.3, 0], [0.64, 1.1, 1.02], 0.07)),
  ),
  racer: cut(
    0.07,
    melt(
      0.12,
      box([-0.1, 0.5, 0], [1.9, 0.36, 1.1], 0.16),
      egg([0.96, 0.56, 0], [0.82, 0.29, 0.44]),
      egg([-0.95, 0.66, 0], [0.62, 0.36, 0.5]),
      side(both(0.06, egg([0, 0.56, 0.62], [0.92, 0.27, 0.25]), (p) => Math.abs(p[0]) - 0.5)),
    ),
    cockpit(0.49, -0.74, 0.46, 0.5),
  ),
  jeep: cut(
    0.05,
    melt(
      0.05,
      box([0, 0.84, 0], [2.72, 0.48, 1.46], 0.1),
      box([0.9, 0.95, 0], [0.96, 0.36, 1.06], 0.13),
      box([-1.0, 0.98, 0], [0.72, 0.38, 1.4], 0.1),
      side(box([0.99, 1.05, 0.72], [0.96, 0.11, 0.42], 0.05)),
      side(box([-1, 1.05, 0.72], [0.82, 0.11, 0.36], 0.05)),
    ),
    cockpit(0.69, -0.62, 0.48),
  ),
};
// Six panels: the bonnet, his door, the other door, the back, the front wings and the back wings. Between them is a seam.
// Each is the same smooth body, cut with clean lines.
const GAP = 0.011;
const panels = (split, from = -0.56, to = 0.47) => {
  const front = (p) => to + GAP - p[0],
    back = (p) => p[0] - from + GAP,
    mid = [(p) => p[0] - to + GAP, (p) => from + GAP - p[0]],
    inner = (p) => Math.abs(p[2]) - split + GAP,
    outer = (p) => split + GAP - Math.abs(p[2]);
  return [
    [front, inner],
    [...mid, (p) => GAP - p[2]],
    [...mid, (p) => p[2] + GAP],
    [back, inner],
    [front, outer],
    [back, outer],
  ];
};
// Round holes for the wheels: how high, how big, and how far from the middle they begin.
const ARCH = { beetle: [0.38, 0.45, 0.6], pickup: [0.42, 0.49, 0.6], racer: [0.36, 0.45, 0.5], jeep: [0.48, 0.55, 0.56] };
const arches = ([y, r, from]) => X.map((x) => (p) => Math.min(r - Math.hypot(p[0] - x, p[1] - y), Math.abs(p[2]) - from));
const SPLIT = { beetle: 0.5, pickup: 0.53, racer: 9, jeep: 0.52 };
// A racer has wings of its own in place of the ones over the wheels.
const WINGS = {
  racer: {
    4: melt(
      0.04,
      box([1.58, 0.32, 0], [0.4, 0.08, 1.76], 0.035),
      side(box([1.58, 0.42, 0.86], [0.44, 0.26, 0.07], 0.03)),
      box([1.5, 0.42, 0], [0.2, 0.2, 0.3], 0.06),
    ),
    5: melt(
      0.03,
      box([-1.3, 1.22, 0], [0.46, 0.09, 1.72], 0.04),
      side(box([-1.3, 1.22, 0.86], [0.5, 0.36, 0.07], 0.03)),
      side(limb([-1.15, 0.8, 0.3], [-1.28, 1.2, 0.3], 0.05)),
    ),
  },
  jeep: {
    5: side(
      hose(
        [
          [-0.64, 0.95, 0.6, 0.06],
          [-0.64, 1.66, 0.58, 0.06],
          [-0.64, 1.77, 0.55, 0.06],
          [-0.64, 1.86, 0.48, 0.06],
          [-0.64, 1.91, 0.36, 0.06],
          [-0.64, 1.92, 0, 0.06],
        ],
        0.03,
      ),
    ),
  },
};
export function car(kind) {
  const body = BODY[kind],
    [y, r, from] = ARCH[kind],
    holes = arches(ARCH[kind]),
    out = {};
  panels(SPLIT[kind]).forEach((trims, i) => {
    const more = WINGS[kind]?.[i];
    out[`${kind}-${i}`] = () => [
      ...(kind === 'racer' && more ? [] : [zone('paint', body, LOW, HIGH, 0.055, { trims: [...trims, ...holes] })]),
      ...(more ? [zone('paint', more, LOW, HIGH, 0.045)] : []),
    ];
  });
  // What shows in the seams and round the wheels: a dark body, a little smaller, with slightly bigger holes.
  const wells = side(any(...X.map((x) => disc([x, y, from + 0.6], r + 0.03, 1.2, 0.04))));
  out[`${kind}-in`] = () => [
    zone(
      'dark',
      cut(0.02, (p) => body(p) + 0.032, wells),
      LOW,
      HIGH,
      0.07,
    ),
  ];
  return out;
}
// The stickers bend with the car. Each is a small net that is laid onto it: where its middle is, how big it is, and how far
// every knot goes in from there. `right` and `up` are the ways of the picture, `out` is where it is looked at from.
const NET = 10;
const WAYS = {
  side: { right: [1, 0, 0], up: [0, 1, 0], out: [0, 0, 1] },
  back: { right: [0, 0, 1], up: [0, 1, 0], out: [-1, 0, 0] },
  top: { right: [0, 0, -1], up: [-1, 0, 0], out: [0, 1, 0] },
  rear: { right: [0, 0, 1], up: [1, 0, 0], out: [0, 1, 0] },
};
const STICKERS = {
  beetle: { number: [-0.3, 0.66, 0], shape: [0.2, 0.66, 0], back: [0, 0.78, 0], top: [0.9, 0, 0], rear: [-1.14, 0, 0] },
  pickup: { number: [-0.3, 0.74, 0], shape: [0.2, 0.74, 0], back: [0, 0.74, 0], top: [0.9, 0, 0] },
  racer: { number: [-0.3, 0.58, 0], shape: [0.2, 0.58, 0], back: [0, 0.68, 0], top: [0.88, 0, 0], rear: [-1.3, 0, 0] },
  jeep: { number: [-0.3, 0.84, 0], shape: [0.2, 0.84, 0], back: [0, 0.86, 0], top: [0.88, 0, 0], rear: [-1, 0, 0] },
};
const SIZE = { number: 0.46, shape: 0.48, back: 0.46, top: 0.6, rear: 0.42 };
const FAR = 2.4;
export function stickers(kind) {
  const shape = any(BODY[kind], ...Object.values(WINGS[kind] ?? {}));
  return Object.fromEntries(
    Object.entries(STICKERS[kind]).map(([name, mid]) => {
      const { right, up, out } = WAYS[name] ?? WAYS.side,
        size = SIZE[name],
        far = [];
      for (let j = 0; j <= NET; j += 1)
        for (let i = 0; i <= NET; i += 1) {
          const a = (i / NET - 0.5) * size,
            b = (0.5 - j / NET) * size;
          let t = 0;
          for (let n = 0; n < 600 && t < FAR; n += 1) {
            const d = shape(mid.map((v, m) => v + right[m] * a + up[m] * b + out[m] * (FAR - t)));
            if (d < 0.001) break;
            t += Math.max(0.001, d * 0.6);
          }
          far.push(t);
        }
      const near = Math.min(...far);
      return [
        name,
        {
          size,
          at: mid.map((v, m) => +(v + out[m] * (FAR - near + 0.012)).toFixed(4)),
          // In thousandths. Over an edge it does not fall down into the car.
          bend: far.map((t) => Math.round(Math.min(0.16, t - near) * 1000)),
        },
      ];
    }),
  );
}
