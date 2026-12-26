import { CanvasTexture, Group, SRGBColorSpace } from 'three';
import { starShape } from '../../little/games/train/trainModels.js';
import { INK, TAU } from '../worldquest/questKit.js';
import { buildKid, buildPip } from '../worldquest/crewModels.js';
import { buildThing } from '../worldquest/questModels.js';
import { COLOURS } from './racePlan.js';

// Karts face +x and sit on y = 0. Each is one of our own designs.
const wheel = (k, g, x, z, r, hub = '#ffcf2e', wide = 0.36) => {
  const w = k.part(g, [x, r, z], null);
  w.userData.roll = r;
  const tyre = k.drum(w, r, r, wide, '#333b57', 0, 0, 0, 22);
  tyre.rotation.x = Math.PI / 2;
  const cap = k.drum(w, r * 0.56, r * 0.56, wide + 0.03, hub, 0, 0, 0, 18);
  cap.rotation.x = Math.PI / 2;
  for (let i = 0; i < 2; i += 1) {
    const bar = k.box(w, r * 1.1, r * 0.2, wide + 0.05, '#ffffff', 0, 0, 0, 0.01);
    bar.rotation.z = (i * Math.PI) / 2;
  }
};
const wheels = (k, g, hub, front = 0.34, back = 0.42) => {
  for (const s of [-1, 1]) {
    wheel(k, g, 0.86, s * 0.72, front, hub);
    wheel(k, g, -0.78, s * 0.76, back, hub, 0.44);
  }
};
const base = (k, g, colour, trim) => {
  k.box(g, 2.3, 0.2, 1.1, '#39425f', 0, 0.36, 0, 0.08);
  k.box(g, 1.9, 0.36, 1.16, colour, -0.1, 0.56, 0, 0.15);
  k.box(g, 0.24, 0.5, 0.8, trim, -0.72, 0.92, 0, 0.1);
  k.hoop(g, 0.17, 0.035, INK, 0.42, 0.98, 0).rotation.y = Math.PI / 2;
  for (const s of [-1, 1]) {
    const pipe = k.drum(g, 0.1, 0.13, 0.4, '#aab4cc', -1.18, 0.62, s * 0.34, 12);
    pipe.rotation.z = Math.PI / 2;
  }
};
const lights = (k, g, x, y, z) => {
  for (const s of [-1, 1]) k.egg(g, k.paint('#fff7b8', true), [x, y, s * z], [0.14, 0.22, 0.26]);
};

