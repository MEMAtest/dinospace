// The chess pieces are toys with a face: golden for him, royal blue for the other side. They all look at him.
// Their shapes stay the shapes of real chess, so that he knows them on every other board.
import { Group, Shape, SphereGeometry, Vector2 } from 'three';
import { thick, turnedShape } from '../gamestable/softShapes.js';

const INK = '#22305e',
  WHITE = '#ffffff';
export const TEAM = Object.freeze({
  w: Object.freeze({ body: '#ffc23a', deep: '#f0930f', face: '#ffe3a1', gem: '#ff3d5e', trim: '#fff4d6', cheek: '#ff9d5c' }),
  b: Object.freeze({ body: '#2b68f0', deep: '#1a3fae', face: '#8fbcff', gem: '#5ff0ff', trim: '#ffc52e', cheek: '#ff8fc0' }),
});
// [how wide, how high] from the foot up; each is about one square wide.
const FOOT = [
  [0, 0],
  [0.36, 0],
  [0.4, 0.035],
  [0.395, 0.09],
  [0.34, 0.145],
  [0, 0.16],
];
const BODY = {
  p: [
    [0.3, 0.14],
    [0.27, 0.2],
    [0.17, 0.33],
    [0.14, 0.44],
    [0, 0.46],
  ],
  r: [
    [0.32, 0.14],
    [0.27, 0.21],
    [0.235, 0.36],
    [0.235, 0.62],
    [0.26, 0.68],
    [0.31, 0.72],
    [0.32, 0.8],
    [0.315, 0.87],
    [0.24, 0.875],
    [0.23, 0.82],
    [0, 0.82],
  ],
  b: [
    [0.31, 0.14],
    [0.27, 0.2],
    [0.18, 0.36],
    [0.14, 0.48],
    [0, 0.5],
  ],
  q: [
    [0.34, 0.14],
    [0.33, 0.2],
    [0.23, 0.34],
    [0.13, 0.5],
    [0.15, 0.56],
    [0, 0.58],
  ],
  k: [
    [0.35, 0.14],
    [0.34, 0.22],
    [0.28, 0.4],
    [0.22, 0.56],
    [0, 0.6],
  ],
};
const MITRE = [
  [0.205, 0.84],
  [0.225, 0.9],
  [0.2, 1.0],
  [0.11, 1.12],
  [0, 1.18],
];
// A horse from the side, looking to the right.
const HORSE = [
  [-0.21, 0.13],
  [-0.25, 0.32],
  [-0.24, 0.55],
  [-0.17, 0.79],
  [-0.03, 0.96],
  [0.09, 0.97],
  [0.18, 0.89],
  [0.29, 0.78],
  [0.42, 0.66],
  [0.445, 0.55],
  [0.36, 0.47],
  [0.22, 0.5],
  [0.12, 0.51],
  [0.1, 0.43],
  [0.18, 0.32],
  [0.23, 0.13],
];
const horse = (bends, along) => {
  const s = new Shape();
  s.moveTo(...HORSE[0]);
  s.splineThru(HORSE.slice(1).map(([x, y]) => new Vector2(x, y)));
  s.closePath();
  return thick(s, 0.36, 0.14, { bends, along });
};

