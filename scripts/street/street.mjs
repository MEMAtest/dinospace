// The things of Rescue Street, in the sizes of the game: x is along the road, +z looks at you, y is up.
import { both, cut, egg, hose, limb, melt, mix, noise, part, step } from '../face-heads/clay.mjs';

const white = () => [1, 1, 1],
  at = (f, x, y, z) => (p) => f([p[0] - x, p[1] - y, p[2] - z]),
  side = (f) => (p) => f([p[0], p[1], Math.abs(p[2])]),
  any =
    (...all) =>
    (p) =>
      Math.min(...all.map((f) => f(p)));
// A box with round edges: its middle, its whole size, and how round.
export const box =
  ([x, y, z], [w, h, d], r) =>
  (p) => {
    const a = Math.abs(p[0] - x) - w / 2 + r,
      b = Math.abs(p[1] - y) - h / 2 + r,
      c = Math.abs(p[2] - z) - d / 2 + r;
    return Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) + Math.min(0, Math.max(a, b, c)) - r;
  };
// A round disc that lies across the road, like a wheel: middle, how big, how deep, how round its edge is.
export const disc =
  ([x, y, z], big, deep, r) =>
  (p) => {
    const a = Math.hypot(p[0] - x, p[1] - y) - big + r,
      b = Math.abs(p[2] - z) - deep / 2 + r;
    return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(0, Math.max(a, b)) - r;
  };
const hoop =
  ([x, y, z], big, r) =>
  (p) =>
    Math.hypot(Math.hypot(p[0] - x, p[1] - y) - big, p[2] - z) - r;
export const zone = (name, shape, low, high, cell, more = {}) => ({
  zone: name,
  ...part({ name, shape, colour: white, cell, low, high, reach: 0.35, back: -99, ...more }),
});
const own = (name, shape, colour, low, high, cell, more = {}) =>
  part({ name, shape, colour, cell, low, high, reach: 0.4, back: -99, ...more });