const KART = {
  racer(k, g) {
    base(k, g, '#ef3b45', '#ffffff');
    k.egg(g, '#ef3b45', [0.86, 0.58, 0], [1.3, 0.5, 0.86]);
    k.box(g, 1.2, 0.05, 0.22, '#ffffff', 0.76, 0.8, 0, 0.02).rotation.z = -0.12;
    k.box(g, 0.32, 0.08, 1.5, '#ffffff', 1.32, 0.38, 0, 0.03);
    k.box(g, 0.4, 0.09, 1.5, '#ffcf2e', -1.1, 1.24, 0, 0.03);
    for (const s of [-1, 1]) k.box(g, 0.1, 0.44, 0.08, INK, -1.06, 1, s * 0.4, 0.02);
    lights(k, g, 1.36, 0.6, 0.26);
    wheels(k, g, '#ffcf2e');
  },
  dino(k, g) {
    base(k, g, '#3fb950', '#ffcf6b');
    k.egg(g, '#3fb950', [0.98, 0.74, 0], [1.1, 0.76, 0.94]);
    k.egg(g, '#8fe08a', [1.06, 0.56, 0], [1.06, 0.44, 0.8]);
    k.eyes(g, 1.1, 1.06, 0.2, 0.12);
    for (const s of [-1, 1]) {
      k.ball(g, 0.04, INK, 1.5, 0.82, s * 0.12);
      k.cone(g, 0.06, 0.14, '#ffffff', 1.36, 0.42, s * 0.22, 8).rotation.x = Math.PI;
    }
    for (let i = 0; i < 4; i += 1) k.cone(g, 0.17 - i * 0.02, 0.36, '#ff9a2e', -0.86 - i * 0.2, 1.24 - i * 0.2, 0, 4);
    k.hose(
      g,
      '#3fb950',
      [
        [-0.9, 0.62, 0],
        [-1.5, 0.7, 0],
        [-1.95, 1.02, 0],
      ],
      [0.3, 0.18, 0.05],
    );
    wheels(k, g, '#ff9a2e');
  },
  rocket(k, g) {
    base(k, g, '#f4f7ff', '#2f86ff');
    const nose = k.egg(g, '#f4f7ff', [0.9, 0.62, 0], [1.5, 0.66, 0.9]);
    nose.castShadow = true;
    k.egg(g, '#ef3b45', [1.42, 0.62, 0], [0.62, 0.46, 0.6]);
    for (const s of [-1, 1]) {
      const fin = k.egg(g, '#ef3b45', [-0.95, 0.86, s * 0.62], [0.8, 0.7, 0.12]);
      fin.rotation.x = -s * 0.5;
      const jet = k.drum(g, 0.22, 0.17, 0.5, '#8a94b8', -1.2, 0.7, s * 0.3, 16);
      jet.rotation.z = Math.PI / 2;
      k.egg(g, k.paint('#ffb02e', true), [-1.52, 0.7, s * 0.3], [0.4, 0.24, 0.24]);
    }
    k.egg(g, '#ef3b45', [-0.95, 1.2, 0], [0.7, 0.8, 0.12]);
    k.drum(g, 0.16, 0.16, 0.05, '#7fd8ff', 0.9, 0.95, 0, 20);
    wheels(k, g, '#2f86ff');
  },
  shark(k, g) {
    base(k, g, '#3d8fd6', '#ffffff');
    k.egg(g, '#3d8fd6', [0.86, 0.72, 0], [1.6, 0.74, 1]);
    k.egg(g, '#eef6ff', [0.94, 0.5, 0], [1.4, 0.44, 0.9]);
    k.eyes(g, 1.16, 0.96, 0.32, 0.09);
    for (let i = -2; i <= 2; i += 1)
      k.cone(g, 0.06, 0.13, '#ffffff', 1.5 - Math.abs(i) * 0.07, 0.6, i * 0.13, 4).rotation.x = Math.PI;
    k.egg(g, '#2b74b5', [-0.9, 1.36, 0], [0.62, 0.86, 0.14], 0.4);
    k.egg(g, '#2b74b5', [-1.42, 0.98, 0], [0.42, 0.8, 0.12], 0.5);
    for (const s of [-1, 1]) k.egg(g, '#2b74b5', [0.3, 0.5, s * 0.72], [0.6, 0.1, 0.5]);
    wheels(k, g, '#7fd8ff');
  },
  fire(k, g) {
    base(k, g, '#e5342c', '#ffffff');
    k.box(g, 0.94, 0.52, 1.06, '#e5342c', 0.86, 0.66, 0, 0.14);
    k.box(g, 2.2, 0.1, 1.2, '#ffffff', 0, 0.48, 0, 0.03);
    k.box(g, 0.1, 0.24, 0.72, '#cfd8ea', 1.34, 0.6, 0, 0.03);
    for (const s of [-1, 1]) {
      k.ball(g, 0.12, k.paint('#5cc8ff', true), 0.8, 1.02, s * 0.3);
      for (const y of [0.06, -0.06]) k.box(g, 1.7, 0.05, 0.05, '#ffcf2e', -0.2, 0.86 + y * 1.6, s * 0.64, 0.01);
      for (let i = 0; i < 6; i += 1) k.box(g, 0.05, 0.2, 0.05, '#ffcf2e', -0.92 + i * 0.29, 0.86, s * 0.64, 0.01);
    }
    lights(k, g, 1.36, 0.8, 0.36);
    wheels(k, g, '#ffffff');
  },
  candy(k, g) {
    base(k, g, '#ff8cc6', '#fff3c9');
    k.turned(g, 'cake', '#ffd9a0', [
      [0, 0.3],
      [0.44, 0.3],
      [0.56, 0.62],
      [0, 0.64],
    ]).position.x = 0.92;
    for (const [y, r, c] of [
      [0.72, 0.6, '#ffffff'],
      [0.9, 0.44, '#ffc4e2'],
      [1.04, 0.26, '#ffffff'],
    ])
      k.egg(g, c, [0.92, y, 0], [r * 1.9, 0.28, r * 1.9]);
    k.ball(g, 0.13, '#ef3b45', 0.92, 1.2, 0);
    ['#2f86ff', '#ffd21f', '#2fb457', '#9b4dff', '#ff8a1f'].forEach((c, i) => {
      const a = (i / 5) * TAU;
      k.egg(g, c, [0.92 + Math.cos(a) * 0.42, 0.84, Math.sin(a) * 0.42], [0.12, 0.06, 0.06]);
    });
    wheels(k, g, '#ff5fa8');
  },
  monster(k, g) {
    const lift = new Group();
    lift.position.y = 0.36;
    g.add(lift);
    base(k, lift, '#8b45e0', '#b7ff4a');
    k.box(lift, 0.9, 0.46, 1.1, '#8b45e0', 0.86, 0.66, 0, 0.16);
    lights(k, lift, 1.32, 0.72, 0.34);
    for (let i = -2; i <= 2; i += 1) k.cone(lift, 0.07, 0.15, '#ffffff', 1.32, 0.48, i * 0.17, 4).rotation.x = Math.PI;
    for (const s of [-1, 1])
      k.hose(
        lift,
        '#ffcf2e',
        [
          [0.7, 0.86, s * 0.4],
          [0.72, 1.16, s * 0.56],
          [0.95, 1.32, s * 0.54],
        ],
        [0.11, 0.08, 0.02],
      );
    wheels(k, g, '#b7ff4a', 0.56, 0.62);
  },
  saucer(k, g) {
    k.turned(
      g,
      'dish',
      '#aeb9dc',
      [
        [0, 0.26],
        [0.7, 0.3],
        [1.36, 0.56],
        [1.4, 0.64],
        [0.8, 0.84],
        [0, 0.88],
      ],
      34,
    );
    k.hoop(g, 1.32, 0.09, '#5b67a8', 0, 0.62, 0).rotation.x = Math.PI / 2;
    k.box(g, 0.2, 0.5, 0.8, '#5b67a8', -0.6, 1, 0, 0.1);
    for (let i = 0; i < 10; i += 1) {
      const a = (i / 10) * TAU;
      k.ball(g, 0.1, k.paint(['#ffd21f', '#ff5fa8', '#5cf0ff'][i % 3], true), Math.cos(a) * 1.22, 0.76, Math.sin(a) * 1.22);
    }
    k.egg(g, k.paint('#8ff0ff', true), [0, 0.14, 0], [1.5, 0.14, 1.5]);
    k.limb(g, '#5b67a8', [0.9, 0.8, 0], [1.1, 1.3, 0], 0.03);
    k.ball(g, 0.09, k.paint('#ff5fa8', true), 1.1, 1.36, 0);
    g.userData.wheels ??= [];
  },
};
const SEAT = { monster: [-0.2, 1], saucer: [-0.1, 0.78] };
// The children sit; animals just perch in the seat.
export function buildKart(k, id, driver) {
  const g = new Group(),
    [x, y] = SEAT[id] ?? [-0.16, 0.62],
    kid = driver === 'amari' || driver === 'askia';
  KART[id](k, g);
  const one = kid ? buildKid(k, driver, true) : driver === 'pip' ? buildPip(k) : buildThing(k, driver);
  one.scale.setScalar(
    kid ? 0.95 : ({ pip: 0.85, cub: 0.72, turtle: 0.62, crab: 0.78, ostrich: 0.42, zebra: 0.4 }[driver] ?? 0.6),
  );
  one.position.set(x, y, 0);
  one.userData.wheels?.forEach((part) => {
    part.userData.swing = null;
  });
  g.add(one);
  g.userData.wheels ??= [];
  return g;
}
export const RIDERS = Object.freeze([
  ['turtle', 'shark'],
  ['cub', 'monster'],
  ['pip', 'rocket'],
]);

