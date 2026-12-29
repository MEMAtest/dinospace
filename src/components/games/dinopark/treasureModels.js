import { TAU } from '../worldquest/questKit.js';
import { odd } from '../dinos/stage.js';
import { LAKE } from './treasureList.js';

// The places where the treasures are. `part(build, at)` gives back a piece that can move by itself.
const RED = { land: 'red', rock: ['#b9653e', '#d28453', '#c97a4a'], top: '#e8a873' },
  LOOK = {
    lilac: { rock: ['#7f76a8', '#938ac0', '#6d6791'], top: '#c9befa' },
    grey: { rock: ['#8f9a97', '#a6b0ab', '#7d8987'], top: '#6fb457' },
    dark: { rock: ['#5a4a52', '#6f5d63', '#463a41'], top: '#7d6a6a' },
    snow: { rock: ['#8fa3ba', '#a9bccf', '#7c91aa'], top: '#ffffff' },
    red: RED,
  },
  OF = {
    rockhome: 'grey',
    rockcrystal: 'lilac',
    rockash: 'dark',
    towersnow: 'snow',
    towerash: 'dark',
    logwood: 'grey',
    caveswamp: 'grey',
    cavered: 'red',
  };
export const lookOf = (id) => LOOK[OF[id]] ?? LOOK.grey;
export const TOP = 6.4; // how high the towers are

export const PLACES = {
  // A great boulder with cracks in it. It is made of six pieces that fly apart.
  smash({ k, id, part }) {
    const { rock, top } = lookOf(id),
      bits = [];
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 6) * TAU,
        r = i === 6 ? 0 : 1.15;
      bits.push(
        part(
          (g) => {
            const big = i === 6 ? 3.7 : 3 + odd(i + 2) * 0.3;
            k.egg(g, rock[i % 3], [0, 0, 0], [big, big * 0.92, big]);
            k.egg(g, rock[(i + 1) % 3], [0.3, -0.5, 0.35], [big * 0.8, big * 0.62, big * 0.8]);
            if (i === 6) k.egg(g, top, [0, 1.3, 0], [2.1, 0.7, 2]);
          },
          [Math.cos(a) * r, i === 6 ? 2.3 : 1.05, Math.sin(a) * r],
        ),
      );
    }
    // Light shines out through the cracks.
    const gold = k.paint('#ffe06a', true),
      cracks = [0, 1, 2].map((n) =>
        part((g) => {
          const x = (n - 1) * 1.05;
          k.hose(
            g,
            gold,
            [
              [x, 3 - Math.abs(n - 1) * 0.6, 1.62],
              [x + 0.35, 2.3, 2.2],
              [x - 0.2, 1.6, 2.55],
              [x + 0.25, 0.8, 2.6],
            ],
            [0.03, 0.12, 0.1, 0.03],
            6,
            14,
          );
        }),
      );
    return { bits, cracks };
  },
  // A very tall palm. The chest hangs in its leaves.
  reach({ k, part }) {
    const tree = part((g) => {
      k.hose(
        g,
        '#a87848',
        [
          [0, 0, 0],
          [0.3, 3, 0],
          [0, 6.4, 0],
        ],
        [0.62, 0.42, 0.34],
        10,
        18,
      );
      for (let i = 0; i < 7; i += 1)
        k.hoop(g, 0.5 - i * 0.02, 0.07, '#8a5f38', 0.1 + Math.sin(i * 0.5) * 0.2, 0.7 + i * 0.82, 0).rotation.x = Math.PI / 2;
      for (let i = 0; i < 11; i += 1) {
        const a = (i / 11) * TAU,
          x = Math.cos(a),
          z = Math.sin(a);
        k.hose(
          g,
          ['#2f9d4b', '#3fb257', '#57c25f'][i % 3],
          [
            [0, 6.4, 0],
            [x * 1.7, 7.3, z * 1.7],
            [x * 3.6, 5.7, z * 3.6],
          ],
          [0.18, 0.48, 0.04],
          7,
          14,
        );
      }
      for (let i = 0; i < 4; i += 1) k.ball(g, 0.3, '#7a4f30', Math.cos(i * 1.6 + 0.8) * 0.5, 6, Math.sin(i * 1.6 + 0.8) * 0.5);
    });
    return { tree };
  },
  // A blue lake with a small island.
  swim({ k, still }) {
    still((g) => {
      k.drum(g, LAKE + 0.9, LAKE + 1.2, 0.12, '#ecd9a2', 0, 0, 0, 60);
      k.drum(g, LAKE, LAKE, 0.12, '#2fa9dc', 0, 0.03, 0, 60);
      k.drum(g, LAKE * 0.72, LAKE * 0.72, 0.12, '#259ad0', 0, 0.04, 0, 54);
      k.drum(g, 2.5, 3, 0.14, '#7fdcf5', 0, 0.06, 0, 40);
      k.egg(g, '#f1dba4', [0, 0.1, 0], [4.4, 0.7, 4]);
      k.egg(g, '#7cc95b', [-0.2, 0.28, -0.5], [2.9, 0.7, 2.4]);
      for (let i = 0; i < 22; i += 1) {
        const a = (i / 22) * TAU;
        if (i % 4)
          k.rock(
            g,
            0.35 + odd(i) * 0.4,
            ['#9aa7ad', '#8794a0', '#b0bac0'][i % 3],
            Math.cos(a) * (LAKE + 0.6),
            0.12,
            Math.sin(a) * (LAKE + 0.6),
          );
      }
      for (let i = 0; i < 8; i += 1) {
        const a = i * 0.8 + 0.3,
          r = 4.4 + (i % 3) * 0.9;
        k.drum(g, 0.62, 0.62, 0.07, i % 2 ? '#3fae58' : '#57c56a', Math.cos(a) * r, 0.13, Math.sin(a) * r, 18);
        if (i % 2) k.egg(g, '#ff9fcf', [Math.cos(a) * r, 0.3, Math.sin(a) * r], [0.5, 0.36, 0.5]);
      }
    });
    return {};
  },
  // A little hill with a round tunnel through it.
  small({ k, id, still, part }) {
    const { rock, top } = lookOf(id);
    still((g) => {
      k.egg(g, top === '#ffffff' ? '#e9f3fb' : id === 'cavered' ? '#cf8450' : '#67ab4f', [0, 0.7, -1.4], [8.4, 5.4, 4.6]);
      k.egg(g, id === 'cavered' ? '#dc9560' : '#7cc05c', [-0.7, 2, -1.5], [4.6, 3, 3.4]);
      const dark = k.drum(g, 1.05, 1.05, 0.3, '#241a22', 0, 0.98, 0.86, 30);
      dark.rotation.x = Math.PI / 2 - 0.08;
      for (let i = 0; i < 11; i += 1) {
        const a = -0.25 + (i / 10) * (Math.PI + 0.5);
        k.rock(g, 0.42 + odd(i) * 0.12, rock[i % 3], Math.cos(a) * 1.3, 0.98 + Math.sin(a) * 1.3, 0.95);
      }
      for (const [x, z] of [
        [-2.6, 0.9],
        [2.7, 0.8],
        [3.3, 0.1],
      ])
        k.rock(g, 0.6, rock[1], x, 0.2, z);
    });
    const shine = part((g) => {
      for (const s of [-1, 1]) k.egg(g, k.paint('#fff6b0', true), [s * 0.24, 1, 1.05], [0.26, 0.34, 0.08]);
    });
    return { shine };
  },
  // A steep tower of rock. Only somebody with wings gets up there.
  fly({ k, id, still }) {
    const { rock, top } = lookOf(id);
    still((g) => {
      for (let i = 0; i < 5; i += 1) {
        const r = 2.3 - i * 0.24;
        k.drum(g, r * 0.93, r, 1.36, rock[i % 3], odd(i + 3) * 0.24 - 0.1, 0.66 + i * 1.28, 0, 11);
        for (let j = 0; j < 3; j += 1)
          k.rock(g, 0.42, rock[(i + j) % 3], Math.cos(j * 2 + i) * r * 0.92, 0.4 + i * 1.28, Math.sin(j * 2 + i) * r * 0.92);
      }
      k.egg(g, top, [0, TOP - 0.05, 0], [3.1, 0.7, 2.9]);
      if (top === '#ffffff')
        for (let i = 0; i < 5; i += 1)
          k.egg(g, '#ffffff', [Math.cos(i * 1.3) * 1.9, 1.3 + i * 0.9, Math.sin(i * 1.3) * 1.9], [1, 0.36, 0.9]);
      for (let i = 0; i < 6; i += 1) k.rock(g, 0.7, rock[i % 3], Math.cos(i * 1.05) * 2.6, 0.2, Math.sin(i * 1.05) * 2.4);
    });
    return {};
  },
};

