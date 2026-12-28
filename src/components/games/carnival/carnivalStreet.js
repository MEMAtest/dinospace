import { Group, Mesh, MeshStandardMaterial, PlaneGeometry } from 'three';
import { bake, unbake } from '../../little/games/train/trainModels.js';
import { plant } from '../dinos/jungle.js';
import { odd } from '../dinos/stage.js';
import { bigWheel, bunting, tent, wheelStand } from './carnivalModels.js';
import { FRIENDS, STOPS } from './carnivalPlan.js';
import { ground as grain } from '../../shared/texture.js';

// The road from the start, past five stages, to the fairground.
export const GAP = 36,
  ROAD = 6.4,
  RING = 7.4;
export const middleOf = (stop) => (stop + 1) * GAP;
export const FAIR = middleOf(STOPS);

const LANDS = {
  day: {
    ground: '#86cf6a',
    road: '#f3dfae',
    hills: ['#6cb868', '#7dc473', '#5fae66'],
    tall: ['oak', 'cottage', 'oak'],
    small: ['bloom', 'grass'],
  },
  sunset: {
    ground: '#a9da7c',
    road: '#f0cf9c',
    hills: ['#c9975f', '#b98a63', '#d6a566'],
    tall: ['oak', 'cottage', 'hedge'],
    small: ['bloom', 'bloom'],
  },
  night: {
    ground: '#6db384',
    road: '#c9bfa3',
    hills: ['#3f7d74', '#4a8a7c', '#376f6c'],
    tall: ['pine', 'cottage', 'oak'],
    small: ['bloom', 'grass'],
  },
  snow: {
    ground: '#eef7ff',
    road: '#d5e6f3',
    hills: ['#d3e8f6', '#e6f3fc', '#c3dff1'],
    tall: ['pine', 'icepeak', 'pine'],
    small: ['rock', 'icepeak'],
  },
};
export const SNOW_SKY = {
  top: '#79bdf0',
  low: '#eaf6ff',
  fog: '#dceefa',
  air: ['#ffffff', '#c4d7ea', 1.7],
  sun: ['#fff4e0', 2.1],
};

export function buildCarnivalStreet(stage, place, friend) {
  const { low, k, scene, solid, glow } = stage,
    land = LANDS[place],
    made = [],
    all = [],
    crowd = [],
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
  const list = [],
    size = { cottage: 1.7, hedge: 1.1, icepeak: 1.1 };
  for (let i = 0; i <= STOPS; i += 1)
    for (let j = 0; j < 3; j += 1) {
      const id = land.tall[(i + j) % 3];
      list.push([
        id,
        i * GAP + GAP / 2 - 6 + j * 6,
        -4.5 - (j % 2) * 3,
        (size[id] ?? 1.5) * (0.85 + odd(i * 5 + j) * 0.3),
        i * 7 + j,
      ]);
    }
  for (let i = 0; i < 46; i += 1) {
    const x = -30 + i * 6.4 + odd(i) * 3;
    if (Math.abs(x - FAIR) > 20) list.push([land.tall[i % 3], x, -18 - odd(i * 3 + 1) * 26, 1.4 + odd(i + 4) * 0.5, i + 90]);
  }
  for (let i = 0; i < 64; i += 1) {
    const x = -26 + i * 4.2 + odd(i) * 2,
      z = 9.6 + odd(i + 9) * 9;
    // On an upright screen a stage may reach over the road.
    if (z > 15.5 || Math.abs(x - Math.round(x / GAP) * GAP) > 7)
      list.push([land.small[i % 2], x, z, 0.5 + odd(i) * 0.3, i + 300]);
  }
  all.push(...plant(stage, list));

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
    leave() {
      all.forEach((one) => {
        unbake(one);
        one.removeFromParent();
      });
      made.forEach((one) => one.dispose());
    },
  };
}
