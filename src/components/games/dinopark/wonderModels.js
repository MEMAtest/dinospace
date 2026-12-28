import { OctahedronGeometry } from 'three';
import { TAU } from '../worldquest/questKit.js';
import { odd } from '../dinos/stage.js';

const GEMS = ['#8d5cf6', '#38c6ff', '#ff5fae', '#46e0a0', '#ffd23c'];
const STONE = ['#8d97a3', '#7c8794', '#a1aab5'];
// A ring of stones round a pool or a fire.
const kerb = (k, g, n, a, b, big = 1) => {
  for (let i = 0; i < n; i += 1) {
    const t = (i / n) * TAU;
    k.rock(g, (0.55 + odd(i) * 0.4) * big, STONE[i % 3], Math.cos(t) * a, 0.2, Math.sin(t) * b);
  }
};
const pool = (k, g, r, colour, rim) => {
  k.drum(g, r + 0.5, r + 0.7, 0.12, rim, 0, 0.02, 0, 44);
  k.drum(g, r, r, 0.12, colour, 0, 0.05, 0, 44);
};

// What stands still at each place. What moves is built in parkWonders.js.
export const STANDS = {
  mushrooms(k, g) {
    for (let i = 0; i < 9; i += 1) {
      const a = (i / 9) * TAU;
      k.drum(g, 0.1, 0.14, 0.4, '#fff1d8', Math.cos(a) * 6.4, 0.2, Math.sin(a) * 4.6, 10);
      k.egg(g, i % 2 ? '#ff9f3d' : '#ff5d8f', [Math.cos(a) * 6.4, 0.45, Math.sin(a) * 4.6], [0.8, 0.5, 0.8]);
    }
  },
  amber(k, g) {
    k.rock(g, 1.7, '#8a7a66', 0, 0.3, 0);
    k.rock(g, 1.2, '#7a6b58', 1.6, 0.2, 0.4);
    k.rock(g, 1, '#96866f', -1.6, 0.2, 0.3);
    // The fly in the middle, and gold round it.
    k.egg(g, '#3a2413', [0, 2.7, 0.2], [0.5, 0.62, 0.4]);
    for (const s of [-1, 1]) {
      k.egg(g, '#5b3a1e', [s * 0.42, 2.9, 0.2], [0.62, 0.22, 0.1], s * 0.4);
      for (let i = 0; i < 3; i += 1) k.limb(g, '#3a2413', [s * 0.18, 2.6, 0.2], [s * 0.52, 2.2 + i * 0.22, 0.3], 0.03);
    }
  },
  geysers(k, g) {
    for (const [x, z, r] of [
      [0, 0, 1.5],
      [-4.4, 1.6, 1],
      [4.2, 2.2, 1.1],
    ]) {
      k.drum(g, r * 0.62, r * 1.7, 0.9 * r, '#e8dcc4', x, 0.4 * r, z, 26);
      k.drum(g, r * 0.5, r * 0.62, 0.12, '#d9a45c', x, 0.86 * r, z, 26);
      k.drum(g, r * 0.42, r * 0.42, 0.06, '#38c6d9', x, 0.92 * r, z, 22);
    }
    for (let i = 0; i < 5; i += 1)
      k.drum(g, 1.5, 1.7, 0.08, i % 2 ? '#f0dfbd' : '#8fdfe0', (i - 2) * 2.6, 0.03, -2.4 + (i % 2) * 0.8, 26);
  },
  fossil(k, g) {
    const slab = k.box(g, 6, 5.2, 0.9, '#c9ae86', 0, 2.1, 0, 0.5);
    slab.rotation.x = -0.24;
    // A shell that winds round and round.
    const spiral = [],
      thick = [];
    for (let i = 0; i <= 34; i += 1) {
      const a = i * 0.42,
        r = 0.16 + i * 0.05;
      spiral.push([Math.cos(a) * r, 2.35 + Math.sin(a) * r, 0.62 - Math.sin(a) * r * 0.24]);
      thick.push(0.07 + i * 0.0125);
    }
    k.hose(g, '#fff3d6', spiral, thick, 12, 130);
    for (let i = 14; i < 35; i += 2) {
      const a = i * 0.42,
        r = 0.16 + i * 0.05;
      k.ball(g, 0.09 + i * 0.002, '#d9b98a', Math.cos(a) * r, 2.35 + Math.sin(a) * r, 0.94 - Math.sin(a) * r * 0.24 + i * 0.004);
    }
    for (const [x, z, s] of [
      [-3.2, 0.7, 0.9],
      [3.2, 0.8, 1],
      [-2, 1.7, 0.5],
      [2.3, 1.8, 0.45],
    ])
      k.rock(g, s, '#b39a75', x, 0.2, z);
  },
  nest(k, g) {
    for (let r = 0; r < 3; r += 1)
      for (let i = 0; i < 18; i += 1) {
        const a = (i / 18) * TAU + r * 0.2,
          R = 3.1 - r * 0.16,
          b = a + 0.5;
        k.limb(
          g,
          ['#a87b46', '#8c6235', '#c49a5d'][(i + r) % 3],
          [Math.cos(a) * R, 0.25 + r * 0.32, Math.sin(a) * R * 0.8],
          [Math.cos(b) * R, 0.42 + r * 0.32, Math.sin(b) * R * 0.8],
          0.15,
        );
      }
    k.drum(g, 2.9, 2.9, 0.2, '#e3c583', 0, 0.12, 0, 30).scale.z = 0.8;
  },
  sleeper(k, g) {
    k.drum(g, 4.6, 5, 0.14, '#d8c07a', 0, 0.03, 0, 40);
    for (let i = 0; i < 22; i += 1) {
      const a = (i / 22) * TAU;
      k.egg(g, i % 2 ? '#7cc75a' : '#5fae48', [Math.cos(a) * 4.7, 0.2, Math.sin(a) * 4.7], [1.3, 0.3, 0.7]).rotation.y = -a;
    }
  },
  waterfall(k, g) {
    for (let i = 0; i < 9; i += 1) {
      const x = (i - 4) * 2.3,
        gap = Math.abs(x) < 3,
        h = gap ? 6.6 : 8.4 + odd(i) * 2.4;
      k.box(g, 2.9, h, 4.4, STONE[i % 3], x, h / 2 - 0.3, -5.4 - odd(i + 4) * 1.4, 0.7);
      k.egg(g, i % 2 ? '#5fbf57' : '#46a84c', [x, h - 0.2, -5.2], [3.5, 1, 4.6]);
      if (!gap)
        for (let j = 0; j < 3; j += 1)
          k.egg(g, '#58b551', [x + j - 1, h - 1 - j * 0.6, -3 - odd(i) * 0.6], [0.6, 1.9 + odd(i + j) * 1.4, 0.4]);
    }
    k.box(g, 5.2, 0.5, 4.6, '#5ad1f5', 0, 6.5, -5, 0.2);
    k.drum(g, 7.4, 7.7, 0.14, '#e9d9a4', 0, 0.02, 0.4, 48).scale.z = 0.72;
    k.drum(g, 6.8, 6.8, 0.12, '#38b9ea', 0, 0.06, 0.4, 48).scale.z = 0.7;
    k.drum(g, 4.6, 4.6, 0.12, '#6fd8f7', 0, 0.075, -0.6, 40).scale.z = 0.6;
    for (let i = 0; i < 15; i += 1) {
      const a = (i / 15) * TAU;
      if (Math.sin(a) > -0.75) k.rock(g, 0.5 + odd(i) * 0.5, STONE[i % 3], Math.cos(a) * 7.2, 0.2, 0.4 + Math.sin(a) * 5.1);
    }
  },
  pond(k, g) {
    pool(k, g, 5.6, '#3fb8e8', '#e9d9a4');
    for (let i = 0; i < 7; i += 1) {
      const a = i * 0.9,
        r = 2 + (i % 3) * 1.1;
      k.drum(g, 0.78, 0.78, 0.08, i % 2 ? '#3fae58' : '#57c56a', Math.cos(a) * r, 0.15, Math.sin(a) * r, 20);
      if (i % 2) continue;
      for (let j = 0; j < 6; j += 1)
        k.egg(
          g,
          j % 2 ? '#ff8fc4' : '#ffb7da',
          [Math.cos(a) * r + Math.cos(j) * 0.24, 0.42, Math.sin(a) * r + Math.sin(j) * 0.24],
          [0.26, 0.6, 0.26],
        );
      k.ball(g, 0.14, '#ffe04a', Math.cos(a) * r, 0.5, Math.sin(a) * r);
    }
    for (let i = 0; i < 16; i += 1) {
      const a = Math.PI + (i / 15) * Math.PI,
        x = Math.cos(a) * 6,
        z = Math.sin(a) * 6,
        h = 2 + odd(i) * 1.3;
      k.limb(g, '#5fae48', [x, 0, z], [x + 0.2, h, z], 0.07);
      k.pill(g, 0.17, 0.55, '#7a4a2c', x + 0.2, h + 0.2, z);
    }
  },
  crystals(k, g) {
    for (let i = 0; i < 15; i += 1) {
      const a = (i / 15) * TAU,
        r = i % 3 ? 4.2 : 2.2,
        h = 1.4 + odd(i) * 2.6 + (i % 3 ? 0 : 1.6),
        x = Math.cos(a) * r,
        z = -1.5 + Math.sin(a) * r * 0.62;
      const one = k.put(
        g,
        k.shape('gem', () => new OctahedronGeometry(0.72)),
        GEMS[i % 5],
        x,
        h * 0.5,
        z,
      );
      one.scale.y = h;
      one.rotation.z = -Math.cos(a) * 0.32;
      one.rotation.x = Math.sin(a) * 0.2;
      k.rock(g, 0.7, STONE[i % 3], x * 1.12, 0.15, z + 0.5);
    }
    k.rock(g, 2.3, '#6d6791', 0, 0.2, -3.6);
  },
  flower(k, g) {
    k.limb(g, '#4aae50', [0, 0, -0.6], [0, 3.2, -0.6], 0.32);
    for (const s of [-1, 1]) k.egg(g, '#58c05c', [s * 1.7, 1, -0.2], [3.2, 0.34, 1.5], s * 0.5);
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * TAU;
      k.egg(g, ['#ffd23c', '#ff8fc4', '#a78bff'][i % 3], [Math.cos(a) * 4.6, 0.36, Math.sin(a) * 3.4], [0.55, 0.55, 0.55]);
      k.limb(g, '#4aae50', [Math.cos(a) * 4.6, 0, Math.sin(a) * 3.4], [Math.cos(a) * 4.6, 0.3, Math.sin(a) * 3.4], 0.05);
    }
  },
  mud(k, g) {
    pool(k, g, 5.4, '#7a4f2e', '#9a6b42');
    for (let i = 0; i < 9; i += 1)
      k.drum(
        g,
        0.5 + odd(i) * 0.6,
        0.6 + odd(i) * 0.6,
        0.06,
        '#8d6039',
        Math.cos(i * 1.7) * 3.6,
        0.13,
        Math.sin(i * 1.7) * 3.6,
        18,
      );
    kerb(k, g, 13, 6, 6, 0.8);
  },
  lava(k, g) {
    k.drum(g, 7.4, 8, 0.3, '#4a3b46', 0, 0.02, 0, 44);
    k.drum(g, 5.6, 5.6, 0.1, k.paint('#ff6a1f', true), 0, 0.2, 0, 44);
    k.drum(g, 3.9, 3.9, 0.1, k.paint('#ff9a2e', true), -0.5, 0.215, 0.3, 40);
    k.drum(g, 2, 2, 0.1, k.paint('#ffd04a', true), -0.8, 0.23, 0.5, 34);
    kerb(k, g, 19, 6.2, 6.2, 1.3);
    for (let i = 0; i < 5; i += 1)
      k.cone(g, 1.3 + odd(i) * 0.8, 3 + odd(i + 2) * 3, '#54434f', (i - 2) * 3.4, 1.6, -7.6 - (i % 2), 9);
  },
};
