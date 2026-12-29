// The deep jungle round the rescue road: painted ground, a waterfall, an old temple, giant trees and mossy rocks.
import { Group, Mesh, MeshBasicMaterial, SphereGeometry } from 'three';
import { bake } from '../../little/games/train/trainModels.js';
import { LANDMARKS } from '../../shared/scenery/landmarks.js';
import { layLand, odd, paintLand } from '../../shared/scenery/landPaint.js';
import { LAND_PLANTS } from '../dinopark/landPlants.js';
import { plant } from '../dinos/jungle.js';

const BOX = [-150, -130, 300, 250];
export const PLANTS = { ...LAND_PLANTS, wishtree: LANDMARKS.wishtree, gems: LANDMARKS.gems };

// The ground: dark under the trees, bright in the clearings, sand by the water, ash by the volcano.
export function jungleGround(stage, { track, camp, lake }) {
  const road = Array.from({ length: 90 }, (_, i) => {
      const p = track.spot((i / 90) * track.long);
      return [p.x, p.z];
    }),
    loop = [...road, road[0]];
  stage.scene.add(
    layLand(
      stage.own,
      paintLand({
        box: BOX,
        fine: stage.light ? 2.8 : 4.2,
        base: '#5cab4c',
        spots: ['#6dbd58', '#4f9c44', '#7cc862', '#468f40'],
        many: 150,
        blobs: [
          [-58, -112, 46, 26, '#8a7560', 0.4],
          [-58, -122, 28, 16, '#6e5a4d', 0.4],
          [-104, 24, 30, 40, '#3f8a41', 0.3],
          [106, -20, 30, 44, '#3f8a41', 0.3],
          [70, 74, 40, 22, '#93cf5d', 0.4],
          [-40, 78, 44, 22, '#8bc95c', 0.4],
          [lake[0], lake[1], 34, 24, '#8fcf66', 0.6],
          [camp.x, camp.z, 24, 20, '#8ecf66', 0.6],
        ],
        ways: [['#7cc55d', 17, loop]],
        seed: 5,
      }),
      BOX,
    ),
  );
}

// Big things standing back from the road. `free` tells whether a place is empty.
const BIG = [
  ['temple', 1.7, 9],
  ['kopje', 1.5, 7],
  ['gems', 2.1, 3],
  ['kopje', 1.2, 6],
  ['temple', 1.2, 7],
  ['gems', 1.7, 3],
  ['kopje', 1.7, 8],
  ['gems', 2.3, 3],
];
export function jungleSights(stage, { track, free, lake }) {
  const { low, solid, glow, scene, own } = stage,
    still = new Group(),
    taken = [],
    put = (id, x, z, size, turn, seed) => {
      const g = new Group();
      LANDMARKS[id](low, g, seed);
      g.position.set(x, 0, z);
      g.scale.setScalar(size);
      g.rotation.y = turn;
      still.add(g);
    };
  BIG.forEach(([id, size, r], n) => {
    for (let i = 0; i < 40; i += 1) {
      const s = ((n + 0.5) / BIG.length + odd(i + n * 9) * 0.09) * track.long,
        side = (i % 2 ? 1 : -1) * (8.5 + r + odd(i + n) * 6),
        p = track.spot(s, side);
      if (!free(p.x, p.z, r) || Math.hypot((p.x - lake[0]) / (28 + r), (p.z - lake[1]) / (20 + r)) < 1) continue;
      if (taken.some(([x, z, far]) => Math.hypot(x - p.x, z - p.z) < far + r)) continue;
      const q = track.spot(s);
      put(id, p.x, p.z, size, Math.atan2(q.x - p.x, q.z - p.z), n);
      taken.push([p.x, p.z, r]);
      return;
    }
  });
  // The waterfall runs into the lake in the middle of the loop.
  put('fall', lake[0], lake[1] - 19, 1.35, 0, 1);
  taken.push([lake[0], lake[1] - 19, 11]);
  scene.add(bake(still, solid, glow));

  const ball = own(new SphereGeometry(0.5, 9, 7)),
    mist = own(new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5, depthWrite: false })),
    puffs = Array.from({ length: 8 }, (_, i) => {
      const m = new Mesh(ball, mist);
      m.position.set(lake[0] + (odd(i) - 0.5) * 7, 0.4, lake[1] - 13.4 + odd(i + 4));
      scene.add(m);
      return m;
    });
  return {
    // Whether something else stands there.
    open: (x, z, r) => !taken.some(([a, b, far]) => Math.hypot(a - x, b - z) < far + r),
    tick(clock) {
      puffs.forEach((m, i) => {
        const t = (clock * 0.6 + odd(i + 11)) % 1;
        m.position.y = 0.3 + t * 1.9;
        m.scale.setScalar(0.5 + t * 1.3);
      });
    },
  };
}

// Small green things close to the road, so that he drives through a jungle and not over a lawn.
export function undergrowth(stage, { track, put }) {
  const many = stage.light ? 330 : 520,
    kinds = ['fern', 'leaves', 'bloom', 'fern', 'rock', 'leaves', 'mushroom', 'fern', 'bloom', 'reeds'];
  for (let i = 0; i < many; i += 1) {
    const side = (i % 2 ? 1 : -1) * (5.8 + odd(i) ** 1.7 * 12),
      p = track.spot(odd(i + 70) * track.long, side);
    put(kinds[i % kinds.length], p.x, p.z, 0.85 + odd(i + 4) * 0.7, i, 0.1);
  }
  for (let i = 0; i < 26; i += 1) {
    const p = track.spot(((i + odd(i)) / 26) * track.long, (i % 2 ? 1 : -1) * (9 + odd(i + 5) * 5));
    put('wishtree', p.x, p.z, 1 + odd(i) * 0.35, i, 2.6);
  }
}
export const plantJungle = (stage, list) => plant(stage, list, 60, PLANTS);
