import { Group, SphereGeometry } from 'three';
import { sculpt } from '../../shared/sculpt.js';
import { INK } from '../worldquest/questKit.js';

// Round, friendly toy animals, each modelled from one piece of clay (shared/sculpt.js): the head melts into the body, the
// muzzle into the head. They stand on y = 0, look towards +x and are about 1.7 tall. Arms, ears and tails are parts of
// their own, so that they can move.
const PINK = '#ff9fb8';
const both = (make) => [-1, 1].map(make).flat();
const lump = (colour, at, r, melt, turn) => ({ colour, at, r, melt, turn });
const coat = (colour, at, r, soft = 0.09, turn = 0) => ({ colour, at, r, soft, turn });

// The whole animal without its arms and ears. `more` are lumps that belong to it, `paint` colours its skin.
function body(
  k,
  g,
  id,
  { skin, belly, hand = skin, foot = skin, head = [0.47, 0.42, 0.51], more = [], paint = [], blush = true },
) {
  sculpt(
    k,
    g,
    id,
    [
      lump(skin, [0, 0.46, 0], [0.37, 0.43, 0.41]),
      lump(skin, [-0.02, 0.76, 0], [0.24, 0.2, 0.27], 0.16),
      lump(skin, [0.04, 1.18, 0], head, 0.13),
      ...both((s) => lump(foot, [0.15, 0.1, s * 0.21], [0.24, 0.115, 0.155], 0.05)),
      ...more,
    ],
    [
      ...(belly ? [coat(belly, [0.36, 0.45, 0], [0.24, 0.31, 0.27])] : []),
      ...paint,
      ...(blush ? both((s) => coat(PINK, [0.42, 1.06, s * 0.35], [0.09, 0.07, 0.1], 0.11)) : []),
    ],
  );
  for (const s of [-1, 1]) {
    const arm = k.part(g, [0.05, 0.79, s * 0.27], ['x', 0.4, 6, s > 0 ? 0 : 0.7]);
    arm.userData.arm = s;
    sculpt(k, arm, `${id}-arm${s}`, [
      { colour: skin, from: [0, 0, 0], to: [0.1, -0.23, s * 0.17], thick: [0.12, 0.095] },
      lump(hand, [0.13, -0.29, s * 0.2], [0.125, 0.13, 0.12], 0.05),
    ]);
  }
}
const round3 = (k, g, colour, [x, y, z], [w, h, d]) => {
  const one = k.put(
    g,
    k.shape('eyeball', () => new SphereGeometry(0.5, k.simple ? 12 : 26, k.simple ? 8 : 18)),
    colour,
    x,
    y,
    z,
  );
  one.scale.set(w, h, d);
  return one;
};
// Two big shining eyes under soft lids. `x`, `y` and `z` are the middle of an eye, `r` how big it is.
function face(k, g, { x = 0.45, y = 1.25, z = 0.2, r = 0.1, white = false, brow = null } = {}) {
  for (const s of [-1, 1]) {
    const eye = new Group();
    eye.position.set(x, y, s * z);
    eye.rotation.y = -s * 0.36; // they follow the round of the head
    g.add(eye);
    if (white) round3(k, eye, '#ffffff', [-r * 0.12, 0, 0], [r * 1.1, r * 2.55, r * 2.3]);
    round3(k, eye, INK, [0, 0, 0], [r * 1.1, r * 2.1, r * 1.8]);
    round3(k, eye, '#5a6fb8', [r * 0.16, -r * 0.42, 0], [r * 0.86, r * 1.0, r * 1.15]);
    round3(k, eye, INK, [r * 0.24, -r * 0.12, 0], [r * 0.8, r * 1.15, r * 1.0]);
    k.ball(eye, r * 0.33, '#ffffff', r * 0.46, r * 0.42, r * 0.24, true);
    k.ball(eye, r * 0.15, '#ffffff', r * 0.55, -r * 0.42, -r * 0.24, true);
    if (brow) k.egg(eye, brow, [-r * 0.1, r * 1.65, 0], [r * 0.6, r * 0.42, r * 1.25]).rotation.x = -s * 0.2;
  }
}
// The nose, and the mouth under it: two small smiles side by side.
function nose(k, g, colour, { x = 0.66, y = 1.1, w = 0.075, mouth = 0.055 } = {}) {
  k.egg(g, colour, [x, y, 0], [w * 1.1, w * 1.15, w * 1.75]);
  k.ball(g, w * 0.2, '#ffffff', x + w * 0.42, y + w * 0.34, w * 0.22, true);
  if (mouth) for (const s of [-1, 1]) k.smile(g, mouth, x - 0.035, y - 0.075).position.z = s * mouth * 0.92;
}
const snout = (colour, { x = 0.45, y = 1.04, r = [0.2, 0.155, 0.23], melt = 0.08 } = {}) => lump(colour, [x, y, 0], r, melt);
// `at` is where the ear grows out of the head; `lumps` are made from there.
function ears(k, g, id, at, lumps, { swing = 0.12, paint = () => [], lean = 0, flat = 1 } = {}) {
  for (const s of [-1, 1]) {
    const e = k.part(g, [at[0], at[1], s * at[2]], ['x', swing, 5, s]),
      inner = new Group();
    inner.rotation.x = s * lean;
    inner.scale.x = flat;
    e.add(inner);
    sculpt(k, inner, `${id}-ear${s}`, lumps(s), paint(s), 0.04);
  }
}
const tail = (k, g, id, colours, points, thick) =>
  sculpt(
    k,
    g,
    `${id}-tail`,
    points.slice(1).map((to, i) => ({
      colour: colours[Math.min(i, colours.length - 1)],
      from: points[i],
      to,
      thick: [thick[i], thick[i + 1]],
      melt: 0.06,
    })),
  );
