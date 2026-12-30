// The toys of every land: everything from the pop-up books, a few glossy ones of our own, and big round numbers for the Moon. All of them face +x.
import { Group } from 'three';
import { buildPop } from '../popup/popModels.js';

// Each number is one or two lines, [across, up], drawn with a thick round pen.
const NUMBERS = {
  n1: [
    '#ff5d6c',
    [
      [-0.22, 0.98],
      [0.06, 1.24],
      [0.06, 0.62],
      [0.06, 0],
    ],
  ],
  n2: [
    '#ff9f1a',
    [
      [-0.34, 0.92],
      [-0.14, 1.2],
      [0.2, 1.18],
      [0.32, 0.86],
      [0.1, 0.5],
      [-0.32, 0.04],
      [0.02, 0.02],
      [0.36, 0.02],
    ],
  ],
  n3: [
    '#2fbf5b',
    [
      [-0.32, 1.12],
      [0.02, 1.24],
      [0.3, 1.02],
      [0.2, 0.74],
      [-0.04, 0.66],
      [0.24, 0.56],
      [0.34, 0.28],
      [0.1, 0.02],
      [-0.32, 0.1],
    ],
  ],
  n4: [
    '#2f8cff',
    [
      [0.14, 1.22],
      [-0.12, 0.84],
      [-0.38, 0.42],
      [0, 0.4],
      [0.4, 0.4],
    ],
    [
      [0.16, 0.78],
      [0.16, 0.4],
      [0.16, 0],
    ],
  ],
  n5: [
    '#a44bff',
    [
      [0.3, 1.2],
      [0, 1.2],
      [-0.26, 1.18],
      [-0.3, 0.74],
      [0.04, 0.78],
      [0.32, 0.56],
      [0.28, 0.2],
      [0, 0.02],
      [-0.32, 0.12],
    ],
  ],
  n6: [
    '#ff5db1',
    [
      [0.22, 1.22],
      [-0.1, 0.96],
      [-0.32, 0.56],
      [-0.28, 0.16],
      [0.02, 0],
      [0.3, 0.16],
      [0.28, 0.48],
      [0.02, 0.62],
      [-0.26, 0.42],
    ],
  ],
};
const face = (k, g, x, y, r) => {
  for (const s of [-1, 1]) {
    k.ball(g, r, '#24305c', x, y, s * r * 2.4);
    k.ball(g, r * 0.36, '#ffffff', x + r * 0.8, y + r * 0.4, s * r * 2.4 - r * 0.2);
    k.ball(g, r * 0.8, '#ff9db8', x - r * 0.1, y - r * 1.5, s * r * 4);
  }
  k.smile(g, r * 1.3, x + r * 0.4, y - r * 0.9);
};
const OWN = {
  seastar(k, g) {
    for (let i = 0; i < 5; i += 1) {
      const a = Math.PI / 2 + (i * Math.PI * 2) / 5,
        at = (far) => [0, 0.72 + Math.sin(a) * far, Math.cos(a) * far];
      k.hose(g, '#ff8a2a', [at(0), at(0.32), at(0.66)], [0.3, 0.24, 0.13], 14, 16);
      k.ball(g, 0.13, '#ff8a2a', ...at(0.66));
      [0.4, 0.56].forEach((far, j) => {
        const [, y, z] = at(far);
        k.ball(g, 0.055 - j * 0.012, '#ffd9a0', 0.2 - j * 0.05, y, z);
      });
    }
    k.egg(g, '#ff9a3a', [0.04, 0.72, 0], [0.56, 0.68, 0.68]);
    face(k, g, 0.3, 0.76, 0.06);
  },
  bananas(k, g) {
    [
      ['#ffcf24', 0, 0],
      ['#ffdb45', 0.2, 0.36],
      ['#ffc414', -0.2, -0.36],
    ].forEach(([colour, x, turn]) => {
      const one = new Group();
      k.hose(
        one,
        colour,
        [
          [0, 1.16, 0.3],
          [0, 0.86, 0.02],
          [0, 0.48, -0.06],
          [0, 0.14, 0.12],
          [0, -0.06, 0.4],
        ],
        [0.08, 0.17, 0.2, 0.17, 0.07],
        14,
        26,
      );
      k.ball(one, 0.075, '#7a4a20', 0, -0.07, 0.42);
      one.position.x = x;
      one.rotation.x = -turn;
      one.position.y = 0.1;
      g.add(one);
    });
    k.hose(
      g,
      '#8a5a28',
      [
        [0, 1.2, 0.26],
        [0, 1.36, 0.36],
        [0, 1.48, 0.38],
      ],
      [0.13, 0.09, 0.08],
      10,
      10,
    );
  },
  // A fan with seven ribs.
  scallop(k, g) {
    for (let i = -3; i <= 3; i += 1) {
      const a = Math.PI / 2 + i * 0.36,
        far = 1.02 - Math.abs(i) * 0.07,
        y = 0.16 + Math.sin(a) * far,
        z = Math.cos(a) * far;
      k.hose(
        g,
        i % 2 ? '#ffd3e6' : '#ff7fb6',
        [
          [0, 0.16, 0],
          [0.08, (y + 0.16) / 2, z / 2],
          [0, y, z],
        ],
        [0.07, 0.15, 0.19],
        14,
        12,
      );
      k.ball(g, 0.19, i % 2 ? '#ffd3e6' : '#ff7fb6', 0, y, z);
    }
    k.egg(g, '#ff5f9f', [0.02, 0.14, 0], [0.3, 0.3, 0.62]);
    face(k, g, 0.24, 0.62, 0.06);
  },
  bluewhale(k, g) {
    k.egg(g, '#3f9bff', [0, 0.62, 0], [1.1, 1.06, 1.36]);
    k.egg(g, '#dff1ff', [0.12, 0.4, 0], [1, 0.66, 1.1]);
    for (const s of [-1, 1]) {
      k.egg(g, '#2b7fe0', [0.1, 0.34, s * 0.74], [0.3, 0.16, 0.5], 0);
      k.egg(g, '#2b7fe0', [-0.3, 1.2, s * 0.26], [0.2, 0.3, 0.5], 0);
      k.hose(
        g,
        '#8fe3ff',
        [
          [0, 1.1, 0],
          [0, 1.42, s * 0.05],
          [0, 1.52, s * 0.24],
        ],
        [0.06, 0.06, 0.08],
        10,
        12,
      );
      k.ball(g, 0.1, '#8fe3ff', 0, 1.5, s * 0.26);
    }
    face(k, g, 0.55, 0.76, 0.075);
  },
  daisy(k, g) {
    for (let i = 0; i < 7; i += 1) {
      const a = (i * Math.PI * 2) / 7;
      k.egg(g, i % 2 ? '#ff5fa8' : '#ff86c0', [0, 0.92 + Math.sin(a) * 0.42, Math.cos(a) * 0.42], [0.2, 0.46, 0.46]);
    }
    k.ball(g, 0.3, '#ffd23c', 0.06, 0.92, 0);
    k.hose(
      g,
      '#3da84a',
      [
        [0, 0.6, 0],
        [0, 0.3, 0.03],
        [0, 0, 0],
      ],
      [0.09, 0.09, 0.1],
      12,
      8,
    );
    for (const s of [-1, 1]) k.egg(g, '#52c25c', [0, 0.16, s * 0.24], [0.14, 0.2, 0.46]);
    face(k, g, 0.33, 0.97, 0.05);
  },
  mitten(k, g) {
    k.egg(g, '#ff4d5e', [0, 0.82, 0], [0.56, 1.06, 0.86]);
    k.drum(g, 0.38, 0.36, 0.5, '#ff4d5e', 0, 0.42, 0, 28);
    k.hose(
      g,
      '#ff4d5e',
      [
        [0, 0.5, 0.28],
        [0, 0.72, 0.52],
        [0, 0.92, 0.6],
      ],
      [0.17, 0.17, 0.16],
      14,
      12,
    );
    k.ball(g, 0.16, '#ff4d5e', 0, 0.94, 0.6);
    k.hoop(g, 0.36, 0.12, '#ffffff', 0, 0.18, 0).rotation.x = Math.PI / 2;
    k.ball(g, 0.12, '#ffffff', 0.27, 0.86, 0);
  },
  ringplanet(k, g) {
    k.ball(g, 0.56, '#ff6fae', 0, 0.66, 0);
    [
      [0.84, 0.5, '#ff93c4'],
      [0.5, 0.52, '#e9529a'],
    ].forEach(([y, r, colour]) => {
      const band = k.hoop(g, r, 0.05, colour, 0, y, 0);
      band.rotation.x = Math.PI / 2;
    });
    const ring = k.hoop(g, 0.84, 0.085, '#ffd23c', 0, 0.66, 0);
    ring.rotation.set(Math.PI / 2 - 0.35, 0.3, 0);
    face(k, g, 0.52, 0.72, 0.06);
  },
};
export const isNumber = (id) => Boolean(NUMBERS[id]);
export function buildToy(k, id, seed = 0) {
  if (!NUMBERS[id] && !OWN[id]) return buildPop(k, id, seed);
  const g = new Group();
  if (OWN[id]) {
    OWN[id](k, g);
    return g;
  }
  const [colour, ...lines] = NUMBERS[id];
  lines.forEach((line) => {
    k.hose(
      g,
      colour,
      line.map(([x, y]) => [0, y + 0.18, -x]),
      line.map(() => 0.17),
      14,
      40,
    );
    for (const [x, y] of [line[0], line.at(-1)]) k.ball(g, 0.17, colour, 0, y + 0.18, -x);
  });
  return g;
}
