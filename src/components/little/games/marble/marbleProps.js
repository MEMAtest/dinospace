import { Group } from 'three';
import { starShape } from '../train/trainModels.js';
import { shelf } from '../../../shared/sculpted.js';
import { SHAPES } from '../rescue/streetShapes.data.js';
import { BARS, INK, smile } from './marbleModels.js';

const wood = shelf(SHAPES);
// How far the leaves of a tree reach at this height, on this side: fruit hangs there, and not deep inside.
const reach = (shape, size, y, a) => {
  const at = shape.getAttribute('position');
  let far = 0;
  for (let i = 0; i < at.count; i += 1) {
    const r = Math.hypot(at.getX(i), at.getZ(i)) * size;
    if (r <= far || Math.abs(at.getY(i) * size - y) > 0.09) continue;
    if (Math.cos(Math.atan2(at.getZ(i), at.getX(i)) - a) > 0.97) far = r;
  }
  return far;
};
const hang = (k, group, shape, size, r, colour, y, a) => {
  const far = reach(shape, size, y, a);
  if (far) k.ball(group, r, colour, Math.cos(a) * far, y, Math.sin(a) * far);
};
// The six places the wall can stand in: their colours, and the friendly things on either side of it.
export const PLACES = Object.freeze({
  playroom: {
    sky: ['#ffe9b8', '#ffd08a'],
    floor: '#d99a5b',
    light: '#fdebcb',
    dark: '#f8dbab',
    frame: '#3aa7e8',
    edge: '#2583c4',
    peg: '#f3c988',
    soft: ['#ff8fa3', '#8fd3ff', '#ffd76b'],
  },
  garden: {
    sky: ['#69c4ff', '#e3f8ff'],
    floor: '#7cc957',
    light: '#e6f5cd',
    dark: '#d2eab0',
    frame: '#a9713f',
    edge: '#8a5730',
    peg: '#b9d48f',
    soft: ['#5fb84a', '#7ed063', '#5fb84a'],
  },
  ocean: {
    sky: ['#0a6fb0', '#4fd0e0'],
    floor: '#f0d49a',
    light: '#c6eef5',
    dark: '#a6e0ec',
    frame: '#ff8f6b',
    edge: '#e2704c',
    peg: '#8fd3df',
    soft: ['#ffe3ad', '#f9d28c', '#ffe3ad'],
  },
  space: {
    sky: ['#0b1040', '#4a3b96'],
    floor: '#8d8bb5',
    light: '#4d53a8',
    dark: '#434999',
    frame: '#c9cfe8',
    edge: '#8f98c4',
    peg: '#7f86d8',
    soft: ['#b7b4dc', '#cfcdf0', '#b7b4dc'],
    night: true,
  },
  snow: {
    sky: ['#8cc8f5', '#f3fbff'],
    floor: '#eef6ff',
    light: '#e2effc',
    dark: '#c9e0f6',
    frame: '#e5414d',
    edge: '#bb2b37',
    peg: '#a9cbe8',
    soft: ['#ffffff', '#e8f3ff', '#ffffff'],
  },
  sweets: {
    sky: ['#ff9fd0', '#fff0f8'],
    floor: '#ffc2dd',
    light: '#ffe9e2',
    dark: '#ffd6d2',
    frame: '#8a5136',
    edge: '#6b3b25',
    peg: '#f0c0a8',
    soft: ['#ffffff', '#ffb3d6', '#fff0b8'],
  },
});