// A small round thing. On a full board there are hundreds of them, so there each one is made of fewer triangles.
let plain = false;
const drop = (k, g, colour, [x, y, z], [w, h, d], turn = 0) => {
  const one = plain
    ? k.put(
        g,
        k.shape('drop-plain', () => new SphereGeometry(0.12, 9, 6)),
        colour,
        x,
        y,
        z,
      )
    : k.ball(g, 0.12, colour, x, y, z);
  one.scale.set(w / 0.24, h / 0.24, d / 0.24);
  one.rotation.z = turn;
  return one;
};
// Two big eyes, rosy cheeks and a smile, on a head of size `r` with its middle at `y`. They look at him, a little upwards.
function face(k, g, { y, r, z = r, team, big = 1, lash = false, grin = 0.06, brow = null }) {
  const e = 0.074 * big;
  for (const s of [-1, 1]) {
    drop(k, g, WHITE, [s * r * 0.42, y + r * 0.16, z * 0.88], [e * 1.7, e * 2.15, e * 1.1]);
    drop(k, g, INK, [s * r * 0.39, y + r * 0.2, z * 0.88 + e * 0.42], [e * 1.12, e * 1.45, e * 0.8]);
    k.ball(g, 0.02, WHITE, s * r * 0.39 + 0.018, y + r * 0.2 + e * 0.38, z * 0.88 + e * 0.82, true);
    drop(k, g, team.cheek, [s * r * 0.74, y - r * 0.26, z * 0.68], [0.085, 0.055, 0.05]);
    if (lash)
      for (const [dx, turn] of [
        [0.07, -0.9],
        [0.045, -0.45],
      ])
        drop(k, g, INK, [s * (r * 0.42 + dx), y + r * 0.16 + e * 1.12, z * 0.86], [0.018, 0.07, 0.02], s * turn);
    if (brow) drop(k, g, brow, [s * r * 0.42, y + r * 0.62, z * 0.9], [0.13, 0.045, 0.06], s * -0.22);
  }
  if (grin) {
    const mouth = k.smile(g, grin, 0, 0, lash ? '#e0315f' : INK);
    mouth.rotation.set(0, 0, Math.PI);
    mouth.position.set(0, y - r * 0.2, z * 0.97);
  }
}

