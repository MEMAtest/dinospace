import { Group, Mesh, MeshStandardMaterial, PlaneGeometry } from 'three';
import { bake, unbake } from '../../little/games/train/trainModels.js';
import { plant } from '../dinos/jungle.js';
import { LAND_PLANTS } from '../dinopark/landPlants.js';
import { odd } from '../dinos/stage.js';
import { bigWheel, bunting, tent, wheelStand } from './carnivalModels.js';
import { FRIENDS, STOPS } from './carnivalPlan.js';
import { LANDMARKS } from '../../shared/scenery/landmarks.js';
import { ground as grain } from '../../shared/texture.js';

// The road from the start, past five stages, to the fairground.
export const GAP = 36,
  ROAD = 6.4,
  RING = 7.4;
export const middleOf = (stop) => (stop + 1) * GAP;
export const FAIR = middleOf(STOPS);

// `row`: the houses behind the stages. `plaza`: the paving where people stand. `sea`: this street runs along the beach.
const LANDS = {
  day: {
    row: 'townhouse',
    plaza: '#f0d9b5',
    ground: '#86cf6a',
    road: '#f3dfae',
    kerb: '#fff7e2',
    hills: ['#6cb868', '#7dc473', '#5fae66'],
    tall: ['oak', 'cottage', 'oak'],
    small: ['bloom', 'grass'],
  },
  sunset: {
    sea: true,
    ground: '#f2d49a',
    road: '#d9a86c',
    kerb: '#fff1d0',
    hills: ['#c9975f', '#b98a63', '#d6a566'],
    tall: ['palm', 'palm', 'palm'],
    small: ['bloom', 'shell'],
  },
  night: {
    row: 'townhouse',
    plaza: '#55548a',
    ground: '#35705f',
    road: '#7a76a8',
    kerb: '#ffe9a8',
    hills: ['#3f7d74', '#4a8a7c', '#376f6c'],
    tall: ['pine', 'cottage', 'oak'],
    small: ['bloom', 'grass'],
  },
  snow: {
    row: 'lodge',
    plaza: '#ffffff',
    ground: '#eef7ff',
    road: '#d5e6f3',
    kerb: '#ffffff',
    hills: ['#d3e8f6', '#e6f3fc', '#c3dff1'],
    tall: ['pine', 'icepeak', 'pine'],
    small: ['pine', 'icepeak'],
  },
  autumn: {
    row: 'townhouse',
    plaza: '#efcf9f',
    ground: '#d3a24a',
    road: '#f6dfb0',
    kerb: '#fff3d6',
    hills: ['#d98a45', '#c9713a', '#e0a24c'],
    tall: ['oak', 'cottage', 'pine'],
    small: ['mushroom', 'drygrass'],
  },
  jungle: {
    plaza: '#c9b27c',
    ground: '#5cae50',
    road: '#ecd59a',
    kerb: '#f7ecc8',
    hills: ['#3f9250', '#57a957', '#358049'],
    tall: ['giant', 'palm', 'willow'],
    small: ['fern', 'bloom'],
  },
  desert: {
    plaza: '#f0c48c',
    ground: '#e3a468',
    road: '#f9dfae',
    kerb: '#fff0d2',
    hills: ['#cf8450', '#dc9560', '#c0703f'],
    tall: ['mesa', 'cactus', 'palm'],
    small: ['cactus', 'redrock'],
  },
  crystal: {
    plaza: '#cfc2f2',
    ground: '#a99bd8',
    road: '#eee6ff',
    kerb: '#ffffff',
    hills: ['#8f86c4', '#b9a6ea', '#9a8bd0'],
    tall: ['spike', 'shard', 'spike'],
    small: ['lilac', 'shard'],
  },
};
// The sky over the new places comes from the dinosaurs' weather: leaves that fall, a rainbow, blossom in the wind.
export const WEATHER = Object.freeze({ autumn: 'autumn', jungle: 'rainbow', desert: 'sunset', crystal: 'blossom' });
export const SNOW_SKY = {
  top: '#79bdf0',
  low: '#eaf6ff',
  fog: '#dceefa',
  air: ['#ffffff', '#c4d7ea', 1.7],
  sun: ['#fff4e0', 2.1],
};

// Darker than an ordinary night, so that the lamps and windows glow.
export const LATE_SKY = {
  top: '#111c4f',
  low: '#3a4c9a',
  fog: '#2c3a7d',
  air: ['#a9b8ff', '#3a4580', 1.25],
  sun: ['#c4d0ff', 1.15],
};

