import { Group } from 'three';
import { INK, TAU } from './questKit.js';

const STONE = '#dcb98c',
  DARK = '#bd9567',
  GOLD = '#f2b632',
  BRICK = '#c9553f',
  BARK = '#7d5a3d',
  GREEN = ['#4d9f3f', '#65b84f', '#3c8736'];
// A clock face looking towards +z. The hands only turn when it is mended.
function dial(k, g, r, going) {
  const d = k.drum(g, r, r, 0.06, '#fffdf2', 0, 0, 0, 26);
  d.rotation.x = Math.PI / 2;
  k.hoop(g, r, r * 0.1, GOLD, 0, 0, 0.03);
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * TAU,
      m = k.box(g, r * 0.07, r * (i % 3 ? 0.14 : 0.24), 0.02, INK, Math.sin(a) * r * 0.78, Math.cos(a) * r * 0.78, 0.045, 0.005);
    m.rotation.z = -a;
  }
  for (const [long, fat, at, speed] of [
    [0.7, 0.07, 1.1, 2.4],
    [0.46, 0.1, 4.2, 0.5],
  ]) {
    const turner = new Group();
    turner.rotation.y = -Math.PI / 2;
    g.add(turner);
    const hand = k.part(g, [0, 0, 0], null);
    turner.add(hand);
    if (going) hand.userData.spin = speed;
    else hand.rotation.x = at;
    k.box(hand, 0.02, r * long, r * fat, INK, 0.07, r * long * 0.42, 0, 0.005);
  }
  k.ball(g, r * 0.09, GOLD, 0, 0, 0.08);
}
const face = (k, g, at, turn, r, going) => {
  const one = new Group();
  one.position.set(...at);
  one.rotation.y = turn;
  g.add(one);
  dial(k, one, r, going);
  (g.userData.wheels ??= []).push(...(one.userData.wheels ?? []));
};
const tower = (going) => (k, g) => {
  k.box(g, 1.5, 0.26, 1.5, DARK, 0, 0.13, 0, 0.05);
  k.box(g, 1.12, 2.9, 1.12, STONE, 0, 1.7, 0, 0.04);
  for (const s of [-1, 1]) for (const t of [-1, 1]) k.box(g, 0.16, 3, 0.16, DARK, s * 0.56, 1.72, t * 0.56, 0.03);
  for (const y of [0.95, 1.75, 2.5])
    for (const o of [-0.24, 0, 0.24]) {
      k.box(g, 0.1, 0.44, 0.03, '#5d6f94', o, y, 0.565, 0.01);
      k.box(g, 0.03, 0.44, 0.1, '#5d6f94', 0.565, y, o, 0.01);
    }
  k.box(g, 1.4, 0.14, 1.4, DARK, 0, 3.16, 0, 0.04);
  k.box(g, 1.3, 1.24, 1.3, '#eccf9f', 0, 3.84, 0, 0.05);
  k.box(g, 1.44, 0.14, 1.44, GOLD, 0, 4.5, 0, 0.04);
  face(k, g, [0, 3.84, 0.67], 0, 0.5, going);
  face(k, g, [0.67, 3.84, 0], Math.PI / 2, 0.5, going);
  const roof = k.cone(g, 0.98, 0.9, '#5b6f8c', 0, 5, 0, 4);
  roof.rotation.y = Math.PI / 4;
  k.box(g, 0.62, 0.34, 0.62, GOLD, 0, 5.38, 0, 0.04);
  const top = k.cone(g, 0.5, 0.9, '#5b6f8c', 0, 5.98, 0, 4);
  top.rotation.y = Math.PI / 4;
  k.ball(g, 0.08, GOLD, 0, 6.46, 0);
};
const keep = (k, g, x, z, h, r = 0.5, top = true) => {
  k.drum(g, r, r * 1.08, h, STONE, x, h / 2, z, 16);
  if (!top) return;
  k.drum(g, r * 1.2, r * 1.06, 0.2, DARK, x, h + 0.06, z, 16);
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * TAU;
    k.box(g, 0.2, 0.24, 0.2, STONE, x + Math.cos(a) * r, h + 0.26, z + Math.sin(a) * r, 0.03);
  }
  k.box(g, 0.1, 0.34, 0.05, INK, x, h * 0.68, z + r * 1.02, 0.02);
};
const fort = (whole) => (k, g) => {
  k.egg(g, '#5fb04a', [0, -0.08, 0], [5.4, 0.5, 4.2]);
  for (const [x, z, w, d] of [
    [0, -0.95, 2.9, 0.34],
    [-1.4, 0, 0.34, 1.9],
    [1.4, 0, 0.34, 1.9],
  ])
    k.box(g, w, 1.15, d, STONE, x, 0.66, z, 0.04);
  // The front wall, with the gate. When it is broken there are gaps in it.
  for (const s of [-1, 1])
    k.box(g, 0.98, whole ? 1.15 : s > 0 ? 0.5 : 0.86, 0.34, STONE, s * 0.94, whole ? 0.66 : s > 0 ? 0.33 : 0.51, 0.95, 0.04);
  k.box(g, 0.94, 0.36, 0.38, DARK, 0, 1.12, 0.95, 0.04);
  k.box(g, 0.84, 0.86, 0.12, '#7d5230', 0, 0.55, 0.95, 0.04);
  for (const x of [-0.24, 0, 0.24]) k.box(g, 0.05, 0.86, 0.04, '#5d3b20', x, 0.55, 1.03, 0.01);
  k.ball(g, 0.05, GOLD, 0.12, 0.55, 1.07);
  if (whole) for (const x of [-1.05, -0.7, 0.7, 1.05]) k.box(g, 0.2, 0.22, 0.34, STONE, x, 1.33, 0.95, 0.03);
  keep(k, g, -1.4, 0.95, 1.9);
  keep(k, g, 1.4, 0.95, whole ? 1.9 : 0.8, 0.5, whole);
  keep(k, g, -1.4, -0.95, 1.9);
  keep(k, g, 1.4, -0.95, 1.9);
  k.box(g, 1.2, 2.3, 1, '#e6c69a', 0, 1.2, -0.5, 0.05);
  for (const x of [-0.45, -0.15, 0.15, 0.45]) k.box(g, 0.18, 0.24, 1, STONE, x, 2.44, -0.5, 0.03);
  for (const x of [-0.3, 0.3]) k.box(g, 0.16, 0.36, 0.04, INK, x, 1.8, 0.01, 0.03);
  for (const [x, z, y, c] of [
    [0, -0.5, 2.4, '#e8483f'],
    ...(whole
      ? [
          [-1.4, 0.95, 2, '#4a90f0'],
          [1.4, 0.95, 2, '#4a90f0'],
        ]
      : []),
  ]) {
    k.limb(g, '#6b5a4a', [x, y, z], [x, y + 0.95, z], 0.03);
    const flag = k.part(g, [x, y + 0.75, z], ['y', 0.3, 3, x]);
    k.box(flag, 0.5, 0.3, 0.03, c, 0.26, 0, 0, 0.01);
  }
  if (!whole)
    for (const [x, z, s] of [
      [1.9, 1.7, 0.3],
      [1.1, 1.6, 0.24],
      [2.2, 1.1, 0.22],
    ]) {
      const m = k.box(g, s * 1.3, s, s, STONE, x, 0.24, z, 0.04);
      m.rotation.y = x * 3;
    }
};
const light = (on) => (k, g) => {
  for (const [x, z, s] of [
    [-0.8, 0.5, 0.5],
    [0.85, 0.4, 0.55],
    [0.3, 0.85, 0.42],
    [-0.5, -0.7, 0.5],
    [0.75, -0.6, 0.45],
  ])
    k.rock(g, s, '#8f96a3', x, 0.14, z);
  for (let i = 0; i < 5; i += 1)
    k.drum(g, 0.66 - (i + 1) * 0.055, 0.66 - i * 0.055, 0.56, i % 2 ? '#ffffff' : '#e8483f', 0, 0.4 + i * 0.56, 0, 24);
  k.box(g, 0.34, 0.6, 0.08, '#3c5a86', 0.12, 0.44, 0.62, 0.05);
  for (const y of [1.4, 2.4]) k.box(g, 0.18, 0.26, 0.06, '#3c5a86', 0.06, y, 0.66 - y * 0.09, 0.03);
  k.drum(g, 0.6, 0.5, 0.12, '#39425f', 0, 2.98, 0, 24);
  k.hoop(g, 0.56, 0.025, '#39425f', 0, 3.2, 0).rotation.x = Math.PI / 2;
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * TAU;
    k.limb(g, '#39425f', [Math.cos(a) * 0.56, 3, Math.sin(a) * 0.56], [Math.cos(a) * 0.56, 3.2, Math.sin(a) * 0.56], 0.02);
  }
  k.drum(g, 0.32, 0.32, 0.56, on ? k.paint('#fff3a0', true) : '#8b97ad', 0, 3.32, 0, 18);
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * TAU;
    k.limb(g, '#39425f', [Math.cos(a) * 0.33, 3.04, Math.sin(a) * 0.33], [Math.cos(a) * 0.33, 3.6, Math.sin(a) * 0.33], 0.02);
  }
  k.cone(g, 0.46, 0.4, '#e8483f', 0, 3.8, 0, 20);
  k.ball(g, 0.07, GOLD, 0, 4.03, 0);
  if (on) {
    const ray = k.part(g, [0, 3.32, 0], ['y', 0.7, 0.9, 0]);
    for (const s of [-1, 1]) {
      const m = k.cone(ray, 0.3, 1.5, k.paint('#fff6bd', true), s * 1.05, 0, 0, 14);
      m.rotation.z = (s * Math.PI) / 2;
    }
  }
};

