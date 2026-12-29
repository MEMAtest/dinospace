// The wild country round the park: gold savanna in the east, jungle in the west, a waterfall at the back.
import { Group, Mesh, MeshBasicMaterial, CircleGeometry } from 'three';
import { bake } from '../../little/games/train/trainModels.js';
import { LANDMARKS } from '../../shared/scenery/landmarks.js';
import { farFrom, layLand, odd, paintLand, river, smoothWay } from '../../shared/scenery/landPaint.js';
import { LAND_PLANTS } from '../dinopark/landPlants.js';
import { plant } from '../dinos/jungle.js';

const BOX = [-130, -90, 260, 200];
export const RIVER = smoothWay([
  [4, 56],
  [-8, 51],
  [-30, 52],
  [-52, 44],
  [-66, 24],
  [-70, -4],
  [-62, -30],
  [-74, -60],
  [-100, -90],
]);
const MORE = { ...LAND_PLANTS, baobab: LANDMARKS.baobab, kopje: LANDMARKS.kopje };
// What grows where. The wild country never comes near the homes.
export function countryAt(x, z) {
  if (farFrom(RIVER, x, z) < 6) return 'river';
  if (x > 8 - z * 0.3) return 'savanna';
  return z > -24 ? 'jungle' : 'meadow';
}
const GROWS = {
  savanna: ['acacia', 'drygrass', 'baobab', 'acacia', 'drygrass', 'kopje'],
  jungle: ['giant', 'palm', 'leaves', 'giant', 'fern', 'palm', 'bloom'],
  meadow: ['oak', 'bloom', 'sakura', 'fern', 'oak'],
};
const BIG = {
  baobab: 0.85,
  kopje: 0.62,
  giant: 0.72,
  palm: 0.85,
  drygrass: 1.3,
  bloom: 1.2,
  leaves: 1.5,
  fern: 1.3,
  acacia: 1.35,
};

export function wildCountry({ scene, low, solid, glow, own, light, loop }) {
  scene.add(
    layLand(
      own,
      paintLand({
        box: BOX,
        fine: light ? 3 : 4.4,
        base: '#9fd062',
        spots: ['#aed973', '#8cc255', '#b9de7e'],
        many: 120,
        blobs: [
          [78, 16, 62, 74, '#e2c873', 0.55],
          [52, -24, 30, 26, '#dcca74', 0.4],
          [66, 52, 34, 22, '#ecd68c', 0.3],
          [92, -14, 24, 20, '#d3b25f', 0.3],
          [-78, 20, 54, 62, '#5caf4c', 0.55],
          [-44, 52, 34, 20, '#64b551', 0.4],
          [-92, -10, 26, 30, '#4da045', 0.3],
          [0, 56, 30, 13, '#93c95d', 0.4],
          [0, 0, 40, 30, '#a9d86c', 0.82],
          [13, -1, 15, 12, '#bfe286', 0.4],
        ],
        ways: [
          ['#dcc88a', 9, RIVER],
          ['#e6d49c', 7.4, RIVER],
        ],
      }),
      BOX,
    ),
  );
  const water = river(RIVER, [6, 5, 5.5, 6, 7], { colour: '#4fbdec', y: 0 });
  own(water.geometry);
  own(water.material);
  scene.add(water);

  const list = [],
    clear = (x, z) => Math.hypot(x / (loop.a + 17.5), z / (loop.b + 17.5)) > 1;
  for (let i = 0; i < (light ? 170 : 260); i += 1) {
    const a = i * 2.39996,
      r = 46 + odd(i) * 56,
      x = Math.cos(a) * r,
      z = Math.sin(a) * r * 0.82,
      place = countryAt(x, z);
    if (!clear(x, z) || place === 'river' || Math.hypot(x - 4, z - 60) < 15 || z < -62) continue;
    const kind = GROWS[place][i % GROWS[place].length];
    list.push([kind, x, z, (BIG[kind] ?? 1) * (0.85 + odd(i + 9) * 0.45), i]);
  }
  // Reeds along the water.
  RIVER.forEach(([x, z], i) => i % 5 === 2 && list.push(['reeds', x + (i % 2 ? 4.6 : -4.6), z + 1, 1.1, i]));
  const beds = plant({ scene, low, own, solid, glow }, list, 60, MORE);

  const still = new Group(),
    put = (id, x, z, size, turn, seed = 1) => {
      const g = new Group();
      LANDMARKS[id](low, g, seed);
      g.position.set(x, 0, z);
      g.scale.setScalar(size);
      g.rotation.y = turn;
      still.add(g);
    };
  put('fall', 4, 62, 1.5, Math.PI);
  put('peak', 58, 92, 1.9, 0, 3);
  put('peak', 88, 84, 1.6, 0, 5);
  put('peak', 28, 100, 1.7, 0, 7);
  put('kopje', 62, 30, 1.5, 0.6, 2);
  put('kopje', 70, -14, 1.3, 1.6, 4);
  scene.add(bake(still, solid, glow));
  // White water where it falls.
  const spray = own(new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6, depthWrite: false })),
    drop = own(new CircleGeometry(0.8, 14)),
    drops = Array.from({ length: 9 }, (_, i) => {
      const m = new Mesh(drop, spray);
      m.rotation.y = Math.PI;
      m.position.set(1.6 + odd(i) * 5, 1, 57.5);
      m.userData.n = i;
      scene.add(m);
      return m;
    });
  return {
    made: [still, ...beds],
    tick(clock) {
      drops.forEach((m) => {
        const t = (clock * 0.8 + odd(m.userData.n + 3)) % 1;
        m.position.y = 0.6 + t * 2.2;
        m.scale.setScalar(0.5 + t * 1.1);
        m.visible = t < 0.9;
      });
    },
  };
}
