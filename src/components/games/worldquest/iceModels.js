import { Group } from 'three';
import { INK, TAU } from './questKit.js';

const BONE = '#ffe9b8';
// The dinosaur's bones. Each can be missing until he puts it back.
const BONES = {
  bskull(k, g) {
    k.egg(g, BONE, [0, 0, 0], [0.62, 0.42, 0.4]);
    k.egg(g, BONE, [0.34, -0.05, 0], [0.5, 0.24, 0.28]);
    k.egg(g, BONE, [0.2, -0.24, 0], [0.62, 0.12, 0.24], -0.1);
    for (const s of [-1, 1]) {
      k.egg(g, '#5a4636', [0.08, 0.06, s * 0.19], [0.18, 0.18, 0.08]);
      for (const x of [0.2, 0.34, 0.48]) k.cone(g, 0.03, 0.1, '#ffffff', x, -0.17, s * 0.1, 6).rotation.z = Math.PI;
    }
    for (const z of [-0.12, 0, 0.12])
      k.hose(
        g,
        '#f2b45c',
        [
          [-0.04, 0.16, z],
          [0.02, 0.38, z * 1.4],
          [0.14, 0.46, z * 1.7],
        ],
        [0.06, 0.05, 0.02],
        6,
        8,
      );
  },
  bleg(k, g) {
    for (const z of [-0.2, 0.2]) {
      k.limb(g, BONE, [0, 0, z], [0.14, -0.42, z], 0.075);
      k.ball(g, 0.11, BONE, 0, 0.02, z);
      k.ball(g, 0.1, BONE, 0.14, -0.44, z);
      k.limb(g, BONE, [0.14, -0.44, z], [-0.06, -0.84, z], 0.06);
      for (const s of [-0.09, 0, 0.09]) k.limb(g, BONE, [-0.06, -0.88, z], [0.2, -0.93, z + s], 0.04);
    }
  },
  btail(k, g) {
    for (let i = 0; i < 7; i += 1) {
      const r = 0.13 - i * 0.014;
      k.egg(g, BONE, [-i * 0.19, i * i * 0.006, 0], [0.17, r * 2, r * 2]);
      if (i < 5) k.egg(g, BONE, [-i * 0.19, i * i * 0.006 + r, 0], [0.07, 0.16, 0.05], 0.3);
    }
  },
  brib(k, g) {
    for (let i = 0; i < 4; i += 1)
      for (const s of [-1, 1])
        k.hose(
          g,
          BONE,
          [
            [0.3 - i * 0.2, 0, 0],
            [0.33 - i * 0.2, -0.16, s * 0.27],
            [0.36 - i * 0.2, -0.46 + i * 0.05, s * 0.12],
          ],
          [0.055, 0.05, 0.03],
          6,
          8,
        );
  },
};
const WHERE = { bskull: [0.98, 1.72, 0], bleg: [-0.16, 1.14, 0], btail: [-0.52, 1.24, 0], brib: [0.24, 1.3, 0] };
export const BONE_IDS = Object.freeze(Object.keys(BONES));
const piece = (id) => (k, g) => {
  const one = new Group();
  BONES[id](k, one);
  g.add(one);
};
// `have` has one bit for each bone, in the order of BONE_IDS.
const skeleton = (have) => (k, g) => {
  k.egg(g, '#8d7763', [0, 0.02, 0], [2.7, 0.5, 1.5]);
  k.egg(g, '#a58d76', [0.2, 0.1, 0.1], [2, 0.42, 1.1]);
  k.hose(
    g,
    BONE,
    [
      [-0.5, 1.22, 0],
      [0.1, 1.34, 0],
      [0.5, 1.36, 0],
      [0.8, 1.62, 0],
    ],
    [0.09, 0.1, 0.09, 0.08],
    8,
    16,
  );
  for (let i = 0; i < 6; i += 1) k.egg(g, BONE, [-0.4 + i * 0.19, 1.33 + Math.max(0, i - 3) * 0.05, 0], [0.07, 0.22, 0.06], 0.2);
  k.limb(g, '#6d5a49', [0.06, 0.2, 0], [0.06, 1.28, 0], 0.035);
  BONE_IDS.forEach((id, i) => {
    if (!(have & (1 << i))) return;
    const one = new Group();
    BONES[id](k, one);
    one.position.set(...WHERE[id]);
    g.add(one);
  });
};
const ice = (k, g, colour, x, y, z, w, h, d, turn = 0) => {
  const m = k.box(g, w, h, d, colour, x, y, z, 0.04);
  m.rotation.set(turn * 0.3, turn, turn * 0.22);
  return m;
};