export function buildProp(k, theme, i) {
  const group = new Group(),
    { box, ball, cone, drum, hoop, pill, rock, pane } = k,
    n = i % 4;
  if (theme === 'playroom') {
    if (n === 0) {
      [
        ['#ff5b6e', 0, 0, 0.9],
        ['#4fb4ff', 0.12, 0.9, 0.78],
        ['#ffd23c', -0.05, 1.68, 0.64],
      ].forEach(([c, x, y, s], j) => {
        const b = box(group, s, s, s, c, x, y + s / 2, 0, 0.09);
        b.rotation.y = 0.3 + j * 0.5;
      });
    } else if (n === 1) {
      drum(group, 0.62, 0.68, 0.16, '#ffffff', 0, 0.08, 0);
      ['#8b5cf6', '#2f86ff', '#22b573', '#ffc31f', '#ff7a1f'].forEach((c, j) => {
        hoop(group, 0.46 - j * 0.07, 0.125, c, 0, 0.28 + j * 0.23, 0).rotation.x = Math.PI / 2;
      });
      ball(group, 0.18, '#ff5b6e', 0, 1.5, 0);
    } else if (n === 2) {
      // a teddy bear
      const fur = '#b9783f',
        pale = '#f0cfa0';
      ball(group, 0.52, fur, 0, 0.52, 0).scale.y = 1.05;
      ball(group, 0.32, pale, 0, 0.5, 0.28).scale.z = 0.7;
      ball(group, 0.42, fur, 0, 1.28, 0.03);
      for (const s of [-1, 1]) {
        ball(group, 0.15, fur, s * 0.32, 1.6, 0);
        ball(group, 0.09, pale, s * 0.32, 1.61, 0.09);
        ball(group, 0.2, fur, s * 0.52, 0.72, 0.16).scale.y = 1.4;
        ball(group, 0.22, fur, s * 0.34, 0.18, 0.4);
        ball(group, 0.05, INK, s * 0.15, 1.36, 0.42);
      }
      ball(group, 0.17, pale, 0, 1.2, 0.36);
      ball(group, 0.055, INK, 0, 1.26, 0.52);
    } else {
      const b = ball(group, 0.55, '#ff5b6e', 0, 0.55, 0);
      b.scale.setScalar(1);
      for (const r of [0, Math.PI / 3, -Math.PI / 3]) hoop(group, 0.545, 0.03, '#ffffff', 0, 0.55, 0).rotation.y = r;
    }
  } else if (theme === 'garden') {
    if (n === 0) {
      // An apple tree: a small one from Rescue Street, with apples in its leaves.
      const leaves = wood('tree', { flower: null });
      k.put(group, leaves, '#ffffff', 0, 0, 0).scale.setScalar(0.6);
      for (let j = 0; j < 9; j += 1)
        hang(k, group, leaves, 0.6, 0.11, '#ff4f55', 1.14 + ((j * 5) % 9) * 0.09, Math.PI / 2 + (j - 4) * 0.33);
    } else if (n === 1) {
      for (const [x, h, c] of [
        [-0.4, 1.3, '#ff5fa8'],
        [0.05, 1.75, '#ffb020'],
        [0.45, 1.1, '#8b5cf6'],
      ]) {
        drum(group, 0.04, 0.05, h, '#3f9b45', x, h / 2, 0, 8);
        for (let j = 0; j < 7; j += 1)
          ball(group, 0.13, c, x + Math.cos(j * 0.898) * 0.2, h + Math.sin(j * 0.898) * 0.2, 0.02).scale.z = 0.5;
        ball(group, 0.12, '#ffe04a', x, h, 0.06);
        const leaf = ball(group, 0.15, '#4aa84f', x + 0.13, h * 0.4, 0);
        leaf.scale.set(1.2, 0.4, 0.6);
        leaf.rotation.z = 0.5;
      }
    } else if (n === 2) {
      for (const [x, s] of [
        [0, 1],
        [0.6, 0.6],
      ]) {
        drum(group, 0.17 * s, 0.22 * s, 0.6 * s, '#fff1dc', x, 0.3 * s, 0, 16);
        const cap = ball(group, 0.46 * s, '#f0414f', x, 0.58 * s, 0);
        cap.scale.y = 0.72;
        for (let j = 0; j < 5; j += 1)
          ball(
            group,
            0.07 * s,
            '#ffffff',
            x + Math.cos(j * 1.5 + 0.4) * 0.3 * s,
            (0.72 + (j % 2) * 0.12) * s,
            0.26 * s + Math.sin(j * 1.5) * 0.1 * s,
          );
      }
    } else {
      ball(group, 0.34, '#ffb35c', 0, 0.42, 0).scale.z = 0.7;
      hoop(group, 0.2, 0.05, '#e07b2e', 0, 0.42, 0.2);
      pill(group, 0.12, 0.8, '#a5dd6e', 0.05, 0.13, 0).rotation.z = Math.PI / 2;
      for (const z of [-0.07, 0.07]) {
        drum(group, 0.022, 0.022, 0.32, '#a5dd6e', 0.52, 0.36, z, 6);
        ball(group, 0.055, INK, 0.52, 0.54, z);
      }
    }
  } else if (theme === 'ocean') {
    if (n === 0) {
      for (let j = 0; j < 5; j += 1) {
        const a = (j - 2) * 0.33,
          h = 1.5 - Math.abs(j - 2) * 0.28,
          tube = pill(group, 0.13, h, j % 2 ? '#ff6f91' : '#ff8f6b', Math.sin(a) * h * 0.55, Math.cos(a) * h * 0.55, 0);
        tube.rotation.z = -a;
        ball(group, 0.17, '#ffc0b0', Math.sin(a) * (h + 0.1), Math.cos(a) * (h + 0.1), 0);
      }
    } else if (n === 1) {
      for (let j = 0; j < 4; j += 1)
        for (let y = 0; y < 7; y += 1) {
          const leaf = ball(
            group,
            0.17,
            y % 2 ? '#25a46b' : '#3cc584',
            -0.45 + j * 0.3 + Math.sin(y * 0.9 + j) * 0.09,
            0.15 + y * 0.27,
            (j % 2) * 0.15,
          );
          leaf.scale.set(0.62, 1.2, 0.4);
          leaf.rotation.z = Math.cos(y * 0.9 + j) * 0.45;
        }
    } else if (n === 2) {
      // a round yellow fish, floating
      ball(group, 0.44, '#ffc928', 0, 1.7, 0).scale.set(1.2, 0.95, 0.6);
      cone(group, 0.34, 0.45, '#ff9a2e', -0.68, 1.7, 0, 4).rotation.z = -Math.PI / 2;
      for (const x of [-0.16, 0.14]) hoop(group, 0.36, 0.045, '#ffffff', x, 1.7, 0).rotation.y = Math.PI / 2;
      ball(group, 0.1, '#ffffff', 0.32, 1.8, 0.2);
      ball(group, 0.055, INK, 0.36, 1.8, 0.28);
      cone(group, 0.16, 0.3, '#ff9a2e', 0, 2.16, 0, 4).scale.z = 0.4;
      rock(group, 0.42, '#6fa8b8', 0, 0.25, 0);
      rock(group, 0.25, '#83bccb', 0.5, 0.15, 0.1);
    } else {
      for (let j = 0; j < 5; j += 1) {
        const a = j * Math.PI * 0.4 + 0.3,
          leg = ball(group, 0.22, '#ff7a59', Math.cos(a) * 0.3, 0.42 + Math.sin(a) * 0.3, 0);
        leg.scale.set(1.5, 0.75, 0.6);
        leg.rotation.z = a;
      }
      ball(group, 0.26, '#ff7a59', 0, 0.42, 0.03).scale.z = 0.7;
      for (const s of [-1, 1]) ball(group, 0.05, INK, s * 0.09, 0.48, 0.2);
    }
  } else if (theme === 'space') {
    if (n === 0) {
      drum(group, 0.38, 0.46, 1.5, '#ffffff', 0, 1.2, 0, 24);
      cone(group, 0.38, 0.8, '#ff4f6d', 0, 2.35, 0, 24);
      drum(group, 0.3, 0.42, 0.24, INK, 0, 0.36, 0, 20);
      drum(group, 0.17, 0.17, 0.1, '#4fc3ff', 0, 1.45, 0.38, 20).rotation.x = Math.PI / 2;
      const rim = hoop(group, 0.18, 0.04, '#ffd23c', 0, 1.45, 0.42);
      rim.scale.z = 0.6;
      for (let j = 0; j < 3; j += 1) {
        const a = j * 2.09 + 0.52,
          fin = cone(group, 0.3, 0.9, '#ff4f6d', Math.cos(a) * 0.45, 0.62, Math.sin(a) * 0.45, 4);
        fin.scale.z = 0.35;
        fin.rotation.y = -a;
      }
    } else if (n === 1) {
      ball(group, 0.62, '#ffb35c', 0, 2, 0);
      const ring = hoop(group, 0.92, 0.07, '#ffe9b0', 0, 2, 0);
      ring.rotation.x = 1.25;
      ring.scale.y = 1;
      for (const [y, r] of [
        [2.2, 0.585],
        [1.85, 0.605],
      ])
        hoop(group, r, 0.03, '#e88a3a', 0, y, 0).rotation.x = Math.PI / 2;
      rock(group, 0.38, '#7674a0', 0, 0.2, 0);
    } else if (n === 2) {
      // a small green visitor
      pill(group, 0.36, 0.35, '#6fdc7f', 0, 0.62, 0);
      for (const s of [-1, 1]) {
        ball(group, 0.17, '#ffffff', s * 0.17, 0.92, 0.27);
        ball(group, 0.09, INK, s * 0.17, 0.92, 0.39);
        drum(group, 0.025, 0.025, 0.35, '#6fdc7f', s * 0.17, 1.35, 0, 8);
        ball(group, 0.08, '#ffd23c', s * 0.17, 1.56, 0);
        ball(group, 0.12, '#6fdc7f', s * 0.42, 0.55, 0.1);
        ball(group, 0.13, '#4fb863', s * 0.17, 0.1, 0.1);
      }
      smile(k, group, 0, 0.66, 0.35, 0.1);
    } else {
      for (let j = 0; j < 5; j += 1) {
        const c = cone(
          group,
          0.16,
          1.2 - j * 0.16,
          ['#8ef0ff', '#c9a2ff', '#8effc7'][j % 3],
          Math.cos(j * 1.4) * 0.26,
          0.5 - j * 0.05,
          Math.sin(j * 1.4) * 0.26,
          6,
        );
        c.rotation.set(Math.sin(j * 1.4) * 0.35, 0, -Math.cos(j * 1.4) * 0.35);
      }
    }
  } else if (theme === 'snow') {
    if (n === 0) {
      // A small snowy fir from Rescue Street.
      const fir = wood('pine', {}, true);
      k.put(group, fir, '#ffffff', 0, 0, 0).scale.setScalar(0.6);
      const hung = ['#ff4f6d', '#ffd23c', '#4fb4ff'];
      for (let i = 0; i < 9; i += 1) {
        hang(k, group, fir, 0.6, 0.09, hung[i % 3], 0.66 + ((i * 4) % 9) * 0.15, Math.PI / 2 + (i - 4) * 0.3);
      }
      const star = k.put(group, k.shape('propstar', starShape), '#ffd23c', 0, 2.45, 0);
      star.scale.setScalar(0.62);
    } else if (n === 1) {
      ball(group, 0.55, '#ffffff', 0, 0.5, 0);
      ball(group, 0.41, '#ffffff', 0, 1.25, 0);
      ball(group, 0.31, '#ffffff', 0, 1.84, 0);
      const nose = cone(group, 0.065, 0.36, '#ff8a3d', 0, 1.83, 0.42, 10);
      nose.rotation.x = Math.PI / 2;
      for (const s of [-1, 1]) ball(group, 0.05, INK, s * 0.12, 1.94, 0.27);
      for (let j = 0; j < 3; j += 1) ball(group, 0.05, INK, 0, 1.05 + j * 0.17, 0.38 + (j === 1 ? 0.04 : 0));
      hoop(group, 0.29, 0.085, '#e5414d', 0, 1.58, 0).rotation.x = Math.PI / 2;
      const tail = box(group, 0.17, 0.5, 0.08, '#e5414d', 0.18, 1.3, 0.38, 0.03);
      tail.rotation.z = 0.15;
      drum(group, 0.23, 0.24, 0.34, '#39425f', 0, 2.24, 0);
      drum(group, 0.38, 0.38, 0.05, '#39425f', 0, 2.08, 0);
    } else if (n === 2) {
      const dome = ball(group, 0.85, '#dcefff', 0, 0.05, 0);
      dome.scale.y = 0.95;
      for (const y of [0.25, 0.5])
        hoop(group, Math.sqrt(0.72 - y * y), 0.022, '#a9cdec', 0, y + 0.02, 0).rotation.x = Math.PI / 2;
      const door = drum(group, 0.32, 0.32, 0.5, '#c4e0f8', 0, 0.25, 0.75, 24);
      door.rotation.x = Math.PI / 2;
      drum(group, 0.23, 0.23, 0.52, INK, 0, 0.25, 0.75, 24).rotation.x = Math.PI / 2;
    } else {
      // a penguin
      ball(group, 0.42, '#2f3a63', 0, 0.55, 0).scale.y = 1.3;
      ball(group, 0.33, '#ffffff', 0, 0.5, 0.16).scale.y = 1.25;
      for (const s of [-1, 1]) {
        ball(group, 0.055, INK, s * 0.11, 0.9, 0.345);
        ball(group, 0.09, '#ffffff', s * 0.12, 0.89, 0.27);
        ball(group, 0.13, '#ff9a2e', s * 0.17, 0.06, 0.2).scale.y = 0.5;
        const wing = ball(group, 0.17, '#2f3a63', s * 0.43, 0.55, 0.02);
        wing.scale.set(0.45, 1.7, 0.8);
        wing.rotation.z = s * 0.3;
      }
      cone(group, 0.075, 0.2, '#ff9a2e', 0, 0.8, 0.45, 10).rotation.x = Math.PI / 2;
    }
  } else {
    if (n === 0) {
      for (const [x, h, c, r] of [
        [-0.25, 1.7, '#ff5d8f', 0.55],
        [0.5, 1.05, '#4fc3ff', 0.4],
      ]) {
        drum(group, 0.05, 0.05, h, '#ffffff', x, h / 2, 0, 10);
        const disc = drum(group, r, r, 0.18, c, x, h + r * 0.6, 0, 30);
        disc.rotation.x = Math.PI / 2;
        for (const q of [0.72, 0.4]) hoop(group, r * q, 0.045, '#ffffff', x, h + r * 0.6, 0.09).scale.z = 0.6;
      }
    } else if (n === 1) {
      drum(group, 0.5, 0.36, 0.62, '#ff9fc6', 0, 0.31, 0, 26);
      for (let j = 0; j < 12; j += 1) {
        const a = (j * Math.PI) / 6;
        box(group, 0.05, 0.6, 0.05, '#ffffff', Math.cos(a) * 0.43, 0.31, Math.sin(a) * 0.43, 0.02);
      }
      for (const [r, y] of [
        [0.52, 0.72],
        [0.4, 0.98],
        [0.25, 1.2],
      ])
        ball(group, r, '#fff4e0', 0, y, 0).scale.y = 0.55;
      ball(group, 0.15, '#f0414f', 0, 1.44, 0);
      for (let j = 0; j < 9; j += 1)
        ball(group, 0.04, BARS[j % 6], Math.cos(j * 2.3) * 0.4, 0.85 + (j % 3) * 0.1, Math.sin(j * 2.3) * 0.4);
    } else if (n === 2) {
      for (const [x, z, r, c] of [
        [0, 0, 0.45, '#5fd08a'],
        [0.58, 0.2, 0.3, '#ffc928'],
        [-0.5, 0.25, 0.32, '#a066ff'],
      ]) {
        const drop = ball(group, r, c, x, r * 0.7, z);
        drop.scale.y = 1.2;
      }
    } else {
      cone(group, 0.36, 1.1, '#e9a65c', 0, 0.55, 0, 22).rotation.x = Math.PI;
      ball(group, 0.42, '#ff8fc0', 0, 1.25, 0);
      ball(group, 0.36, '#fff4e0', 0.05, 1.72, 0);
      ball(group, 0.3, '#8a5136', 0, 2.1, 0);
      ball(group, 0.1, '#f0414f', 0, 2.42, 0);
      pane(group, 0.8, 0.08, 0.8, '#ffffff', 0, 0.04, 0);
    }
  }
  return group;
}