// A soft pointed ear: wide at the foot, round at the tip, a little hollow in front.
const pointed = (skin, high = 0.3, tip = 0.055) => [
  () => [{ colour: skin, from: [0, -0.07, 0], to: [0, high, 0], thick: [0.205, tip] }],
  (colour) => () => [coat(colour, [0.2, high * 0.2, 0], [0.12, high * 0.5, 0.1], 0.05)],
];
const whiskers = (k, g) =>
  both((s) =>
    [0, 1].map((i) =>
      k.hose(
        g,
        '#fffdf6',
        [
          [0.52, 1.07 - i * 0.055, s * 0.2],
          [0.53, 1.095 - i * 0.085, s * 0.36],
          [0.47, 1.08 - i * 0.12, s * 0.5],
        ],
        [0.013, 0.011, 0.005],
        6,
        8,
      ),
    ),
  );

export const CRITTERS = Object.freeze({
  cat(k, g) {
    const skin = '#ff9d3c',
      milk = '#fff1dc',
      dark = '#e8791d',
      [shape, pink] = pointed(skin);
    body(k, g, 'cat', {
      skin,
      belly: milk,
      hand: milk,
      foot: milk,
      more: [snout(milk)],
      paint: [
        ...[-0.17, 0, 0.17].map((z) => coat(dark, [0.2, 1.57 - Math.abs(z) * 0.35, z], [0.26, 0.17, 0.035], 0.05)),
        ...both((s) => [
          coat(dark, [-0.1, 0.62, s * 0.4], [0.05, 0.035, 0.2], 0.06),
          coat(dark, [-0.12, 0.44, s * 0.42], [0.05, 0.035, 0.2], 0.06),
        ]),
      ],
    });
    face(k, g);
    nose(k, g, '#ff6f91');
    whiskers(k, g);
    ears(k, g, 'cat', [0, 1.46, 0.29], shape, { paint: pink(PINK), lean: 0.26, flat: 0.62 });
    tail(
      k,
      g,
      'cat',
      [skin, skin, skin, dark],
      [
        [-0.28, 0.26, 0],
        [-0.56, 0.3, 0],
        [-0.7, 0.55, 0],
        [-0.62, 0.84, 0],
        [-0.5, 0.98, 0],
      ],
      [0.1, 0.095, 0.09, 0.085, 0.075],
    );
  },
  dog(k, g) {
    const skin = '#cf9253',
      milk = '#fff1dc',
      dark = '#80512a';
    body(k, g, 'dog', {
      skin,
      belly: milk,
      hand: milk,
      foot: milk,
      more: [snout(milk, { r: [0.23, 0.17, 0.25] })],
      paint: [coat(milk, [0.42, 1.36, 0], [0.18, 0.3, 0.075], 0.08), coat(dark, [0.4, 1.27, 0.22], [0.13, 0.17, 0.15], 0.06)],
    });
    k.egg(g, '#ff6f91', [0.62, 0.945, 0], [0.09, 0.16, 0.13]);
    face(k, g);
    nose(k, g, INK, { x: 0.69, y: 1.12, w: 0.09 });
    ears(
      k,
      g,
      'dog',
      [0, 1.44, 0.39],
      (s) => [
        { colour: dark, from: [0, 0.02, -s * 0.03], to: [0.02, -0.26, s * 0.13], thick: [0.095, 0.145], melt: 0.06 },
        lump(dark, [0.03, -0.32, s * 0.13], [0.14, 0.15, 0.085], 0.08),
      ],
      { swing: 0.25 },
    );
    k.hoop(g, 0.29, 0.055, '#ff4b5c', 0.0, 0.84, 0).rotation.x = Math.PI / 2;
    k.ball(g, 0.085, '#ffcf2e', 0.32, 0.76, 0);
    tail(
      k,
      g,
      'dog',
      [skin, milk],
      [
        [-0.3, 0.34, 0],
        [-0.5, 0.5, 0],
        [-0.58, 0.7, 0],
      ],
      [0.095, 0.085, 0.06],
    );
  },
  cow(k, g) {
    const white = '#fffdf8',
      dark = '#4a3f3d';
    body(k, g, 'cow', {
      skin: white,
      belly: null,
      hand: '#6b5551',
      foot: '#6b5551',
      blush: false,
      more: [snout('#ffb8c8', { x: 0.44, y: 1.02, r: [0.2, 0.19, 0.31] })],
      paint: [
        coat(dark, [0.3, 1.38, 0.3], [0.3, 0.24, 0.21], 0.05),
        coat(dark, [-0.15, 0.62, 0.36], [0.26, 0.22, 0.2], 0.05),
        coat(dark, [0.12, 0.4, -0.38], [0.24, 0.2, 0.18], 0.05),
        coat(dark, [-0.35, 1.2, -0.3], [0.24, 0.24, 0.22], 0.05),
      ],
    });
    face(k, g, { y: 1.31, white: true });
    for (const s of [-1, 1]) {
      k.egg(g, '#d9708a', [0.625, 1.07, s * 0.12], [0.05, 0.085, 0.07]);
      sculpt(k, g, `cow-horn${s}`, [
        { colour: '#ffe3a8', from: [0, 1.52, s * 0.2], to: [0, 1.65, s * 0.31], thick: [0.075, 0.06], melt: 0.04 },
        { colour: '#fff3d2', from: [0, 1.65, s * 0.31], to: [0.03, 1.78, s * 0.29], thick: [0.06, 0.035], melt: 0.05 },
      ]);
    }
    k.smile(g, 0.1, 0.62, 0.955);
    ears(
      k,
      g,
      'cow',
      [0, 1.4, 0.43],
      (s) => [{ colour: dark, from: [0, 0, 0], to: [0.02, -0.02, s * 0.22], thick: [0.085, 0.1], melt: 0.05 }],
      { paint: (s) => [coat(PINK, [0.11, 0, s * 0.17], [0.05, 0.06, 0.11], 0.05)] },
    );
  },
  pig(k, g) {
    const skin = '#ffa6c4',
      deep = '#ff83aa',
      [shape, pink] = pointed(skin, 0.24, 0.06);
    body(k, g, 'pig', {
      skin,
      belly: '#ffc9da',
      hand: deep,
      foot: deep,
      blush: false,
      more: [{ colour: deep, from: [0.42, 1.06, 0], to: [0.55, 1.06, 0], thick: [0.2, 0.175], melt: 0.05 }],
      paint: both((s) => coat('#ff86ad', [0.42, 1.0, s * 0.36], [0.09, 0.08, 0.1], 0.11)),
    });
    face(k, g, { y: 1.29 });
    for (const s of [-1, 1]) k.egg(g, '#c4517a', [0.715, 1.075, s * 0.065], [0.045, 0.1, 0.06]);
    k.smile(g, 0.085, 0.545, 0.88);
    ears(k, g, 'pig', [0.06, 1.47, 0.28], shape, { paint: pink(deep), lean: 0.36, flat: 0.62 });
    const curl = k.hoop(g, 0.09, 0.034, deep, -0.42, 0.5, 0);
    curl.rotation.y = 0.6;
  },
  duck(k, g) {
    const skin = '#ffd43a';
    body(k, g, 'duck', {
      skin,
      belly: '#ffec9e',
      foot: '#ff8f2e',
      more: [
        lump(skin, [-0.02, 1.62, 0], [0.09, 0.13, 0.08], 0.08),
        lump(skin, [-0.1, 1.72, 0], [0.11, 0.07, 0.06], 0.06, -0.5),
        { colour: skin, from: [-0.3, 0.46, 0], to: [-0.58, 0.68, 0], thick: [0.2, 0.07], melt: 0.12 },
      ],
    });
    // A flat, wide beak that smiles.
    sculpt(k, g, 'duck-beak', [
      lump('#ff962e', [0.53, 1.11, 0], [0.2, 0.075, 0.19]),
      lump('#ff962e', [0.68, 1.12, 0], [0.12, 0.05, 0.17], 0.07),
      lump('#f07a14', [0.52, 1.02, 0], [0.16, 0.05, 0.14], 0.01),
    ]);
    for (const s of [-1, 1]) k.egg(g, '#c95f0c', [0.66, 1.175, s * 0.05], [0.05, 0.02, 0.025]);
    face(k, g, { y: 1.31 });
  },
  frog(k, g) {
    const skin = '#63d052',
      deep = '#46b23a';
    body(k, g, 'frog', {
      skin,
      belly: '#dff8ae',
      foot: deep,
      head: [0.47, 0.34, 0.55],
      more: both((s) => lump(skin, [0.1, 1.48, s * 0.26], [0.2, 0.19, 0.2], 0.09)),
      paint: both((s) => [
        coat(deep, [-0.2, 1.38, s * 0.12], [0.12, 0.08, 0.09], 0.05),
        coat(deep, [-0.3, 0.78, s * 0.14], [0.1, 0.09, 0.09], 0.05),
      ]),
    });
    face(k, g, { x: 0.245, y: 1.5, z: 0.265, r: 0.095, white: true });
    for (const s of [-1, 1]) k.ball(g, 0.018, deep, 0.51, 1.27, s * 0.05);
    k.smile(g, 0.2, 0.475, 1.2);
  },
  blacksheep: (k, g) => CRITTERS.sheep(k, g, '#4b4560', '#c4b3a6', 'blacksheep'),
  sheep(k, g, wool = '#fffaf0', skin = '#574c61', id = 'sheep') {
    const curls = [];
    // Wool all around, in soft curls. The face and the feet look out of it.
    for (let i = 0; i < 18; i += 1) {
      const row = i % 3,
        a = ((i + row * 0.5) / 9) * Math.PI,
        r = [0.3, 0.35, 0.25][row];
      curls.push(
        lump(wool, [Math.cos(a) * r - 0.03, [0.34, 0.56, 0.78][row], Math.sin(a) * r * 1.08], [0.17, 0.17, 0.17], 0.035),
      );
    }
    for (const [x, y, z] of [
      [0.16, 1.55, 0],
      [0.1, 1.53, 0.2],
      [0.1, 1.53, -0.2],
      [-0.1, 1.6, 0.1],
      [-0.1, 1.6, -0.1],
      [-0.12, 1.42, 0.33],
      [-0.12, 1.42, -0.33],
      [-0.28, 1.4, 0],
      [-0.26, 1.2, 0.24],
      [-0.26, 1.2, -0.24],
      [-0.3, 1.0, 0],
    ])
      curls.push(lump(wool, [x, y, z], [0.18, 0.17, 0.18], 0.035));
    body(k, g, id, { skin, belly: null, head: [0.41, 0.4, 0.38], more: curls, blush: false });
    face(k, g, { x: 0.39, y: 1.25, z: 0.155, r: 0.09, white: true });
    k.egg(g, '#ff9fb4', [0.45, 1.09, 0], [0.06, 0.07, 0.11]);
    k.smile(g, 0.075, 0.425, 1.03, id === 'sheep' ? '#ffd9e0' : INK);
    ears(k, g, id, [-0.02, 1.26, 0.33], (s) => [
      { colour: skin, from: [0, 0, 0], to: [0.02, -0.07, s * 0.2], thick: [0.075, 0.085], melt: 0.05 },
    ]);
  },
  bear(k, g) {
    const skin = '#a56b3e',
      milk = '#e6bb8b';
    body(k, g, 'bear', { skin, belly: milk, more: [snout(milk, { r: [0.2, 0.17, 0.22] })] });
    face(k, g);
    nose(k, g, INK, { w: 0.088, y: 1.12 });
    round(k, g, 'bear', skin, milk);
  },
  fox(k, g) {
    const skin = '#f47230',
      milk = '#fffaf2',
      dark = '#54372f',
      [shape] = pointed(skin, 0.38, 0.05);
    body(k, g, 'fox', {
      skin,
      belly: milk,
      hand: dark,
      foot: dark,
      blush: false,
      more: [
        ...both((s) => lump(milk, [0.26, 1.03, s * 0.25], [0.24, 0.2, 0.22], 0.08)),
        { colour: milk, from: [0.4, 1.06, 0], to: [0.68, 1.08, 0], thick: [0.17, 0.07], melt: 0.09 },
      ],
      paint: [coat(skin, [0.56, 1.2, 0], [0.22, 0.075, 0.07], 0.07)],
    });
    face(k, g, { y: 1.27 });
    nose(k, g, INK, { x: 0.76, y: 1.1, w: 0.072, mouth: 0 });
    for (const s of [-1, 1]) k.smile(g, 0.06, 0.6, 0.985).position.z = s * 0.055;
    ears(k, g, 'fox', [-0.02, 1.44, 0.28], shape, {
      paint: () => [coat(dark, [0, 0.4, 0], [0.14, 0.13, 0.12], 0.08), coat('#ffe9dc', [0.2, 0.08, 0], [0.12, 0.17, 0.1], 0.05)],
      lean: 0.2,
      flat: 0.62,
    });
    tail(
      k,
      g,
      'fox',
      [skin, skin, milk],
      [
        [-0.26, 0.26, 0],
        [-0.56, 0.3, 0],
        [-0.8, 0.54, 0],
        [-0.88, 0.78, 0],
      ],
      [0.1, 0.17, 0.18, 0.09],
    );
  },
  hen(k, g) {
    const white = '#fffdf8',
      red = '#ff5353';
    body(k, g, 'hen', {
      skin: white,
      belly: '#fff0d0',
      foot: '#ffa53a',
      more: [
        ...[
          [0.2, 1.6, 0.1],
          [0.04, 1.66, 0.125],
          [-0.13, 1.6, 0.1],
        ].map(([x, y, r]) => lump(red, [x, y, 0], [r, r * 1.15, 0.075], 0.04)),
        ...[-0.17, 0, 0.17].map((z) => ({
          colour: white,
          from: [-0.28, 0.5, z * 0.6],
          to: [-0.58, 0.82, z],
          thick: [0.16, 0.085],
          melt: 0.08,
        })),
      ],
    });
    beak(k, g, 'hen', '#ffb136', '#f0901c');
    k.egg(g, red, [0.5, 0.94, 0], [0.11, 0.2, 0.13]);
    face(k, g, { y: 1.29 });
  },
  mouse(k, g) {
    const skin = '#b3bad0',
      milk = '#f1f3fb';
    body(k, g, 'mouse', { skin, belly: milk, hand: PINK, foot: PINK, more: [snout(milk, { r: [0.2, 0.14, 0.19] })] });
    face(k, g);
    nose(k, g, '#ff6f91', { y: 1.09 });
    ears(
      k,
      g,
      'mouse',
      [-0.02, 1.5, 0.35],
      (s) => [lump(skin, [0, 0.12, s * 0.04], [0.075, 0.27, 0.27]), lump(skin, [0, -0.1, -s * 0.05], [0.07, 0.12, 0.12], 0.09)],
      { paint: (s) => [coat(PINK, [0.09, 0.12, s * 0.04], [0.06, 0.18, 0.18], 0.05)] },
    );
    k.hose(
      g,
      PINK,
      [
        [-0.3, 0.2, 0],
        [-0.7, 0.16, 0],
        [-0.86, 0.5, 0],
        [-0.7, 0.8, 0],
      ],
      [0.045, 0.042, 0.038, 0.028],
      12,
      26,
    );
  },
  chick(k, g) {
    const skin = '#ffd83f';
    body(k, g, 'chick', {
      skin,
      belly: '#ffee9f',
      foot: '#ff962e',
      more: [-0.4, 0, 0.4].map((a) => ({
        colour: '#ffcb2a',
        from: [0, 1.52, a * 0.1],
        to: [-0.03, 1.72 - Math.abs(a) * 0.12, a * 0.34],
        thick: [0.07, 0.042],
        melt: 0.05,
      })),
    });
    beak(k, g, 'chick', '#ff962e', '#f07a14');
    face(k, g, { y: 1.29 });
  },
  panda(k, g) {
    const white = '#fffefb',
      dark = '#343a5a';
    body(k, g, 'panda', {
      skin: white,
      belly: null,
      hand: dark,
      foot: dark,
      more: [snout(white, { r: [0.19, 0.15, 0.2] })],
      paint: [
        coat(dark, [0, 0.79, 0], [0.42, 0.115, 0.42], 0.05),
        ...both((s) => coat(dark, [0.42, 1.24, s * 0.215], [0.16, 0.165, 0.125], 0.05)),
      ],
    });
    face(k, g, { x: 0.465, r: 0.082, white: true });
    nose(k, g, INK, { x: 0.65, y: 1.1 });
    round(k, g, 'panda', dark, '#4d5580');
  },
  bunny(k, g) {
    const skin = '#f5e2d0',
      milk = '#fffaf4';
    body(k, g, 'bunny', {
      skin,
      belly: milk,
      more: [snout(milk, { r: [0.18, 0.14, 0.2] }), lump(milk, [-0.42, 0.34, 0], [0.16, 0.16, 0.16], 0.03)],
    });
    k.box(g, 0.05, 0.1, 0.11, '#ffffff', 0.59, 0.925, 0, 0.03);
    face(k, g);
    nose(k, g, '#ff6f91', { x: 0.63 });
    ears(k, g, 'bunny', [-0.02, 1.48, 0.18], () => [lump(skin, [0, 0.31, 0], [0.085, 0.4, 0.135])], {
      swing: 0.16,
      lean: 0.12,
      paint: () => [coat(PINK, [0.1, 0.32, 0], [0.07, 0.29, 0.075], 0.05)],
    });
  },
  // The wise owl who helps with the board games: big round glasses and a small bow tie.
  owl(k, g) {
    const skin = '#8d6bd8',
      deep = '#6f4fbd',
      milk = '#f6ecff';
    body(k, g, 'owl', {
      skin,
      belly: milk,
      hand: deep,
      foot: '#ffab3d',
      blush: false,
      head: [0.45, 0.42, 0.54],
      more: both((s) => ({
        colour: deep,
        from: [0.02, 1.46, s * 0.28],
        to: [-0.02, 1.72, s * 0.45],
        thick: [0.15, 0.045],
        melt: 0.1,
      })),
      paint: [...both((s) => coat(milk, [0.42, 1.23, s * 0.21], [0.2, 0.23, 0.225], 0.06))],
    });
    face(k, g, { x: 0.49, y: 1.24, z: 0.205, r: 0.108 });
    for (const s of [-1, 1]) {
      const rim = k.hoop(g, 0.185, 0.026, '#ffc52e', 0.545, 1.24, s * 0.212);
      rim.rotation.y = Math.PI / 2 - s * 0.36;
    }
    k.limb(g, '#ffc52e', [0.6, 1.27, -0.035], [0.6, 1.27, 0.035], 0.022);
    sculpt(k, g, 'owl-beak', [{ colour: '#ffab3d', from: [0.5, 1.13, 0], to: [0.6, 1.0, 0], thick: [0.078, 0.042] }], [], 0.026);
    for (const s of [-1, 1]) k.egg(g, '#ff4f7d', [0.35, 0.8, s * 0.1], [0.11, 0.13, 0.17]).rotation.x = s * 0.35;
    k.ball(g, 0.052, '#ff86a6', 0.39, 0.8, 0);
  },
  // A round little dinosaur who plays against him.
  dino(k, g) {
    const skin = '#55c964',
      deep = '#35a852',
      milk = '#fff3c4',
      gold = '#ffc93d';
    body(k, g, 'dino', {
      skin,
      belly: milk,
      foot: skin,
      head: [0.44, 0.4, 0.46],
      more: [
        lump(skin, [0.36, 1.07, 0], [0.3, 0.215, 0.32], 0.12),
        { colour: skin, from: [-0.18, 0.34, 0], to: [-0.56, 0.2, 0], thick: [0.29, 0.17], melt: 0.14 },
        { colour: skin, from: [-0.56, 0.2, 0], to: [-0.9, 0.3, 0], thick: [0.17, 0.05], melt: 0.08 },
        // Soft plates all along his back.
        ...[
          [-0.02, 1.62, 0.1],
          [-0.27, 1.5, 0.12],
          [-0.42, 1.27, 0.12],
          [-0.33, 0.93, 0.1],
          [-0.4, 0.66, 0.11],
          [-0.55, 0.42, 0.09],
          [-0.74, 0.36, 0.065],
        ].map(([x, y, r]) => lump(gold, [x, y, 0], [r, r * 1.2, 0.08], 0.035)),
      ],
      paint: [
        coat(milk, [0.5, 0.95, 0], [0.24, 0.1, 0.26], 0.07),
        ...both((s) => coat(deep, [-0.16, 1.4, s * 0.3], [0.1, 0.07, 0.1], 0.05)),
        ...both((s) => coat(deep, [-0.26, 1.2, s * 0.4], [0.07, 0.055, 0.09], 0.05)),
        ...both((s) => coat(deep, [-0.16, 0.6, s * 0.37], [0.09, 0.07, 0.1], 0.05)),
      ],
    });
    face(k, g, { x: 0.385, y: 1.33, z: 0.18, r: 0.105, white: true });
    for (const s of [-1, 1]) k.egg(g, deep, [0.645, 1.15, s * 0.08], [0.035, 0.045, 0.04]);
    k.smile(g, 0.15, 0.635, 1.075).scale.set(1.15, 0.7, 1);
    for (const s of [-1, 1])
      for (const z of [-0.07, 0, 0.07]) k.egg(g, '#fffdf3', [0.385, 0.075, s * 0.21 + z], [0.06, 0.07, 0.055]);
  },
});
// The round ears of a bear.
function round(k, g, id, skin, inside) {
  ears(k, g, id, [-0.02, 1.49, 0.34], (s) => [lump(skin, [0, 0.05, s * 0.02], [0.1, 0.175, 0.175])], {
    paint: (s) => [coat(inside, [0.11, 0.05, s * 0.02], [0.06, 0.1, 0.1], 0.05)],
  });
}
function beak(k, g, id, colour, under) {
  sculpt(
    k,
    g,
    `${id}-beak`,
    [
      { colour, from: [0.46, 1.13, 0], to: [0.68, 1.09, 0], thick: [0.12, 0.035] },
      { colour: under, from: [0.46, 1.05, 0], to: [0.6, 1.03, 0], thick: [0.08, 0.03], melt: 0.01 },
    ],
    [],
    0.034,
  );
}
export function buildCritter(k, id) {
  const g = new Group();
  CRITTERS[id](k, g);
  return g;
}
