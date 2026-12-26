import { Group } from 'three';
import { INK } from '../worldquest/questKit.js';

// Round, friendly toy animals. They stand on y = 0, look towards +x and are
// about 1.7 tall. Arms and ears are parts, so they can dance.
const PINK = '#ff9fb8';
function body(k, g, { skin, belly, hand = skin, foot = skin, head = [0.9, 0.82, 0.96] }) {
  k.egg(g, skin, [0, 0.5, 0], [0.74, 0.92, 0.8]);
  if (belly) k.egg(g, belly, [0.1, 0.46, 0], [0.62, 0.68, 0.6]);
  k.egg(g, skin, [0.05, 1.2, 0], head);
  for (const s of [-1, 1]) {
    k.egg(g, foot, [0.16, 0.09, s * 0.22], [0.44, 0.2, 0.28]);
    const arm = k.part(g, [0.06, 0.78, s * 0.33], ['x', 0.4, 6, s > 0 ? 0 : 0.7]);
    arm.userData.arm = s;
    k.limb(arm, skin, [0, 0, 0], [0.12, -0.2, s * 0.16], 0.095);
    k.ball(arm, 0.115, hand, 0.14, -0.25, s * 0.19);
  }
}
const face = (k, g, { y = 1.26, x = 0.42, z = 0.19, r = 0.1, blush = true } = {}) => {
  k.eyes(g, x, y, z, r);
  if (blush) for (const s of [-1, 1]) k.egg(g, PINK, [0.4, y - 0.19, s * 0.31], [0.1, 0.09, 0.15]);
};
const muzzle = (k, g, colour, nose, { y = 1.05, w = 0.44, h = 0.28 } = {}) => {
  k.egg(g, colour, [0.42, y, 0], [0.3, h, w]);
  k.egg(g, nose, [0.57, y + 0.08, 0], [0.1, 0.09, 0.14]);
  k.smile(g, 0.075, 0.565, y - 0.02);
};
const ear = (k, g, s, at, swing = 0.12) => k.part(g, [at[0], at[1], s * at[2]], ['x', swing, 5, s]);