export function buildCarnivalStreet(stage, place, friend) {
  const { low, k, scene, solid, glow } = stage,
    land = LANDS[place],
    made = [],
    all = [],
    crowd = [],
    floating = [],
    keep = (g, shadow = true) => {
      if (!shadow) g.traverse((m) => (m.castShadow = false));
      scene.add(g);
      all.push(g);
      return g;
    };
  const flat = (colour, w, d, x, y, z) => {
    const shape = new PlaneGeometry(w, d),
      paint = new MeshStandardMaterial({ color: colour, roughness: 1 }),
      m = new Mesh(shape, paint);
    grain((one) => (made.push(one), one), paint);
    made.push(shape, paint);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    m.receiveShadow = true;
    keep(m);
  };
  flat(land.ground, 900, 460, FAIR / 2, -0.03, -90);
  flat(land.road, FAIR + 200, 3.9, FAIR / 2 - 100, 0, ROAD);
  if (land.plaza) flat(land.plaza, FAIR + 400, 18.6, FAIR / 2, -0.015, -4.9);
  // A row of round stones along both sides, so that the road looks laid and not painted.
  const kerb = new Group();
  for (let x = -40; x < FAIR + 60; x += 1.5)
    for (const z of [ROAD - 2, ROAD + 2]) low.egg(kerb, land.kerb, [x, 0.02, z], [1.42, 0.3, 0.42]);
  keep(bake(kerb, solid, glow), false);
  const back = new Group();
  for (let i = 0; i < 30; i += 1)
    low.egg(
      back,
      land.hills[i % 3],
      [-110 + i * 15, -4, -95 - (i % 2) * 30],
      [44 + odd(i) * 22, 22 + odd(i + 9) * 20 + (i % 2) * 16, 30],
    );
  if (place !== 'night')
    for (let i = 0; i < 12; i += 1)
      for (let j = 0; j < 3; j += 1)
        low.egg(back, '#ffffff', [-90 + i * 32 + j * 7, 50 + odd(i) * 20 + (j === 1 ? 2 : 0), -150], [12, j === 1 ? 8 : 5, 5]);
  else
    for (let i = 0; i < 70; i += 1)
      low.ball(back, 0.5, low.paint('#ffffff', true), -110 + odd(i) * 440, 34 + odd(i + 40) * 60, -149);
  keep(bake(back, solid, glow), false);

  // Between the stages: flags, trees and friends who watch the parade.
  for (let i = 0; i <= STOPS; i += 1) {
    const x = i * GAP + GAP / 2,
      flags = new Group();
    bunting(15, 5.2)(k, flags);
    flags.position.set(x, 0, 1.4);
    keep(bake(flags, solid, glow));
    for (let j = 0; j < 3; j += 1) {
      const id = FRIENDS[(i * 3 + j) % FRIENDS.length],
        g = friend(id);
      g.position.set(x - 3.4 + j * 3.4, 0, 2.6);
      keep(g);
      crowd.push({ g, x: g.position.x, n: i * 3 + j });
    }
  }
  dressStreet();
  const list = [],
    size = {
      cottage: 1.7,
      hedge: 1.1,
      icepeak: 1.1,
      palm: 0.85,
      shell: 1,
      mesa: 0.6,
      giant: 0.8,
      willow: 0.8,
      spike: 0.7,
      shard: 1.1,
      cactus: 1.3,
    };
  for (let i = 0; i <= STOPS; i += 1)
    for (let j = 0; j < 3; j += 1) {
      const id = land.tall[(i + j) % 3];
      list.push([
        id,
        i * GAP + GAP / 2 - 6 + j * 6,
        -5 - (j % 2) * 2.4,
        (size[id] ?? 1.5) * (0.85 + odd(i * 5 + j) * 0.3),
        i * 7 + j,
      ]);
    }
  for (let i = 0; i < 46; i += 1) {
    const x = -30 + i * 6.4 + odd(i) * 3;
    if (Math.abs(x - FAIR) > 20 && !land.sea)
      list.push([land.tall[i % 3], x, -26 - odd(i * 3 + 1) * 26, 1.4 + odd(i + 4) * 0.5, i + 90]);
  }
  for (let i = 0; i < 64; i += 1) {
    const x = -26 + i * 4.2 + odd(i) * 2,
      z = 9.6 + odd(i + 9) * 9;
    // On an upright screen a stage may reach over the road.
    if (z > 15.5 || Math.abs(x - Math.round(x / GAP) * GAP) > 7)
      list.push([land.small[i % 2], x, z, (place === 'snow' ? 0.18 : 0.5) + odd(i) * (place === 'snow' ? 0.1 : 0.3), i + 300]);
  }
  all.push(...plant(stage, list, 46, LAND_PLANTS));

  // Houses, stalls, lamps, boats and balloons.
  function dressStreet() {
    const still = new Group(),
      put = (id, x, z, big, turn = 0, seed = 1, high = 0, to = still) => {
        const g = new Group();
        LANDMARKS[id](low, g, seed);
        g.position.set(x, high, z);
        g.scale.setScalar(big);
        g.rotation.y = turn;
        to.add(g);
        return g;
      };
    if (land.row)
      for (let i = 0; i < 48; i += 1) {
        const x = -44 + i * 6.3;
        if (Math.abs(x - FAIR) > 19)
          put(land.row, x, -15.5 - odd(i) * 2.4, land.row === 'lodge' ? 1 : 1.32, (odd(i + 4) - 0.5) * 0.12, i + 1);
      }
    if (place === 'snow') {
      for (let i = 0; i < 9; i += 1) put('peak', -60 + i * 38, -62 - (i % 2) * 10, 2.3, 0, i);
      for (let i = 0; i <= STOPS; i += 1) {
        put('snowman', i * GAP + GAP / 2 - 10, -2.2, 1.1, 0.2, i);
        put('igloo', i * GAP + GAP / 2 + 10, -4.4, 1, -0.2, i);
      }
    } else
      for (let i = 0; i <= STOPS; i += 1)
        for (const s of [-1, 1]) put('stall', i * GAP + GAP / 2 + s * 8.2, -1.7, 0.95, -s * 0.12, i * 2 + s);
    for (let i = 0; i < 26; i += 1) {
      const x = -20 + i * 9;
      if (Math.abs(x - Math.round(x / GAP) * GAP) < 8 || Math.abs(x - FAIR) < 16) continue;
      low.drum(still, 0.07, 0.11, 3.1, '#4c5a80', x, 1.55, 3.7, 10);
      low.ball(still, 0.27, low.paint('#fff2b8', true), x, 3.25, 3.7);
    }
    if (land.sea) {
      const shape = new PlaneGeometry(900, 260),
        paint = new MeshStandardMaterial({ color: '#4aa9d8', roughness: 0.18 }),
        sea = new Mesh(shape, paint),
        foam = new Mesh(new PlaneGeometry(900, 1), new MeshStandardMaterial({ color: '#fff3e0', roughness: 1 }));
      made.push(shape, paint, foam.geometry, foam.material);
      for (const [m, z, y] of [
        [sea, -152, 0],
        [foam, -22, 0.01],
      ]) {
        m.rotation.x = -Math.PI / 2;
        m.position.set(FAIR / 2, y, z);
        keep(m, false);
      }
      for (let i = 0; i < 9; i += 1) put('sailboat', -30 + i * 30, -34 - odd(i) * 22, 1.35, (odd(i) - 0.5) * 0.8, i);
      for (let i = 0; i < 16; i += 1)
        if (Math.abs(-30 + i * 17 - FAIR) > 18) put('umbrella', -30 + i * 17, -14 - odd(i) * 4, 1.2, 0.3, i);
      put('lighthouse', GAP * 2.5, -30, 1.35);
    }
    keep(bake(still, solid, glow));
    for (let i = 0; i < 7; i += 1) {
      const g = put('balloon', -6 + i * 40, -24 - odd(i) * 10, 1.15, 0, i, 11 + odd(i + 3) * 4, scene);
      bake(g, solid, glow);
      keep(g, false);
      floating.push({ g, y: g.position.y, x: g.position.x });
    }
  }

  // The fairground: the parade goes round the big tent.
  const ring = new Group();
  k.drum(ring, RING + 2, RING + 2, 0.06, land.road, 0, 0, 0, 60);
  k.drum(ring, RING - 2, RING - 2, 0.1, land.ground, 0, 0, 0, 60);
  ring.position.set(FAIR, 0, ROAD - RING);
  keep(bake(ring, solid, glow));
  const big = new Group();
  tent('#ff4b5c', '#fff6e4')(k, big);
  big.position.set(FAIR, 0, ROAD - RING);
  big.scale.setScalar(1.25);
  keep(bake(big, solid, glow));
  const stand = new Group(),
    wheel = new Group();
  wheelStand(k, stand);
  bigWheel(k, wheel);
  stand.position.set(FAIR + 9, 0, -17);
  wheel.position.set(FAIR + 9, 6.2, -17);
  stand.scale.setScalar(1.15);
  wheel.scale.setScalar(1.15);
  keep(bake(stand, solid, glow));
  keep(bake(wheel, solid, glow));
  [
    ['#2f8cff', '#fff6e4', -13],
    ['#ffc91f', '#ff7ab0', -5],
  ].forEach(([a, b, x], i) => {
    const one = new Group();
    tent(a, b)(k, one);
    one.position.set(FAIR + x, 0, -15 - i * 2);
    keep(bake(one, solid, glow));
  });
  return {
    crowd,
    wheel,
    tick(clock) {
      floating.forEach(({ g, x, y }, i) => {
        g.position.y = y + Math.sin(clock * 0.45 + i * 1.7) * 0.7;
        g.position.x = x + Math.sin(clock * 0.13 + i) * 2;
      });
    },
    leave() {
      all.forEach((one) => {
        unbake(one);
        one.removeFromParent();
      });
      made.forEach((one) => one.dispose());
    },
  };
}