// Everything stands on y = 0 and faces +x.
export const ICE = {
  // A snow petrel, always in the air.
  iceship(k, g) {
    const r = '#e8483f';
    k.box(g, 2.5, 0.62, 1.3, r, -0.2, 0.62, 0, 0.16);
    const bow = k.box(g, 0.94, 0.6, 0.94, r, 1.04, 0.64, 0, 0.14);
    bow.rotation.y = Math.PI / 4;
    k.box(g, 2.5, 0.2, 1.24, '#39425f', -0.2, 0.26, 0, 0.08);
    k.box(g, 2.6, 0.12, 1.4, '#ffffff', -0.2, 0.96, 0, 0.05);
    k.box(g, 1.2, 0.62, 0.96, '#ffffff', -0.5, 1.3, 0, 0.08);
    k.box(g, 0.86, 0.4, 0.8, '#ffcf2e', -0.36, 1.78, 0, 0.07);
    k.box(g, 0.05, 0.22, 0.66, '#8fe3ff', 0.08, 1.8, 0, 0.02);
    for (const s of [-1, 1]) {
      for (const x of [-0.86, -0.5, -0.14]) {
        const w = k.drum(g, 0.12, 0.12, 0.05, '#8fe3ff', x, 1.34, s * 0.49, 14);
        w.rotation.x = Math.PI / 2;
      }
      k.box(g, 0.5, 0.18, 0.04, '#8fe3ff', -0.36, 1.8, s * 0.41, 0.01);
      k.egg(g, INK, [0.96, 0.78, s * 0.46], [0.12, 0.2, 0.1]);
    }
    k.drum(g, 0.17, 0.2, 0.5, '#39425f', -0.92, 1.8, 0, 14);
    k.drum(g, 0.19, 0.19, 0.12, '#ffcf2e', -0.92, 1.94, 0, 14);
    k.limb(g, '#e8eefc', [0.62, 1, 0], [0.62, 1.8, 0], 0.035);
    const flag = k.part(g, [0.62, 1.68, 0], ['y', 0.3, 3, 0]);
    k.box(flag, 0.4, 0.26, 0.03, '#22b5a4', -0.22, 0, 0, 0.01);
  },
  icehole(k, g) {
    k.egg(g, '#ffffff', [0, -0.12, 0], [6.5, 0.5, 4.7]);
    k.egg(g, '#1f6fb0', [0, 0.02, 0], [5.3, 0.3, 3.6]);
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * TAU;
      ice(k, g, i % 2 ? '#d8f2ff' : '#b9e6fb', Math.cos(a) * 3, 0.12, Math.sin(a) * 2.1, 0.62, 0.36 + (i % 3) * 0.12, 0.5, a);
    }
  },
  snowmound(k, g) {
    k.egg(g, '#dcecf9', [0, 0.05, 0], [3, 1.5, 2.6]);
    k.egg(g, '#ffffff', [-0.4, 0.2, 0.3], [2, 1.4, 1.7]);
    k.limb(g, '#39425f', [0.5, 0.5, 0], [0.5, 2.1, 0], 0.05);
    const flag = k.part(g, [0.5, 1.85, 0], ['y', 0.3, 3, 0]);
    k.box(flag, 0.72, 0.44, 0.05, '#ff5d6c', 0.38, 0, 0, 0.02);
  },
  turbine(k, g) {
    k.drum(g, 0.5, 0.62, 0.22, '#39425f', 0, 0.11, 0, 18);
    k.drum(g, 0.1, 0.18, 2.7, '#ffffff', 0, 1.5, 0, 14);
    k.egg(g, '#ffcf2e', [-0.02, 2.88, 0], [0.8, 0.36, 0.38]);
    const fan = k.part(g, [0.44, 2.88, 0], null);
    fan.userData.blades = true;
    k.egg(fan, '#ff7a2e', [0, 0, 0], [0.28, 0.3, 0.3]);
    for (let i = 0; i < 3; i += 1) {
      const a = (i / 3) * TAU,
        b = k.egg(fan, '#ffffff', [0.02, Math.cos(a) * 0.62, Math.sin(a) * 0.62], [0.09, 1.16, 0.26]);
      b.rotation.set(a, 0, 0);
    }
    k.box(g, 0.44, 0.5, 0.4, '#22b5a4', 0.44, 0.44, 0.3, 0.06);
    k.ball(g, 0.09, '#8dff9e', 0.67, 0.54, 0.3, true);
  },
  // Ice, half melted, and all melted.
  icecube(k, g) {
    const m = k.box(g, 0.86, 0.86, 0.86, '#a9e4ff', 0, 0.46, 0, 0.12);
    m.rotation.y = 0.3;
    const t = k.box(g, 0.6, 0.06, 0.6, '#ffffff', 0, 0.88, 0, 0.03);
    t.rotation.y = 0.3;
    k.egg(g, '#ffffff', [-0.2, 0.6, 0.45], [0.12, 0.3, 0.06], 0.3);
  },
  icemelt(k, g) {
    k.egg(g, '#3fb4ff', [0, 0.04, 0], [1.6, 0.12, 1.1]);
    const m = k.box(g, 0.66, 0.46, 0.66, '#a9e4ff', 0, 0.28, 0, 0.16);
    m.rotation.y = 0.3;
    k.egg(g, '#ffffff', [-0.14, 0.34, 0.35], [0.1, 0.18, 0.05], 0.3);
    for (const [x, y] of [
      [0.44, 0.3],
      [-0.46, 0.22],
    ])
      k.egg(g, '#3fb4ff', [x, y, 0.16], [0.1, 0.17, 0.1]);
  },
  puddle(k, g) {
    k.egg(g, '#3fb4ff', [0, 0.05, 0], [1.7, 0.14, 1.15]);
    k.egg(g, '#3fb4ff', [0.62, 0.04, 0.3], [0.7, 0.12, 0.5]);
    k.egg(g, '#c9ecff', [-0.3, 0.11, 0.12], [0.5, 0.05, 0.2]);
    k.egg(g, '#c9ecff', [0.24, 0.11, -0.14], [0.26, 0.05, 0.12]);
  },
  aurora(k, g) {
    const glow = ['#5dffb0', '#7be8ff', '#b48bff'];
    k.egg(g, '#24305c', [0, 0.5, -0.24], [1.5, 1.2, 0.1]);
    for (let i = 0; i < 9; i += 1) {
      const x = -0.52 + i * 0.13,
        y = 0.52 + Math.sin(i * 0.9) * 0.12;
      k.egg(g, k.paint(glow[i % 3 === 2 ? 1 : 0], true), [x, y, -0.12], [0.11, 0.6 + (i % 3) * 0.1, 0.04]);
      if (i % 2) k.egg(g, k.paint(glow[2], true), [x, y + 0.26, -0.13], [0.09, 0.26, 0.04]);
    }
    for (const [x, y] of [
      [-0.42, 0.9],
      [0.1, 0.98],
      [0.5, 0.86],
    ])
      k.ball(g, 0.03, '#ffffff', x, y, -0.1, true);
  },
  wind(k, g) {
    for (const [y, l, c] of [
      [0.78, 0.42, '#7fd0f5'],
      [0.5, 0.6, '#4aa8e8'],
      [0.22, 0.34, '#7fd0f5'],
    ])
      k.hose(
        g,
        c,
        [
          [-0.62, y, 0],
          [l * 0.4, y, 0],
          [l + 0.12, y + 0.05, 0],
          [l + 0.1, y + 0.24, 0],
          [l - 0.08, y + 0.2, 0],
        ],
        [0.03, 0.06, 0.06, 0.05, 0.03],
        8,
        26,
      );
  },
  icedark: (k, g) => ICE.icebase(k, g, false),
  iceberg(k, g) {
    ice(k, g, '#d9f1ff', 0, 0.8, 0, 1.6, 1.8, 1.3, 0.3);
    ice(k, g, '#b4e4fb', 0.8, 0.45, 0.2, 1.1, 1.1, 1, -0.4);
    ice(k, g, '#9fdaf7', -0.85, 0.35, 0.1, 1, 0.9, 1.1, 0.8);
    ice(k, g, '#f4fcff', 0.1, 1.7, 0, 0.8, 0.7, 0.7, -0.6);
  },
  icepeak(k, g) {
    const m = k.cone(g, 1, 1.4, '#b9d3ee', 0, 0.7, 0, 7);
    m.rotation.y = 0.4;
    const c = k.cone(g, 0.62, 0.88, '#ffffff', 0, 0.98, 0, 7);
    c.rotation.y = 0.4;
  },
  // Where the scientists live: warm red huts on legs.
  icebase(k, g, on = true) {
    for (const [x, c] of [
      [-1, '#e8483f'],
      [0.35, '#ff7a2e'],
    ]) {
      k.box(g, 1.24, 0.86, 1.1, c, x, 0.92, 0, 0.2);
      for (const z of [-0.36, 0.36]) for (const a of [-0.4, 0.4]) k.limb(g, '#39425f', [x + a, 0.55, z], [x + a, 0, z], 0.06);
      k.box(g, 0.5, 0.34, 0.04, on ? k.paint('#ffe23c', true) : '#33405f', x, 1, 0.56, 0.02);
    }
    k.ball(g, 0.42, '#ffffff', 0.4, 1.44, 0);
    k.limb(g, '#39425f', [-1.2, 1.3, 0], [-1.2, 2.2, 0], 0.035);
    k.box(g, 0.42, 0.26, 0.03, '#4a90f0', -0.98, 2.08, 0, 0.01);
  },
  ...Object.fromEntries(BONE_IDS.map((id) => [id, piece(id)])),
  ...Object.fromEntries(Array.from({ length: 16 }, (_, have) => [`bones${have}`, skeleton(have)])),
  bones: skeleton(15),
};
