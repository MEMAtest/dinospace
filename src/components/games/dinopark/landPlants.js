import { OctahedronGeometry } from 'three';
import { TAU } from '../worldquest/questKit.js';
import { odd } from '../dinos/stage.js';

const pick = (list, seed) => list[Math.floor(odd(seed) * list.length)],
  gem = (k) => k.shape('landgem', () => new OctahedronGeometry(0.72));

// What grows and lies about in each land of the park. For `plant` in dinos/jungle.js.
export const LAND_PLANTS = Object.freeze({
  // ---- the wood
  toad(k, g, seed) {
    const cap = pick(['#c8553d', '#b8733a', '#e0a13c'], seed);
    for (let i = 0; i < 2; i += 1) {
      const x = i * 0.9 - 0.3,
        h = 1.1 - i * 0.45,
        r = 1 - i * 0.4;
      k.drum(g, 0.2 * r + 0.05, 0.3 * r + 0.06, h, '#f3e3c4', x, h / 2, i * 0.3, 12);
      k.egg(g, cap, [x, h, i * 0.3], [1.7 * r, 0.95 * r, 1.7 * r]);
      for (let j = 0; j < 5; j += 1)
        k.egg(
          g,
          '#fff6df',
          [x + Math.cos(j * 1.26) * 0.5 * r, h + 0.32 * r, i * 0.3 + Math.sin(j * 1.26) * 0.5 * r],
          [0.24, 0.12, 0.24],
        );
    }
  },
  trunk(k, g, seed) {
    // A fallen tree with moss on it.
    const t = k.drum(g, 0.5, 0.56, 3, '#7d5a3c', 0, 0.42, 0, 12);
    t.rotation.z = Math.PI / 2;
    const cut = k.drum(g, 0.42, 0.42, 3.06, '#d8b483', 0, 0.42, 0, 12);
    cut.rotation.z = Math.PI / 2;
    for (let i = 0; i < 4; i += 1)
      k.egg(g, i % 2 ? '#6fb457' : '#8bc866', [i * 0.7 - 1, 0.86, (i % 2) * 0.2 - 0.1], [0.9, 0.28, 0.7]);
    k.limb(g, '#7d5a3c', [0.6, 0.6, 0.2], [0.9, 1.3, 0.6 + odd(seed) * 0.3], 0.12);
  },
  // ---- snow
  pine(k, g, seed) {
    const tall = 0.9 + odd(seed) * 0.45;
    k.drum(g, 0.22, 0.32, 1.2, '#7a5a42', 0, 0.6, 0, 9);
    for (let i = 0; i < 4; i += 1) {
      const y = (1.5 + i * 1.02) * tall,
        r = 1.75 - i * 0.4;
      k.cone(g, r, 1.7 * tall, i % 2 ? '#2f8f72' : '#277c66', 0, y, 0, 12);
      k.cone(g, r * 0.8, 1.15 * tall, '#ffffff', 0, y + 0.36 * tall, 0, 12);
    }
    k.egg(g, '#ffffff', [0, 0.06, 0], [2.4, 0.4, 2.2]);
  },
  snowrock(k, g, seed) {
    k.rock(g, 0.75 + odd(seed) * 0.5, '#8fa3ba', 0, 0.3, 0);
    k.rock(g, 0.45, '#a3b6cb', 0.85, 0.15, 0.3);
    k.egg(g, '#ffffff', [0, 0.85 + odd(seed) * 0.35, 0], [1.3, 0.55, 1.2]);
    k.egg(g, '#ffffff', [-0.7, 0.05, 0.5], [1.7, 0.5, 1.2]);
  },
  icicle(k, g, seed) {
    for (let i = 0; i < 5; i += 1) {
      const a = i * 1.26 + seed,
        h = 0.9 + odd(seed + i) * 1.4,
        one = k.put(g, gem(k), i % 2 ? '#bfe8ff' : '#e2f6ff', Math.cos(a) * 0.5, h * 0.5, Math.sin(a) * 0.5);
      one.scale.set(0.42, h, 0.42);
      one.rotation.set(Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25);
    }
    k.egg(g, '#ffffff', [0, 0.04, 0], [2, 0.34, 1.8]);
  },
  // ---- crystals
  shard(k, g, seed) {
    const colour = pick(['#8d5cf6', '#38c6ff', '#ff5fae', '#46e0a0'], seed);
    for (let i = 0; i < 4; i += 1) {
      const a = i * 1.7 + seed,
        h = 0.8 + odd(seed + i * 3) * 1.3,
        r = i ? 0.55 : 0,
        one = k.put(g, gem(k), i === 2 ? '#ffffff' : colour, Math.cos(a) * r, h * 0.55, Math.sin(a) * r);
      one.scale.set(0.5, h, 0.5);
      one.rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35);
    }
    k.rock(g, 0.42, '#6d6791', 0.4, 0.08, 0.4);
  },
  spike(k, g, seed) {
    const h = 4 + odd(seed) * 2.6,
      one = k.put(g, gem(k), pick(['#8d5cf6', '#5b8cff', '#d95fe0'], seed), 0, h * 0.5, 0);
    one.scale.set(1.5, h, 1.5);
    one.rotation.z = (odd(seed + 1) - 0.5) * 0.4;
    LAND_PLANTS.shard(k, g, seed + 2);
    k.rock(g, 1.2, '#6d6791', 0.8, 0.2, 0.5);
  },
  lilac(k, g, seed) {
    for (let i = 0; i < 7; i += 1) {
      const a = i * 0.9 + seed,
        r = 0.3 + (i % 3) * 0.2,
        h = 0.55 + odd(seed + i) * 0.45;
      k.limb(g, '#6f9a8a', [0, 0, 0], [Math.cos(a) * r, h, Math.sin(a) * r], 0.035);
      k.ball(g, 0.16, i % 2 ? '#e7dcff' : '#ff9fe0', Math.cos(a) * r, h + 0.1, Math.sin(a) * r);
    }
  },
  // ---- red rocks
  cactus(k, g, seed) {
    const h = 1.6 + odd(seed) * 0.8,
      green = pick(['#4f9d58', '#5dae5c', '#3f8f5e'], seed + 1);
    k.pill(g, 0.36, h, green, 0, h / 2 + 0.2, 0);
    for (const s of [-1, 1]) {
      const y = h * (s > 0 ? 0.55 : 0.4);
      k.limb(g, green, [0, y, 0], [s * 0.75, y + 0.05, 0], 0.2);
      k.limb(g, green, [s * 0.75, y, 0], [s * 0.8, y + 0.75, 0], 0.2);
    }
    for (let i = 0; i < 5; i += 1) k.ball(g, 0.12, '#ff6fa5', Math.cos(i * 1.26) * 0.2, h + 0.56, Math.sin(i * 1.26) * 0.2);
    k.ball(g, 0.12, '#ffd84a', 0, h + 0.64, 0);
  },
  redrock(k, g, seed) {
    k.rock(g, 0.9 + odd(seed) * 0.5, '#b9653e', 0, 0.3, 0);
    k.rock(g, 0.55, '#d28453', 1, 0.15, 0.4);
    k.egg(g, '#e8a873', [0, 0.95 + odd(seed) * 0.4, 0], [1.2, 0.3, 1.1]);
  },
  drygrass(k, g, seed) {
    for (let i = 0; i < 9; i += 1) {
      const a = i * 0.7 + seed,
        r = 0.35 + odd(seed + i) * 0.4;
      k.limb(
        g,
        i % 2 ? '#e3bd5a' : '#cfa044',
        [Math.cos(a) * 0.1, 0, Math.sin(a) * 0.1],
        [Math.cos(a) * r, 0.8 + odd(i) * 0.4, Math.sin(a) * r],
        0.045,
      );
    }
  },
  bones(k, g) {
    for (let i = 0; i < 4; i += 1)
      k.hose(
        g,
        '#fff4dc',
        [
          [i * 0.45, 0, -0.75],
          [i * 0.45, 1.1 - i * 0.13, -0.3],
          [i * 0.45, 1.2 - i * 0.13, 0.15],
          [i * 0.45, 0.25, 0.8],
        ],
        [0.12, 0.09, 0.05],
        6,
        10,
      );
    k.limb(g, '#fff4dc', [-0.4, 0.12, -0.1], [2, 0.1, -0.1], 0.12);
  },
  mesa(k, g, seed) {
    // A tower of red rock in layers.
    for (let i = 0; i < 5; i += 1) {
      const r = 2.2 - i * 0.25 + odd(seed + i) * 0.4;
      k.drum(
        g,
        r * 0.94,
        r,
        1.5,
        ['#b9603a', '#d98a58', '#c56e44', '#e6a36d'][i % 4],
        odd(seed + i) * 0.3,
        0.7 + i * 1.45,
        0,
        12,
      );
    }
    k.egg(g, '#e8b27c', [0.1, 7.2, 0], [3, 0.6, 2.8]);
  },
  // ---- the swamp
  reeds(k, g, seed) {
    for (let i = 0; i < 7; i += 1) {
      const a = i * 0.9 + seed,
        x = Math.cos(a) * 0.5,
        z = Math.sin(a) * 0.4,
        h = 1.3 + odd(seed + i) * 0.9;
      k.limb(g, i % 2 ? '#6fae48' : '#4f9440', [x, 0, z], [x * 1.4, h, z * 1.4], 0.06);
      if (i % 2) k.pill(g, 0.13, 0.42, '#7a4a2c', x * 1.4, h + 0.15, z * 1.4);
    }
    k.egg(g, '#4c9fb0', [0, 0.02, 0], [2.6, 0.1, 1.9]);
  },
  willow(k, g, seed) {
    const tall = 5.4 + odd(seed) * 1.8;
    k.drum(g, 0.4, 0.8, tall, '#6d5a44', 0, tall / 2, 0, 9);
    k.egg(g, '#4f8f4c', [0, tall + 0.4, 0], [5, 2.4, 5]);
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * TAU;
      k.hose(
        g,
        i % 2 ? '#6aa84f' : '#5a9a4c',
        [
          [Math.cos(a) * 1.4, tall + 0.8, Math.sin(a) * 1.4],
          [Math.cos(a) * 2.7, tall - 0.4, Math.sin(a) * 2.7],
          [Math.cos(a) * 2.9, tall - 2.6 - odd(i + seed), Math.sin(a) * 2.9],
        ],
        [0.3, 0.34, 0.06],
        5,
        8,
      );
    }
  },
  // ---- ashes
  ember(k, g, seed) {
    k.rock(g, 0.6 + odd(seed) * 0.35, '#3f343b', 0, 0.2, 0);
    k.rock(g, 0.35, '#52444b', 0.7, 0.1, 0.4);
    const hot = k.paint('#ff7a2e', true);
    for (let i = 0; i < 4; i += 1) {
      const a = i * 1.5 + seed;
      k.limb(
        g,
        hot,
        [Math.cos(a) * 0.5, 0.04, Math.sin(a) * 0.5],
        [Math.cos(a + 0.4) * (1.1 + odd(i)), 0.03, Math.sin(a + 0.4) * (1.1 + odd(i))],
        0.07,
      );
    }
  },
  darkrock(k, g, seed) {
    k.rock(g, 0.9 + odd(seed) * 0.6, '#4d4148', 0, 0.35, 0);
    k.rock(g, 0.55, '#62545a', 1, 0.2, 0.3);
    k.rock(g, 0.35, '#3d3239', -0.8, 0.1, 0.5);
  },
  stump(k, g, seed) {
    // What is left of a tree.
    const h = 2.6 + odd(seed) * 1.8;
    k.drum(g, 0.22, 0.52, h, '#4a3a38', 0, h / 2, 0, 9);
    for (let i = 0; i < 4; i += 1) {
      const a = i * 1.7 + seed,
        y = h * (0.5 + i * 0.13);
      k.limb(g, '#4a3a38', [0, y, 0], [Math.cos(a) * 1.1, y + 0.8, Math.sin(a) * 1.1], 0.12);
    }
  },
  // ---- the beach
  shell(k, g, seed) {
    const colour = pick(['#ffb3c7', '#ffd9a0', '#c9b6ff'], seed);
    for (let i = 0; i < 5; i += 1) {
      const a = (i - 2) * 0.42;
      k.egg(g, i % 2 ? '#fff4e6' : colour, [Math.sin(a) * 0.42, 0.2, Math.cos(a) * 0.42], [0.32, 0.36, 0.95]).rotation.set(
        0,
        a,
        0,
      );
    }
    k.ball(g, 0.16, '#ffffff', 0, 0.16, -0.05);
  },
  starfish(k, g, seed) {
    const colour = pick(['#ff7a4d', '#ff5d8f', '#ffb02e'], seed);
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * TAU;
      k.limb(g, colour, [0, 0.12, 0], [Math.cos(a) * 0.72, 0.06, Math.sin(a) * 0.72], 0.17);
      k.ball(g, 0.06, '#fff3d6', Math.cos(a) * 0.35, 0.26, Math.sin(a) * 0.35);
    }
    k.ball(g, 0.25, colour, 0, 0.1, 0);
  },
  drift(k, g, seed) {
    k.hose(
      g,
      '#cdb08a',
      [
        [-1.2, 0.18, 0],
        [-0.2, 0.3, 0.2],
        [1.2, 0.22, -0.15],
      ],
      [0.12, 0.24, 0.16],
      7,
      10,
    );
    k.limb(g, '#cdb08a', [0.3, 0.3, 0], [0.8, 0.9, 0.3 + odd(seed) * 0.3], 0.08);
  },
  coconut(k, g) {
    for (const [x, z, r] of [
      [0, 0, 0.36],
      [0.7, 0.25, 0.32],
    ])
      k.ball(g, r, '#7a4f30', x, r * 0.8, z);
    k.egg(g, '#fffaf0', [-0.65, 0.12, 0.3], [0.62, 0.3, 0.62]);
  },
});