// ---- beside the road ----------------------------------------------------------------
const tuft = (k, g, x, z, c) => {
  for (let i = 0; i < 3; i += 1) {
    const a = i * 2.1;
    k.cone(g, 0.09, 0.42, c, x + Math.cos(a) * 0.1, 0.2, z + Math.sin(a) * 0.1, 4).rotation.z = Math.cos(a) * -0.3;
  }
};
const SIDE = {
  tree(k, g) {
    k.drum(g, 0.2, 0.3, 1.6, '#93602f', 0, 0.8, 0, 8);
    for (const [x, y, z, r, c] of [
      [0, 2.3, 0, 1.15, '#43ab47'],
      [0.6, 2, 0.3, 0.75, '#5cc455'],
      [-0.55, 2.1, -0.3, 0.78, '#379a40'],
      [0.05, 3.1, 0, 0.72, '#66cf5c'],
    ])
      k.ball(g, r, c, x, y, z);
  },
  bush(k, g) {
    for (const [x, z, r, c] of [
      [0, 0, 0.62, '#47b04a'],
      [0.6, 0.1, 0.45, '#5fc857'],
      [-0.5, 0.2, 0.42, '#3aa043'],
    ])
      k.ball(g, r, c, x, r * 0.6, z);
    for (let i = 0; i < 5; i += 1)
      k.ball(
        g,
        0.1,
        ['#ff6fa3', '#ffd23c', '#ffffff'][i % 3],
        Math.cos(i * 1.3) * 0.62,
        0.55 + (i % 2) * 0.2,
        0.3 + Math.sin(i * 1.3) * 0.3,
      );
  },
  flowers(k, g) {
    for (let i = 0; i < 6; i += 1) {
      const x = Math.cos(i * 1.05) * (0.3 + i * 0.12),
        z = Math.sin(i * 1.05) * (0.3 + i * 0.12);
      k.drum(g, 0.03, 0.03, 0.4, '#4fae48', x, 0.2, z, 4);
      k.ball(g, 0.14, ['#ff6fa3', '#ffd23c', '#ffffff', '#b57bff'][i % 4], x, 0.46, z);
    }
  },
  house(k, g) {
    k.box(g, 2.6, 1.9, 2.4, '#ffe3b0', 0, 0.95, 0);
    const r = k.cone(g, 2.25, 1.5, '#e5533f', 0, 2.62, 0, 4);
    r.rotation.y = Math.PI / 4;
    k.box(g, 0.06, 1, 0.6, '#8a4b2d', 1.31, 0.5, 0);
    for (const z of [-0.75, 0.75]) k.box(g, 0.06, 0.5, 0.45, k.paint('#fff0b0', true), 1.31, 1.2, z);
  },
  palm(k, g) {
    k.hose(
      g,
      '#a8763c',
      [
        [0, 0, 0],
        [0.16, 1.5, 0],
        [0.5, 2.9, 0],
      ],
      [0.26, 0.2, 0.15],
    );
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * TAU,
        f = k.egg(g, i % 2 ? '#3fa544' : '#58bd4c', [0.5 + Math.cos(a) * 0.8, 2.86, Math.sin(a) * 0.8], [1.8, 0.12, 0.5]);
      f.rotation.set(0, -a, -0.35, 'YXZ');
    }
  },
  fern(k, g) {
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * TAU,
        f = k.egg(g, i % 2 ? '#2f9a55' : '#46b868', [Math.cos(a) * 0.5, 0.42, Math.sin(a) * 0.5], [1.15, 0.12, 0.34]);
      f.rotation.set(0, -a, 0.55, 'YXZ');
    }
  },
  volcano(k, g) {
    k.cone(g, 5, 7, '#7a5546', 0, 3.4, 0, 9);
    k.drum(g, 0.9, 1.5, 1.2, '#ff7a2e', 0, 6.4, 0, 9);
    k.ball(g, 0.9, k.paint('#ffb52e', true), 0, 7, 0);
    for (let i = 0; i < 3; i += 1) k.ball(g, 0.9 + i * 0.4, '#b9a9ad', 0.5 + i * 0.7, 8.4 + i * 1.3, 0);
  },
  bone(k, g) {
    k.limb(g, '#fff4dd', [-0.7, 0.24, 0], [0.7, 0.34, 0], 0.13);
    for (const x of [-0.75, 0.75]) for (const z of [-0.13, 0.13]) k.ball(g, 0.2, '#fff4dd', x, 0.3, z);
  },
  dinoegg(k, g) {
    for (const [x, z, c] of [
      [0, 0, '#ffd98f'],
      [0.7, 0.2, '#a9e4ff'],
      [0.3, 0.7, '#ffc0d6'],
    ])
      k.egg(g, c, [x, 0.42, z], [0.66, 0.86, 0.66]);
  },
  longneck(k, g) {
    const c = '#4a9ee0',
      d = '#9bd0f5';
    k.egg(g, c, [0, 1.7, 0], [3, 1.8, 1.7]);
    k.egg(g, d, [0.1, 1.4, 0], [2.4, 1.3, 1.4]);
    for (const x of [-0.8, 0.8]) for (const z of [-0.45, 0.45]) k.limb(g, c, [x, 1.3, z], [x, 0.24, z], 0.27);
    k.hose(
      g,
      c,
      [
        [1, 1.9, 0],
        [1.9, 3.2, 0],
        [2.2, 4.5, 0],
      ],
      [0.62, 0.36, 0.28],
    );
    k.hose(
      g,
      c,
      [
        [-1.2, 1.8, 0],
        [-2.4, 1.5, 0],
        [-3.4, 1.9, 0],
      ],
      [0.6, 0.3, 0.06],
    );
    k.egg(g, c, [2.45, 4.7, 0], [1.1, 0.7, 0.66]);
    k.eyes(g, 2.5, 4.9, 0.24, 0.12);
    k.smile(g, 0.14, 2.96, 4.62);
  },
  pine(k, g) {
    k.drum(g, 0.2, 0.26, 0.8, '#7d5433', 0, 0.4, 0, 7);
    for (const [y, r] of [
      [1.3, 1.15],
      [2.1, 0.9],
      [2.85, 0.6],
    ]) {
      k.cone(g, r, 1.2, '#2f8f63', 0, y, 0, 9);
      k.cone(g, r * 0.72, 0.72, '#ffffff', 0, y + 0.28, 0, 9);
    }
  },
  snowman(k, g) {
    k.ball(g, 0.7, '#ffffff', 0, 0.6, 0);
    k.ball(g, 0.5, '#ffffff', 0, 1.5, 0);
    k.ball(g, 0.36, '#ffffff', 0, 2.2, 0);
    const n = k.cone(g, 0.08, 0.36, '#ff8a1f', 0.46, 2.2, 0, 7);
    n.rotation.z = -Math.PI / 2;
    for (const s of [-1, 1]) k.ball(g, 0.06, INK, 0.32, 2.34, s * 0.12);
    k.hoop(g, 0.36, 0.1, '#ef3b45', 0, 1.9, 0).rotation.x = Math.PI / 2;
    k.drum(g, 0.27, 0.27, 0.4, INK, 0, 2.66, 0, 12);
    k.drum(g, 0.44, 0.44, 0.06, INK, 0, 2.47, 0, 12);
  },
  igloo(k, g) {
    k.ball(g, 1.7, '#eaf6ff', 0, 0.1, 0);
    const d = k.drum(g, 0.75, 0.75, 1.2, '#cfe6fa', 1.3, 0.3, 0, 14);
    d.rotation.z = Math.PI / 2;
    const h = k.drum(g, 0.52, 0.52, 1.24, '#5b7fae', 1.32, 0.3, 0, 14);
    h.rotation.z = Math.PI / 2;
  },
  ice(k, g) {
    for (const [x, h, c] of [
      [0, 1.8, '#a9e2ff'],
      [0.55, 1.2, '#d4f2ff'],
      [-0.5, 1, '#8fd3fb'],
    ])
      k.cone(g, 0.36, h, c, x, h / 2, x * 0.4, 5);
  },
  lolly(k, g) {
    k.drum(g, 0.09, 0.09, 2.2, '#ffffff', 0, 1.1, 0, 8);
    const d = k.drum(g, 0.95, 0.95, 0.24, '#ff5fa8', 0, 2.8, 0, 24);
    d.rotation.z = Math.PI / 2;
    for (const [r, c] of [
      [0.7, '#ffffff'],
      [0.46, '#ff5fa8'],
      [0.22, '#ffffff'],
    ]) {
      const m = k.drum(g, r, r, 0.27 + (0.8 - r) * 0.06, c, 0, 2.8, 0, 22);
      m.rotation.z = Math.PI / 2;
    }
  },
  cane(k, g) {
    for (let i = 0; i < 6; i += 1) k.drum(g, 0.16, 0.16, 0.36, i % 2 ? '#ffffff' : '#ef3b45', 0, 0.18 + i * 0.36, 0, 10);
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 5) * Math.PI;
      k.ball(g, 0.18, i % 2 ? '#ffffff' : '#ef3b45', 0, 2.2 + Math.sin(a) * 0.42, 0.42 - Math.cos(a) * 0.42);
    }
  },
  cake(k, g) {
    k.drum(g, 1.3, 1.3, 0.8, '#c98a4f', 0, 0.4, 0, 22);
    k.drum(g, 1.36, 1.36, 0.24, '#fff3f8', 0, 0.86, 0, 22);
    k.drum(g, 0.9, 0.9, 0.7, '#ffb3d6', 0, 1.3, 0, 20);
    k.drum(g, 0.95, 0.95, 0.2, '#ffffff', 0, 1.72, 0, 20);
    for (let i = 0; i < 6; i += 1) k.ball(g, 0.16, '#ef3b45', Math.cos(i * 1.05) * 0.68, 1.92, Math.sin(i * 1.05) * 0.68);
  },
  gum(k, g) {
    ['#ff5fa8', '#5cc8ff', '#ffd21f', '#7ee06a'].forEach((c, i) =>
      k.ball(g, 0.36 + (i % 2) * 0.1, c, Math.cos(i * 1.7) * 0.5, 0.36, Math.sin(i * 1.7) * 0.5),
    );
  },
  planet(k, g) {
    k.ball(g, 1.6, '#ff9a5c', 0, 4.4, 0);
    const r = k.hoop(g, 2.4, 0.18, '#ffe0a0', 0, 4.4, 0);
    r.rotation.set(1.2, 0.2, 0);
    r.scale.z = 0.3;
  },
  planet2(k, g) {
    k.ball(g, 1.2, '#5cc8ff', 0, 3.2, 0);
    k.ball(g, 0.5, '#7ee06a', 0.7, 3.6, 0.6);
    k.ball(g, 0.42, '#7ee06a', 0.5, 2.7, 0.8);
  },
  crystal(k, g) {
    for (const [x, h, c] of [
      [0, 1.7, '#b57bff'],
      [0.5, 1.1, '#5cf0ff'],
      [-0.46, 0.9, '#ff7ad9'],
    ]) {
      const m = k.cone(g, 0.34, h, k.paint(c, true), x, h / 2, x * 0.5, 5);
      m.rotation.z = -x * 0.4;
    }
  },
  moonrock(k, g) {
    k.rock(g, 0.8, '#8088b8', 0, 0.4, 0);
    k.rock(g, 0.5, '#9aa2cf', 0.8, 0.2, 0.3);
  },
  ship(k, g) {
    buildThingInto(k, g, 'rocket', 2.2);
  },
  grass(k, g) {
    tuft(k, g, 0, 0, '#4fb045');
    tuft(k, g, 0.4, 0.3, '#63c257');
  },
};
function buildThingInto(k, g, id, size) {
  const one = buildThing(k, id);
  one.scale.setScalar(size);
  one.position.y = 1.5;
  g.add(one);
}
export function buildSide(k, id) {
  const g = new Group();
  if (SIDE[id]) SIDE[id](k, g);
  else {
    const one = buildThing(k, id);
    one.userData.wheels = undefined;
    g.add(one);
  }
  g.userData.wheels = undefined;
  return g;
}