// ---- the fire engine -----------------------------------------------------------------------------------------------
const WHEELS = [2.05, -0.75, -2.2];
export function engine() {
  const low = [-3.6, 0.3, -1.4],
    high = [3.7, 4.1, 1.4],
    arches = side(any(...WHEELS.map((x) => disc([x, 0.62, 1.05], 0.745, 1.0, 0.05)))),
    back = cut(0.06, box([-1.25, 1.34, 0], [4.1, 1.2, 2.06], 0.14), box([-1.25, 2.08, 0], [3.8, 1.15, 1.72], 0.1)),
    nose = melt(0.16, box([1.95, 1.28, 0], [2.14, 1.06, 2.08], 0.24), egg([2.72, 1.16, 0], [0.52, 0.44, 0.92])),
    cab = cut(0.05, nose, box([1.86, 1.86, 0], [1.72, 0.8, 1.7], 0.12)),
    posts = side(any(limb([0.98, 1.6, 0.9], [0.98, 3.4, 0.86], 0.09), limb([2.84, 1.7, 0.88], [2.6, 3.4, 0.84], 0.1))),
    wall = box([0.95, 2.1, 0], [0.16, 1.1, 1.9], 0.07);
  return [
    zone('red', cut(0.04, melt(0.07, back, cab, wall, posts), arches), low, high, 0.13),
    // Rims over the wheels, a stripe, and the roof with a little lip.
    zone(
      'white',
      side(any(...WHEELS.map((x) => both(0.02, hoop([x, 0.62, 1.03], 0.79, 0.065), (p) => 0.66 - p[1])))),
      low,
      [3.7, 1.7, 1.4],
      0.065,
    ),
    zone('white', side(cut(0.02, box([-1.2, 1.02, 1.045], [4.0, 0.13, 0.07], 0.03), arches)), low, [3.7, 1.3, 1.4], 0.065),
    zone('white', melt(0.1, box([1.84, 3.45, 0], [2.26, 0.2, 2.1], 0.1), egg([1.8, 3.5, 0], [0.9, 0.16, 0.8])), low, high, 0.098),
    zone(
      'dark',
      melt(0.05, box([-0.1, 0.66, 0], [6.3, 0.26, 1.5], 0.1), box([1.86, 1.5, 0], [1.6, 0.16, 1.6], 0.06)),
      low,
      [3.7, 1.9, 1.4],
      0.117,
    ),
    // A steel bumper, and a grille with bars.
    zone(
      'steel',
      melt(0.06, box([3.24, 0.74, 0], [0.26, 0.3, 2.16], 0.12), box([3.16, 1.0, 0], [0.16, 0.1, 1.6], 0.04)),
      [2.9, 0.4, -1.3],
      [3.6, 1.2, 1.3],
      0.072,
    ),
    zone(
      'steel',
      any(...[1.16, 1.28, 1.4].map((y) => limb([3.2 - (y - 1.16) * 0.2, y, -0.4], [3.2 - (y - 1.16) * 0.2, y, 0.4], 0.038))),
      [2.9, 1, -0.6],
      [3.5, 1.6, 0.6],
      0.034,
    ),
    // The lockers on both sides, each with a handle; and where the hose is joined on.
    zone(
      'yellow',
      side(any(...[-2.6, -1.6, -0.6].map((x) => box([x, 1.44, 1.05], [0.84, 0.46, 0.12], 0.05)))),
      [-3.3, 1.1, -1.3],
      [0, 1.8, 1.3],
      0.065,
    ),
    zone(
      'steel',
      side(
        any(
          ...[-2.6, -1.6, -0.6].map((x) =>
            hose(
              [
                [x - 0.14, 1.42, 1.1, 0.026],
                [x - 0.11, 1.42, 1.16, 0.026],
                [x + 0.11, 1.42, 1.16, 0.026],
                [x + 0.14, 1.42, 1.1, 0.026],
              ],
              0.01,
            ),
          ),
        ),
      ),
      [-3.3, 1.3, -1.3],
      [0, 1.6, 1.3],
      0.034,
    ),
    zone('steel', side(box([0.34, 1.4, 1.045], [0.6, 0.62, 0.1], 0.05)), [-0.1, 1, -1.3], [0.9, 1.9, 1.3], 0.065),
    zone(
      'red',
      side(any(hoop([0.2, 1.5, 1.14], 0.085, 0.028), hoop([0.48, 1.5, 1.14], 0.085, 0.028))),
      [-0.1, 1.3, -1.3],
      [0.9, 1.75, 1.3],
      0.03,
    ),
    zone('yellow', side(disc([0.34, 1.24, 1.12], 0.09, 0.14, 0.03)), [0.1, 1.1, -1.3], [0.6, 1.4, 1.3], 0.034),
    // Steel rings for the lights.
    zone('steel', side(at(egg([0, 0, 0], [0.12, 0.23, 0.23]), 3.06, 1.24, 0.74)), [2.8, 0.9, -1.1], [3.3, 1.6, 1.1], 0.058),
  ];
}
// A wheel with a thick tyre, blocks on it, and a yellow rim with bolts. Its middle is the origin.
export function wheel(cell = 0.062) {
  const grooves = (p) => {
      const a = (Math.atan2(p[1], p[0]) / (Math.PI * 2)) * 22,
        t = Math.abs(a - Math.round(a)) / 22;
      return Math.max(t * Math.PI * 2 * 0.62 - 0.028, 0.57 - Math.hypot(p[0], p[1]), 0.05 - Math.abs(p[2]));
    },
    tyre = cut(0.015, cut(0.03, disc([0, 0, 0], 0.64, 0.46, 0.13), side(disc([0, 0, 0.26], 0.41, 0.16, 0.04))), grooves),
    rim = side(cut(0.03, disc([0, 0, 0.1], 0.372, 0.2, 0.05), egg([0, 0, 0.26], [0.27, 0.27, 0.11]))),
    hub = side(egg([0, 0, 0.17], [0.12, 0.12, 0.08])),
    bolts = side(
      any(
        ...[0, 1, 2, 3, 4].map((i) =>
          egg([Math.cos(i * 1.2566) * 0.215, Math.sin(i * 1.2566) * 0.215, 0.165], [0.036, 0.036, 0.04]),
        ),
      ),
    );
  const low = [-0.8, -0.8, -0.4],
    high = [0.8, 0.8, 0.4];
  return [zone('tyre', tyre, low, high, cell), zone('rim', rim, low, high, cell), zone('hub', any(hub, bolts), low, high, 0.032)];
}

