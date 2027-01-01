// The two brothers, sculpted. They look towards +z here, a head being about 2 wide; bake.mjs turns them round and makes them
// as small as the games want them.
import { ball, both, coats, cut, egg, hose, inside, melt, noise, part, step } from '../face-heads/clay.mjs';

const side = (f) => (p) => f([Math.abs(p[0]), p[1], p[2]]);
// Little curls all over: their middles lie evenly on the head, like seeds in a sunflower.
function curls(round, { many, r, from }) {
  const spots = [];
  for (let i = 0; i < many; i += 1) {
    const y = 1 - (2 * (i + 0.5)) / many,
      a = i * 2.39996,
      w = Math.sqrt(1 - y * y),
      way = [Math.cos(a) * w, y, Math.sin(a) * w];
    // From outside inwards until the hair is met.
    let t = 1.6;
    for (let n = 0; n < 24; n += 1) t -= round(way.map((v, m) => v * t + from[m])) * 0.8;
    spots.push(way.map((v, m) => v * t + from[m]));
  }
  return (p) => {
    let near = 9;
    for (const s of spots) {
      const d = (p[0] - s[0]) ** 2 + (p[1] - s[1]) ** 2 + (p[2] - s[2]) ** 2;
      if (d < near) near = d;
    }
    return Math.sqrt(near) - r;
  };
}
// Where a line from the front meets the shape: [x, y, how far forward].
function onto(shape, x, y, out = 0) {
  let z = 1.6;
  for (let n = 0; n < 40; n += 1) z -= shape([x, y, z]) * 0.7;
  return [x, y, z + out];
}