export const CRITTERS = Object.freeze({
  cat(k, g) {
    body(k, g, { skin: '#ff9d3c', belly: '#fff1dc', hand: '#fff1dc', foot: '#fff1dc' });
    face(k, g);
    muzzle(k, g, '#fff1dc', '#ff6f91');
    for (const s of [-1, 1]) {
      const e = ear(k, g, s, [0.02, 1.5, 0.28]);
      k.cone(e, 0.19, 0.36, '#ff9d3c', 0, 0.12, 0, 18);
      k.cone(e, 0.1, 0.22, PINK, 0.09, 0.1, 0, 14);
      for (const y of [-0.03, 0.05]) k.limb(g, '#ffffff', [0.5, 1.06 + y, s * 0.2], [0.44, 1.08 + y * 2, s * 0.55], 0.012);
    }
    for (const z of [-0.14, 0, 0.14]) k.egg(g, '#e0761a', [0.22, 1.57 - Math.abs(z) * 0.3, z], [0.34, 0.07, 0.07], -0.5);
    k.hose(
      g,
      '#ff9d3c',
      [
        [-0.3, 0.3, 0],
        [-0.62, 0.42, 0],
        [-0.66, 0.8, 0],
        [-0.52, 1.02, 0],
      ],
      [0.09, 0.08, 0.07, 0.06],
    );
  },
  dog(k, g) {
    body(k, g, { skin: '#c98a4b', belly: '#fff1dc', hand: '#fff1dc', foot: '#fff1dc' });
    k.egg(g, '#fff1dc', [0.34, 1.3, 0.2], [0.26, 0.4, 0.34]);
    face(k, g);
    muzzle(k, g, '#fff1dc', INK, { w: 0.5, h: 0.32 });
    k.egg(g, '#ff6f91', [0.56, 0.93, 0], [0.1, 0.17, 0.12]);
    for (const s of [-1, 1]) {
      const e = ear(k, g, s, [0, 1.45, 0.4], 0.25);
      k.egg(e, '#7d4f28', [0, -0.2, s * 0.07], [0.24, 0.55, 0.16]);
    }
    k.hoop(g, 0.33, 0.06, '#ff4b5c', 0.03, 0.88, 0).rotation.x = Math.PI / 2;
    k.ball(g, 0.08, '#ffcf2e', 0.38, 0.83, 0);
    k.limb(g, '#c98a4b', [-0.3, 0.34, 0], [-0.6, 0.62, 0], 0.07);
  },
  cow(k, g) {
    body(k, g, { skin: '#ffffff', belly: '#fff1e6', hand: '#5c4a48', foot: '#5c4a48' });
    for (const [x, y, z, w, h, d] of [
      [-0.1, 0.72, 0.28, 0.44, 0.4, 0.3],
      [-0.18, 0.4, -0.3, 0.4, 0.4, 0.26],
      [0.2, 1.38, 0.24, 0.4, 0.42, 0.4],
    ])
      k.egg(g, '#3c3433', [x, y, z], [w, h, d]);
    face(k, g, { y: 1.32 });
    k.egg(g, '#ffb3c4', [0.42, 1.03, 0], [0.34, 0.34, 0.62]);
    for (const s of [-1, 1]) {
      k.egg(g, '#d9708a', [0.585, 1.06, s * 0.13], [0.05, 0.09, 0.07]);
      k.hose(
        g,
        '#ffe3a8',
        [
          [0, 1.54, s * 0.24],
          [0, 1.68, s * 0.34],
          [0.02, 1.8, s * 0.28],
        ],
        [0.07, 0.055, 0.025],
      );
      const e = ear(k, g, s, [0, 1.4, 0.42]);
      k.egg(e, '#3c3433', [0, 0, s * 0.13], [0.14, 0.2, 0.34]);
    }
    k.smile(g, 0.1, 0.575, 0.96);
  },
  pig(k, g) {
    body(k, g, { skin: '#ff9fc0', belly: '#ffc4d8' });
    face(k, g, { blush: false });
    k.drum(g, 0.17, 0.19, 0.18, '#ff7fa8', 0.52, 1.07, 0, 22).rotation.z = Math.PI / 2;
    for (const s of [-1, 1]) {
      k.egg(g, '#b8436b', [0.615, 1.07, s * 0.06], [0.03, 0.1, 0.055]);
      const e = ear(k, g, s, [0.06, 1.52, 0.28]);
      const t = k.cone(e, 0.17, 0.3, '#ff7fa8', 0.05, 0.06, 0, 16);
      t.rotation.z = -0.5;
    }
    k.smile(g, 0.08, 0.5, 0.9);
    const tail = k.hoop(g, 0.1, 0.03, '#ff7fa8', -0.42, 0.5, 0);
    tail.rotation.y = 0.6;
  },
  duck(k, g) {
    body(k, g, { skin: '#ffd43a', belly: '#ffe98a', foot: '#ff8a2a' });
    face(k, g, { y: 1.3 });
    k.egg(g, '#ff8a2a', [0.54, 1.1, 0], [0.42, 0.13, 0.42]);
    k.egg(g, '#e86f12', [0.48, 1.03, 0], [0.32, 0.09, 0.34]);
    for (const [a, y] of [
      [-0.25, 1.68],
      [0.05, 1.74],
      [0.3, 1.68],
    ]) {
      const f = k.egg(g, '#ffd43a', [-0.02 - a * 0.1, y, a * 0.3], [0.09, 0.26, 0.09]);
      f.rotation.x = a * 1.4;
    }
    k.egg(g, '#ffd43a', [-0.42, 0.52, 0], [0.42, 0.24, 0.3], -0.6);
  },
  frog(k, g) {
    body(k, g, { skin: '#5ecb4b', belly: '#d8f7a8', foot: '#43a934', head: [0.92, 0.66, 1.08] });
    for (const s of [-1, 1]) {
      k.ball(g, 0.2, '#5ecb4b', 0.1, 1.5, s * 0.27);
      k.egg(g, '#ffffff', [0.22, 1.54, s * 0.27], [0.16, 0.26, 0.26]);
      k.egg(g, INK, [0.29, 1.54, s * 0.27], [0.08, 0.16, 0.16]);
      k.ball(g, 0.03, '#ffffff', 0.33, 1.58, s * 0.3, true);
      k.egg(g, PINK, [0.42, 1.08, s * 0.33], [0.1, 0.1, 0.17]);
    }
    k.smile(g, 0.2, 0.46, 1.2);
  },
  blacksheep: (k, g) => CRITTERS.sheep(k, g, '#3a3548', '#b7a69a'),
  sheep(k, g, wool = '#fffaf0', skin = '#4a4252') {
    body(k, g, { skin: skin, belly: null, head: [0.74, 0.76, 0.72] });
    for (let i = 0; i < 16; i += 1) {
      const a = (i / 8) * Math.PI,
        y = i < 8 ? 0.38 : 0.72;
      k.ball(g, 0.23, wool, Math.cos(a) * 0.3 - 0.04, y, Math.sin(a) * 0.34);
    }
    k.ball(g, 0.36, wool, 0.02, 0.56, 0);
    for (const [x, y, z] of [
      [-0.12, 1.5, 0],
      [0.12, 1.55, 0.12],
      [0.12, 1.55, -0.12],
      [-0.05, 1.45, 0.26],
      [-0.05, 1.45, -0.26],
      [-0.24, 1.3, 0.14],
      [-0.24, 1.3, -0.14],
    ])
      k.ball(g, 0.2, wool, x, y, z);
    face(k, g, { x: 0.34, y: 1.24, z: 0.16, blush: false });
    k.egg(g, '#ffb3c4', [0.42, 1.08, 0], [0.06, 0.06, 0.1]);
    const grin = k.smile(g, 0.08, 0.405, 1.04, '#ffffff');
    grin.position.x = 0.4;
    for (const s of [-1, 1]) {
      const e = ear(k, g, s, [0, 1.3, 0.34]);
      k.egg(e, skin, [0, -0.03, s * 0.12], [0.13, 0.17, 0.32]);
    }
  },
  bear(k, g) {
    body(k, g, { skin: '#9a6238', belly: '#dcae7c' });
    face(k, g);
    muzzle(k, g, '#dcae7c', INK, { w: 0.42, h: 0.32 });
    for (const s of [-1, 1]) {
      const e = ear(k, g, s, [0, 1.52, 0.33]);
      k.ball(e, 0.17, '#9a6238', 0, 0.03, 0);
      k.egg(e, '#dcae7c', [0.1, 0.03, 0], [0.12, 0.2, 0.2]);
    }
  },
  fox(k, g) {
    body(k, g, { skin: '#f2672a', belly: '#ffffff', hand: '#4a3230', foot: '#4a3230' });
    for (const s of [-1, 1]) {
      k.egg(g, '#ffffff', [0.3, 1.06, s * 0.2], [0.34, 0.36, 0.38]);
      const e = ear(k, g, s, [0, 1.48, 0.3]);
      k.cone(e, 0.2, 0.46, '#f2672a', 0, 0.16, 0, 18);
      k.cone(e, 0.1, 0.24, '#4a3230', 0.05, 0.26, 0, 14);
    }
    face(k, g, { blush: false });
    const nose = k.cone(g, 0.19, 0.36, '#ffffff', 0.54, 1.06, 0, 18);
    nose.rotation.z = -Math.PI / 2;
    k.ball(g, 0.075, INK, 0.71, 1.07, 0);
    k.hose(
      g,
      '#f2672a',
      [
        [-0.3, 0.3, 0],
        [-0.62, 0.34, 0],
        [-0.86, 0.62, 0],
      ],
      [0.1, 0.2, 0.16],
    );
    k.ball(g, 0.165, '#ffffff', -0.9, 0.7, 0);
  },
  hen(k, g) {
    body(k, g, { skin: '#ffffff', belly: '#fff3d8', foot: '#ff9d2a' });
    face(k, g, { y: 1.28 });
    const beak = k.cone(g, 0.12, 0.26, '#ffab2e', 0.56, 1.13, 0, 16);
    beak.rotation.z = -Math.PI / 2;
    k.egg(g, '#ff4b4b', [0.48, 0.95, 0], [0.12, 0.2, 0.13]);
    for (const [x, r] of [
      [0.2, 0.11],
      [0.05, 0.14],
      [-0.12, 0.11],
    ])
      k.ball(g, r, '#ff4b4b', x, 1.63, 0);
    for (const z of [-0.2, 0, 0.2]) k.egg(g, '#ffffff', [-0.46, 0.68, z], [0.36, 0.2, 0.2], -0.9);
  },
  mouse(k, g) {
    body(k, g, { skin: '#a9b0c4', belly: '#eef1fa', hand: PINK, foot: PINK });
    face(k, g);
    k.egg(g, '#eef1fa', [0.44, 1.05, 0], [0.32, 0.26, 0.36]);
    k.ball(g, 0.07, '#ff6f91', 0.6, 1.1, 0);
    k.smile(g, 0.07, 0.575, 1.02);
    for (const s of [-1, 1]) {
      const e = ear(k, g, s, [-0.02, 1.52, 0.36]);
      k.egg(e, '#a9b0c4', [0, 0.1, 0], [0.13, 0.5, 0.5]);
      k.egg(e, PINK, [0.05, 0.1, 0], [0.08, 0.36, 0.36]);
    }
    k.hose(
      g,
      PINK,
      [
        [-0.3, 0.2, 0],
        [-0.7, 0.16, 0],
        [-0.86, 0.5, 0],
        [-0.7, 0.8, 0],
      ],
      [0.045, 0.04, 0.035, 0.02],
    );
  },
  chick(k, g) {
    body(k, g, { skin: '#ffd43a', belly: '#ffe98a', foot: '#ff8a2a' });
    face(k, g, { y: 1.28 });
    const beak = k.cone(g, 0.13, 0.26, '#ff8a2a', 0.57, 1.12, 0, 16);
    beak.rotation.z = -Math.PI / 2;
    for (const a of [-0.3, 0, 0.3]) k.egg(g, '#ffc21f', [-0.02, 1.68, a * 0.4], [0.09, 0.24, 0.09]).rotation.x = a;
  },
  panda(k, g) {
    body(k, g, { skin: '#ffffff', belly: '#f4f6ff', hand: '#2f3350', foot: '#2f3350' });
    for (const s of [-1, 1]) {
      k.egg(g, '#2f3350', [0.37, 1.27, s * 0.2], [0.2, 0.34, 0.26]);
      const e = ear(k, g, s, [0, 1.52, 0.33]);
      k.ball(e, 0.17, '#2f3350', 0, 0.03, 0);
    }
    k.hoop(g, 0.31, 0.1, '#2f3350', 0, 0.76, 0).rotation.x = Math.PI / 2;
    face(k, g, { x: 0.45, r: 0.085 });
    muzzle(k, g, '#ffffff', INK, { w: 0.4, h: 0.28 });
  },
  bunny(k, g) {
    body(k, g, { skin: '#f4e3d4', belly: '#ffffff' });
    face(k, g);
    muzzle(k, g, '#ffffff', '#ff6f91', { h: 0.24 });
    k.box(g, 0.05, 0.11, 0.13, '#ffffff', 0.55, 0.92, 0, 0.02);
    for (const s of [-1, 1]) {
      const e = ear(k, g, s, [0, 1.52, 0.2], 0.16);
      k.egg(e, '#f4e3d4', [0, 0.32, s * 0.04], [0.16, 0.76, 0.24]);
      k.egg(e, PINK, [0.05, 0.32, s * 0.04], [0.1, 0.56, 0.13]);
    }
    k.ball(g, 0.17, '#ffffff', -0.42, 0.36, 0);
  },
});
export function buildCritter(k, id) {
  const g = new Group();
  CRITTERS[id](k, g);
  return g;
}