// The chest: red wood with golden bands. Its lid is a piece of its own.
export function chestParts(k) {
  const gold = '#ffc62e';
  return {
    box(g) {
      k.box(g, 1.7, 0.86, 1.14, '#c23b3b', 0, 0.45, 0, 0.12);
      for (const x of [-0.62, 0, 0.62]) k.box(g, 0.2, 0.92, 1.22, gold, x, 0.45, 0, 0.05);
      k.box(g, 1.78, 0.14, 1.22, gold, 0, 0.1, 0, 0.05);
      k.box(g, 1.5, 0.1, 0.94, '#5a1f22', 0, 0.86, 0, 0.03);
      for (let i = 0; i < 9; i += 1)
        k.ball(
          g,
          0.16,
          i % 3 ? '#ffd84a' : ['#ff5d8f', '#4fd0ff', '#6fe08a'][(i / 3) % 3],
          (i % 5) * 0.27 - 0.54,
          0.92,
          (i % 2) * 0.36 - 0.18,
        );
    },
    lid(g) {
      const roof = k.drum(g, 0.57, 0.57, 1.7, '#d64545', 0, 0, 0.57, 26);
      roof.rotation.z = Math.PI / 2;
      roof.scale.x = 0.72;
      for (const x of [-0.62, 0, 0.62]) {
        const band = k.drum(g, 0.61, 0.61, 0.2, gold, x, 0, 0.57, 26);
        band.rotation.z = Math.PI / 2;
        band.scale.x = 0.74;
      }
      k.box(g, 0.42, 0.44, 0.16, '#ffe07a', 0, -0.06, 1.18, 0.07);
      k.ball(g, 0.08, '#5a3a12', 0, -0.04, 1.28);
    },
  };
}