// near = a row beside the road, far = bigger things further back, wave = who is watching.
export const LOOKS = Object.freeze({
  meadow: {
    sky: ['#4bb2f5', '#d3f1ff'],
    fog: '#d6f1ff',
    land: ['#7ecb58', '#94da6a'],
    road: '#5d6680',
    edge: ['#ffffff', '#ef4b4b'],
    near: ['bush', 'flowers', 'grass', 'flowers', 'bush', 'tree'],
    far: ['tree', 'tree', 'house', 'tree'],
    wave: ['zebra', 'ostrich'],
    air: ['#ffffff', '#bfe0a8', 1.9],
    sun: ['#fff4d8', 2.3],
  },
  dino: {
    sky: ['#ff9f5c', '#ffe3a8'],
    fog: '#ffdfae',
    land: ['#b8a552', '#c9b661'],
    road: '#75604f',
    edge: ['#ffe08a', '#e07b2e'],
    near: ['fern', 'dinoegg', 'fern', 'bone', 'palm'],
    far: ['palm', 'volcano', 'palm', 'longneck'],
    wave: ['longneck'],
    air: ['#fff1dc', '#c79a5c', 1.8],
    sun: ['#ffd9a0', 2.4],
  },
  snow: {
    sky: ['#7db8ee', '#eef8ff'],
    fog: '#eaf5ff',
    land: ['#f3f9ff', '#dcecfb'],
    road: '#7c8db0',
    edge: ['#ffffff', '#3d8fe0'],
    near: ['ice', 'pine', 'snowman', 'ice', 'pine'],
    far: ['pine', 'igloo', 'pine', 'pine'],
    wave: ['snowman'],
    air: ['#ffffff', '#c4d8f0', 1.7],
    sun: ['#fff6e6', 1.9],
  },
  candy: {
    sky: ['#ff9ad2', '#fff0d8'],
    fog: '#ffe3ee',
    land: ['#ffc4e0', '#ffd6ea'],
    road: '#9a6242',
    edge: ['#ffffff', '#ff5fa8'],
    near: ['gum', 'cane', 'gum', 'lolly', 'cane'],
    far: ['cake', 'lolly', 'cake', 'cane'],
    wave: ['cake'],
    air: ['#ffffff', '#ffc0dc', 1.8],
    sun: ['#fff4e0', 2],
  },
  space: {
    sky: ['#0d1147', '#4a2a8c'],
    fog: '#352a7c',
    land: ['#4b4f8f', '#5a5fa6'],
    road: 'rainbow',
    edge: ['#5cf0ff', '#ffffff'],
    near: ['crystal', 'moonrock', 'crystal', 'moonrock'],
    far: ['planet', 'moonrock', 'planet2', 'ship'],
    wave: ['pip'],
    air: ['#d9d4ff', '#6a5cc0', 1.9],
    sun: ['#ffffff', 1.8],
  },
});

