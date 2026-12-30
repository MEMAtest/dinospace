// Where the board lies in each land: the painted ground, the sky, and what stands around it.
import { Group, Vector3 } from 'three';
import { bake } from '../../little/games/train/trainModels.js';
import { layLand, odd, paintLand } from '../../shared/scenery/landPaint.js';
import { sizeUp } from '../popup/popModels.js';
import { cloudTop } from './cloudTop.js';
import { buildToy } from './tableToys.js';

const flake = new Vector3();
const FLOOR = -0.33; // the foot of the board
const BOX = [-32, -32, 64, 64];
// `big`: [what, x, z, how tall, how it is turned]. In front of the board only low things may stand.
// `small`: what grows everywhere, and how tall it is.
const PLACES = {
  jungle: {
    sky: { top: '#4fb4f2', low: '#d8f5da', fog: '#bfe8c4', air: ['#ffffff', '#8fc97c', 1.75], sun: ['#fff1cf', 2.5] },
    ground: {
      base: '#5fbf57',
      spots: ['#74cf66', '#4dac50', '#69c760'],
      blobs: [
        [0, 0, 8.4, 7.4, '#8fd977', 0.6],
        [-11, 7, 5.6, 3, '#4fc3ea', 0.86],
        [12, -9, 6, 3.2, '#4fc3ea', 0.86],
      ],
    },
    big: [
      ['palm', -5.5, -3.2, 3.4, 0],
      ['bigleaf', -4.9, -0.5, 1.3, 0],
      ['bloom', -5.1, 1.5, 1.1, 0],
      ['bush', -5.3, 3.4, 1.3, 1],
      ['oak', -8.2, -1, 4, 1],
      ['temple', -4, -7.2, 4.4, -1.57],
      ['palm', 1.5, -8.6, 4.2, 1],
      ['baobab', 5.4, -7.6, 4.4, 0],
      ['palm', 8, -3.6, 4, 2],
      ['bush', 5.4, 2.6, 1.2, 2],
      ['bloom', 7.4, 1, 1.2, 0],
      ['bigleaf', -2.6, 4.95, 1, 0],
      ['bloom', 2.8, 4.95, 0.9, 1],
    ],
    small: [
      ['bush', 1.1],
      ['bloom', 0.9],
      ['bigleaf', 1],
      ['bromeliad', 0.9],
      ['reeds', 1.3],
    ],
  },
  beach: {
    sky: { top: '#3fa9f5', low: '#e8f8ff', fog: '#cfeeff', air: ['#ffffff', '#e9d9a8', 1.8], sun: ['#fff0c8', 2.6] },
    ground: {
      base: '#f5dfa6',
      spots: ['#fae9bb', '#eed596', '#f8e4b0'],
      blobs: [
        [0, -27, 60, 20.5, '#ffffff', 0.95],
        [0, -27.6, 60, 20, '#8fe0f2', 0.95],
        [0, -28.6, 60, 19.6, '#43bfe6', 0.93],
        [0, 27, 60, 15.6, '#ffffff', 0.95],
        [0, 27.8, 60, 15.2, '#8fe0f2', 0.95],
        [0, 29, 60, 15, '#43bfe6', 0.93],
      ],
    },
    big: [
      ['palm', -5.5, -3.2, 3.6, 0],
      ['sandcastle', -5.3, -0.4, 1.5, -0.9],
      ['bucket', -4.8, 1.4, 0.9, 0],
      ['starfish', -5.4, 2.9, 0.4, 0],
      ['parasol', -8, 0.8, 3, 0],
      ['sailboat', -4, -9.4, 3.2, 0.4],
      ['sailboat', 5.6, -10.4, 3, -0.4],
      ['lighthouse', 9.4, -6.6, 4.6, -1.57],
      ['palm', 7.6, -4.4, 3.8, 2],
      ['scallop', 5.3, 2.2, 0.8, -1.2],
      ['parasol', 8.2, 2.2, 2.8, 0],
      ['scallop', -2.6, 4.95, 0.7, -1.2],
      ['starfish', 2.4, 4.95, 0.4, 1],
    ],
    small: [
      ['starfish', 0.35],
      ['shell', 0.45],
      ['bucket', 0.8],
      ['shell', 0.4],
    ],
    dry: 1, // nothing small stands in the sea
  },
  snow: {
    sky: { top: '#6fb6f2', low: '#eef7ff', fog: '#e0effc', air: ['#ffffff', '#c3d6ee', 1.7], sun: ['#fff3dc', 2.2] },
    ground: {
      base: '#cfe1f2',
      spots: ['#e2eefa', '#bcd4ec', '#d8e8f7'],
      blobs: [
        [-10.4, 5, 4.6, 2.8, '#a8dcf6', 0.88],
        [11, -8, 5.4, 2.8, '#a8dcf6', 0.88],
        [0, 0, 7.8, 6.8, '#dcebf9', 0.6],
      ],
    },
    big: [
      ['pine', -5.6, -3.2, 3, 0],
      ['igloo', -5.7, -0.5, 1.5, 0.2],
      ['snowman', -5, 1.7, 1.6, -1.2],
      ['snowheap', -5.4, 3.6, 0.7, 0],
      ['pine', -8.2, -1.6, 3.8, 1],
      ['lodge', -3.6, -8, 3.6, -1.57],
      ['pine', 0.6, -8.6, 3.8, 1],
      ['icepeak', 5.4, -8.4, 3.2, 0],
      ['pine', 8, -4, 3.8, 2],
      ['snowheap', 5.3, 2.4, 0.7, 1],
      ['pine', 7.8, 1.4, 2.8, 0],
      ['snowheap', -2.6, 4.95, 0.6, 0],
      ['snowrock', 2.6, 4.95, 0.6, 1],
    ],
    small: [
      ['snowheap', 0.6],
      ['pine', 1.4],
      ['snowrock', 0.6],
      ['icepeak', 0.9],
    ],
    air: 'snow',
  },
  moon: {
    sky: { top: '#0d1440', low: '#3a3a86', fog: '#4b4a94', air: ['#dfe4ff', '#6d6aa8', 1.7], sun: ['#fff6e6', 2.3] },
    ground: {
      base: '#a7a6c4',
      spots: ['#b6b5d1', '#9896b8', '#aeadcb'],
      many: 60,
      blobs: Array.from({ length: 26 }, (_, i) => {
        const a = i * 2.4,
          far = 6.4 + (i % 9) * 2.3,
          r = 0.9 + odd(i + 2) * 1.5;
        return [
          [Math.cos(a) * far, Math.sin(a) * far, r * 1.18, r * 0.9, '#c9c8e0', 0.9],
          [Math.cos(a) * far, Math.sin(a) * far + 0.12, r, r * 0.72, '#8382a8', 0.82],
        ];
      }).flat(),
    },
    big: [
      ['rocket', -5.7, -3, 3, 0],
      ['gems', -5.1, -0.2, 1.3, 0],
      ['flag', -5.1, 1.8, 0.8, 0],
      ['moonrock', -5.5, 3.5, 0.8, 0],
      ['gems', -8.2, -1.8, 2.2, 2],
      ['ringplanet', -3.2, -8.4, 2.6, 0],
      ['moonrock', 1.2, -8, 1.6, 1],
      ['gems', 5.6, -7.8, 2.4, 1],
      ['buggy', 7.8, 1.4, 1.6, 2.6],
      ['gems', 5.3, 2.4, 1, 1],
      ['moonrock', 7.8, -4, 1.4, 0],
      ['moonrock', -2.6, 4.95, 0.5, 0],
      ['gems', 2.6, 4.95, 0.7, 1],
    ],
    small: [
      ['moonrock', 0.6],
      ['gems', 0.7],
      ['moonrock', 0.4],
    ],
  },
};
export function landTop(stage, gold, land, { edge }) {
  const place = PLACES[land];
  if (!place) return cloudTop(stage, gold, { edge });
  const { scene, k, low, own, solid, glow, reduced, light } = stage;
  stage.sky(land, place.sky);
  scene.add(layLand(own, paintLand({ box: BOX, fine: light ? 14 : 20, many: 110, ...place.ground }), BOX, 640, FLOOR));
  const all = new Group(),
    put = (id, x, z, tall, turn, seed) => {
      const g = new Group(),
        one = buildToy(id === 'ringplanet' ? k : low, id, seed);
      one.userData.wheels = undefined;
      g.add(one);
      const { box, size } = sizeUp(g),
        s = tall / size.y;
      one.position.y = -box.min.y;
      g.scale.setScalar(s);
      g.position.set(x, FLOOR - 0.02, z);
      g.rotation.y = turn;
      all.add(g);
    };
  place.big.forEach(([id, x, z, tall, turn], i) => put(id, x, z, tall, turn, i));
  // The seat of the friend beside the board (or behind it) stays free.
  for (let i = 0; i < 44; i += 1) {
    const a = i * 2.39996,
      far = 6.6 + Math.sqrt(i) * 1.75,
      x = Math.cos(a) * far * 1.12,
      z = Math.sin(a) * far;
    if (Math.abs(x) < edge + 0.9 && Math.abs(z) < edge + 0.9) continue;
    if (Math.hypot(x - edge - 1.4, z + 1.6) < 2.6 || Math.hypot(x, z + edge + 1.45) < 2.6) continue;
    if (place.big.some(([, bx, bz]) => Math.hypot(bx - x, bz - z) < 1.5)) continue;
    if (place.dry && (z < -6.4 || z > 10)) continue;
    const [id, tall] = place.small[i % place.small.length];
    put(id, x, z, tall * (0.8 + odd(i) * 0.4), odd(i + 5) * 6, i);
  }
  scene.add(bake(all, solid, glow));
  let next = 0;
  return {
    tick(clock) {
      if (place.air !== 'snow' || reduced || clock < next) return;
      next = clock + 0.16;
      flake.set((Math.random() - 0.5) * 20, 6, (Math.random() - 0.5) * 16);
      stage.burst(flake, 1, { speed: 0.4, colours: ['#ffffff'], life: 4, fall: 0.5, up: -1, size: 0.55 });
    },
  };
}
