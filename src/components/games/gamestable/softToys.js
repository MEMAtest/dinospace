// Round, glossy friends for the boards, and the things that a toy can hide under. All of them face +x.
import { Group } from 'three';
import { buildPop, sizeUp } from '../popup/popModels.js';

const DARK = '#24305c';
export const faceOf = (k, g, x, y, r) => {
  for (const s of [-1, 1]) {
    k.ball(g, r, DARK, x, y, s * r * 2.4);
    k.ball(g, r * 0.36, '#ffffff', x + r * 0.8, y + r * 0.4, s * r * 2.4 - r * 0.2);
    k.ball(g, r * 0.8, '#ff9db8', x - r * 0.1, y - r * 1.5, s * r * 4);
  }
  k.smile(g, r * 1.3, x + r * 0.4, y - r * 0.9);
};
// The blue cloud that hides toys. With a face it is the picture of Cloud land on the map.
const cloud = (k, g) => {
  for (const [x, y, z, r] of [
    [0, 0.56, 0, 0.56],
    [0, 0.42, -0.56, 0.42],
    [0, 0.42, 0.56, 0.42],
    [-0.1, 0.86, -0.26, 0.36],
    [-0.1, 0.9, 0.24, 0.36],
  ])
    k.ball(g, r, '#5aa4ff', x, y, z);
};
export const FRIENDS = {
  happycloud(k, g) {
    cloud(k, g);
    faceOf(k, g, 0.53, 0.62, 0.075);
  },
  parrot(k, g) {
    k.egg(g, '#ff4a3d', [0, 0.68, 0], [0.92, 1.24, 0.98]);
    k.egg(g, '#ffd23c', [0.2, 0.46, 0], [0.62, 0.72, 0.68]);
    for (const s of [-1, 1]) {
      k.egg(g, '#2f7df0', [-0.04, 0.6, s * 0.5], [0.5, 0.84, 0.24]);
      k.egg(g, '#ffd23c', [0.02, 0.74, s * 0.55], [0.4, 0.34, 0.2]);
      k.egg(g, '#ffffff', [0.3, 0.94, s * 0.19], [0.26, 0.34, 0.32]);
      k.ball(g, 0.07, DARK, 0.42, 0.96, s * 0.17);
      k.egg(g, '#ff9f1a', [0.2, 0.06, s * 0.18], [0.36, 0.13, 0.2]);
      k.egg(g, '#ff7a3d', [-0.04, 1.32, s * 0.1], [0.14, 0.34, 0.14]);
    }
    k.egg(g, '#ff5a4a', [0, 1.38, 0], [0.16, 0.42, 0.16]);
    k.egg(g, '#ffb02e', [0.46, 0.82, 0], [0.34, 0.32, 0.26]);
    k.egg(g, '#e58a12', [0.5, 0.71, 0], [0.2, 0.2, 0.2]);
  },
  elly(k, g) {
    k.ball(g, 0.58, '#8fb4f2', 0, 0.62, 0);
    for (const s of [-1, 1]) {
      k.egg(g, '#7ea5ea', [-0.1, 0.8, s * 0.68], [0.26, 0.86, 0.74]);
      k.egg(g, '#ffb3cf', [0, 0.78, s * 0.7], [0.2, 0.6, 0.5]);
      k.egg(g, '#ffffff', [0.5, 0.36, s * 0.25], [0.22, 0.24, 0.12]);
    }
    k.hose(
      g,
      '#8fb4f2',
      [
        [0.46, 0.62, 0],
        [0.78, 0.4, 0],
        [0.9, 0.16, 0],
        [1.08, 0.12, 0],
      ],
      [0.2, 0.17, 0.14, 0.12],
      14,
      20,
    );
    for (const s of [-1, 1]) {
      k.ball(g, 0.08, DARK, 0.5, 0.82, s * 0.22);
      k.ball(g, 0.03, '#ffffff', 0.57, 0.85, s * 0.2);
      k.ball(g, 0.075, '#ff9db8', 0.47, 0.62, s * 0.34);
    }
  },
  munki(k, g) {
    k.ball(g, 0.58, '#9a5a2c', 0, 0.68, 0);
    for (const s of [-1, 1]) {
      k.ball(g, 0.23, '#9a5a2c', -0.04, 0.72, s * 0.64);
      k.ball(g, 0.15, '#ffd3a3', 0.1, 0.72, s * 0.66);
      k.egg(g, '#ffd3a3', [0.3, 0.8, s * 0.17], [0.54, 0.5, 0.46]);
    }
    k.egg(g, '#ffd3a3', [0.3, 0.5, 0], [0.7, 0.52, 0.84]);
    k.egg(g, '#9a5a2c', [0.02, 1.3, 0], [0.2, 0.26, 0.2]);
    k.egg(g, '#7a4420', [0.64, 0.6, 0], [0.1, 0.09, 0.16]);
    for (const s of [-1, 1]) {
      k.ball(g, 0.075, DARK, 0.54, 0.82, s * 0.17);
      k.ball(g, 0.028, '#ffffff', 0.6, 0.85, s * 0.15);
    }
    k.smile(g, 0.13, 0.64, 0.46);
  },
  // All of him, to play against.
  munkiboy(k, g) {
    const head = new Group();
    FRIENDS.munki(k, head);
    head.position.y = 0.78;
    g.add(head);
    k.egg(g, '#9a5a2c', [0, 0.52, 0], [0.7, 0.96, 0.8]);
    k.egg(g, '#ffd3a3', [0.16, 0.5, 0], [0.5, 0.7, 0.54]);
    for (const s of [-1, 1]) {
      k.limb(g, '#9a5a2c', [0.02, 0.74, s * 0.34], [0.2, 0.42, s * 0.66], 0.11);
      k.ball(g, 0.14, '#ffd3a3', 0.22, 0.4, s * 0.68);
      k.egg(g, '#ffd3a3', [0.14, 0.08, s * 0.24], [0.44, 0.18, 0.26]);
    }
  },
  crabby(k, g) {
    k.egg(g, '#ff4a3d', [0, 0.46, 0], [0.92, 0.78, 1.2]);
    for (const s of [-1, 1]) {
      k.limb(g, '#ff4a3d', [0.1, 0.5, s * 0.52], [0.16, 0.86, s * 0.74], 0.09);
      k.egg(g, '#ff5f4f', [0.18, 1.02, s * 0.8], [0.3, 0.44, 0.4]);
      k.egg(g, '#ff5f4f', [0.18, 1.24, s * 0.7], [0.18, 0.34, 0.17]);
      k.egg(g, '#ff5f4f', [0.18, 1.22, s * 0.93], [0.18, 0.3, 0.15]);
      [0.26, 0, -0.26].forEach((x) => {
        k.limb(g, '#e8382c', [x, 0.3, s * 0.5], [x + 0.06, 0.06, s * 0.8], 0.07);
      });
      k.ball(g, 0.19, '#ffffff', 0.2, 0.92, s * 0.2);
      k.ball(g, 0.09, DARK, 0.36, 0.93, s * 0.19);
      k.ball(g, 0.075, '#ffa3a3', 0.4, 0.46, s * 0.34);
    }
    k.smile(g, 0.13, 0.46, 0.5);
  },
  // It swims past, so that its stripes are seen.
  stripefish(k, g) {
    k.egg(g, '#ff8a1f', [0, 0.62, 0.08], [0.72, 0.96, 1.3]);
    for (const [z, y] of [
      [0.36, 0.9],
      [-0.16, 0.99],
    ])
      k.egg(g, '#ffffff', [0, 0.62, z], [0.76, y, 0.2]);
    for (const [y, turn] of [
      [0.82, 0.5],
      [0.42, -0.5],
    ])
      k.egg(g, '#ff7a10', [0, y, -0.72], [0.18, 0.34, 0.5]).rotation.x = turn;
    k.egg(g, '#ff7a10', [0, 1.12, -0.02], [0.18, 0.34, 0.62]);
    k.egg(g, '#ff7a10', [0.34, 0.48, -0.14], [0.14, 0.24, 0.36]);
    k.ball(g, 0.14, '#ffffff', 0.26, 0.76, 0.52);
    k.ball(g, 0.08, DARK, 0.37, 0.77, 0.55);
  },
  foxy(k, g) {
    k.ball(g, 0.56, '#ff8130', 0, 0.62, 0);
    for (const s of [-1, 1]) {
      k.egg(g, '#ffffff', [0.24, 0.48, s * 0.28], [0.62, 0.56, 0.5]);
      const ear = new Group();
      ear.position.set(-0.04, 1.08, s * 0.36);
      ear.rotation.x = s * 0.3;
      g.add(ear);
      k.cone(ear, 0.24, 0.5, '#ff8130', 0, 0.06, 0);
      k.cone(ear, 0.13, 0.32, '#5a2f1c', 0.12, 0.04, 0);
    }
    k.egg(g, '#ffffff', [0.5, 0.46, 0], [0.48, 0.3, 0.32]);
    k.ball(g, 0.09, DARK, 0.76, 0.52, 0);
    for (const s of [-1, 1]) {
      k.ball(g, 0.075, DARK, 0.5, 0.76, s * 0.21);
      k.ball(g, 0.028, '#ffffff', 0.56, 0.79, s * 0.19);
    }
  },
};
// ---- what hides a toy: always the same question mark, so that he knows there is something under it ----------------
function ask(k, g, x, y, colour) {
  k.hose(
    g,
    colour,
    [
      [0, 0.52, 0.2],
      [0, 0.72, 0.12],
      [0, 0.74, -0.1],
      [0, 0.54, -0.18],
      [0, 0.38, -0.02],
      [0, 0.22, 0],
    ].map(([a, b, c]) => [x + a, y + b, c]),
    [0.075, 0.08, 0.08, 0.08, 0.08, 0.075],
    12,
    30,
  );
  k.ball(g, 0.095, colour, x, y + 0.02, 0);
}
export const COVERS = {
  cloud(k, g) {
    cloud(k, g);
    ask(k, g, 0.6, 0.12, '#ffffff');
  },
  bush(k, g) {
    buildInto(k, g, 'bush');
  },
  sand(k, g) {
    k.drum(g, 0.46, 0.64, 0.86, '#f0b44a', 0, 0.43, 0, 32);
    k.hoop(g, 0.5, 0.09, '#ffcf6e', 0, 0.86, 0).rotation.x = Math.PI / 2;
    for (let i = 0; i < 6; i += 1) {
      const a = (i * Math.PI) / 3 + 0.5;
      k.box(g, 0.2, 0.2, 0.2, '#ffcf6e', Math.cos(a) * 0.42, 1, Math.sin(a) * 0.42, 0.05);
    }
    ask(k, g, 0.66, 0.02, '#ffffff');
  },
  snow(k, g) {
    k.egg(g, '#9fd0ff', [0, 0.42, 0], [1.1, 1.1, 1.3]);
    k.egg(g, '#ffffff', [-0.06, 0.74, 0], [0.86, 0.56, 1.02]);
    ask(k, g, 0.62, 0, '#2f6fe0');
  },
  rock(k, g) {
    buildInto(k, g, 'moonrock');
  },
};
// Our own bush and rock from the pop-up books, made as wide as the others, with the mark in front.
function buildInto(k, g, id) {
  const one = buildPop(k, id, 1);
  const { box, size } = sizeUp(one),
    s = 1.3 / Math.max(size.x, size.z);
  one.scale.multiplyScalar(s);
  one.position.y -= box.min.y * s;
  g.add(one);
  ask(k, g, (size.x * s) / 2 + 0.04, 0.05, '#ffe27a');
}
