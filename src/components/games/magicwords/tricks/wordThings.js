import { Group } from 'three';
import { buildAny } from '../../critters/things.js';
import { INK } from '../../worldquest/questKit.js';
import { SIDE } from '../facing.js';
import { artOf } from '../magicPlan.js';

// Short words are the best ones to play with, so a few more of them can be seen here. They look towards +x.
const face = (k, g, x, y, z = 0.17, r = 0.08) => {
  k.eyes(g, x, y, z, r);
  k.smile(g, r * 1.4, x + r * 0.6, y - r * 2);
};
const cupOf = (k, g, colour, r, high) => {
  k.drum(g, r, r * 0.92, high, colour, 0, high / 2, 0, 30);
  k.drum(g, r * 0.86, r * 0.86, 0.03, '#6b3f22', 0, high + 0.005, 0, 30);
};
const handle = (k, g, colour, r, y, z) => {
  k.hoop(g, r, r * 0.26, colour, 0, y, z).rotation.set(0, Math.PI / 2, 0);
};
const MODEL = {
  bat(k, g) {
    k.egg(g, '#6b5b95', [0, 0.95, 0], [0.8, 0.95, 0.85]);
    k.egg(g, '#b9a7e0', [0.24, 0.8, 0], [0.45, 0.6, 0.5]);
    for (const s of [-1, 1]) {
      k.cone(g, 0.17, 0.42, '#6b5b95', 0, 1.5, s * 0.26, 14);
      const w = k.part(g, [0, 1.05, s * 0.36], ['x', 0.35, 7, s > 0 ? 0 : Math.PI]);
      w.userData.flap = true;
      k.egg(w, '#4c3f73', [0, 0.08, s * 0.5], [0.1, 0.62, 1.05]).rotation.x = -s * 0.3;
      k.egg(w, '#4c3f73', [0, -0.12, s * 0.28], [0.1, 0.5, 0.5]);
      k.cone(g, 0.04, 0.1, '#ffffff', 0.4, 0.83, s * 0.07, 8).rotation.z = Math.PI;
    }
    face(k, g, 0.34, 1.1, 0.16, 0.09);
  },
  can(k, g) {
    k.drum(g, 0.5, 0.5, 1.24, '#ef4b4b', 0, 0.66, 0, 32);
    k.drum(g, 0.505, 0.505, 0.5, '#fff6df', 0, 0.66, 0, 32);
    for (const y of [0.05, 1.29]) k.drum(g, 0.53, 0.53, 0.09, '#c4cedb', 0, y, 0, 32);
    k.ball(g, 0.15, '#ff5a3c', 0.46, 0.66, 0).scale.x = 0.4;
    k.box(g, 0.08, 0.1, 0.1, '#3c9d4b', 0.5, 0.83, 0, 0.02);
    k.hoop(g, 0.12, 0.03, '#8e9aab', 0.1, 1.36, 0).rotation.set(Math.PI / 2, 0, 0);
  },
  pan(k, g) {
    k.drum(g, 0.78, 0.66, 0.26, '#3d4457', 0, 0.2, 0, 34);
    k.drum(g, 0.7, 0.7, 0.03, '#626b82', 0, 0.33, 0, 34);
    k.limb(g, '#8a5a34', [0, 0.26, 0.76], [0, 0.42, 1.7], 0.09);
  },
  pen(k, g) {
    const p = new Group();
    k.drum(p, 0.16, 0.16, 1.2, '#2f7dff', 0, 0.98, 0, 22);
    k.drum(p, 0.17, 0.17, 0.34, '#1b4fb5', 0, 1.62, 0, 22);
    k.box(p, 0.06, 0.52, 0.09, '#ffcf2e', 0.18, 1.5, 0, 0.02);
    k.cone(p, 0.15, 0.32, '#ffcf2e', 0, 0.24, 0, 22).rotation.z = Math.PI;
    k.ball(p, 0.045, INK, 0, 0.08, 0);
    p.rotation.x = 0.28;
    p.position.z = -0.25;
    g.add(p);
  },
  bag(k, g) {
    // A shopping bag with two handles, open at the top.
    k.box(g, 0.5, 1.1, 1.1, '#ff9f3d', 0, 0.55, 0, 0.05);
    k.box(g, 0.4, 0.03, 1, '#8a4a12', 0, 1.1, 0, 0.01);
    k.box(g, 0.02, 1.1, 0.03, '#d9771a', 0, 0.55, 0.555, 0.005);
    for (const s of [-1, 1]) k.hoop(g, 0.3, 0.045, '#8a4a12', s * 0.2, 1.12, 0).rotation.set(0, Math.PI / 2, 0);
    k.ball(g, 0.26, '#fff3c4', 0.25, 0.56, 0).scale.x = 0.12;
  },
  bug(k, g) {
    k.egg(g, '#ef3b46', [-0.08, 0.5, 0], [1.25, 0.86, 1.1]);
    k.ball(g, 0.34, INK, 0.56, 0.46, 0);
    k.box(g, 1.1, 0.04, 0.04, INK, -0.1, 0.92, 0, 0.01).rotation.z = -0.04;
    for (const [x, y, z] of [
      [0.1, 0.8, 0.3],
      [0.1, 0.8, -0.3],
      [-0.36, 0.76, 0.28],
      [-0.36, 0.76, -0.28],
    ])
      k.ball(g, 0.12, INK, x, y, z).scale.y = 0.5;
    for (const s of [-1, 1]) {
      k.limb(g, INK, [0.6, 0.72, s * 0.12], [0.78, 1.02, s * 0.24], 0.03);
      k.ball(g, 0.07, '#ffcf2e', 0.78, 1.02, s * 0.24);
      for (const x of [-0.4, 0, 0.34]) k.limb(g, INK, [x, 0.25, s * 0.4], [x, 0.04, s * 0.66], 0.045);
    }
    k.eyes(g, 0.8, 0.54, 0.14, 0.08);
  },
  rug(k, g) {
    // It lies on the floor, and one end is still rolled up.
    k.box(g, 1.5, 0.08, 1.9, '#7c4dff', 0, 0.05, 0.1, 0.03);
    k.box(g, 1.2, 0.03, 1.7, '#ffcf2e', 0, 0.095, 0.1, 0.02);
    for (let i = 0; i < 4; i += 1) k.box(g, 1.2, 0.03, 0.2, i % 2 ? '#38c6d9' : '#ff5fae', 0, 0.112, 0.75 - i * 0.4, 0.02);
    const roll = k.drum(g, 0.27, 0.27, 1.5, '#7c4dff', 0, 0.29, -0.98, 26);
    roll.rotation.z = Math.PI / 2;
    for (const [r, colour, out] of [
      [0.22, '#ffcf2e', 0.752],
      [0.15, '#7c4dff', 0.756],
      [0.08, '#ffcf2e', 0.76],
    ])
      k.drum(g, r, r, 0.012, colour, out, 0.29, -0.98, 22).rotation.z = Math.PI / 2;
    for (let i = 0; i < 8; i += 1) k.box(g, 0.08, 0.04, 0.22, '#fff1d6', -0.62 + i * 0.177, 0.04, 1.14, 0.015);
    g.rotation.z = -0.6; // the front is lower, so that he sees all of it
    g.position.y = 0.36;
  },
  mug(k, g) {
    cupOf(k, g, '#22b8a6', 0.5, 1);
    handle(k, g, '#22b8a6', 0.28, 0.5, 0.56);
    face(k, g, 0.47, 0.62, 0.16, 0.08);
  },
  jug(k, g) {
    k.turned(g, 'jug', '#4fa8ff', [
      [0, 0.02],
      [0.42, 0.04],
      [0.58, 0.42],
      [0.5, 0.86],
      [0.3, 1.18],
      [0.4, 1.46],
      [0.34, 1.44],
      [0, 1.36],
    ]);
    k.egg(g, '#4fa8ff', [0, 1.42, -0.36], [0.26, 0.12, 0.34]).rotation.x = 0.35;
    handle(k, g, '#2b7fd6', 0.34, 0.86, 0.56);
    k.drum(g, 0.565, 0.57, 0.09, '#ffffff', 0, 0.5, 0, 30);
  },
  log(k, g) {
    const l = k.drum(g, 0.42, 0.42, 1.8, '#8a5a34', 0, 0.42, 0, 24);
    l.rotation.x = Math.PI / 2;
    for (const s of [-1, 1])
      for (const [r, colour, out] of [
        [0.38, '#f0cf9a', 0.905],
        [0.26, '#d9ac6c', 0.912],
        [0.17, '#f0cf9a', 0.919],
        [0.07, '#d9ac6c', 0.926],
      ])
        k.drum(g, r, r, 0.012, colour, 0, 0.42, s * out, 22).rotation.x = Math.PI / 2;
    k.limb(g, '#8a5a34', [0.1, 0.7, -0.3], [0.16, 1.06, -0.46], 0.09);
    k.egg(g, '#46c04d', [0.18, 1.16, -0.5], [0.16, 0.34, 0.26]);
    g.rotation.y = 0.5;
  },
  wig(k, g) {
    // Long hair with a fringe on a white shop head, and nobody under it.
    k.drum(g, 0.36, 0.44, 0.12, '#8a5a34', 0, 0.06, 0, 24);
    k.drum(g, 0.13, 0.17, 0.4, '#f4f1ec', 0, 0.3, 0, 18);
    k.egg(g, '#f4f1ec', [0, 0.86, 0], [0.78, 0.92, 0.74]);
    k.egg(g, '#e2ddd4', [0.4, 0.8, 0], [0.12, 0.18, 0.12]);
    k.egg(g, '#ff7a2f', [-0.1, 1.08, 0], [0.98, 0.86, 1.02]);
    for (const s of [-1, 1]) {
      k.limb(g, '#ff7a2f', [0, 1.05, s * 0.42], [0.04, 0.42, s * 0.52], 0.19);
      k.ball(g, 0.23, '#ff9142', 0.05, 0.36, s * 0.56);
    }
    for (let i = 0; i < 5; i += 1) k.egg(g, i % 2 ? '#ff7a2f' : '#ff9142', [0.33, 1.14, (i - 2) * 0.15], [0.2, 0.34, 0.2]);
    k.limb(g, '#ff7a2f', [-0.3, 0.9, 0], [-0.3, 0.4, 0], 0.3);
  },
  net(k, g) {
    // A fishing net: a long handle, a ring, and a deep bag that hangs down.
    k.limb(g, '#b98147', [0, 1.13, 0.4], [0, 1.5, 1.4], 0.07);
    k.hoop(g, 0.52, 0.065, '#2f8cff', 0, 1.3, -0.1).rotation.set(Math.PI / 2 + 0.33, 0, 0);
    const down = [
      [0.5, 1.3],
      [0.47, 1],
      [0.38, 0.66],
      [0.24, 0.34],
      [0.05, 0.12],
    ];
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2,
        at = ([r, y]) => [Math.cos(a) * r, y - (y > 1.2 ? Math.sin(a) * 0.17 : 0), Math.sin(a) * r - 0.1];
      for (let j = 1; j < down.length; j += 1) k.limb(g, '#ffffff', at(down[j - 1]), at(down[j]), 0.022);
    }
    for (const [r, y] of down.slice(1, 4)) k.hoop(g, r, 0.02, '#ffffff', 0, y, -0.1).rotation.set(Math.PI / 2, 0, 0);
  },
  box(k, g) {
    // An open box, and nothing in it.
    for (const s of [-1, 1]) {
      k.box(g, 0.08, 0.86, 1.2, '#d99a5b', s * 0.56, 0.45, 0, 0.02);
      k.box(g, 1.2, 0.86, 0.08, '#d99a5b', 0, 0.45, s * 0.56, 0.02);
      k.box(g, 1.1, 0.05, 0.46, '#edb77c', 0, 0.78, s * 0.78, 0.02).rotation.x = s * 0.5;
    }
    k.box(g, 0.05, 0.42, 1.1, '#edb77c', 0.7, 0.74, 0, 0.02).rotation.z = 0.5;
    k.box(g, 1.1, 0.06, 1.1, '#8a5a34', 0, 0.06, 0, 0.02);
    k.box(g, 0.02, 0.86, 0.2, '#f6d9a8', 0.605, 0.45, 0, 0.005);
  },
  coat(k, g) {
    k.box(g, 0.5, 1.15, 0.95, '#ffc21f', 0, 0.72, 0, 0.16);
    k.box(g, 0.56, 0.34, 1.12, '#ffc21f', 0, 0.28, 0, 0.1);
    k.box(g, 0.02, 1.2, 0.05, '#c98a00', 0.27, 0.7, 0, 0.005);
    for (const y of [0.42, 0.7, 0.98]) k.ball(g, 0.055, INK, 0.28, y, 0.12);
    for (const s of [-1, 1]) {
      k.limb(g, '#ffc21f', [0, 1.14, s * 0.42], [0.06, 0.5, s * 0.78], 0.16);
      k.ball(g, 0.12, '#ffffff', 0.07, 0.42, s * 0.81);
      k.box(g, 0.05, 0.2, 0.26, '#e0a012', 0.28, 0.44, s * 0.3, 0.02);
    }
    k.hoop(g, 0.2, 0.09, '#e0a012', 0, 1.3, 0).rotation.set(Math.PI / 2, 0, 0);
  },
  pear(k, g) {
    k.turned(g, 'pear', '#a8d94a', [
      [0, 0.02],
      [0.4, 0.08],
      [0.6, 0.45],
      [0.44, 0.88],
      [0.27, 1.2],
      [0.16, 1.42],
      [0, 1.47],
    ]);
    k.limb(g, '#8a5a34', [0, 1.42, 0], [0.04, 1.7, 0.05], 0.045);
    k.egg(g, '#3faf55', [0.02, 1.62, -0.2], [0.1, 0.16, 0.36]).rotation.x = 0.4;
    face(k, g, 0.5, 0.62, 0.17, 0.08);
  },
};
export const WORD_MODELS = Object.freeze(Object.keys(MODEL));
export function buildWord(k, id) {
  if (!MODEL[id]) return buildAny(k, artOf(id));
  const g = new Group(),
    one = new Group();
  MODEL[id](k, one);
  g.add(one);
  g.userData.wheels = one.userData.wheels;
  return g;
}
// Cars and lions look best a little from the side.
export const turnOf = (id) => (SIDE.includes(id) ? -0.75 : -Math.PI / 2 + (id === 'pan' ? 0.5 : 0));
