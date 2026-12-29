// Big things that make a place: each one is (kit, group, seed), stands on the ground and looks towards +z.
import { odd } from './landPaint.js';

const TAU = Math.PI * 2,
  WOOD = '#a9713f',
  DARK = '#7d5233',
  STONE = '#d9d4c7',
  CREAM = '#fff4df';
const glow = (k, colour) => k.paint(colour, true);
function flag(k, g, x, y, z, colour = '#ff5d5d', tall = 1.2) {
  k.drum(g, 0.05, 0.05, tall, '#f4f6fb', x, y + tall / 2, z, 6);
  k.box(g, 0.8, 0.45, 0.06, colour, x + 0.42, y + tall - 0.25, z, 0.02);
}
export const LANDMARKS = Object.freeze({
  lighthouse(k, g) {
    for (let i = 0; i < 9; i += 1)
      k.rock(
        g,
        1.3 + odd(i) * 0.9,
        ['#9d9a94', '#b3aea3', '#8a8983'][i % 3],
        Math.cos(i * 0.7) * 2.7,
        0.2,
        Math.sin(i * 0.7) * 2.5,
      );
    for (let i = 0; i < 6; i += 1)
      k.drum(g, 1.62 - i * 0.13, 1.75 - i * 0.13, 1.7, i % 2 ? '#ffffff' : '#ee4b4b', 0, 1.6 + i * 1.7, 0, 20);
    k.drum(g, 1.5, 1.3, 0.3, '#34406b', 0, 11.1, 0, 20);
    k.drum(g, 0.75, 0.75, 1.5, glow(k, '#fff1a0'), 0, 12, 0, 16);
    k.cone(g, 1.25, 1.2, '#ee4b4b', 0, 13.3, 0, 18);
    k.ball(g, 0.2, '#ffd23c', 0, 14, 0);
    k.box(g, 0.8, 1.5, 0.2, DARK, 0, 1.5, 1.72, 0.1);
  },
  sailboat(k, g, seed = 0) {
    const c = ['#ff5d5d', '#ffd23c', '#4aa3ff', '#ff8fc0'][Math.floor(odd(seed) * 4)];
    k.egg(g, '#ffffff', [0, 0.25, 0], [5, 1.3, 1.9]);
    k.box(g, 3.6, 0.2, 1.2, WOOD, 0, 0.72, 0, 0.08);
    k.drum(g, 0.08, 0.1, 5.2, DARK, 0, 3.2, 0, 8);
    for (let i = 0; i < 7; i += 1)
      k.box(g, 2.4 - i * 0.33, 0.64, 0.08, i % 2 ? '#ffffff' : c, 1.32 - i * 0.165, 1.6 + i * 0.6, 0, 0.02);
    for (let i = 0; i < 5; i += 1) k.box(g, 1.5 - i * 0.28, 0.64, 0.08, '#ffffff', -0.88 + i * 0.14, 1.6 + i * 0.6, 0, 0.02);
    flag(k, g, 0, 5.4, 0, c, 0.7);
  },
  windmill(k, g, seed = 0) {
    const cap = ['#c8553d', '#4f7fe0'][Math.floor(odd(seed) * 2)];
    k.drum(g, 1.35, 2.1, 5.6, CREAM, 0, 2.8, 0, 16);
    k.drum(g, 2.2, 2.3, 0.7, STONE, 0, 0.3, 0, 16);
    k.cone(g, 1.7, 1.7, cap, 0, 6.4, 0, 16);
    k.box(g, 0.95, 1.7, 0.2, WOOD, 0, 1.3, 1.95, 0.1);
    for (const y of [3.2, 4.6]) k.box(g, 0.6, 0.7, 0.2, '#8fd0ff', 0, y, 1.72 - (y - 3) * 0.13, 0.08);
    const hub = k.part ? k.part(g, [0, 5.4, 1.75], ['z', 9, 0.5, 0]) : g;
    k.ball(hub, 0.34, DARK, 0, 0, 0);
    for (let i = 0; i < 4; i += 1) {
      const a = (i / 4) * TAU + 0.4,
        [x, y] = [Math.cos(a), Math.sin(a)];
      k.limb(hub, DARK, [0, 0, 0.05], [x * 3.7, y * 3.7, 0.05], 0.08);
      const sail = k.box(hub, 2.6, 0.85, 0.07, '#ffffff', x * 2.3 - y * 0.42, y * 2.3 + x * 0.42, 0.02, 0.03);
      sail.rotation.z = a;
    }
  },
  barn(k, g) {
    k.box(g, 6, 3.4, 4.6, '#d9483f', 0, 1.7, 0, 0.12);
    for (const s of [-1, 1]) {
      const roof = k.box(g, 4.1, 0.3, 5.2, '#7a4a3a', s * 1.62, 4.25, 0, 0.08);
      roof.rotation.z = -s * 0.62;
    }
    for (let i = 0; i < 4; i += 1) k.box(g, 5 - i * 1.45, 0.56, 4.4, '#d9483f', 0, 3.4 + i * 0.44, 0, 0.04);
    k.box(g, 2.3, 2.5, 0.16, CREAM, 0, 1.25, 2.33, 0.06);
    k.box(g, 1.95, 2.2, 0.2, '#b93930', 0, 1.15, 2.35, 0.05);
    for (const s of [-1, 1]) k.box(g, 2.8, 0.16, 0.22, CREAM, 0, 1.15, 2.38, 0.04).rotation.z = s * 0.84;
    k.box(g, 0.9, 0.9, 0.2, CREAM, 0, 3.6, 2.33, 0.05);
    k.drum(g, 1.1, 1.1, 5.6, '#cfd6e4', 4.4, 2.8, -0.6, 18);
    k.ball(g, 1.1, '#aeb8cc', 4.4, 5.6, -0.6);
  },
  // A row of things growing on a field, about 10 wide and 6 deep.
  field(k, g, seed = 0) {
    const crop = Math.floor(odd(seed) * 3);
    for (let r = 0; r < 5; r += 1) {
      k.box(g, 10, 0.24, 0.8, ['#a9713f', '#8d5e36', '#b98a4a'][crop], 0, 0.05, r * 1.4 - 2.8, 0.1);
      for (let i = 0; i < 9; i += 1) {
        const x = i * 1.12 - 4.5,
          z = r * 1.4 - 2.8;
        if (crop === 0) k.egg(g, '#5dbb4a', [x, 0.4, z], [0.75, 0.6, 0.7]);
        else if (crop === 1) k.egg(g, '#ff9132', [x, 0.42, z], [0.8, 0.66, 0.8]);
        else k.egg(g, '#f4c63d', [x, 0.75, z], [0.5, 1.3, 0.5]);
      }
    }
  },
  bridge(k, g) {
    for (let i = 0; i < 9; i += 1) {
      const t = i / 8 - 0.5,
        y = 1.5 * (1 - (t * 2) ** 2) + 0.2;
      k.box(g, 1, 0.24, 2.6, '#e2564c', t * 8, y, 0, 0.05).rotation.z = -t * 1.45;
      if (i % 2 === 0) for (const z of [-1.2, 1.2]) k.drum(g, 0.1, 0.1, 1.1, '#b93930', t * 8, y + 0.6, z, 8);
    }
    for (const z of [-1.2, 1.2])
      k.hose(
        g,
        '#e2564c',
        [
          [-4, 1.2, z],
          [-2, 2.4, z],
          [0, 2.85, z],
          [2, 2.4, z],
          [4, 1.2, z],
        ],
        [0.1, 0.1],
        6,
        14,
      );
  },
  pagoda(k, g) {
    k.box(g, 5.4, 0.7, 5.4, STONE, 0, 0.35, 0, 0.1);
    for (let i = 0; i < 4; i += 1) {
      const w = 3.7 - i * 0.62,
        y = 0.7 + i * 2.1;
      k.box(g, w, 1.6, w, i % 2 ? '#fff4df' : '#ffe9d8', 0, y + 0.8, 0, 0.08);
      for (const [x, z] of [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ])
        k.drum(g, 0.13, 0.13, 1.7, '#d6493f', (x * w) / 2, y + 0.85, (z * w) / 2, 8);
      const roof = k.cone(g, w * 1.03, 0.85, '#3e6b8f', 0, y + 1.95, 0, 4);
      roof.rotation.y = Math.PI / 4;
      k.box(g, 0.8, 1, 0.1, '#d6493f', 0, y + 0.6, w / 2 + 0.03, 0.04);
    }
    k.cone(g, 0.16, 1.7, '#ffd23c', 0, 9.6, 0, 10);
  },
  lantern(k, g) {
    k.drum(g, 0.35, 0.45, 0.4, STONE, 0, 0.2, 0, 10);
    k.drum(g, 0.14, 0.18, 1.1, STONE, 0, 0.9, 0, 8);
    k.box(g, 0.7, 0.6, 0.7, glow(k, '#ffe7a0'), 0, 1.75, 0, 0.08);
    k.cone(g, 0.75, 0.5, '#9d9a94', 0, 2.3, 0, 4).rotation.y = Math.PI / 4;
  },
  peak(k, g, seed = 0) {
    const s = 1 + odd(seed) * 0.35;
    k.cone(g, 9 * s, 14 * s, '#8ea3c4', 0, 6.6 * s, 0, 7).rotation.y = seed;
    k.cone(g, 4.7 * s, 7.2 * s, '#ffffff', 0, 10.4 * s, 0, 7).rotation.y = seed;
    k.cone(g, 5.6 * s, 7.4 * s, '#a4b6d2', 6.2 * s, 3 * s, 1.6, 6).rotation.y = seed + 1;
    k.cone(g, 2.6 * s, 3.4 * s, '#ffffff', 6.2 * s, 5.2 * s, 1.6, 6).rotation.y = seed + 1;
  },
  igloo(k, g) {
    k.ball(g, 2, '#eef6ff', 0, 0, 0);
    for (const y of [0.55, 1.15]) {
      const r = Math.sqrt(4 - y * y);
      k.hoop(g, r, 0.05, '#c3dcf2', 0, y, 0).rotation.x = Math.PI / 2;
    }
    const door = k.drum(g, 0.95, 0.95, 1.7, '#dcebfa', 0, 0.35, 2, 16);
    door.rotation.x = Math.PI / 2;
    const dark = k.drum(g, 0.66, 0.66, 0.1, '#33517c', 0, 0.35, 2.84, 16);
    dark.rotation.x = Math.PI / 2;
  },
  snowman(k, g) {
    k.ball(g, 0.85, '#ffffff', 0, 0.7, 0);
    k.ball(g, 0.62, '#ffffff', 0, 1.8, 0);
    k.ball(g, 0.45, '#ffffff', 0, 2.65, 0);
    for (const x of [-0.16, 0.16]) k.ball(g, 0.06, '#24305c', x, 2.75, 0.42);
    k.cone(g, 0.09, 0.45, '#ff8a2e', 0, 2.62, 0.6, 8).rotation.x = Math.PI / 2;
    k.drum(g, 0.5, 0.52, 0.22, '#e2564c', 0, 2.27, 0, 14);
    k.drum(g, 0.55, 0.55, 0.08, '#24305c', 0, 3, 0, 14);
    k.drum(g, 0.34, 0.36, 0.5, '#24305c', 0, 3.25, 0, 14);
    for (const s of [-1, 1]) k.limb(g, DARK, [s * 0.5, 1.9, 0], [s * 1.35, 2.35, 0], 0.05);
  },
  lodge(k, g) {
    k.box(g, 5, 2.4, 4, WOOD, 0, 1.2, 0, 0.1);
    for (let i = 0; i < 5; i += 1) k.box(g, 5.16, 0.1, 4.16, DARK, 0, 0.4 + i * 0.45, 0, 0.03);
    for (let i = 0; i < 4; i += 1) k.box(g, 4.8 - i * 1.15, 0.6, 3.9, '#bb8450', 0, 2.6 + i * 0.52, 0, 0.04);
    for (const s of [-1, 1]) {
      k.box(g, 3.9, 0.34, 5, DARK, s * 1.55, 3.55, 0, 0.08).rotation.z = -s * 0.7;
      k.box(g, 3.8, 0.34, 4.9, '#ffffff', s * 1.6, 3.82, 0, 0.14).rotation.z = -s * 0.7;
      k.box(g, 1, 1, 0.14, glow(k, '#ffe08a'), s * 1.5, 1.35, 2.06, 0.06);
    }
    k.box(g, 1, 1.7, 0.16, '#e2564c', 0, 0.9, 2.08, 0.06);
    k.box(g, 0.7, 1.9, 0.7, '#9d9a94', 1.6, 4.5, -0.8, 0.06);
  },
  umbrella(k, g, seed = 0) {
    const c = ['#ff5d5d', '#ffb02e', '#4aa3ff', '#ff8fc0'][Math.floor(odd(seed) * 4)];
    k.drum(g, 0.07, 0.07, 2.5, '#ffffff', 0, 1.25, 0, 8);
    k.cone(g, 1.75, 0.8, c, 0, 2.6, 0, 14);
    k.cone(g, 1, 0.52, '#ffffff', 0, 2.8, 0, 14);
    k.box(g, 0.95, 0.07, 2, ['#5ad1c0', '#ffd23c', '#b48cff'][Math.floor(odd(seed + 3) * 3)], 1.35, 0.06, 0.2, 0.03);
    k.ball(g, 0.33, '#ffffff', -1.1, 0.3, 0.9);
  },
  sandcastle(k, g) {
    k.box(g, 2, 0.9, 2, '#e8c37f', 0, 0.4, 0, 0.08);
    for (const [x, z] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ]) {
      k.drum(g, 0.42, 0.52, 1.5, '#f0d090', x, 0.7, z, 12);
      k.cone(g, 0.5, 0.6, '#e8c37f', x, 1.7, z, 12);
    }
    k.drum(g, 0.6, 0.7, 1.1, '#f0d090', 0, 1.3, 0, 12);
    flag(k, g, 0, 1.8, 0);
  },
  castle(k, g) {
    const wall = '#f3e9ff',
      roof = '#8d5cf6';
    k.box(g, 7, 3.6, 4, wall, 0, 1.8, 0, 0.1);
    for (let i = 0; i < 8; i += 1) k.box(g, 0.55, 0.55, 0.55, wall, i * 0.93 - 3.25, 3.8, 1.75, 0.05);
    [
      [-3.6, 1.6, 6.2, 1.15],
      [3.6, 1.6, 6.2, 1.15],
      [-1.8, -0.8, 8, 1.05],
      [2, -0.8, 9.4, 1.2],
    ].forEach(([x, z, h, r], i) => {
      k.drum(g, r, r * 1.08, h, i % 2 ? '#ffe9f5' : wall, x, h / 2, z, 16);
      k.cone(g, r * 1.38, r * 2.5, i % 2 ? '#ff7ab8' : roof, x, h + r * 1.2, z, 16);
      flag(k, g, x, h + r * 2.3, z, '#ffd23c', 1.1);
      k.box(g, 0.5, 0.9, 0.16, glow(k, '#ffe58a'), x, h * 0.72, z + r * 0.99, 0.1);
    });
    k.box(g, 1.9, 2.4, 0.2, DARK, 0, 1.2, 2.02, 0.12);
    k.ball(g, 0.95, DARK, 0, 2.4, 1.2);
    for (const x of [-2, 2]) k.box(g, 0.7, 1, 0.16, glow(k, '#ffe58a'), x, 2.2, 2.03, 0.1);
  },
  toadhouse(k, g, seed = 0) {
    const cap = ['#e64a5e', '#ff8f3d', '#a76bff', '#3aa7e8'][Math.floor(odd(seed) * 4)];
    k.turned(
      g,
      'toadstalk',
      CREAM,
      [
        [1.05, 0],
        [0.86, 0.9],
        [0.8, 1.8],
        [0.95, 2.5],
      ],
      18,
    );
    k.egg(g, cap, [0, 2.7, 0], [4.5, 2.7, 4.5]);
    k.egg(g, '#ffe9cf', [0, 2.36, 0], [4, 0.7, 4]);
    for (let i = 0; i < 9; i += 1) {
      const a = i * 2.4,
        up = 0.35 + odd(i + seed) * 0.5;
      k.ball(g, 0.24, '#ffffff', Math.cos(a) * 2.18 * Math.cos(up), 2.7 + 1.3 * Math.sin(up), Math.sin(a) * 2.18 * Math.cos(up));
    }
    k.box(g, 0.72, 1.2, 0.16, WOOD, 0, 0.62, 0.95, 0.14);
    k.ball(g, 0.36, WOOD, 0, 1.2, 0.72);
    k.ball(g, 0.27, glow(k, '#ffe58a'), 0.55, 1.75, 0.6);
    k.box(g, 0.3, 0.9, 0.3, '#b5aca0', 1.1, 4, -0.4, 0.05);
  },
  baobab(k, g, seed = 0) {
    k.turned(
      g,
      'baobab',
      '#a5795a',
      [
        [2.1, 0],
        [1.55, 0.9],
        [1.5, 2.8],
        [1.3, 4.4],
        [0.5, 5],
      ],
      16,
    );
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * TAU + seed,
        r = 2.2 + odd(i + seed) * 1.1,
        y = 5.8 + odd(i + 4) * 0.9;
      k.hose(
        g,
        '#a5795a',
        [
          [Math.cos(a) * 0.6, 4.2, Math.sin(a) * 0.6],
          [Math.cos(a) * r * 0.6, 5.1, Math.sin(a) * r * 0.6],
          [Math.cos(a) * r, y, Math.sin(a) * r],
        ],
        [0.4, 0.24, 0.1],
        6,
        8,
      );
      k.egg(g, ['#6f9d42', '#84b04b'][i % 2], [Math.cos(a) * r, y + 0.25, Math.sin(a) * r], [2, 0.95, 1.8]);
    }
  },
  kopje(k, g, seed = 0) {
    for (let i = 0; i < 8; i += 1) {
      const a = i * 0.9 + seed,
        r = i < 5 ? 2.3 : 0.9;
      k.rock(
        g,
        i < 5 ? 1.7 + odd(i + seed) * 0.7 : 1.6,
        ['#c99a6b', '#b98757', '#d8ae7e'][i % 3],
        Math.cos(a) * r,
        i < 5 ? 0.7 : 2.5 + (i - 5) * 0.5,
        Math.sin(a) * r * 0.8,
      );
    }
    k.egg(g, '#8fae4b', [1.6, 0.6, 2.2], [2, 1, 1.4]);
  },
  // A cliff with falling water. The water pool is in front.
  // A green hill with steps of rock in front; the water runs down before the rocks, so nothing hides it.
  fall(k, g) {
    const stone = ['#a39c8b', '#b3ab98', '#948f82'],
      leaf = ['#4fa858', '#63b85a', '#58b061'];
    for (let i = 0; i < 9; i += 1) {
      const x = i * 2.6 - 10.4,
        h = 9.6 - Math.abs(x) * 0.5 + odd(i) * 0.8;
      k.egg(g, leaf[i % 3], [x, h * 0.4, -3.4], [6, h * 1.3, 7]);
    }
    for (const s of [-1, 1])
      for (let i = 0; i < 4; i += 1) {
        const x = s * (3.5 + i * 2.1),
          h = 8.2 - i * 1.9;
        k.egg(g, stone[i % 3], [x, h * 0.42, -0.5 + i * 0.15], [3.6, h * 1.1, 3.4]);
        k.egg(g, leaf[(i + 1) % 3], [x, h * 0.9, -0.7 + i * 0.15], [3.7, 1.3, 3.5]);
        k.egg(g, stone[(i + 1) % 3], [x - s * 0.7, 0.7, 1.5 + (i % 2) * 0.5], [2.3 - i * 0.15, 1.9, 2]);
      }
    k.egg(g, '#8f897b', [0, 3.6, -0.9], [5, 9.4, 3]);
    k.box(g, 3.5, 8, 0.7, '#6fd3f7', 0, 4.1, 0.75, 0.3);
    k.egg(g, '#8fe0ff', [0, 8.05, 0.1], [3.7, 0.9, 2.4]);
    for (let i = 0; i < 6; i += 1)
      k.box(g, 0.3, 5.4 + odd(i) * 2, 0.16, i % 2 ? '#c9f2ff' : '#ffffff', i * 0.56 - 1.4, 3.3 + odd(i + 2) * 1.4, 1.12, 0.08);
    k.egg(g, '#57c7f2', [0, 0, 3.4], [11, 0.36, 6.6]);
    for (let i = 0; i < 11; i += 1) k.ball(g, 0.42 + odd(i) * 0.34, '#ffffff', i * 0.42 - 2.1, 0.22, 1.3 + odd(i + 4) * 0.8);
  },
  temple(k, g) {
    const s = '#c2b48f',
      moss = '#7bb35a';
    for (let i = 0; i < 5; i += 1)
      k.box(g, 10 - i * 1.75, 1.25, 8 - i * 1.35, i % 2 ? '#cfc29d' : s, 0, 0.62 + i * 1.22, 0, 0.12);
    for (let i = 0; i < 9; i += 1) k.box(g, 1.9, 0.3, 0.55, '#ddd2b2', 0, 0.45 + i * 0.62, 4.3 - i * 0.36, 0.05);
    k.box(g, 2.6, 2, 2, s, 0, 7, 0, 0.1);
    k.box(g, 1, 1.4, 0.14, '#3b3a45', 0, 6.7, 1.02, 0.06);
    k.box(g, 3.2, 0.5, 2.6, '#cfc29d', 0, 8.2, 0, 0.1);
    for (let i = 0; i < 8; i += 1)
      k.egg(g, moss, [odd(i) * 9 - 4.5, 1.2 + (i % 3) * 1.2, (odd(i + 5) - 0.3) * 5 - i * 0.1], [2, 0.4, 1.4]);
  },
  townhouse(k, g, seed = 0) {
    const wall = ['#ffd06b', '#ff9e8a', '#9ad4ff', '#c3b1ff', '#a6e3b0', '#ffb7d5'][Math.floor(odd(seed) * 6)],
      roof = ['#e4574f', '#4f7fe0', '#8d5cf6', '#f08a35'][Math.floor(odd(seed + 1) * 4)],
      tall = 3.2 + Math.floor(odd(seed + 2) * 3) * 1.25;
    k.box(g, 4.2, tall, 3.6, wall, 0, tall / 2, 0, 0.16);
    if (odd(seed + 5) > 0.4) k.cone(g, 3.35, 2, roof, 0, tall + 0.98, 0, 4).rotation.y = Math.PI / 4;
    else k.box(g, 4.6, 0.45, 4, roof, 0, tall + 0.2, 0, 0.14);
    k.box(g, 0.95, 1.6, 0.14, '#8a5a3c', 0, 0.8, 1.83, 0.1);
    for (let y = 2.35; y < tall - 0.3; y += 1.25)
      for (const s of [-1.2, 0, 1.2]) {
        k.box(g, 0.84, 0.84, 0.1, '#ffffff', s, y, 1.82, 0.07);
        k.box(g, 0.64, 0.64, 0.12, glow(k, odd(seed + s + y) > 0.55 ? '#ffe9a8' : '#bfe8ff'), s, y, 1.84, 0.05);
      }
    for (let i = 0; i < 6; i += 1)
      k.box(g, 0.76, 0.1, 1.1, i % 2 ? '#ffffff' : roof, i * 0.76 - 1.9, 1.95, 2.25, 0.04).rotation.x = 0.4;
  },
  stall(k, g, seed = 0) {
    const c = ['#ff5d5d', '#2f9df0', '#ffb02e', '#8d5cf6'][Math.floor(odd(seed) * 4)];
    k.box(g, 3, 1, 1.2, WOOD, 0, 0.5, 0, 0.06);
    for (const x of [-1.4, 1.4]) k.drum(g, 0.07, 0.07, 2.6, '#ffffff', x, 1.3, 0.4, 8);
    for (let i = 0; i < 6; i += 1)
      k.box(g, 0.56, 0.1, 1.9, i % 2 ? '#ffffff' : c, i * 0.56 - 1.4, 2.65, 0.3, 0.04).rotation.x = 0.32;
    for (let i = 0; i < 8; i += 1)
      k.ball(
        g,
        0.2,
        ['#ff5d5d', '#ffd23c', '#7ed957', '#ff8f3d'][(i + Math.floor(seed)) % 4],
        (i % 4) * 0.62 - 0.95,
        1.16,
        i < 4 ? 0.25 : -0.15,
      );
  },
  balloon(k, g, seed = 0) {
    const c = [
      ['#ff5d5d', '#ffd23c'],
      ['#3fa9ff', '#ffffff'],
      ['#a76bff', '#ff8fc0'],
      ['#36c275', '#fff27a'],
    ][Math.floor(odd(seed) * 4)];
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * TAU;
      k.egg(g, c[i % 2], [Math.cos(a) * 0.82, 5.4, Math.sin(a) * 0.82], [2.5, 4.4, 1.75]).rotation.y = -a;
    }
    k.cone(g, 1.3, 1.7, c[1], 0, 3.1, 0, 12).rotation.x = Math.PI;
    for (const [x, z] of [
      [-0.5, -0.5],
      [0.5, -0.5],
      [-0.5, 0.5],
      [0.5, 0.5],
    ])
      k.limb(g, DARK, [x, 1.1, z], [x * 1.3, 2.8, z * 1.3], 0.03);
    k.box(g, 1.3, 0.95, 1.3, WOOD, 0, 0.7, 0, 0.14);
    k.box(g, 1.42, 0.16, 1.42, DARK, 0, 1.16, 0, 0.06);
  },
  // An old bent tree with coloured leaves and little lamps.
  wishtree(k, g, seed = 0) {
    const leaves = [
        ['#ff9fcf', '#ffb9dc', '#f584bd'],
        ['#b69bff', '#cbb6ff', '#a184f5'],
        ['#5ed3b8', '#7fe3cb', '#45bfa4'],
        ['#6fcf63', '#8bdd74', '#57b954'],
      ][Math.floor(seed) % 4],
      lean = (odd(seed) - 0.5) * 1.4;
    k.hose(
      g,
      '#8a5f49',
      [
        [0, 0, 0],
        [lean * 0.9, 1.2, 0.1],
        [lean * 0.3, 2.3, 0],
        [lean, 3.5, 0],
      ],
      [0.46, 0.28, 0.24, 0.16],
      8,
      14,
    );
    for (const s of [-1, 1])
      k.hose(
        g,
        '#8a5f49',
        [
          [lean * 0.4, 2.2, 0],
          [lean + s * 0.8, 2.9, 0.1],
          [lean + s * 1.5, 3.3, 0.1],
        ],
        [0.17, 0.12, 0.06],
        6,
        8,
      );
    [
      [0, 4.1, 0, 2.6],
      [-1.4, 3.6, 0.1, 2],
      [1.4, 3.6, 0.1, 2],
      [0.5, 3.5, 0.8, 1.8],
      [-0.6, 4.7, -0.1, 1.7],
    ].forEach(([x, y, z, r], i) => k.egg(g, leaves[i % 3], [lean + x, y, z], [r, r * 0.72, r]));
    for (let i = 0; i < 4; i += 1) {
      const x = lean + (i - 1.5) * 0.85,
        y = 2.55 - (i % 2) * 0.3;
      k.limb(g, '#6f5a4a', [x, y + 0.65, 0.5], [x, y, 0.5], 0.015);
      k.ball(g, 0.12, glow(k, ['#ffe58a', '#ffd0ea', '#c9f6ff'][i % 3]), x, y, 0.5);
    }
  },
  gems(k, g, seed = 0) {
    for (let i = 0; i < 6; i += 1) {
      const a = i * 1.1 + seed,
        h = 0.8 + odd(i + seed) * 1.3,
        c = ['#7fe3ff', '#c79bff', '#ff9fd6'][(i + Math.floor(seed)) % 3],
        one = k.cone(g, 0.26, h, c, Math.cos(a) * 0.5, h / 2 - 0.05, Math.sin(a) * 0.4, 6);
      one.rotation.z = -Math.cos(a) * 0.3;
    }
  },
});
