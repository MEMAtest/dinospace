// What all animal heads have in common: a skull that is cut in two along the lips, a mouth, a tongue, teeth, sockets for
// the eyes, a wet nose. Each animal says how it is different.
import { clamp, coats, cut, egg, ink, limb, melt, mix, noise, part, puff, step } from './clay.mjs';

const far = (p, [x, y, z]) => Math.hypot(Math.abs(p[0]) - x, p[1] - y, p[2] - z);

export function beast({
  skull, // the whole closed head, for x >= 0
  coat, // (p, n) => colour
  length, // (p) => how long the fur is
  comb,
  kind = 'fur',
  lips = { y: -0.44, curve: 0.25 },
  hinge = [0, -0.3, -0.05],
  hole = { at: [0, -0.52, 0.38], r: [0.3, 0.17, 0.36] },
  eye, // { at, r }
  rim = '#1c1418',
  rimWide = 0.05,
  thin = 0.03, // half of how far the lips are apart
  line1 = 0.02, // how thick the line of the mouth is
  wide = 0.44, // how far the corners are
  nose, // { shape, colour }
  tongue = { z: 0.5, wide: 0.19, colour: '#e8617a' },
  teeth = null, // list of shapes that stay above, and { low: [...] } that go with the jaw
  more = [], // ears, horns: parts of their own
  low = [-1.5, -1.6, -0.8],
  high = [1.5, 1.6, 1.6],
  cell = 0.042,
  mouthColour = '#7a1f30',
  words = {},
}) {
  const wrap = (shape) => (p) => shape([Math.abs(p[0]), p[1], p[2]]);
  const closed = wrap(skull),
    lip = lips.at ?? ((x) => lips.y + lips.curve * x * x),
    socket = wrap(egg(eye.at, [eye.r * 1.03, eye.r * 1.03, eye.r * 1.03])),
    hollow = egg(hole.at, hole.r),
    // The lips are a thin cut that gets thinner towards the corners; behind it is the mouth.
    slit = (p) => {
      const x = Math.abs(p[0]),
        t = clamp(x / wide);
      return Math.max(Math.abs(p[1] - lip(x, p[2])) - thin * Math.sqrt(1 - t * t) - 0.004, x - wide, hole.at[2] - p[2]);
    },
    mouth = melt(0.03, slit, hollow),
    head = cut(0.014, cut(0.03, closed, socket), mouth),
    red = ink(mouthColour),
    deep = ink('#35090f'),
    rimInk = ink(rim);
  const inner = (p) => step(0.008, 0.028, -closed(p)) * step(0.05, 0.02, mouth(p)); // inside the mouth
  const line = (p) => {
    if (!line1) return 0;
    const x = Math.abs(p[0]);
    return (
      step(line1 * 1.9, line1 * 0.6, Math.abs(p[1] - lip(x, p[2]))) * step(wide + 0.05, wide - 0.05, x) * (p[2] > 0.2 ? 0.9 : 0)
    );
  };
  const colour = (p, n) => {
    const c = coat(p, n),
      e = far(p, eye.at),
      dark = Math.max(step(eye.r * 1.08 + rimWide, eye.r * 1.03, e), line(p)),
      wet = inner(p) * (e < eye.r * 1.25 ? 0 : 1),
      back = step(0.45, 0.1, p[2]);
    return c.map((v, i) => mix(mix(v, rimInk[i], dark), mix(red[i], deep[i], back), wet));
  };
  const fur = (p, n) => {
    const x = Math.abs(p[0]),
      m = Math.abs(p[1] - lip(x, p[2])),
      bare = p[2] > 0.15 && x < wide + 0.08 ? step(0.02, 0.13, m) * 0.85 + 0.15 : 1;
    return (
      (length ? length(p, n) : 0) *
      step(eye.r * 1.0, eye.r * 1.9, far(p, eye.at)) *
      (nose ? step(0.0, 0.16, wrap(nose.shape)(p)) : 1) *
      (1 - inner(p)) *
      bare
    );
  };
  // How much a place goes down with the jaw: all of it under the lips, nothing at the corners and behind the ears.
  const jaw = (p) => {
    const x = Math.abs(p[0]),
      down = lip(Math.min(x, wide), p[2]) - p[1],
      reach = wide + clamp(down * 1.1, 0, 0.5),
      at = 1 - step(reach * 0.4, reach, x),
      deepIn = step(hole.at[2] + 0.1, hole.at[2] - 0.15, p[2]);
    return at * mix(down > 0 ? 1 : 0, step(-0.14, 0.14, down), deepIn) * step(hinge[2] - 0.25, hinge[2] + 0.35, p[2]);
  };
  const from = nose?.mid ?? [0, -0.05, 0.9];
  const lie =
    comb ??
    ((p) => {
      const d = p.map((v, i) => v - from[i]),
        l = Math.hypot(...d) || 1;
      return [d[0] / l, d[1] / l - 0.35, d[2] / l];
    });
  const parts = [part({ name: 'skull', kind, shape: head, colour, fur, comb: lie, jaw, low, high, cell })];
  if (nose)
    parts.push(
      part({
        name: 'nose',
        kind: 'wet',
        shape: wrap(nose.shape),
        colour: nose.coat ?? coats(nose.colour),
        cell: 0.026,
        low: [-0.45, -0.5, 0.3],
        high: [0.45, 0.5, 1.6],
        reach: 0.16,
      }),
    );
  if (tongue) {
    const y = lips.y - (tongue.deep ?? 0.17),
      z = tongue.z,
      t = cut(
        0.05,
        melt(0.08, egg([0, y, z - 0.2], [tongue.wide, 0.05, 0.34]), egg([0, y - 0.005, z], [tongue.wide * 0.95, 0.055, 0.2])),
        limb([0, y + 0.07, z - 0.4], [0, y + 0.068, z + 0.16], 0.022),
      );
    parts.push(
      part({
        name: 'tongue',
        kind: 'wet',
        at: hinge,
        shape: t,
        colour: coats(tongue.colour),
        cell: 0.03,
        low: [-0.4, y - 0.2, z - 0.7],
        high: [0.4, y + 0.2, z + 0.4],
        reach: 0.2,
      }),
    );
  }
  if (teeth) {
    const ivory = coats('#fffaf0', ['#e9d3ae', (p) => step(0.06, 0.0, Math.abs(p[1] - lip(Math.abs(p[0]), p[2]))) * 0.5]);
    const box2 = {
      cell: teeth.cell ?? 0.022,
      low: [-0.8, -1.2, -0.1],
      high: [0.8, 0.2, 1.6],
      reach: 0.1,
      kind: 'wet',
      colour: ivory,
    };
    if (teeth.up) parts.push(part({ name: 'teeth', shape: wrap(melt(0.005, ...teeth.up)), ...box2 }));
    if (teeth.low) parts.push(part({ name: 'teethlow', at: hinge, shape: wrap(melt(0.005, ...teeth.low)), ...box2 }));
  }
  parts.push(...more);
  return { parts, words: { eye: { at: eye.at, r: eye.r, ...eye.look }, hinge, corner: [wide, lip(wide, 0.6)], ...words } };
}
// An ear: a cup of skin, soft inside. It is made once for the right and once for the left.
export function ears({
  shape,
  hollow,
  at,
  coat,
  inner,
  length = () => 0.1,
  comb,
  kind = 'fur',
  cell = 0.04,
  k = 0.04,
  box = 0.9,
  lean,
}) {
  const cup = hollow ? cut(k, shape, hollow) : shape;
  return [-1, 1].map((s) => {
    const turn = (p) => [p[0] * s, p[1], p[2]],
      here = [at[0] * s, at[1], at[2]];
    return part({
      name: s < 0 ? 'earL' : 'earR',
      kind,
      at: here,
      shape: (p) => cup(turn(p)),
      colour: (p, n) => {
        const q = turn(p),
          c = coat(q, n),
          i = hollow ? step(0.05, -0.02, hollow(q)) : 0;
        return inner ? c.map((v, m) => v + (ink(inner)[m] - v) * i) : c;
      },
      fur: (p, n) => length(turn(p), n) * (hollow ? 0.35 + 0.65 * step(-0.02, 0.06, hollow(turn(p))) : 1),
      comb: (p, n) => {
        const d = comb ? comb(turn(p), n) : (lean ?? [0.1, 1, 0]);
        return [d[0] * s, d[1], d[2]];
      },
      cell,
      low: here.map((v) => v - box),
      high: here.map((v) => v + box),
      reach: 0.25,
    });
  });
}
// Long hair as many thick locks: each begins on the head and falls its own way. `grow` gives [from, to, thick].
export function locks({
  name = 'mane',
  list,
  coat,
  length = () => 0.12,
  comb,
  cell = 0.05,
  melting = 0.035,
  around,
  low,
  high,
  at,
}) {
  const shapes = list.map(({ points }) => {
      const reach = points.reduce(
        (m, q) => Math.max(m, Math.hypot(q[0] - points[0][0], q[1] - points[0][1], q[2] - points[0][2]) + q[3]),
        0,
      );
      return {
        points,
        reach,
        one: melt(0.02, ...points.slice(1).map((b, i) => limb(points[i].slice(0, 3), b.slice(0, 3), points[i][3], b[3]))),
      };
    }),
    shape = (p) => {
      let d = 9;
      for (const { points, reach, one } of shapes) {
        const q = points[0],
          off = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) - reach;
        if (off > d + 0.1) continue;
        const e = off > 0.35 ? off : one(p),
          h = clamp(0.5 + (0.5 * (d - e)) / melting);
        d = d + (e - d) * h - melting * h * (1 - h);
      }
      return d;
    };
  return part({
    name,
    kind: 'fur',
    at,
    shape,
    colour: coat,
    fur: length,
    comb:
      comb ??
      ((p) => {
        let best = null,
          near = 9;
        for (const { points, one } of shapes) {
          const d = one(p);
          if (d < near) [near, best] = [d, points];
        }
        const a = best[Math.max(0, best.length - 2)],
          b = best.at(-1);
        return [b[0] - a[0], b[1] - a[1], b[2] - a[2]].map((v) => v * 4);
      }),
    cell,
    low: low ?? [-1.9, -1.9, -1.3],
    high: high ?? [1.9, 2.1, 1.2],
    around,
    reach: 0.4,
  });
}
// Spots and stripes that are never quite straight.
export const wavy = (p, much = 0.06, size = 5) => [
  p[0] + (noise(p[0] * size + 9, p[1] * size, p[2] * size) - 0.5) * much * 2,
  p[1] + (noise(p[0] * size, p[1] * size + 5, p[2] * size) - 0.5) * much * 2,
  p[2],
];
export { puff };
