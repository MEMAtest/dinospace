// The new stars of his films. They stand on y = 0 and look towards +x.
import { ConeGeometry, Group, TorusGeometry } from 'three';
import { INK, TAU } from '../worldquest/questKit.js';
import { buildAny } from '../critters/things.js';
import { artOf } from '../magicwords/magicPlan.js';

const CREAM = '#fff0c9';
const arms = (k, g, { x = 0.1, y, z, colour, paw = colour, r = 0.1 }) => {
  for (const s of [-1, 1]) {
    const arm = k.part(g, [x, y, s * z], ['x', 0.4, 6, s]);
    arm.userData.arm = s;
    k.limb(arm, colour, [0, 0, 0], [0.16, -0.24, s * 0.18], r);
    k.ball(arm, r * 1.3, paw, 0.2, -0.3, s * 0.21);
  }
};
const teeth = (k, g, spots, x, y, down = true) => {
  for (const z of spots) {
    const one = k.cone(g, 0.045, 0.11, '#ffffff', x, y, z, 8);
    if (down) one.rotation.z = Math.PI;
  }
};

const STARS = {
  dragon(k, g) {
    const SKIN = '#35b85a',
      DARK = '#1f8a45';
    k.egg(g, SKIN, [0, 0.72, 0], [1, 1.24, 1]);
    for (let i = 0; i < 4; i += 1)
      k.egg(g, CREAM, [0.38 - Math.abs(i - 1.5) * 0.05, 0.4 + i * 0.21, 0], [0.34, 0.2, 0.62 - Math.abs(i - 1.2) * 0.09]);
    k.egg(g, SKIN, [0.14, 1.62, 0], [0.92, 0.82, 0.92]);
    k.egg(g, '#5fd07e', [0.56, 1.46, 0], [0.6, 0.42, 0.62]);
    for (const s of [-1, 1]) {
      k.egg(g, DARK, [0.8, 1.55, s * 0.13], [0.09, 0.09, 0.09]);
      k.hose(
        g,
        CREAM,
        [
          [0, 1.93, s * 0.22],
          [-0.1, 2.14, s * 0.3],
          [-0.06, 2.34, s * 0.32],
        ],
        [0.09, 0.06, 0.02],
        8,
        8,
      );
      k.egg(g, SKIN, [0.2, 0.13, s * 0.33], [0.6, 0.27, 0.36]);
      for (const z of [-0.09, 0, 0.09]) k.ball(g, 0.05, CREAM, 0.47, 0.08, s * 0.33 + z);
      // Wings: three long feathers of skin on one bone.
      const wing = k.part(g, [-0.26, 1.08, s * 0.32], ['x', 0.42, 7, s > 0 ? 0 : Math.PI]);
      wing.userData.flap = true;
      wing.userData.wing = s;
      k.limb(wing, SKIN, [-0.06, 0, 0], [-0.3, 0.6, s * 0.72], 0.05);
      [
        [0.46, 0.92, 0.5],
        [0.2, 0.86, 0.86],
        [-0.06, 0.66, 1.12],
      ].forEach(([y, long, a]) => {
        const f = k.egg(wing, '#ffb347', [-0.22, y, s * 0.5], [0.07, 0.4, long]);
        f.rotation.set(s * (0.9 - a), 0, 0);
      });
    }
    k.eyes(g, 0.5, 1.8, 0.2, 0.12);
    k.smile(g, 0.13, 0.83, 1.4);
    teeth(k, g, [-0.13, 0.13], 0.79, 1.32);
    for (const [x, y, s] of [
      [-0.2, 2.04, 0.13],
      [-0.36, 1.82, 0.15],
      [-0.42, 1.52, 0.15],
      [-0.52, 1.16, 0.17],
      [-0.56, 0.82, 0.17],
      [-0.62, 0.5, 0.15],
    ]) {
      const spike = k.cone(g, s, s * 1.9, '#ff8a2a', x, y, 0, 10);
      spike.rotation.z = 0.95;
      spike.scale.z = 0.5;
    }
    k.hose(
      g,
      SKIN,
      [
        [-0.3, 0.42, 0],
        [-0.86, 0.22, 0],
        [-1.26, 0.3, 0.1],
        [-1.5, 0.62, 0.16],
      ],
      [0.33, 0.21, 0.13, 0.05],
      12,
      18,
    );
    const tip = k.cone(g, 0.16, 0.32, '#ff8a2a', -1.55, 0.76, 0.17, 4);
    tip.rotation.z = 0.35;
    tip.scale.z = 0.45;
    arms(k, g, { x: 0.22, y: 1.06, z: 0.42, colour: SKIN, paw: '#5fd07e' });
  },
  // Big and hairy, but not very scary.
  monster(k, g) {
    const FUR = '#8d5cf6';
    k.egg(g, FUR, [0, 1.12, 0], [1.5, 2, 1.62]);
    for (let i = 0; i < 54; i += 1) {
      const up = 0.1 + (i / 54) * 0.84,
        a = i * 2.4,
        r = Math.sin(up * Math.PI) ** 0.7,
        x = Math.cos(a) * r * 0.74,
        z = Math.sin(a) * r * 0.8;
      if (x > 0.42 && Math.abs(z) < 0.52) continue;
      const tuft = k.cone(g, 0.15, 0.4, i % 3 ? FUR : '#a67dff', x, 0.16 + up * 1.98, z, 7);
      tuft.rotation.set(Math.sin(a) * 1.5, 0, -Math.cos(a) * 1.5);
    }
    k.ball(g, 0.33, '#ffffff', 0.66, 1.56, 0);
    k.ball(g, 0.19, '#22c55e', 0.88, 1.55, 0);
    k.ball(g, 0.11, INK, 0.99, 1.55, 0);
    k.ball(g, 0.045, '#ffffff', 1.06, 1.62, 0.06, true);
    k.egg(g, '#3b1d6e', [0.7, 0.92, 0], [0.24, 0.36, 0.86]);
    k.egg(g, '#ff6f91', [0.77, 0.84, 0], [0.18, 0.16, 0.5]);
    teeth(k, g, [-0.28, -0.1, 0.1, 0.28], 0.83, 1.02);
    for (const s of [-1, 1]) {
      k.hose(
        g,
        '#ffd15c',
        [
          [0, 1.98, s * 0.4],
          [0.02, 2.24, s * 0.62],
          [0.06, 2.48, s * 0.56],
        ],
        [0.13, 0.09, 0.02],
        9,
        9,
      );
      k.egg(g, '#6d3fd4', [0.22, 0.12, s * 0.42], [0.78, 0.26, 0.5]);
    }
    arms(k, g, { x: 0.2, y: 1.24, z: 0.72, colour: FUR, paw: '#6d3fd4', r: 0.15 });
  },
  ghost(k, g) {
    k.turned(
      g,
      'ghost',
      '#f7f9ff',
      [
        [0.66, 0.1],
        [0.62, 0.42],
        [0.6, 0.9],
        [0.54, 1.35],
        [0.32, 1.72],
        [0.02, 1.84],
      ],
      30,
    );
    for (let i = 0; i < 9; i += 1) k.ball(g, 0.2, '#f7f9ff', Math.cos((i / 9) * TAU) * 0.5, 0.12, Math.sin((i / 9) * TAU) * 0.5);
    for (const s of [-1, 1]) {
      k.egg(g, INK, [0.5, 1.28, s * 0.18], [0.12, 0.28, 0.18]);
      k.ball(g, 0.035, '#ffffff', 0.575, 1.36, s * 0.16, true);
      k.egg(g, '#ffb3c8', [0.52, 1.06, s * 0.32], [0.1, 0.1, 0.16]);
    }
    k.egg(g, INK, [0.57, 0.98, 0], [0.1, 0.24, 0.18]);
    arms(k, g, { x: 0.16, y: 1, z: 0.52, colour: '#f7f9ff', r: 0.12 });
  },
  giant(k, g) {
    for (const s of [-1, 1]) {
      k.pill(g, 0.17, 0.42, '#3b6fb5', 0, 0.42, s * 0.23);
      k.egg(g, '#6b4226', [0.1, 0.13, s * 0.23], [0.62, 0.28, 0.34]);
    }
    k.egg(g, '#3fa34d', [0, 1.12, 0], [0.98, 1.16, 1.12]);
    k.hoop(g, 0.5, 0.055, '#6b4226', 0, 0.86, 0).rotation.x = Math.PI / 2;
    k.box(g, 0.08, 0.2, 0.24, '#ffd15c', 0.5, 0.86, 0, 0.03);
    k.egg(g, '#f2b58c', [0.05, 1.92, 0], [0.74, 0.76, 0.76]);
    k.egg(g, '#d9682b', [0.18, 1.68, 0], [0.62, 0.6, 0.74]);
    k.egg(g, '#f2b58c', [0.4, 1.86, 0], [0.24, 0.22, 0.22]);
    k.eyes(g, 0.36, 2.06, 0.15, 0.075);
    k.egg(g, '#b3392d', [0.47, 1.68, 0], [0.08, 0.09, 0.24]);
    k.cone(g, 0.42, 0.62, '#c0392b', -0.04, 2.48, 0, 20).rotation.z = 0.2;
    k.ball(g, 0.1, '#ffffff', 0.05, 2.8, 0);
    arms(k, g, { x: 0.05, y: 1.46, z: 0.52, colour: '#3fa34d', paw: '#f2b58c', r: 0.13 });
  },
  snowball(k, g) {
    const roll = k.part(g, [0, 1, 0], ['y', 0, 0, 0]);
    roll.userData.roll = 1;
    k.ball(roll, 1, '#f4faff', 0, 0, 0);
    for (let i = 0; i < 16; i += 1) {
      const a = i * 2.4,
        up = 1 - (i / 15) * 2,
        r = Math.sqrt(1 - up * up);
      k.ball(roll, 0.26, i % 2 ? '#ffffff' : '#dcecfb', Math.cos(a) * r * 0.86, up * 0.86, Math.sin(a) * r * 0.86);
    }
    k.limb(roll, '#7a4b28', [0.5, 0.7, 0.3], [0.86, 1.25, 0.5], 0.05);
    k.limb(roll, '#7a4b28', [-0.5, -0.7, 0.5], [-0.8, -1.05, 0.8], 0.05);
    k.egg(roll, '#ff8a2a', [0.3, -0.4, 0.86], [0.2, 0.2, 0.6]);
  },
  // A cloud in a very bad mood.
  storm(k, g) {
    for (const [x, y, z, r, c] of [
      [0, 0.6, 0, 0.72, '#59648c'],
      [0, 0.42, 0.72, 0.52, '#4b5579'],
      [0, 0.42, -0.72, 0.52, '#4b5579'],
      [0, 0.3, 1.16, 0.34, '#59648c'],
      [0, 0.3, -1.16, 0.34, '#59648c'],
      [-0.1, 0.9, 0.36, 0.48, '#6a769f'],
      [-0.1, 0.86, -0.4, 0.5, '#6a769f'],
    ])
      k.ball(g, r, c, x, y + 0.2, z);
    k.eyes(g, 0.62, 0.86, 0.24, 0.13);
    for (const s of [-1, 1]) k.limb(g, INK, [0.78, 1.06, s * 0.13], [0.72, 1.2, s * 0.4], 0.04);
    const frown = k.put(
      g,
      k.shape('frown', () => new TorusGeometry(0.16, 0.035, 6, 16, Math.PI)),
      INK,
      0.72,
      0.42,
      0,
    );
    frown.rotation.y = Math.PI / 2;
    for (const z of [-0.62, 0.62]) {
      const bolt = k.put(
        g,
        k.shape('bolt', () => new ConeGeometry(0.16, 0.9, 4)),
        k.paint('#ffe04a', true),
        0.1,
        -0.4,
        z,
      );
      bolt.rotation.z = Math.PI;
      bolt.scale.z = 0.5;
    }
  },
};
const BIG = Object.freeze({ giant: 1.65, bee: 1.9, storm: 1.25 });
export function buildStar(k, id) {
  if (!STARS[id]) return buildAny(k, artOf(id));
  const g = new Group();
  STARS[id](k, g);
  return g;
}
export const sizeOf = (id) => BIG[id] ?? 1;
