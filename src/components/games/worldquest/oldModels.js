import { CanvasTexture, Group, SRGBColorSpace } from 'three';
import { buildGood } from '../../little/games/shop/shopGoods.js';
import { INK, TAU } from './questKit.js';

const gold = '#f2b632',
  clay = '#cf7d47',
  wood = '#b07a45';
// Things from long ago and things from now, each about one unit high.
export const OLD = {
  oillamp(k, g) {
    k.turned(
      g,
      'lampbody',
      clay,
      [
        [0, 0],
        [0.26, 0],
        [0.24, 0.08],
        [0.46, 0.24],
        [0.42, 0.4],
        [0.2, 0.46],
        [0, 0.46],
      ],
      24,
    );
    k.hose(
      g,
      clay,
      [
        [0.3, 0.26, 0],
        [0.62, 0.34, 0],
        [0.76, 0.42, 0],
      ],
      [0.17, 0.12, 0.1],
      10,
    );
    k.hoop(g, 0.17, 0.05, '#a85c2d', -0.5, 0.3, 0);
    k.drum(g, 0.15, 0.15, 0.03, '#5a2d14', 0, 0.465, 0, 16);
    k.turned(
      g,
      'flame',
      k.paint('#ffb52e', true),
      [
        [0, 0],
        [0, 0.01],
      ],
      6,
    );
    const f = k.cone(g, 0.1, 0.36, '#ffb52e', 0.76, 0.66, 0, 12, true);
    f.material = k.paint('#ffb52e', true);
    const i = k.cone(g, 0.055, 0.2, '#fff3a8', 0.79, 0.61, 0.04, 10);
    i.material = k.paint('#fff3a8', true);
  },
  candle(k, g) {
    k.drum(g, 0.42, 0.36, 0.1, '#4a90f0', 0, 0.06, 0, 22);
    k.hoop(g, 0.13, 0.04, '#4a90f0', 0.48, 0.1, 0);
    k.drum(g, 0.17, 0.18, 0.62, '#fff6e2', 0, 0.4, 0, 18);
    k.egg(g, '#fff6e2', [0.15, 0.6, 0.05], [0.1, 0.24, 0.1]);
    k.limb(g, INK, [0, 0.7, 0], [0, 0.78, 0], 0.018);
    const f = k.cone(g, 0.09, 0.32, '#ffb52e', 0, 0.94, 0, 12);
    f.material = k.paint('#ffb52e', true);
    k.ball(g, 0.075, '#fff3a8', 0, 0.83, 0.02, true);
  },
  bulb(k, g) {
    k.drum(g, 0.17, 0.13, 0.3, '#9aa7c2', 0, 0.16, 0, 16);
    for (const y of [0.1, 0.18, 0.26]) k.hoop(g, 0.165, 0.025, '#7f8cab', 0, y, 0).rotation.x = Math.PI / 2;
    k.turned(
      g,
      'bulb',
      k.paint('#ffe875', true),
      [
        [0.15, 0.3],
        [0.2, 0.42],
        [0.36, 0.64],
        [0.34, 0.88],
        [0.18, 1.02],
        [0, 1.05],
      ],
      22,
    );
    k.egg(g, k.paint('#fffbe0', true), [-0.12, 0.84, 0.24], [0.14, 0.24, 0.1], 0.3);
    for (let i = 0; i < 5; i += 1) {
      const a = (i - 2) * 0.62;
      k.limb(
        g,
        gold,
        [Math.sin(a) * 0.52, 0.72 + Math.cos(a) * 0.48, 0],
        [Math.sin(a) * 0.64, 0.72 + Math.cos(a) * 0.6, 0],
        0.03,
      );
    }
  },
  scroll(k, g) {
    k.box(g, 0.82, 0.82, 0.04, '#f3dca4', 0, 0.52, 0, 0.01);
    for (const y of [0.1, 0.94]) {
      const m = k.drum(g, 0.1, 0.1, 0.98, '#e2c27c', 0, y, 0.02, 14);
      m.rotation.z = Math.PI / 2;
      for (const x of [-0.52, 0.52]) k.ball(g, 0.075, wood, x, y, 0.02);
    }
    const m = '#7a4a22';
    k.egg(g, m, [-0.22, 0.72, 0.03], [0.2, 0.1, 0.03]);
    k.ball(g, 0.03, '#f3dca4', -0.22, 0.72, 0.05);
    k.limb(g, m, [0.05, 0.64, 0.03], [0.05, 0.8, 0.03], 0.02);
    k.hoop(g, 0.05, 0.016, m, 0.05, 0.83, 0.03);
    k.limb(g, m, [0.2, 0.68, 0.03], [0.32, 0.78, 0.03], 0.02);
    k.limb(g, m, [0.32, 0.68, 0.03], [0.2, 0.78, 0.03], 0.02);
    for (let i = 0; i < 4; i += 1) k.limb(g, m, [-0.28 + i * 0.17, 0.44, 0.03], [-0.2 + i * 0.17, 0.5, 0.03], 0.018);
    k.cone(g, 0.09, 0.14, m, -0.18, 0.28, 0.02, 3).scale.z = 0.2;
    k.hoop(g, 0.055, 0.016, m, 0.08, 0.28, 0.03);
    k.limb(g, m, [0.24, 0.22, 0.03], [0.24, 0.34, 0.03], 0.02);
  },
  book(k, g) {
    k.box(g, 0.72, 0.94, 0.2, '#fff8e6', 0.02, 0.5, 0, 0.02);
    for (const z of [-0.12, 0.12]) k.box(g, 0.8, 1, 0.05, '#4a90f0', 0, 0.5, z, 0.03);
    k.box(g, 0.07, 1, 0.28, '#3470c4', -0.39, 0.5, 0, 0.03);
    k.egg(g, '#ffd23c', [0.04, 0.62, 0.15], [0.32, 0.32, 0.03]);
    k.box(g, 0.44, 0.07, 0.02, '#ffffff', 0.04, 0.3, 0.15, 0.01);
    k.box(g, 0.3, 0.05, 0.02, '#ffffff', 0.04, 0.2, 0.15, 0.01);
  },
  tablet(k, g) {
    k.box(g, 0.8, 1.06, 0.1, '#39425f', 0, 0.54, 0, 0.05);
    k.box(g, 0.68, 0.86, 0.02, k.paint('#dff5ff', true), 0, 0.56, 0.055, 0.01);
    for (const [i, c] of ['#ff5d6c', '#ffb52e', '#3ecb74', '#4a90f0', '#b57bff', '#22b5a4'].entries())
      k.box(g, 0.17, 0.17, 0.02, k.paint(c, true), -0.2 + (i % 3) * 0.2, 0.82 - Math.floor(i / 3) * 0.24, 0.07, 0.01);
    k.box(g, 0.56, 0.05, 0.02, k.paint('#8fa3c4', true), 0, 0.38, 0.07, 0.005);
    k.box(g, 0.4, 0.05, 0.02, k.paint('#8fa3c4', true), -0.08, 0.28, 0.07, 0.005);
    k.ball(g, 0.03, '#aab6d6', 0, 0.07, 0.05);
  },
  toyhorse(k, g) {
    k.box(g, 1, 0.09, 0.42, '#8a5a34', 0, 0.2, 0, 0.03);
    for (const x of [-0.34, 0.34])
      for (const z of [-0.26, 0.26]) {
        const w = k.drum(g, 0.14, 0.14, 0.09, clay, x, 0.14, z, 16);
        w.rotation.x = Math.PI / 2;
        k.ball(g, 0.045, gold, x, 0.14, z * 1.18);
      }
    k.egg(g, wood, [-0.04, 0.62, 0], [0.76, 0.38, 0.32]);
    for (const x of [-0.27, 0.2]) for (const z of [-0.1, 0.1]) k.limb(g, wood, [x, 0.55, z], [x, 0.28, z], 0.055);
    k.hose(
      g,
      wood,
      [
        [0.24, 0.66, 0],
        [0.4, 0.9, 0],
        [0.46, 1.02, 0],
      ],
      [0.16, 0.12, 0.11],
      9,
    );
    k.egg(g, wood, [0.54, 1.02, 0], [0.4, 0.23, 0.22], -0.35);
    k.hose(
      g,
      '#5b3517',
      [
        [0.1, 0.84, 0],
        [0.26, 1.04, 0],
        [0.42, 1.18, 0],
      ],
      [0.05, 0.07, 0.05],
      6,
    );
    for (const s of [-1, 1]) {
      k.ball(g, 0.03, INK, 0.58, 1.07, s * 0.1);
      k.cone(g, 0.045, 0.13, wood, 0.43, 1.19, s * 0.07, 8);
    }
    k.hose(
      g,
      '#5b3517',
      [
        [-0.4, 0.68, 0],
        [-0.55, 0.6, 0],
        [-0.56, 0.4, 0],
      ],
      [0.05, 0.06, 0.03],
      6,
    );
    k.hoop(g, 0.055, 0.02, gold, 0.55, 0.22, 0);
  },
  pot(k, g) {
    k.turned(
      g,
      'pot',
      clay,
      [
        [0, 0],
        [0.22, 0],
        [0.42, 0.24],
        [0.48, 0.5],
        [0.36, 0.78],
        [0.2, 0.9],
        [0.2, 1],
        [0.27, 1.06],
        [0.2, 1.06],
        [0.15, 0.98],
        [0, 0.96],
      ],
      28,
    );
    for (const [y, r] of [
      [0.34, 0.462],
      [0.62, 0.458],
    ])
      k.hoop(g, r, 0.026, '#2f7fb8', 0, y, 0).rotation.x = Math.PI / 2;
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * TAU;
      k.egg(g, i % 2 ? '#fff0cf' : '#2f7fb8', [Math.sin(a) * 0.475, 0.48, Math.cos(a) * 0.475], [0.13, 0.13, 0.13]).scale.z =
        0.07;
    }
    for (const s of [-1, 1]) k.hoop(g, 0.13, 0.04, clay, s * 0.38, 0.84, 0);
  },
  brokenpot(k, g) {
    k.turned(
      g,
      'potlow',
      clay,
      [
        [0, 0],
        [0.22, 0],
        [0.42, 0.24],
        [0.48, 0.46],
        [0.44, 0.46],
        [0.36, 0.24],
        [0, 0.1],
      ],
      28,
    );
    k.hoop(g, 0.462, 0.026, '#2f7fb8', 0, 0.34, 0).rotation.x = Math.PI / 2;
    for (const [i, h] of [0.2, 0.08, 0.26, 0.12, 0.22, 0.06, 0.18].entries()) {
      const a = (i / 7) * TAU;
      const m = k.cone(g, 0.16, h + 0.1, clay, Math.sin(a) * 0.45, 0.46 + h / 2, Math.cos(a) * 0.45, 4);
      m.scale.z = 0.35;
      m.rotation.y = a;
    }
  },
  // Pieces of the pot, each a different shape.
  piece(k, g, shape = 'round') {
    const c = clay,
      b = '#2f7fb8';
    if (shape === 'round') {
      k.drum(g, 0.42, 0.42, 0.12, c, 0, 0.45, 0, 28).rotation.x = Math.PI / 2;
      k.hoop(g, 0.22, 0.045, b, 0, 0.45, 0.05);
    }
    if (shape === 'square') {
      k.box(g, 0.76, 0.76, 0.12, c, 0, 0.42, 0, 0.03);
      for (const y of [0.28, 0.56]) k.box(g, 0.76, 0.09, 0.13, b, 0, y, 0.005, 0.01);
    }
    if (shape === 'three') {
      const m = k.drum(g, 0.52, 0.52, 0.12, c, 0, 0.36, 0, 3);
      m.rotation.set(Math.PI / 2, 0, 0);
      m.rotation.y = Math.PI;
      k.ball(g, 0.12, b, 0, 0.36, 0.05).scale.z = 0.35;
    }
    if (shape === 'moon') {
      for (let i = 0; i < 9; i += 1) {
        const a = -1.9 + i * 0.475,
          s = Math.sin(((i + 0.6) / 9.2) * Math.PI);
        k.egg(
          g,
          i % 2 ? c : '#dc8a52',
          [Math.cos(a) * 0.32 - 0.1, 0.45 + Math.sin(a) * 0.32, 0],
          [0.34 * s + 0.06, 0.34 * s + 0.06, 0.14],
        );
      }
    }
  },
  reeds(k, g) {
    for (let i = 0; i < 7; i += 1) {
      const a = i * 2.4,
        r = 0.04 + (i % 3) * 0.08,
        x = Math.cos(a) * r,
        z = Math.sin(a) * r,
        h = 0.72 + (i % 3) * 0.13;
      k.limb(g, '#4fa14b', [x, 0, z], [x * 2.2, h, z * 2], 0.028);
      for (let j = 0; j < 6; j += 1) {
        const b = (j / 6) * TAU;
        k.limb(g, '#8fd05c', [x * 2.2, h, z * 2], [x * 2.2 + Math.cos(b) * 0.16, h + 0.13, z * 2 + Math.sin(b) * 0.16], 0.015);
      }
    }
  },
  brush(k, g) {
    k.limb(g, '#ff7a2e', [-0.36, 0.92, 0], [0.02, 0.5, 0], 0.075);
    k.limb(g, '#c9d2e4', [0.02, 0.5, 0], [0.1, 0.41, 0], 0.13);
    for (let i = 0; i < 7; i += 1)
      k.hose(
        g,
        i % 2 ? '#f6dfa8' : '#e8c987',
        [
          [0.1 + (i - 3) * 0.03, 0.42 + (i - 3) * 0.03, 0],
          [0.24 + (i - 3) * 0.05, 0.24 + (i - 3) * 0.05, 0.02],
          [0.36 + (i - 3) * 0.065, 0.1 + (i - 3) * 0.06, 0],
        ],
        [0.06, 0.055, 0.02],
        6,
        6,
      );
  },
  hammer(k, g) {
    k.limb(g, wood, [-0.3, 0.05, 0], [0.12, 0.72, 0], 0.06);
    const h = k.box(g, 0.66, 0.26, 0.26, '#8a94ad', 0.14, 0.82, 0, 0.05);
    h.rotation.z = -0.56;
  },
  digger(k, g) {
    k.box(g, 0.74, 0.18, 0.5, '#39425f', 0, 0.12, 0, 0.08);
    k.box(g, 0.5, 0.36, 0.44, '#ffcf2e', -0.08, 0.4, 0, 0.06);
    k.box(g, 0.26, 0.24, 0.46, '#bff2ff', 0.04, 0.5, 0, 0.03);
    k.limb(g, '#e0a512', [0.12, 0.5, 0], [0.42, 0.86, 0], 0.05);
    k.limb(g, '#e0a512', [0.42, 0.86, 0], [0.6, 0.46, 0], 0.045);
    k.box(g, 0.24, 0.2, 0.3, '#8a94ad', 0.58, 0.36, 0, 0.05);
  },
  stone(k, g) {
    k.rock(g, 0.42, '#98a2b8', 0, 0.36, 0).scale.set(1.2, 0.85, 1);
    k.rock(g, 0.2, '#b3bccf', 0.42, 0.16, 0.2);
  },
  hat(k, g) {
    k.drum(g, 0.6, 0.6, 0.06, '#e9c27a', 0, 0.2, 0, 26);
    k.egg(g, '#e9c27a', [0, 0.32, 0], [0.7, 0.62, 0.7]);
    k.hoop(g, 0.335, 0.05, '#ff5d5d', 0, 0.28, 0).rotation.x = Math.PI / 2;
  },
  pyramid(k, g) {
    const m = k.cone(g, 1, 1.2, '#eac07a', 0, 0.6, 0, 4);
    m.rotation.y = Math.PI / 4;
    for (const y of [0.2, 0.45, 0.7]) {
      const r = 1 - y / 1.2,
        l = k.drum(g, r * 1.005, r * 1.03, 0.025, '#cf9f57', 0, y, 0, 4);
      l.rotation.y = Math.PI / 4;
    }
    const t = k.cone(g, 0.2, 0.24, gold, 0, 1.09, 0, 4);
    t.rotation.y = Math.PI / 4;
  },
  column(k, g) {
    k.box(g, 0.8, 0.2, 0.8, '#e2c08a', 0, 0.1, 0, 0.04);
    k.drum(g, 0.27, 0.32, 1.7, '#efd2a0', 0, 1.02, 0, 14);
    for (const [y, c] of [
      [0.36, '#d86a4a'],
      [1.6, '#3f9fb8'],
      [1.72, gold],
    ])
      k.drum(g, 0.32, 0.32, 0.09, c, 0, y, 0, 14);
    k.drum(g, 0.46, 0.27, 0.26, '#e2c08a', 0, 1.96, 0, 14);
  },
  tent(k, g) {
    const m = k.cone(g, 1.05, 1.35, '#ffffff', 0, 0.68, 0, 6);
    m.scale.z = 0.9;
    for (let i = 0; i < 6; i += 2) {
      const a = (i / 6) * TAU + 0.52;
      k.hose(
        g,
        '#ff7a2e',
        [
          [Math.sin(a) * 0.98, 0.04, Math.cos(a) * 0.88],
          [0, 1.38, 0],
        ],
        [0.09, 0.04],
        6,
        3,
      );
    }
    k.egg(g, '#5a3a2a', [0, 0.36, 0.72], [0.5, 0.86, 0.3]);
    k.limb(g, wood, [0, 1.3, 0], [0, 1.72, 0], 0.03);
    k.box(g, 0.3, 0.18, 0.02, '#22b5a4', 0.15, 1.62, 0, 0.01);
  },
  net(k, g) {
    const c = '#c7d2e2';
    for (let i = -2; i <= 2; i += 1) {
      k.hose(
        g,
        c,
        [
          [-0.5, 0.5 + i * 0.18, 0],
          [0, 0.42 + i * 0.18, 0.08],
          [0.5, 0.5 + i * 0.18, 0],
        ],
        [0.028, 0.028, 0.028],
        5,
        8,
      );
      k.hose(
        g,
        c,
        [
          [i * 0.2, 0.05, 0],
          [i * 0.2, 0.5, 0.08],
          [i * 0.2, 0.95, 0],
        ],
        [0.028, 0.028, 0.028],
        5,
        8,
      );
    }
    for (const x of [-0.5, 0, 0.5]) k.ball(g, 0.085, '#ff7a2e', x, 0.96, 0.02);
  },
  ...Object.fromEntries(['teddy', 'robot', 'cupcake', 'ball', 'banana'].map((id) => [id, (k, g) => g.add(buildGood(k, id))])),
};
export const buildOld = (k, id, ...more) => {
  const g = new Group();
  OLD[id](k, g, ...more);
  return g;
};