// Everything stands on y = 0 and shows its front to +x and +z.
export const UK = {
  clocktower: tower(false),
  clockgoing: tower(true),
  castle: fort(true),
  brokencastle: fort(false),
  lighthouse: light(false),
  lighthouseon: light(true),
  castlestone(k, g) {
    const m = k.box(g, 0.86, 0.56, 0.6, STONE, 0, 0.3, 0, 0.08);
    m.rotation.y = 0.2;
    k.box(g, 0.4, 0.05, 0.3, '#ecd2aa', -0.05, 0.585, 0, 0.02).rotation.y = 0.2;
  },
  key(k, g) {
    k.hoop(g, 0.26, 0.085, GOLD, 0, 0.92, 0);
    k.limb(g, GOLD, [0, 0.66, 0], [0, 0.06, 0], 0.075);
    for (const y of [0.12, 0.3]) k.box(g, 0.26, 0.11, 0.1, GOLD, 0.15, y, 0, 0.02);
  },
  bell(k, g) {
    k.turned(
      g,
      'bell',
      GOLD,
      [
        [0.62, 0.08],
        [0.56, 0.2],
        [0.4, 0.42],
        [0.34, 0.78],
        [0.2, 0.98],
        [0, 1.02],
      ],
      26,
    );
    k.hoop(g, 0.6, 0.05, '#c98f1e', 0, 0.12, 0).rotation.x = Math.PI / 2;
    k.hoop(g, 0.13, 0.045, '#8a6a2a', 0, 1.12, 0);
    k.ball(g, 0.14, '#8a6a2a', 0, 0.06, 0);
  },
  // Ways to tell the time, oldest first.
  sundial(k, g) {
    k.drum(g, 0.42, 0.5, 0.14, '#a9aebb', 0, 0.07, 0, 20);
    k.drum(g, 0.2, 0.28, 0.6, '#c3c8d3', 0, 0.42, 0, 16);
    k.drum(g, 0.62, 0.56, 0.12, '#a9aebb', 0, 0.78, 0, 24);
    k.drum(g, 0.54, 0.54, 0.03, '#d9b45c', 0, 0.86, 0, 24);
    for (let i = 0; i < 9; i += 1) {
      const a = (i / 8) * Math.PI;
      k.box(g, 0.05, 0.03, 0.05, INK, Math.cos(a) * 0.44, 0.88, Math.sin(a) * 0.44, 0.01);
    }
    k.hose(
      g,
      '#8a6a2a',
      [
        [0.12, 0.86, -0.3],
        [-0.02, 1.12, -0.16],
        [-0.16, 1.32, 0],
      ],
      [0.05, 0.05, 0.03],
      7,
      8,
    );
    const s = k.box(g, 0.5, 0.012, 0.09, '#6d5520', 0.22, 0.885, 0.18, 0.004);
    s.rotation.y = -0.7;
  },
  grandclock(k, g) {
    const w = '#8a4f28';
    k.box(g, 0.9, 0.3, 0.5, w, 0, 0.15, 0, 0.05);
    k.box(g, 0.62, 1.2, 0.4, w, 0, 0.86, 0, 0.04);
    k.box(g, 0.4, 0.9, 0.06, '#3a2314', 0, 0.86, 0.19, 0.03);
    k.box(g, 0.84, 0.8, 0.48, w, 0, 1.8, 0, 0.06);
    const roof = k.egg(g, w, [0, 2.2, 0], [0.86, 0.34, 0.46]);
    roof.rotation.y = 0;
    face(k, g, [0, 1.8, 0.27], 0, 0.3, false);
    const swing = k.part(g, [0, 1.25, 0.24], ['z', 0.24, 3, 0]);
    k.limb(swing, GOLD, [0, 0, 0], [0, -0.55, 0], 0.02);
    const bob = k.drum(swing, 0.11, 0.11, 0.04, GOLD, 0, -0.6, 0, 18);
    bob.rotation.x = Math.PI / 2;
  },
  digiclock(k, g) {
    k.box(g, 1.5, 0.82, 0.5, '#39425f', 0, 0.45, 0, 0.14);
    k.box(g, 1.24, 0.52, 0.04, '#101624', 0, 0.47, 0.25, 0.04);
    const on = k.paint('#6dff9a', true),
      bar = (x, y, up) => k.box(g, up ? 0.045 : 0.15, up ? 0.15 : 0.045, 0.03, on, x, y, 0.285, 0.01),
      SEG = [
        [0, 0.17, 0],
        [0.09, 0.085, 1],
        [0.09, -0.085, 1],
        [0, -0.17, 0],
        [-0.09, -0.085, 1],
        [-0.09, 0.085, 1],
        [0, 0, 0],
      ];
    [
      ['1', -0.44],
      ['2', -0.16],
      ['4', 0.18],
      ['5', 0.46],
    ].forEach(([n, x]) =>
      ({ 1: [1, 2], 2: [0, 1, 6, 4, 3], 4: [5, 6, 1, 2], 5: [0, 5, 6, 2, 3] })[n].forEach((i) =>
        bar(x + SEG[i][0], 0.47 + SEG[i][1], SEG[i][2]),
      ),
    );
    for (const y of [0.4, 0.54]) k.ball(g, 0.025, '#6dff9a', 0.01, y, 0.285, true);
    k.box(g, 0.4, 0.1, 0.2, '#ff5d6c', 0, 0.88, 0, 0.04);
  },
  // From a sheep to a jumper.
  wool(k, g) {
    for (const [x, y, z, s] of [
      [-0.3, 0.26, 0, 0.28],
      [0.3, 0.26, 0.06, 0.28],
      [0, 0.28, 0.24, 0.27],
      [0, 0.26, -0.24, 0.26],
      [-0.12, 0.56, 0.02, 0.27],
      [0.2, 0.54, 0, 0.24],
      [0.02, 0.74, 0.02, 0.18],
    ])
      k.ball(g, s, '#fbf3e3', x, y, z);
    for (const [x, y, z] of [
      [-0.4, 0.4, 0.2],
      [0.14, 0.44, 0.42],
      [0.4, 0.46, 0.2],
      [-0.06, 0.72, 0.18],
    ])
      k.hoop(g, 0.08, 0.025, '#e0d0b4', x, y, z);
  },
  jumper(k, g) {
    const c = '#4a90f0',
      d = '#ffffff';
    k.box(g, 0.94, 1, 0.38, c, 0, 0.62, 0, 0.14);
    for (const s of [-1, 1]) {
      k.limb(g, c, [s * 0.38, 0.96, 0], [s * 0.78, 0.34, 0], 0.16);
      k.egg(g, d, [s * 0.82, 0.24, 0], [0.34, 0.2, 0.34], s * 0.5);
    }
    k.box(g, 0.96, 0.14, 0.4, d, 0, 0.14, 0, 0.05);
    const neck = k.hoop(g, 0.19, 0.07, d, 0, 1.12, 0);
    neck.rotation.x = Math.PI / 2;
    for (let i = 0; i < 5; i += 1) k.box(g, 0.1, 0.1, 0.04, d, -0.34 + i * 0.17, 0.72 + (i % 2) * 0.1, 0.185, 0.02);
  },
  // Food, homes and clothes.
  beetle(k, g) {
    k.egg(g, '#2f4a9f', [-0.08, 0.3, 0], [0.92, 0.5, 0.68]);
    k.egg(g, '#6f8fe0', [-0.12, 0.46, 0.16], [0.44, 0.16, 0.14]);
    k.egg(g, '#1c2650', [0.42, 0.26, 0], [0.34, 0.32, 0.44]);
    k.eyes(g, 0.54, 0.32, 0.11, 0.06);
    for (const s of [-1, 1]) {
      for (const x of [-0.34, -0.04, 0.24])
        k.hose(
          g,
          '#1c2650',
          [
            [x, 0.24, s * 0.26],
            [x + 0.02, 0.26, s * 0.48],
            [x - 0.02, 0.02, s * 0.58],
          ],
          [0.045, 0.04, 0.025],
          6,
          8,
        );
      k.hose(
        g,
        '#1c2650',
        [
          [0.54, 0.38, s * 0.08],
          [0.72, 0.56, s * 0.18],
          [0.84, 0.54, s * 0.26],
        ],
        [0.025, 0.022, 0.03],
        6,
        8,
      );
    }
  },
  logpile(k, g) {
    for (const [x, y, l, r] of [
      [-0.6, 0.26, 2.2, 0.27],
      [0, 0.26, 2.4, 0.28],
      [0.6, 0.26, 2.2, 0.26],
      [-0.3, 0.7, 2.1, 0.25],
      [0.32, 0.7, 2.2, 0.25],
      [0, 1.1, 1.9, 0.23],
    ]) {
      const m = k.drum(g, r, r, l, BARK, 0, y, x - 0.6, 14);
      m.rotation.z = Math.PI / 2;
      for (const s of [-1, 1]) {
        const e = k.drum(g, r * 0.86, r * 0.86, 0.03, '#e3bd84', (s * l) / 2, y, x - 0.6, 14);
        e.rotation.z = Math.PI / 2;
      }
    }
    for (let i = 0; i < 16; i += 1) {
      const a = i * 2.4;
      k.egg(
        g,
        ['#d98a2b', '#c9622b', '#e2b03a'][i % 3],
        [Math.cos(a) * (0.5 + (i % 5) * 0.2), 0.1 + (i % 4) * 0.32, 0.2 + Math.abs(Math.sin(a)) * 0.35 - (i % 4) * 0.22],
        [0.42, 0.1, 0.28],
        a,
      );
    }
    k.egg(g, '#2a1c12', [0.1, 0.2, 0.2], [0.72, 0.52, 0.2]);
  },
  armour(k, g) {
    const m = '#b9c4d6',
      d = '#8794ab';
    k.egg(g, m, [0, 0.62, 0], [0.9, 0.96, 0.56]);
    k.box(g, 0.06, 0.8, 0.06, d, 0, 0.62, 0.27, 0.02);
    for (const s of [-1, 1]) {
      k.ball(g, 0.23, d, s * 0.46, 0.94, 0);
      k.limb(g, m, [s * 0.5, 0.82, 0], [s * 0.62, 0.36, 0.06], 0.11);
    }
    k.egg(g, m, [0, 1.36, 0], [0.56, 0.64, 0.56]);
    k.box(g, 0.44, 0.07, 0.1, INK, 0, 1.4, 0.24, 0.02);
    for (const x of [-0.12, 0, 0.12]) k.box(g, 0.03, 0.14, 0.05, d, x, 1.22, 0.26, 0.01);
    k.hose(
      g,
      '#e8483f',
      [
        [0, 1.64, 0.06],
        [0, 1.94, -0.04],
        [0, 1.76, -0.34],
      ],
      [0.06, 0.13, 0.03],
      8,
      12,
    );
    k.box(g, 0.8, 0.12, 0.5, '#6d5140', 0, 0.24, 0, 0.05);
  },
  swimring(k, g) {
    const m = k.hoop(g, 0.44, 0.19, '#ff5d6c', 0, 0.64, 0);
    m.rotation.y = 0;
    for (let i = 0; i < 4; i += 1) {
      const a = (i / 4) * TAU + 0.4;
      k.ball(g, 0.212, '#ffffff', Math.cos(a) * 0.44, 0.64 + Math.sin(a) * 0.44, 0);
    }
  },
  // For the scenery.
  oak(k, g) {
    k.hose(
      g,
      BARK,
      [
        [0, 0, 0],
        [0.06, 0.8, 0],
        [0, 1.5, 0],
      ],
      [0.3, 0.2, 0.17],
      9,
    );
    for (const s of [-1, 1])
      k.hose(
        g,
        BARK,
        [
          [0, 1.1, 0],
          [s * 0.4, 1.6, 0.1],
          [s * 0.7, 1.9, 0],
        ],
        [0.12, 0.1, 0.05],
        7,
      );
    for (const [x, y, z, w, i] of [
      [0, 2.35, 0, 1.9, 1],
      [0.8, 2, 0.2, 1.4, 0],
      [-0.8, 2.05, -0.1, 1.4, 0],
      [0.1, 2, 0.7, 1.3, 2],
      [0, 2.05, -0.7, 1.3, 2],
      [0.3, 2.8, 0, 1.2, 1],
    ])
      k.egg(g, GREEN[i], [x, y, z], [w, w * 0.72, w * 0.92]);
  },
  hedge(k, g) {
    for (let i = 0; i < 5; i += 1) k.egg(g, GREEN[i % 3], [-1.2 + i * 0.6, 0.34, (i % 2) * 0.1], [0.95, 0.82, 0.66]);
  },
  cottage(k, g) {
    k.box(g, 2.1, 1.2, 1.5, '#f7ecd6', 0, 0.6, 0, 0.05);
    for (const s of [-1, 1]) {
      const r = k.box(g, 2.4, 0.14, 1.24, '#a5623a', 0, 1.5, s * 0.44, 0.04);
      r.rotation.x = s * 0.72;
    }
    for (const x of [-1, 1]) {
      const w = k.cone(g, 0.72, 0.8, '#f7ecd6', x * 1.02, 1.5, 0, 4);
      w.scale.x = 0.06;
      w.rotation.y = 0;
    }
    k.box(g, 0.3, 0.7, 0.3, BRICK, 0.6, 1.95, -0.2, 0.03);
    k.box(g, 0.4, 0.76, 0.06, '#4a7fc4', 0, 0.38, 0.75, 0.03);
    for (const x of [-0.66, 0.66]) {
      k.box(g, 0.42, 0.4, 0.05, '#7fbde8', x, 0.7, 0.75, 0.02);
      k.box(g, 0.5, 0.1, 0.12, '#ff7ab0', x, 0.44, 0.78, 0.03);
    }
  },
  windmill(k, g) {
    k.drum(g, 0.62, 0.98, 2.7, '#f7ecd6', 0, 1.35, 0, 14);
    k.box(g, 0.44, 0.76, 0.1, '#4a7fc4', 0, 0.4, 0.93, 0.03);
    for (const y of [1.3, 2.1]) k.box(g, 0.26, 0.3, 0.1, '#7fbde8', 0, y, 0.94 - y * 0.115, 0.02);
    k.egg(g, '#5b6f8c', [0, 2.76, 0], [1.36, 1, 1.36]);
    for (let i = 0; i < 4; i += 1) {
      const a = (i / 4) * TAU + 0.4,
        m = new Group();
      m.position.set(0, 2.72, 0.84);
      m.rotation.z = a;
      g.add(m);
      k.box(m, 0.09, 1.9, 0.07, BARK, 0, 0.95, 0, 0.02);
      k.box(m, 0.42, 1.4, 0.04, '#ffffff', 0.24, 1.16, 0, 0.02);
    }
    k.ball(g, 0.15, GOLD, 0, 2.72, 0.92);
  },
  phonebox(k, g) {
    const c = '#d8343f';
    k.box(g, 0.7, 0.1, 0.7, '#8f96a3', 0, 0.05, 0, 0.02);
    k.box(g, 0.62, 1.5, 0.62, c, 0, 0.84, 0, 0.04);
    for (const y of [0.5, 0.8, 1.1, 1.36]) {
      k.box(g, 0.42, 0.22, 0.03, '#cfeaf7', 0, y, 0.31, 0.01);
      k.box(g, 0.03, 0.22, 0.42, '#cfeaf7', 0.31, y, 0, 0.01);
    }
    k.box(g, 0.68, 0.16, 0.68, c, 0, 1.64, 0, 0.04);
    k.box(g, 0.44, 0.09, 0.03, '#ffffff', 0, 1.64, 0.345, 0.01);
    k.egg(g, c, [0, 1.74, 0], [0.62, 0.26, 0.62]);
  },
  postbox(k, g) {
    const c = '#d8343f';
    k.drum(g, 0.26, 0.26, 0.12, INK, 0, 0.06, 0, 18);
    k.drum(g, 0.24, 0.24, 0.9, c, 0, 0.55, 0, 18);
    k.drum(g, 0.29, 0.27, 0.1, c, 0, 1.03, 0, 18);
    k.egg(g, c, [0, 1.08, 0], [0.5, 0.16, 0.5]);
    k.box(g, 0.26, 0.05, 0.05, INK, 0, 0.84, 0.23, 0.01);
    k.box(g, 0.18, 0.2, 0.03, '#ffffff', 0, 0.62, 0.24, 0.01);
  },
  cliff(k, g) {
    for (let i = 0; i < 6; i += 1) {
      const h = 1.1 + Math.sin(i * 2.1) * 0.16,
        m = k.box(g, 1.1, h, 1.1, i % 2 ? '#fbfaf2' : '#eeeadb', -2.6 + i * 1.04, h / 2, Math.sin(i * 1.7) * 0.22, 0.1);
      m.rotation.y = i * 0.5;
      k.egg(g, '#6fbf52', [-2.6 + i * 1.04, h, Math.sin(i * 1.7) * 0.22], [1.4, 0.3, 1.36]);
    }
  },
};