// `g` takes what is painted, `rich` what is gold. `simple` is for the full board, where the pieces are small.
export function chessPiece(k, g, rich, type, side, simple = false) {
  plain = simple;
  const team = TEAM[side],
    metal = side === 'w' ? '#ffcf4a' : '#ffbe2e',
    turn = (id, points, colour, into = g) =>
      k.put(
        into,
        k.shape(`chess-${id}${plain}`, () => turnedShape(points, plain ? 18 : 28, plain ? 12 : 20)),
        colour,
        0,
        0,
        0,
      ),
    ring = (y, r, t = 0.032) => {
      k.hoop(rich, r, t, metal, 0, y, 0).rotation.x = Math.PI / 2;
    },
    head = (y, r) =>
      k.put(
        g,
        k.shape(`head${r}${plain}`, () => new SphereGeometry(r, plain ? 16 : 24, plain ? 10 : 16)),
        team.face,
        0,
        y,
        0,
      );
  turn('foot', FOOT, team.deep);
  ring(0.15, 0.315, 0.036);
  if (BODY[type]) turn(`${type}-body`, BODY[type], team.body);
  if (type === 'p') {
    // A small soldier with a round helmet.
    ring(0.45, 0.15);
    head(0.64, 0.215);
    face(k, g, { y: 0.63, r: 0.215, team, big: 1.05 });
    turn(
      'p-helmet',
      [
        [0.24, 0.7],
        [0.245, 0.74],
        [0.215, 0.83],
        [0.12, 0.91],
        [0, 0.93],
      ],
      team.body,
    );
    ring(0.72, 0.228, 0.026);
    k.ball(g, 0.06, team.gem, 0, 0.96, 0);
  }
  if (type === 'r') {
    // A castle tower.
    face(k, g, { y: 0.47, r: 0.245, team, big: 1.12, grin: 0.07 });
    ring(0.7, 0.268, 0.03);
    for (let i = 0; i < 6; i += 1) {
      const a = ((i + 0.5) / 6) * Math.PI * 2,
        block = k.box(g, 0.1, 0.15, 0.18, team.body, Math.cos(a) * 0.27, 0.92, Math.sin(a) * 0.27, 0.035);
      block.rotation.y = -a;
    }
    turn(
      'r-top',
      [
        [0.24, 0.83],
        [0.2, 0.85],
        [0, 0.86],
      ],
      team.deep,
    );
  }
  if (type === 'b') {
    // A pointed hat with a golden cross.
    ring(0.48, 0.155);
    head(0.69, 0.22);
    face(k, g, { y: 0.67, r: 0.22, team, big: 1.02, brow: team.deep });
    turn('b-hat', MITRE, team.body);
    ring(0.855, 0.212, 0.03);
    k.box(rich, 0.045, 0.2, 0.04, metal, 0, 0.99, 0.195, 0.014).rotation.x = -0.36;
    k.box(rich, 0.14, 0.045, 0.04, metal, 0, 1.0, 0.193, 0.014).rotation.x = -0.36;
    k.ball(rich, 0.055, metal, 0, 1.2, 0);
  }
  if (type === 'q') {
    ring(0.56, 0.16);
    ring(0.3, 0.262, 0.022);
    head(0.77, 0.225);
    face(k, g, { y: 0.75, r: 0.225, team, big: 1.08, lash: true, grin: 0.055 });
    // A tall crown with jewels.
    turn(
      'q-crown',
      [
        [0.18, 0.92],
        [0.2, 0.96],
        [0.25, 1.06],
        [0.235, 1.065],
        [0.17, 1.0],
        [0, 0.99],
      ],
      metal,
      rich,
    );
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * Math.PI * 2 + Math.PI / 2;
      k.cone(rich, 0.052, 0.13, metal, Math.cos(a) * 0.232, 1.11, Math.sin(a) * 0.232, 10);
      k.ball(g, 0.04, team.gem, Math.cos(a) * 0.24, 1.19, Math.sin(a) * 0.24);
    }
    k.ball(g, 0.045, team.gem, 0, 0.965, 0.205);
  }
  if (type === 'k') {
    head(0.8, 0.235);
    face(k, g, { y: 0.8, r: 0.235, team, big: 1.06, grin: 0, brow: WHITE });
    // A big white beard, and a robe with a white edge.
    drop(k, g, WHITE, [0, 0.62, 0.14], [0.34, 0.34, 0.24]);
    for (const s of [-1, 1]) {
      drop(k, g, WHITE, [s * 0.13, 0.7, 0.16], [0.18, 0.22, 0.18]);
      drop(k, g, WHITE, [s * 0.065, 0.735, 0.245], [0.15, 0.065, 0.08], s * -0.25);
    }
    k.ball(g, 0.042, team.cheek, 0, 0.785, 0.245);
    k.hoop(g, 0.335, 0.045, WHITE, 0, 0.225, 0).rotation.x = Math.PI / 2;
    turn(
      'k-crown',
      [
        [0.2, 0.95],
        [0.215, 0.99],
        [0.255, 1.1],
        [0.2, 1.16],
        [0.1, 1.2],
        [0, 1.21],
      ],
      metal,
      rich,
    );
    ring(0.965, 0.212, 0.036);
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 2;
      k.ball(g, 0.042, team.gem, Math.cos(a) * 0.245, 1.07, Math.sin(a) * 0.245);
    }
    k.box(rich, 0.07, 0.24, 0.07, metal, 0, 1.31, 0, 0.026);
    k.box(rich, 0.2, 0.07, 0.07, metal, 0, 1.335, 0, 0.026);
  }
  if (type === 'n') knight(k, g, rich, team, metal, side);
}
// The horse shows its side, so that he knows it, and turns its nose a little to him.
function knight(k, g, rich, team, metal, side) {
  const way = side === 'w' ? -0.62 : Math.PI + 0.62,
    body = new Group(),
    bright = new Group();
  body.rotation.y = bright.rotation.y = way;
  g.add(body);
  rich.add(bright);
  k.put(
    body,
    k.shape(`chess-horse${plain}`, () => horse(plain ? 3 : 5, plain ? 13 : 26)),
    team.body,
    0,
    0.02,
    0,
  );
  // The mane, from between the ears down to the foot, and a lock in front.
  const hair = team.deep;
  k.hose(
    body,
    hair,
    [
      [0.1, 1.0, 0],
      [-0.05, 1.0, 0],
      [-0.2, 0.82, 0],
      [-0.28, 0.57, 0],
      [-0.29, 0.3, 0],
    ],
    [0.05, 0.095, 0.1, 0.085, 0.04],
    8,
    12,
  );
  drop(k, body, hair, [0.13, 0.955, 0], [0.17, 0.12, 0.15], -0.6);
  drop(k, body, team.face, [0.36, 0.585, 0], [0.22, 0.24, 0.35], -0.5);
  for (const s of [-1, 1]) {
    const ear = k.cone(body, 0.066, 0.2, team.body, 0.04, 1.07, s * 0.105, 14);
    ear.rotation.set(s * 0.18, 0, -0.12);
    drop(k, body, WHITE, [0.165, 0.79, s * 0.155], [0.14, 0.17, 0.075]);
    drop(k, body, INK, [0.185, 0.795, s * 0.18], [0.09, 0.118, 0.06]);
    k.ball(body, 0.02, WHITE, 0.2, 0.825, s * 0.205, true);
    k.ball(body, 0.022, INK, 0.43, 0.6, s * 0.115);
    drop(k, body, team.cheek, [0.24, 0.665, s * 0.165], [0.1, 0.06, 0.04]);
    k.ball(body, 0.036, team.gem, 0.045, 0.62, s * 0.182);
  }
  // A bridle with a jewel.
  const strap = k.hoop(bright, 0.125, 0.02, metal, 0.285, 0.655, 0);
  strap.rotation.set(0, Math.PI / 2, 0);
  strap.rotation.order = 'ZYX';
  strap.rotation.z = -0.75;
  strap.scale.set(1.42, 1.1, 1);
}
// What floats over an island when he has finished it.
export function goldenCrown(k, g, rich) {
  k.put(
    rich,
    k.shape('big-crown', () =>
      turnedShape([
        [0.3, 0],
        [0.33, 0.06],
        [0.4, 0.26],
        [0.37, 0.265],
        [0.28, 0.1],
        [0.24, 0.02],
      ]),
    ),
    '#ffc52e',
    0,
    0,
    0,
  );
  k.hoop(rich, 0.32, 0.05, '#ffc52e', 0, 0.04, 0).rotation.x = Math.PI / 2;
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    k.cone(rich, 0.1, 0.26, '#ffc52e', Math.cos(a) * 0.38, 0.34, Math.sin(a) * 0.38, 12);
    k.ball(g, 0.06, i % 2 ? '#ff3d5e' : '#38bdf8', Math.cos(a) * 0.39, 0.5, Math.sin(a) * 0.39);
  }
}