// One flat footprint for each animal, drawn once and laid along its trail.
const PRINTS = {
  elephant(c) {
    c.beginPath();
    c.ellipse(64, 66, 44, 50, 0, 0, 7);
    c.fill();
    c.globalCompositeOperation = 'destination-out';
    for (const x of [40, 64, 88]) {
      c.beginPath();
      c.ellipse(x, 26 + Math.abs(x - 64) * 0.18, 9, 5, 0, 0, 7);
      c.fill();
    }
  },
  zebra(c) {
    c.beginPath();
    c.ellipse(64, 60, 31, 42, 0, 0, 7);
    c.fill();
    c.globalCompositeOperation = 'destination-out';
    c.beginPath();
    c.moveTo(64, 58);
    c.lineTo(46, 108);
    c.lineTo(82, 108);
    c.fill();
  },
  giraffe(c) {
    for (const s of [-1, 1]) {
      c.beginPath();
      c.ellipse(64 + s * 17, 64, 14, 47, s * 0.1, 0, 7);
      c.fill();
    }
  },
  lion(c) {
    c.beginPath();
    c.ellipse(64, 84, 30, 24, 0, 0, 7);
    c.fill();
    for (const [x, y] of [
      [26, 52],
      [50, 32],
      [78, 32],
      [102, 52],
    ]) {
      c.beginPath();
      c.ellipse(x, y, 11.5, 15, 0, 0, 7);
      c.fill();
    }
  },
  ostrich(c) {
    c.beginPath();
    c.ellipse(58, 56, 15, 46, 0, 0, 7);
    c.fill();
    c.beginPath();
    c.ellipse(90, 78, 10, 24, 0.35, 0, 7);
    c.fill();
  },
  camel(c) {
    for (const s of [-1, 1]) {
      c.beginPath();
      c.ellipse(64 + s * 18, 68, 20, 38, s * -0.06, 0, 7);
      c.fill();
      c.beginPath();
      c.moveTo(64 + s * 10, 34);
      c.lineTo(64 + s * 18, 16);
      c.lineTo(64 + s * 28, 36);
      c.fill();
    }
  },
  jaguar: (c) => PRINTS.lion(c),
  penguin(c) {
    for (const [x, a] of [
      [34, -0.42],
      [64, 0],
      [94, 0.42],
    ]) {
      c.beginPath();
      c.ellipse(x, 54 + Math.abs(x - 64) * 0.16, 11, 38, a, 0, 7);
      c.fill();
    }
    c.beginPath();
    c.ellipse(64, 92, 26, 18, 0, 0, 7);
    c.fill();
  },
  tapir(c) {
    for (const [x, y] of [
      [34, 58],
      [64, 42],
      [94, 58],
    ]) {
      c.beginPath();
      c.ellipse(x, y, 13, 23, (x - 64) * 0.012, 0, 7);
      c.fill();
    }
    c.beginPath();
    c.ellipse(64, 90, 27, 20, 0, 0, 7);
    c.fill();
  },
  seal(c) {
    c.beginPath();
    c.ellipse(64, 64, 22, 60, 0, 0, 7);
    c.fill();
    for (const s of [-1, 1]) {
      c.beginPath();
      c.ellipse(64 + s * 44, 60, 9, 22, s * -0.5, 0, 7);
      c.fill();
    }
  },
  // Five tiny toes, two halves of a hoof, and a bird's long toes.
  hedgehog(c) {
    c.beginPath();
    c.ellipse(64, 80, 21, 17, 0, 0, 7);
    c.fill();
    for (const [x, y, a] of [
      [24, 62, -0.7],
      [42, 38, -0.35],
      [64, 28, 0],
      [86, 38, 0.35],
      [104, 62, 0.7],
    ]) {
      c.beginPath();
      c.ellipse(x, y, 7, 15, a, 0, 7);
      c.fill();
    }
  },
  sheep(c) {
    for (const s of [-1, 1]) {
      c.beginPath();
      c.ellipse(64 + s * 17, 64, 14, 38, s * 0.12, 0, 7);
      c.fill();
    }
  },
  deer: (c) => PRINTS.sheep(c),
  redfox: (c) => PRINTS.fennec(c),
  dog: (c) => PRINTS.lion(c),
  // Two long, thin feet with one long toe; round bear paws; and wide hooves.
  roo(c) {
    for (const s of [-1, 1]) {
      c.beginPath();
      c.ellipse(64 + s * 27, 72, 11, 44, 0, 0, 7);
      c.fill();
      c.beginPath();
      c.ellipse(64 + s * 27, 22, 6, 18, 0, 0, 7);
      c.fill();
      c.beginPath();
      c.ellipse(64 + s * 43, 42, 5, 14, s * 0.3, 0, 7);
      c.fill();
    }
  },
  bear(c) {
    c.beginPath();
    c.ellipse(64, 82, 38, 26, 0, 0, 7);
    c.fill();
    for (const [x, y] of [
      [20, 50],
      [41, 34],
      [64, 28],
      [87, 34],
      [108, 50],
    ]) {
      c.beginPath();
      c.ellipse(x, y, 10, 13, 0, 0, 7);
      c.fill();
    }
  },
  panda: (c) => PRINTS.bear(c),
  koala: (c) => PRINTS.lion(c),
  wombat: (c) => PRINTS.hedgehog(c),
  reindeer(c) {
    for (const s of [-1, 1]) {
      c.beginPath();
      c.ellipse(64 + s * 22, 58, 17, 38, s * -0.22, 0, 7);
      c.fill();
      c.beginPath();
      c.ellipse(64 + s * 22, 110, 7, 11, 0, 0, 7);
      c.fill();
    }
  },
  arcticfox: (c) => PRINTS.fennec(c),
  crane(c) {
    c.lineWidth = 11;
    c.lineCap = 'round';
    c.strokeStyle = c.fillStyle;
    for (const [x, y] of [
      [22, 32],
      [64, 14],
      [106, 32],
      [64, 112],
    ]) {
      c.beginPath();
      c.moveTo(64, 84);
      c.lineTo(x, y);
      c.stroke();
    }
  },
  fennec(c) {
    c.beginPath();
    c.ellipse(64, 78, 17, 14, 0, 0, 7);
    c.fill();
    for (const [x, y] of [
      [42, 56],
      [56, 42],
      [73, 42],
      [87, 56],
    ]) {
      c.beginPath();
      c.ellipse(x, y, 7, 10, 0, 0, 7);
      c.fill();
    }
  },
};
export function printCanvas(kind, colour) {
  const el = document.createElement('canvas');
  el.width = el.height = 128;
  const c = el.getContext('2d');
  c.fillStyle = colour;
  PRINTS[kind](c);
  return el;
}
export const printMap = (kind, colour) => {
  const map = new CanvasTexture(printCanvas(kind, colour));
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  return map;
};