// ---- beside the road -------------------------------------------------------------------------------------------------
const rgb = (hex) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);
const between = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
// Many of these are in sight at once, so their boxes are not small: a tree is about 2,500 corners.
// Leaves: lumps on lumps.
const leafy = (shape, much, size) => (p) => {
  const d = shape(p);
  return d > much * 3
    ? d
    : d -
        much * (noise(p[0] * size + 5, p[1] * size, p[2] * size) * 1.4 - 0.5) -
        much * 0.5 * noise(p[0] * size * 2.3, p[1] * size * 2.3 + 9, p[2] * size * 2.3);
};
const green = (dark, light, from, to) => {
  const a = rgb(dark),
    b = rgb(light);
  return (p, n) => between(a, b, step(from, to, p[1] + n[1] * 0.5 + noise(p[0] * 3, p[1] * 3, p[2] * 3) * 0.5));
};
const bark = (p) => between(rgb('#7a4d28'), rgb('#a3703f'), noise(p[0] * 9, p[1] * 2.2, p[2] * 9));
export function tree(n = 0) {
  const lumps = [
      [[0, 2.9, 0], 1.25],
      [[0.85, 2.45, 0.25], 0.85],
      [[-0.8, 2.5, -0.15], 0.9],
      [[0.15, 2.35, 0.75], 0.72],
      [[0.1, 3.75, 0], 0.88],
      [[-0.35, 3.3, 0.5], 0.75],
    ].map(([c, r]) => egg(n ? [c[0] * -0.8, c[1] * 1.12 - 0.1, c[2]] : c, [r, r * 0.92, r])),
    crown = leafy(melt(0.28, ...lumps), 0.17, 3.1),
    trunk = melt(
      0.14,
      limb([0, 0, 0], [0.04, 1.9, 0], 0.3, 0.2),
      limb([0, 1.3, 0], [0.6, 2.1, 0.1], 0.14, 0.1),
      limb([0, 1.4, 0], [-0.6, 2.2, 0], 0.13, 0.09),
      side(egg([0.1, 0, 0.22], [0.3, 0.16, 0.2])),
    );
  const low = [-2.1, -0.15, -1.8],
    high = [2.1, 5.2, 1.8];
  return [
    own('leaves', crown, n ? green('#2c8a3c', '#8fdc52', 1.6, 4.4) : green('#2f9440', '#7fd650', 1.6, 4.2), low, high, 0.22, {
      reach: 0.7,
    }),
    own('trunk', trunk, bark, [-0.9, -0.1, -0.7], [0.9, 2.4, 0.7], 0.14, { reach: 0.6 }),
  ];
}
export function pine() {
  const tiers = [
      [0.75, 1.5, 1.35],
      [1.75, 1.2, 1.25],
      [2.7, 0.88, 1.2],
      [3.5, 0.56, 1.1],
    ],
    cone =
      ([y, r, h]) =>
      (p) => {
        const t = (p[1] - y) / h,
          a = Math.atan2(p[2], p[0]),
          wide = r * (1 - t) * (1 + 0.07 * Math.cos(a * 9 + y * 4));
        return Math.max((Math.hypot(p[0], p[2]) - wide) * 0.66, y - p[1] + 0.12 * Math.cos(a * 9 + y * 4), p[1] - y - h);
      },
    shape = leafy(melt(0.1, ...tiers.map(cone)), 0.05, 5);
  return [
    own('needles', shape, green('#1f6f47', '#58b96a', 0.6, 4.4), [-1.8, 0.4, -1.8], [1.8, 5, 1.8], 0.19, { reach: 0.6 }),
    own('trunk', limb([0, 0, 0], [0, 1.2, 0], 0.24, 0.2), bark, [-0.4, -0.3, -0.4], [0.4, 1.5, 0.4], 0.1),
  ];
}
export function bush() {
  const shape = leafy(
      melt(
        0.14,
        egg([0, 0.42, 0], [0.64, 0.56, 0.56]),
        egg([0.58, 0.32, 0.1], [0.46, 0.4, 0.42]),
        egg([-0.52, 0.3, 0.14], [0.44, 0.38, 0.42]),
      ),
      0.09,
      5,
    ),
    flowers = any(
      ...[
        [0.1, 0.9, 0.28],
        [-0.45, 0.6, 0.48],
        [0.62, 0.62, 0.42],
        [0.22, 0.5, 0.6],
        [-0.15, 0.72, 0.52],
      ].map(([x, y, z]) => egg([x, y, z], [0.095, 0.095, 0.095])),
    );
  return [
    own('leaves', shape, green('#2f9440', '#86da55', 0.1, 1), [-1.15, -0.1, -0.8], [1.2, 1.2, 0.9], 0.12, { reach: 0.3 }),
    zone('flower', flowers, [-0.8, 0.3, 0], [0.9, 1.15, 0.9], 0.075),
  ];
}
// A little house: its middle stands on the origin, its door looks at the road.
export function cottage() {
  const low = [-2.9, -0.1, -2.2],
    high = [2.9, 5.6, 2.4],
    slope = 0.82,
    // Rows of round tiles.
    roof = (p) => {
      const s = Math.abs(p[2]),
        top = 4.72 - s * slope,
        down = Math.hypot(1, slope) * s,
        row = down * 2.6,
        drop = (row - Math.floor(row)) * 0.1,
        wave = 0.035 * Math.cos(p[0] * 11 + Math.floor(row) * Math.PI);
      const over = (p[1] - top - drop - wave + 0.05) * 0.68,
        under = (top - 0.36 - p[1]) * 0.77;
      return Math.max(over, under, Math.abs(p[0]) - 2.55, s - 2.02);
    },
    gable = (p) => Math.max((p[1] - 4.2 + Math.abs(p[2]) * slope) * 0.77, Math.abs(p[0]) - 2.2, Math.abs(p[2]) - 1.5, 2.6 - p[1]),
    walls = melt(0.05, box([0, 1.55, 0], [4.4, 3.1, 3], 0.12), gable),
    frames = (w, h, x, y, t) =>
      cut(0.01, box([x, y, 1.53], [w + 0.26, h + 0.26, 0.16], 0.05), box([x, y, 1.6], [w, h, 0.5], 0.03)),
    cross = (x) => any(box([x, 1.85, 1.56], [0.07, 0.95, 0.07], 0.02), box([x, 1.85, 1.56], [0.95, 0.07, 0.07], 0.02));
  // It stands far off: nobody sees it from behind.
  const front = { without: (p, n) => n[2] < -0.35 || n[1] < -0.8 };
  return [
    zone('wall', walls, low, high, 0.22, front),
    zone('roof', roof, low, high, 0.175, front),
    zone(
      'white',
      any(frames(0.95, 0.95, -1.4, 1.85), frames(0.95, 0.95, 1.4, 1.85), frames(0.95, 1.75, 0, 0.9), cross(-1.4), cross(1.4)),
      [-2.2, -0.1, 1.3],
      [2.2, 2.7, 1.8],
      0.1,
    ),
    zone(
      'glass',
      any(box([-1.4, 1.85, 1.5], [1, 1, 0.08], 0.02), box([1.4, 1.85, 1.5], [1, 1, 0.08], 0.02)),
      [-2.1, 1.2, 1.3],
      [2.1, 2.5, 1.7],
      0.098,
    ),
    zone(
      'door',
      cut(
        0.02,
        box([0, 0.86, 1.52], [0.94, 1.72, 0.12], 0.03),
        any(box([0, 1.3, 1.62], [0.6, 0.5, 0.12], 0.04), box([0, 0.55, 1.62], [0.6, 0.6, 0.12], 0.04)),
      ),
      [-0.6, -0.1, 1.3],
      [0.6, 1.9, 1.75],
      0.07,
    ),
    zone('knob', egg([0.34, 0.86, 1.62], [0.06, 0.06, 0.06]), [0.2, 0.7, 1.5], [0.5, 1, 1.75], 0.034),
    zone('step', box([0, 0.06, 1.9], [1.5, 0.16, 0.8], 0.06), [-0.9, -0.1, 1.4], [0.9, 0.25, 2.4], 0.112),
    zone(
      'wood',
      any(box([-1.4, 1.16, 1.74], [1.24, 0.22, 0.34], 0.06), box([1.4, 1.16, 1.74], [1.24, 0.22, 0.34], 0.06)),
      [-2.2, 0.9, 1.4],
      [2.2, 1.45, 2.05],
      0.091,
    ),
    zone(
      'flower',
      any(...[-1.8, -1.4, -1, 1, 1.4, 1.8].map((x) => egg([x, 1.38, 1.76], [0.15, 0.15, 0.14]))),
      [-2.1, 1.1, 1.5],
      [2.1, 1.7, 2.05],
      0.11,
    ),
    zone(
      'brick',
      any(box([1.35, 4.5, -0.6], [0.62, 1.5, 0.62], 0.05), box([1.35, 5.2, -0.6], [0.8, 0.2, 0.8], 0.05)),
      [0.8, 3.5, -1.2],
      [1.9, 5.5, 0],
      0.119,
    ),
  ];
}
// The crown of a tree that fell over the road, its trunk coming from the left.
export function crown() {
  const lumps = [
    [[0.9, 0.5, 0], 1.15],
    [[1.7, 0.1, 0.5], 0.9],
    [[1.3, 1.2, -0.5], 0.85],
    [[0.5, -0.1, 0.8], 0.66],
    [[2, 0.8, -0.3], 0.74],
  ].map(([c, r]) => egg(c, [r, r, r]));
  const shape = leafy(melt(0.24, ...lumps), 0.16, 3.3);
  return [own('leaves', shape, green('#2f9440', '#7fd650', -0.7, 2.3), [-0.7, -1.3, -1.8], [3.2, 2.5, 2], 0.14, { reach: 0.6 })];
}
export function hydrant() {
  const body = melt(
    0.05,
    limb([0, 0.12, 0], [0, 0.66, 0], 0.22, 0.2),
    egg([0, 0.74, 0], [0.23, 0.17, 0.23]),
    egg([0, 0.93, 0], [0.07, 0.07, 0.07]),
    egg([0, 0.05, 0], [0.32, 0.09, 0.32]),
  );
  return [
    zone('red', body, [-0.45, -0.1, -0.45], [0.45, 1.1, 0.45], 0.055),
    zone(
      'yellow',
      any(side(disc([0, 0.48, 0.27], 0.1, 0.12, 0.03)), (p) => Math.hypot(Math.hypot(p[0], p[2]) - 0.235, p[1] - 0.62) - 0.032),
      [-0.45, 0.2, -0.45],
      [0.45, 0.8, 0.45],
      0.045,
    ),
  ];
}