// The way out of the guarded boards: two golden posts and an arch, with an open door of light.
export function goldenGate(k, g) {
  for (const s of [-1, 1]) {
    k.drum(g, 0.1, 0.13, 0.12, '#f0930f', s * 0.34, 0.06, 0);
    k.drum(g, 0.075, 0.085, 0.72, '#ffc23a', s * 0.34, 0.44, 0);
    k.ball(g, 0.1, '#ffc23a', s * 0.34, 0.84, 0);
  }
  k.put(
    g,
    k.shape('gate-arch', () => archShape()),
    '#ffc23a',
    0,
    0.76,
    0,
  );
  drop(k, g, k.paint('#fffbe0', true), [0, 0.5, -0.02], [0.58, 1.0, 0.03]);
  k.put(
    g,
    k.shape('gate-star', () => starPlate()),
    '#ff3d5e',
    0,
    1.17,
    0.02,
  );
}
const archShape = () => {
  const s = new Shape();
  s.absarc(0, 0, 0.42, 0, Math.PI, false);
  s.absarc(0, 0, 0.27, Math.PI, 0, true);
  s.closePath();
  return thick(s, 0.16, 0.05, { along: 26 });
};
const starPlate = () => {
  const s = new Shape();
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2,
      r = i % 2 ? 0.085 : 0.17;
    s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  s.closePath();
  return thick(s, 0.1, 0.03, { along: 4 });
};
