import { Group } from 'three';
import { INK } from '../worldquest/questKit.js';

// The animals who come for a ride. Each sits on y = 0 and looks towards +x.
const body = (k, g, fur, tummy) => {
  k.egg(g, fur, [0, 0.24, 0], [0.54, 0.66, 0.62]);
  if (tummy) k.egg(g, tummy, [0.14, 0.24, 0], [0.34, 0.48, 0.44]);
};
const arms = (k, g, fur) => {
  for (const s of [-1, 1]) k.limb(g, fur, [0.1, 0.34, s * 0.26], [0.32, 0.22, s * 0.2], 0.075);
};
const muzzle = (k, g, colour, nose, y = 0.68, wide = 0.3) => {
  k.egg(g, colour, [0.3, y, 0], [0.26, 0.22, wide]);
  k.egg(g, nose, [0.42, y + 0.06, 0], [0.08, 0.08, 0.12]);
};

const MAKE = {
  Hund(k, g) {
    body(k, g, '#d98a3d', '#fff1dc');
    arms(k, g, '#d98a3d');
    k.egg(g, '#d98a3d', [0, 0.82, 0], [0.62, 0.6, 0.66]);
    muzzle(k, g, '#fff1dc', INK);
    k.egg(g, '#ff7a8a', [0.38, 0.57, 0], [0.1, 0.12, 0.1]);
    for (const s of [-1, 1]) k.egg(g, '#8a4d1c', [-0.02, 0.8, s * 0.37], [0.26, 0.5, 0.12]);
    k.eyes(g, 0.24, 0.9, 0.14, 0.075);
    k.hoop(g, 0.22, 0.04, '#ef3b45', 0, 0.53, 0).rotation.x = Math.PI / 2;
  },
  Katze(k, g) {
    body(k, g, '#8f98b8', '#f4f6ff');
    arms(k, g, '#8f98b8');
    k.egg(g, '#8f98b8', [0, 0.82, 0], [0.58, 0.56, 0.7]);
    muzzle(k, g, '#f4f6ff', '#ff8fa8', 0.7, 0.26);
    for (const s of [-1, 1]) {
      k.cone(g, 0.14, 0.28, '#8f98b8', 0, 1.14, s * 0.22, 4);
      k.cone(g, 0.08, 0.18, '#ffb7c8', 0.04, 1.12, s * 0.22, 4);
      for (const y of [-0.04, 0.02]) k.limb(g, INK, [0.34, 0.7 + y, s * 0.12], [0.34, 0.72 + y * 2, s * 0.42], 0.01);
    }
    for (const z of [-0.12, 0, 0.12]) k.egg(g, '#666f92', [0.12, 1.06, z], [0.24, 0.08, 0.05]);
    k.eyes(g, 0.24, 0.88, 0.16, 0.08);
  },
  Fisch(k, g) {
    // He brings his own water.
    k.drum(g, 0.3, 0.36, 0.14, '#ffcf2e', 0, 0.07, 0, 24);
    const water = k.ball(g, 0.46, '#a6e4ff', 0, 0.56, 0, true);
    water.userData.blink = true;
    water.material = k.shape('fishbowl', () => {
      const glass = k.paint('#a6e4ff', true).clone();
      glass.transparent = true;
      glass.opacity = 0.34;
      glass.depthWrite = false;
      return glass;
    });
    k.hoop(g, 0.27, 0.035, '#ffffff', 0, 0.94, 0).rotation.x = Math.PI / 2;
    k.egg(g, '#ff8a1f', [0, 0.56, 0], [0.56, 0.42, 0.26]);
    for (const x of [-0.05, 0.13]) k.egg(g, '#ffffff', [x, 0.56, 0], [0.07, 0.42, 0.28]);
    k.egg(g, '#ff8a1f', [-0.32, 0.56, 0], [0.16, 0.36, 0.08]);
    k.egg(g, '#ff8a1f', [0.02, 0.8, 0], [0.3, 0.16, 0.06]);
    k.eyes(g, 0.2, 0.62, 0.09, 0.055);
  },
  Löwe(k, g) {
    body(k, g, '#f2b134', '#ffe7ad');
    arms(k, g, '#f2b134');
    for (let i = 0; i < 11; i += 1) {
      const a = (i / 11) * Math.PI * 2;
      k.egg(g, i % 2 ? '#b5561b' : '#cf6a24', [-0.07, 0.84 + Math.cos(a) * 0.36, Math.sin(a) * 0.4], [0.3, 0.3, 0.3]);
    }
    k.egg(g, '#f2b134', [0.06, 0.84, 0], [0.56, 0.6, 0.64]);
    muzzle(k, g, '#ffe7ad', '#7a3b16', 0.7);
    for (const s of [-1, 1]) k.ball(g, 0.1, '#f2b134', 0.02, 1.15, s * 0.26);
    k.eyes(g, 0.28, 0.93, 0.14, 0.075);
  },
  Vogel(k, g) {
    k.egg(g, '#2f9bff', [0, 0.36, 0], [0.58, 0.76, 0.64]);
    k.egg(g, '#fff3c9', [0.14, 0.3, 0], [0.38, 0.54, 0.46]);
    k.egg(g, '#2f9bff', [0.04, 0.84, 0], [0.54, 0.52, 0.56]);
    for (const s of [-1, 1]) k.egg(g, '#1a6fd1', [-0.04, 0.4, s * 0.34], [0.36, 0.52, 0.12], 0.3);
    const beak = k.cone(g, 0.12, 0.3, '#ffb02e', 0.4, 0.8, 0, 12);
    beak.rotation.z = -Math.PI / 2;
    for (const x of [-0.08, 0.02, 0.1]) k.egg(g, '#ffd21f', [x, 1.14, 0], [0.08, 0.24, 0.08], -0.4 + x * 3);
    k.egg(g, '#1a6fd1', [-0.4, 0.2, 0], [0.4, 0.12, 0.26], -0.5);
    k.eyes(g, 0.22, 0.92, 0.15, 0.08);
  },
  Hase(k, g) {
    body(k, g, '#f3ece4', '#ffffff');
    arms(k, g, '#f3ece4');
    k.egg(g, '#f3ece4', [0, 0.8, 0], [0.56, 0.56, 0.6]);
    muzzle(k, g, '#ffffff', '#ff8fa8', 0.68, 0.24);
    k.box(g, 0.03, 0.1, 0.11, '#ffffff', 0.4, 0.58, 0, 0.01);
    for (const s of [-1, 1]) {
      k.egg(g, '#f3ece4', [-0.04, 1.3, s * 0.15], [0.15, 0.66, 0.2]);
      k.egg(g, '#ffb7c8', [0.03, 1.3, s * 0.15], [0.06, 0.5, 0.11]);
    }
    k.eyes(g, 0.23, 0.87, 0.14, 0.075);
  },
  Kuh(k, g) {
    body(k, g, '#ffffff', '#ffd6dd');
    arms(k, g, '#ffffff');
    k.egg(g, '#ffffff', [0, 0.84, 0], [0.56, 0.58, 0.58]);
    k.egg(g, '#3a3f55', [0.05, 0.96, 0.2], [0.44, 0.34, 0.26]);
    k.egg(g, '#3a3f55', [-0.16, 0.3, -0.2], [0.34, 0.36, 0.3]);
    k.egg(g, '#ffb3c2', [0.28, 0.68, 0], [0.3, 0.26, 0.42]);
    for (const s of [-1, 1]) {
      k.ball(g, 0.03, '#b5556b', 0.43, 0.7, s * 0.1);
      k.egg(g, '#ffffff', [-0.02, 0.92, s * 0.38], [0.12, 0.16, 0.28]);
      k.cone(g, 0.06, 0.2, '#e8d8a8', -0.02, 1.2, s * 0.17, 10);
    }
    k.eyes(g, 0.25, 0.95, 0.14, 0.07);
  },
  Pferd(k, g) {
    body(k, g, '#a9642f', '#d99a5e');
    arms(k, g, '#a9642f');
    k.egg(g, '#a9642f', [-0.02, 0.88, 0], [0.5, 0.62, 0.46]);
    k.egg(g, '#c98850', [0.28, 0.7, 0], [0.5, 0.3, 0.34], -0.25);
    k.egg(g, '#ffffff', [0.24, 0.93, 0], [0.12, 0.34, 0.1], -0.5);
    for (const s of [-1, 1]) {
      k.cone(g, 0.08, 0.24, '#a9642f', -0.06, 1.26, s * 0.14, 8);
      k.ball(g, 0.03, INK, 0.5, 0.68, s * 0.08);
    }
    for (let i = 0; i < 5; i += 1) k.egg(g, '#4f2c14', [-0.16 - i * 0.05, 1.2 - i * 0.16, 0], [0.24, 0.24, 0.16]);
    k.eyes(g, 0.2, 0.94, 0.17, 0.07);
  },
};
export function buildFriend(k, word) {
  const g = new Group();
  MAKE[word](k, g);
  return g;
}