export function head({ skin, dark, blush, lips, hair, glint, big = 1, full = 0, iris = '#4a2a18' }) {
  const eyeAt = [0.34, 0.0, 0.66],
    eyeR = 0.235 * big,
    skull = melt(
      0.22,
      egg([0, 0.2, -0.08], [0.95, 0.9, 0.92]),
      side(egg([0.36, -0.3, 0.3], [0.5 + full, 0.43, 0.5])),
      egg([0, -0.48, 0.32], [0.5, 0.36, 0.46]),
    ),
    nose = melt(0.07, egg([0, -0.2, 0.86], [0.1, 0.085, 0.1]), side(egg([0.07, -0.215, 0.82], [0.065, 0.055, 0.08]))),
    ears = side(
      cut(
        0.06,
        egg([0.97, -0.08, -0.04], [0.13, 0.24, 0.18], [0, 0.35, 0]),
        egg([1.08, -0.07, 0.06], [0.08, 0.13, 0.1], [0, 0.35, 0]),
      ),
    ),
    face = melt(0.06, melt(0.06, skull, ears), nose),
    // His eyelid is a cap over the eye.
    lid = side(both(0.03, ball(...eyeAt, eyeR * 1.1), (p) => eyeAt[1] + eyeR * 0.72 - p[1] - 1.3 * (p[0] - eyeAt[0]) ** 2)),
    // A wide open smile, with his top teeth in it.
    wide = 0.27,
    grin = [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1].map((t) => [
      ...onto(face, t * wide, -0.5 + t * t * 0.085, -0.005),
      0.016 + 0.05 * (1 - t * t),
    ]),
    mouth = hose(grin, 0.01),
    teeth = both(0.01, mouth, (p) => -0.478 + 0.085 * (p[0] / wide) ** 2 - p[1]),
    lip = hose(
      grin.map(([x, y, z, r]) => [x, y - r * 0.95, z - 0.005, 0.02 + 0.014 * (1 - (x / wide) ** 2)]),
      0.01,
    ),
    lash = side(
      hose(
        [-0.95, -0.55, -0.1, 0.35, 0.8, 1.1].map((t) => {
          const x = Math.sin(t) * eyeR * 0.92,
            y = eyeR * (0.7 - 0.24 * t * t * (t > 0 ? 0.9 : 1.2));
          return [
            eyeAt[0] + x,
            eyeAt[1] + y,
            eyeAt[2] + Math.sqrt(Math.max(0.002, (eyeR * 1.09) ** 2 - x * x - y * y)),
            0.024 + (t > 0 ? 0.006 : 0),
          ];
        }),
        0.01,
      ),
    ),
    brow = side(
      hose(
        [0.17, 0.27, 0.38, 0.5].map((x, i) => [
          ...onto(skull, x, [0.335, 0.375, 0.375, 0.31][i], 0.012),
          [0.026, 0.034, 0.03, 0.014][i],
        ]),
      ),
    ),
    // The hair: a cap that leaves his brow and his ears free, with curls on it.
    cap = (p) => side(skull)(p) - 0.12,
    curl = curls(cap, { many: 250, r: 0.125, from: [0, 0.2, -0.1] }),
    edge = (p) =>
      0.6 -
      0.3 * p[0] * p[0] -
      p[1] -
      Math.max(0, 0.36 - p[2]) * 0.95 +
      Math.max(0, 0.34 - Math.hypot(Math.abs(p[0]) - 1, p[1] + 0.05, p[2] - 0.02)) * 2.2,
    hairShape = both(
      0.07,
      melt(0.05, (p) => cap(p) + 0.04, curl),
      edge,
    );
  const near = (p) => Math.hypot(Math.abs(p[0]) - eyeAt[0], p[1] - eyeAt[1], p[2] - eyeAt[2]);
  const all = { back: -9 };
  return [
    part({
      ...all,
      name: 'skin',
      shape: melt(0.02, cut(0.03, face, side(ball(...eyeAt, eyeR * 1.0))), lid),
      colour: coats(
        skin,
        [dark, (p) => 0.45 * step(eyeR * 1.35, eyeR * 1.08, near(p))],
        [blush, side((p) => 0.75 * inside(egg([0.55, -0.26, 0.6], [0.16, 0.12, 0.2]), 0.2)(p))],
        [blush, (p) => 0.5 * inside(nose, 0.06)(p)],
      ),
      cell: 0.078,
      low: [-1.3, -1.2, -1.2],
      high: [1.3, 1.3, 1.3],
      reach: 0.4,
      without: (p) => hairShape(p) < -0.1,
    }),
    part({
      ...all,
      name: 'hair',
      shape: hairShape,
      colour: coats(hair, [glint, (p) => step(0.35, 0.8, noise(p[0] * 7, p[1] * 7, p[2] * 7)) * 0.5]),
      cell: 0.088,
      low: [-1.4, -0.9, -1.4],
      high: [1.4, 1.6, 1.3],
      reach: 0.25,
      without: (p) => skull(p) < -0.06,
    }),
    part({
      ...all,
      name: 'brow',
      shape: brow,
      colour: coats(hair),
      cell: 0.038,
      low: [-0.7, 0.2, 0.4],
      high: [0.7, 0.5, 1.1],
      reach: 0.05,
    }),
    part({
      ...all,
      name: 'lash',
      shape: lash,
      colour: coats('#150d0d'),
      cell: 0.026,
      low: [-0.7, -0.2, 0.5],
      high: [0.7, 0.4, 1.1],
      reach: 0.03,
    }),
    part({
      ...all,
      name: 'mouth',
      shape: mouth,
      colour: coats('#5a1a1c'),
      cell: 0.038,
      low: [-0.4, -0.65, 0.5],
      high: [0.4, -0.3, 1.1],
      reach: 0.05,
    }),
    part({
      ...all,
      name: 'teeth',
      shape: (p) => teeth([p[0], p[1], p[2] - 0.012]),
      colour: coats('#fffaf0'),
      cell: 0.024,
      low: [-0.35, -0.55, 0.5],
      high: [0.35, -0.3, 1.1],
      reach: 0.02,
    }),
    part({
      ...all,
      name: 'lip',
      shape: lip,
      colour: coats(lips),
      cell: 0.038,
      low: [-0.4, -0.68, 0.5],
      high: [0.4, -0.3, 1.1],
      reach: 0.05,
    }),
    part({
      ...all,
      name: 'eyes',
      shape: side(ball(...eyeAt, eyeR)),
      colour: (p) => {
        const x = Math.abs(p[0]) - eyeAt[0] + 0.022,
          y = p[1] - eyeAt[1] + 0.005,
          z = p[2] - eyeAt[2],
          r = Math.hypot(x, y) / eyeR,
          front = (v) => (z > 0 ? v : 0);
        return coats(
          '#fffdf8',
          [iris, () => front(step(0.74, 0.67, r))],
          ['#0d0808', () => front(step(0.52, 0.45, r))],
          // The light falls into both eyes from the same side.
          [
            '#ffffff',
            () => front(step(0.25, 0.18, Math.hypot(p[0] - Math.sign(p[0]) * (eyeAt[0] - 0.022) + 0.065, y - 0.08) / eyeR)),
          ],
        )(p, [0, 0, 1]);
      },
      cell: 0.038,
      low: [-0.65, -0.3, 0.55],
      high: [0.65, 0.3, 1],
      reach: 0.02,
    }),
  ];
}
