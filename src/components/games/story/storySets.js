// The film sets. Each one is a sky, a floor and some scenery; the middle is
// always left clear for the stars. Props are [thing, x, z, size, turn, y].
import { Group } from 'three';
import { TAU } from '../worldquest/questKit.js';
import { buildAny } from '../critters/things.js';

const ring = (n, run) => Array.from({ length: n }, (_, i) => run(i, (i * 0.618) % 1));
// Little things on the floor, kept away from where the stars stand.
const scatter = (n, run) =>
  ring(n, (i, t) => {
    const x = (t - 0.5) * 26,
      z = i % 3 ? -2.6 - ((i * 0.37) % 1) * 4 : 3.1 + ((i * 0.53) % 1) * 1.2;
    return run(i, x, z);
  });

export const SETS = Object.freeze({
  meadow: {
    sky: ['#54b8ff', '#d8f3ff'],
    land: '#7ed35e',
    hill: '#a5e27c',
    props: [
      ['oak', -7.5, -6, 1.2],
      ['oak', 8, -6.5, 1.35],
      ['oak', -11, -8, 1.5],
      ['cottage', 4.6, -9, 1.2, -0.5],
      ['hedge', -3.4, -8, 1.1, 1.2],
    ],
    extra(k, g) {
      flowers(k, g, ['#ff6fa5', '#ffe04a', '#ffffff', '#b48cff']);
    },
  },
  castle: {
    sky: ['#6aa8ff', '#ffe3c2'],
    land: '#86cf5f',
    hill: '#6fbf62',
    props: [
      ['castle', 5.4, -10, 1.55, -1.9],
      ['oak', -9, -6, 1.2],
      ['oak', 9.2, -6.4, 1.2],
      ['hedge', -6, -5, 0.9, 1.57],
      ['hedge', 6, -5, 0.9, 1.57],
    ],
    extra(k, g) {
      path(k, g, '#e6cf9c');
      flowers(k, g, ['#ff5d6c', '#ffe04a']);
    },
  },
  sea: {
    sky: ['#2f9bff', '#c9f4ff'],
    land: '#ffe1a0',
    hill: '#36b7e8',
    props: [
      ['palm', -6.8, -3.6, 1.35, 0.4],
      ['palm', -8.6, -5, 1.6, 2],
      ['lighthouse', 8.6, -9, 1.3],
      ['boat', 2.2, -8.5, 1.15, -0.4, 0.15],
      ['starfish', -3.6, 3, 0.7],
      ['shell', 4.2, 3, 0.55, -1],
    ],
    extra(k, g) {
      const water = k.drum(g, 30, 30, 0.3, '#2aa9e0', 0, -0.09, -33.6, 60);
      water.receiveShadow = true;
      for (let i = 0; i < 5; i += 1) k.egg(g, '#ffffff', [(i - 2) * 5.4, 0.05, -4 - Math.abs(i - 2) * -0.1], [4.4, 0.14, 0.4]);
      for (let i = 0; i < 9; i += 1)
        k.egg(g, '#8fe0ff', [(((i * 0.618) % 1) - 0.5) * 22, 0.08, -6 - (i % 4) * 2], [2, 0.06, 0.2]);
    },
  },
  moon: {
    sky: ['#070b2c', '#3a2f7d'],
    stars: true,
    dim: true,
    land: '#c3c7dc',
    hill: '#a6abc9',
    props: [
      ['rocket', 6.6, -4.6, 1.15, -1.2],
      ['planet', -6.4, -12, 2.2, -0.6, 6.4],
      ['alien', -8, -6, 0.8, -0.7],
    ],
    extra(k, g) {
      scatter(16, (i, x, z) => {
        const s = 0.35 + (i % 4) * 0.22;
        k.egg(g, '#aeb3cd', [x, -0.02, z], [s * 2.5, 0.16, s * 1.9]);
        k.egg(g, '#8e94b5', [x, 0.03, z], [s * 1.8, 0.14, s * 1.3]);
      });
      // Home, a long way away.
      k.ball(g, 1.5, '#3f93f0', 5.4, 7.2, -14);
      k.egg(g, '#58c264', [5, 7.6, -12.75], [1.3, 0.8, 0.4], 0.5);
      k.egg(g, '#58c264', [6, 6.6, -12.8], [0.8, 0.9, 0.4]);
    },
  },
  jungle: {
    sky: ['#3fbf9a', '#e2ffd0'],
    land: '#4fae4c',
    hill: '#3b9a4d',
    props: [
      ['kapok', -6, -5.4, 1.3],
      ['kapok', 6.6, -6.2, 1.5, 2],
      ['bigtree', -10, -6.4, 1.6],
      ['bigtree', 11, -6, 1.5],
      ['kapok', 0.8, -10, 1.5, 1],
      ['bigleaf', -4, -4, 0.9],
      ['bigleaf', 4.6, -4, 1, 2],
      ['fern', -5.4, 2.7, 0.9],
      ['fern', 5.6, 2.8, 0.9, 1],
      ['bloom', -2.4, -4.6, 1.2],
      ['bloom', 2.8, -5, 1.2],
    ],
  },
  snow: {
    sky: ['#8fbdf0', '#f2f9ff'],
    weather: 'snow',
    land: '#f6fbff',
    hill: '#dcebfa',
    props: [
      ['icepeak', -8.5, -10, 3],
      ['icepeak', 7, -12, 3.6],
      ['iceberg', 9.4, -5, 1],
      ['tree', -5.8, -5, 1.5],
      ['tree', -8, -6.4, 1.9],
      ['cottage', 4.2, -7.4, 1.15, -0.8],
    ],
    extra(k, g) {
      scatter(12, (i, x, z) => k.egg(g, '#ffffff', [x, 0, z], [1.5 + (i % 3) * 0.5, 0.4, 1]));
      k.egg(g, '#ffffff', [4.2, 2.6, -7.4], [3, 0.4, 2.6]);
    },
  },
  city: {
    sky: ['#4ea8f5', '#ffe9c9'],
    land: '#8c94ab',
    hill: '#9fb6cf',
    props: [
      ['clocktower', -5.8, -7, 1.2, -1.57],
      ['phonebox', 4.6, -3.6, 1, -1.4],
      ['bus', 0.2, -5, 1.1, 0],
      ['bridge', 9.5, -11, 1.7, -1.2],
    ],
    extra(k, g) {
      const paint = ['#ff9f6b', '#6fb7ff', '#ffd15c', '#a78bfa', '#7ddb9a', '#ff8fb3'];
      ring(9, (i, t) => {
        const h = 3.4 + ((i * 0.37) % 1) * 4.4,
          x = (i - 4) * 3.1,
          z = -9.6 - t * 1.6;
        k.box(g, 2.5, h, 2, paint[i % 6], x, h / 2, z, 0.12);
        for (let y = 0.8; y < h - 0.5; y += 0.95)
          for (const w of [-0.72, 0, 0.72])
            k.pane(g, 0.46, 0.5, 0.06, (i + y * 3) % 2 > 1 ? '#fff2b0' : '#e6f5ff', x + w, y, z + 1.02);
      });
      k.pane(g, 60, 0.03, 2.6, '#5a627b', 0, 0, -5);
      for (let i = 0; i < 12; i += 1) k.pane(g, 1.1, 0.04, 0.16, '#ffffff', (i - 5.5) * 2.4, 0.01, -5);
    },
  },
  farm: {
    sky: ['#58b9ff', '#fff3cf'],
    land: '#8fd15a',
    hill: '#e8c95c',
    props: [
      ['windmill', 8, -8, 1.3, -1.2],
      ['oak', -10.6, -7, 1.3],
      ['hen', -4.8, -3.6, 0.55, -0.9],
      ['hen', -3.8, -4.2, 0.5, -2],
    ],
    extra(k, g) {
      // A big red barn, bales of hay and a fence.
      k.box(g, 4.4, 2.6, 3, '#d8433b', -5.4, 1.3, -8.4, 0.06);
      for (const s of [-1, 1]) {
        const roof = k.box(g, 2.75, 0.2, 3.4, '#8a4a34', -5.4 + s * 1.12, 3.2, -8.4, 0.05);
        roof.rotation.z = -s * 0.62;
      }
      k.box(g, 1.6, 1.8, 0.1, '#ffffff', -5.4, 0.9, -6.86, 0.03);
      k.box(g, 1.35, 1.6, 0.12, '#a8302a', -5.4, 0.84, -6.84, 0.03);
      for (const a of [-1, 1]) k.box(g, 0.13, 2.1, 0.13, '#ffffff', -5.4, 0.86, -6.8, 0.02).rotation.z = a * 0.68;
      k.pane(g, 0.7, 0.6, 0.1, '#ffffff', -5.4, 2.95, -6.84);
      for (const [x, z] of [
        [3.4, -4.4],
        [4.7, -4.6],
        [4, -5.2],
      ]) {
        const bale = k.drum(g, 0.55, 0.55, 0.9, '#f0c651', x, 0.55, z, 20);
        bale.rotation.z = Math.PI / 2;
        k.drum(g, 0.3, 0.3, 0.92, '#dba93a', x, 0.55, z, 16).rotation.z = Math.PI / 2;
      }
      for (let i = 0; i < 15; i += 1) {
        const x = (i - 7) * 1.7;
        k.box(g, 0.16, 0.8, 0.12, '#ffffff', x, 0.4, -3.1, 0.03);
      }
      for (const y of [0.34, 0.64]) k.pane(g, 24, 0.1, 0.06, '#ffffff', 0, y, -3.1);
    },
  },
  volcano: {
    sky: ['#5b2a6e', '#ff9a5a'],
    land: '#a9714d',
    hill: '#7d4a3a',
    smoke: [0.2, 6.6, -11],
    props: [
      ['volcano', 0.2, -11, 3.6, -0.6],
      ['bones', -7.4, -5, 1.1, -0.6],
      ['palm', 7.4, -5, 1.3, 1],
      ['palm', 9.4, -6.4, 1.6, 3],
      ['fern', -4.4, -3.8, 0.8],
      ['fern', 5.2, 2.9, 0.8],
    ],
    extra(k, g) {
      scatter(12, (i, x, z) => k.rock(g, 0.22 + (i % 3) * 0.12, ['#7d4a3a', '#6a3d33', '#8f5a44'][i % 3], x, 0.08, z));
      for (const [x, z, s] of [
        [-3.2, -6, 1.6],
        [4, -6.6, 1.3],
      ]) {
        k.egg(g, '#6a3d33', [x, 0, z], [s * 1.9, 0.24, s * 1.3]);
        k.egg(g, k.paint('#ff7a1f', true), [x, 0.05, z], [s * 1.5, 0.2, s]);
      }
    },
  },
});
function flowers(k, g, colours) {
  scatter(30, (i, x, z) => {
    k.limb(g, '#3f9d4a', [x, 0, z], [x, 0.24, z], 0.02);
    k.ball(g, 0.09, colours[i % colours.length], x, 0.28, z);
  });
}
function path(k, g, colour) {
  for (let i = 0; i < 7; i += 1) k.egg(g, colour, [Math.sin(i * 1.1) * 0.35, 0.01, -1.8 - i * 0.95], [2.2 - i * 0.14, 0.08, 1.3]);
}
export function buildSet(k, low, id) {
  const { props = [], extra } = SETS[id],
    g = new Group();
  for (const [thing, x, z, size = 1, turn = 0, y = 0] of props) {
    const one = buildAny(k, thing);
    one.userData.wheels = undefined;
    one.position.x += x;
    one.position.y = one.position.y * size + y;
    one.position.z += z;
    one.scale.multiplyScalar(size);
    one.rotation.y += turn;
    g.add(one);
  }
  extra?.(low, g);
  return g;
}
export const stars = (n = 90) =>
  ring(n, (i, t) => [t, ((i * 0.377) % 1) * 0.72, 0.6 + (i % 3) * 0.5, 0.4 + ((i * TAU) % 1) * 0.6]);