// ---- signs ---------------------------------------------------------------------------------
const path = {
  circle: (g, r) => {
    g.arc(0, 0, r, 0, TAU);
  },
  square: (g, r) => {
    g.rect(-r * 0.86, -r * 0.86, r * 1.72, r * 1.72);
  },
  triangle: (g, r) => {
    g.moveTo(0, -r);
    g.lineTo(r, r * 0.78);
    g.lineTo(-r, r * 0.78);
  },
  star: (g, r) => {
    for (let i = 0; i < 10; i += 1) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5,
        q = i % 2 ? r * 0.46 : r * 1.06;
      g.lineTo(Math.cos(a) * q, Math.sin(a) * q);
    }
  },
  heart: (g, r) => {
    g.moveTo(0, r * 0.95);
    g.bezierCurveTo(-r * 1.5, -r * 0.1, -r * 0.75, -r * 1.15, 0, -r * 0.4);
    g.bezierCurveTo(r * 0.75, -r * 1.15, r * 1.5, -r * 0.1, 0, r * 0.95);
  },
};
const SPOTS = {
  1: [[0, 0]],
  2: [
    [-1, 0],
    [1, 0],
  ],
  3: [
    [0, -1],
    [-1, 0.8],
    [1, 0.8],
  ],
  4: [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ],
  5: [
    [-1, -1],
    [1, -1],
    [0, 0],
    [-1, 1],
    [1, 1],
  ],
  6: [
    [-1, -1.1],
    [1, -1.1],
    [-1, 0],
    [1, 0],
    [-1, 1.1],
    [1, 1.1],
  ],
};
const draw = (g, shape, x, y, r, colour) => {
  g.save();
  g.translate(x, y);
  g.beginPath();
  path[shape](g, r);
  g.closePath();
  g.fillStyle = colour;
  g.strokeStyle = INK;
  g.lineWidth = r * 0.12;
  g.lineJoin = 'round';
  g.fill();
  g.stroke();
  g.restore();
};
// The same face is on the arch and on the button, so they are easy to match.
export function signFace(show, value, px = 192) {
  const c = document.createElement('canvas');
  c.width = c.height = px;
  const g = c.getContext('2d'),
    m = px / 2;
  g.fillStyle = '#ffffff';
  g.beginPath();
  g.roundRect(px * 0.03, px * 0.03, px * 0.94, px * 0.94, px * 0.2);
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = px * 0.045;
  g.stroke();
  if (show === 'colour') draw(g, 'circle', m, m, px * 0.33, COLOURS[value]);
  else if (show === 'shape')
    draw(
      g,
      value,
      m,
      m * 1.02,
      px * 0.32,
      { circle: '#2f86ff', square: '#2fb457', triangle: '#ff8a1f', star: '#ffd21f', heart: '#ef3b45' }[value],
    );
  else if (show === 'dots')
    SPOTS[value].forEach(([x, y]) =>
      draw(
        g,
        'star',
        m + x * px * 0.19 * (value > 1 ? 1 : 0),
        m + y * px * 0.21,
        px * (value === 1 ? 0.24 : value > 4 ? 0.125 : 0.15),
        '#ffc21f',
      ),
    );
  else {
    const text = String(value);
    g.fillStyle = INK;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    let size = px * (show === 'word' ? 0.42 : 0.68);
    g.font = `900 ${size}px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif`;
    const wide = g.measureText(text).width;
    if (wide > px * 0.8) {
      size *= (px * 0.8) / wide;
      g.font = `900 ${size}px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif`;
    }
    g.fillText(text, m, m * (show === 'word' ? 0.98 : 1.05));
  }
  return c;
}
export const signMap = (show, value) => {
  const map = new CanvasTexture(signFace(show, value));
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  return map;
};
export const roadStar = (k) => k.shape('roadstar', starShape);
