import { Group, Mesh, MeshStandardMaterial, PlaneGeometry } from 'three';
import { bake, unbake } from '../../little/games/train/trainModels.js';
import { plant } from '../dinos/jungle.js';
import { odd } from '../dinos/stage.js';
import { TAU } from '../worldquest/questKit.js';
import { STOPS } from './eaglePlan.js';
import { ground as grain } from '../../shared/texture.js';

// Every place is a long strip of land. The stops are along it, one after another.
export const GAP = 40;
export const stopX = (i) => i * GAP;
const LAST = stopX(STOPS - 1);

const DAY = { top: '#4fb4f2', low: '#e6f7ee', fog: '#cfeee0', air: ['#ffffff', '#a8cf8d', 1.75], sun: ['#fff1cf', 2.5] };
// `tall` stands far behind, `mid` nearer, `small` round the edges and in front.
export const LANDS = Object.freeze({
  savanna: {
    sky: { ...DAY, top: '#f39a5b', low: '#ffe6ad', fog: '#ffdca4', air: ['#fff3dd', '#d6a75c', 1.7] },
    ground: '#e3bf66',
    path: '#efd590',
    hills: ['#d79f54', '#c98d47', '#e0b066'],
    tall: [
      ['acacia', 1.5],
      ['baobab', 1.4],
      ['acacia', 1.9],
    ],
    mid: [
      ['acacia', 0.9],
      ['rock', 1.1],
    ],
    small: [
      ['grass', 0.6],
      ['grass', 0.5],
    ],
    hiders: ['drybush', 'rock', 'bush'],
  },
  farm: {
    sky: DAY,
    ground: '#8bcf5c',
    path: '#bfe58a',
    hills: ['#6fbf56', '#86cb5c', '#5fb254'],
    tall: [
      ['oak', 1.5],
      ['windmill', 1.5],
      ['cottage', 1.6],
      ['oak', 1.8],
    ],
    mid: [
      ['hedge', 1],
      ['oak', 0.8],
    ],
    small: [
      ['bloom', 0.55],
      ['leaves', 0.5],
    ],
    hiders: ['hay', 'crate', 'bush'],
  },
  sea: {
    sky: { top: '#0f7fc4', low: '#3fc0e2', fog: '#2fa9d6', air: ['#d9f6ff', '#5fb6c4', 2], sun: ['#e8fbff', 1.9] },
    fog: [30, 120],
    ground: '#ecd59a',
    path: '#f7e7bb',
    hills: ['#2c8fb5', '#2a83ad', '#3a9dbd'],
    tall: [
      ['seagrass', 2.6],
      ['fancoral', 2.4],
      ['coral', 2.6],
    ],
    mid: [
      ['braincoral', 1.4],
      ['anemone', 1.4],
      ['seagrass', 1.6],
    ],
    small: [
      ['starfish', 0.7],
      ['shell', 0.6],
      ['anemone', 0.6],
    ],
    hiders: ['coral', 'weed', 'rock'],
    air: 'bubbles',
  },
  dinos: {
    sky: { ...DAY, top: '#6a6fd6', low: '#ffc89a', fog: '#f6c7a4', air: ['#ffe9d8', '#b98f7a', 1.7], sun: ['#ffc27d', 2.5] },
    ground: '#8fae55',
    path: '#c7c078',
    hills: ['#7e9a55', '#8a7a5b', '#6f8d50'],
    tall: [
      ['palm', 1.3],
      ['giant', 0.9],
      ['palm', 1.6],
    ],
    mid: [
      ['fern', 1.3],
      ['rock', 1],
    ],
    small: [
      ['fern', 0.55],
      ['mushroom', 0.6],
    ],
    hiders: ['fern', 'rock', 'log'],
    volcano: true,
  },
  jungle: {
    sky: { ...DAY, top: '#39b69b', low: '#dff7c8', fog: '#bfe9b8', air: ['#f6ffe9', '#6fae62', 1.8] },
    ground: '#5db257',
    path: '#93cf72',
    hills: ['#2f9156', '#3a9f5b', '#27834e'],
    tall: [
      ['giant', 1.1],
      ['palm', 1.5],
      ['giant', 1.3],
    ],
    mid: [
      ['leaves', 1.5],
      ['bromeliad', 1.6],
      ['fern', 1.4],
    ],
    small: [
      ['bloom', 0.7],
      ['fern', 0.5],
    ],
    hiders: ['fern', 'bush', 'log'],
  },
  woods: {
    sky: { top: '#1d2f6f', low: '#6a8fd0', fog: '#5876b4', air: ['#dbe7ff', '#4d7a74', 2.1], sun: ['#dfe9ff', 1.9] },
    ground: '#4f8f5c',
    path: '#76ad75',
    hills: ['#2d5f63', '#35706a', '#28565c'],
    tall: [
      ['oak', 1.7],
      ['pine', 1.6],
      ['oak', 1.4],
    ],
    mid: [
      ['pine', 0.8],
      ['logpile', 1],
    ],
    small: [
      ['mushroom', 0.7],
      ['fern', 0.5],
    ],
    hiders: ['log', 'toadstool', 'bush'],
    air: 'glow',
    moon: true,
  },
  snow: {
    sky: { top: '#4aa3e8', low: '#e4f6ff', fog: '#d8effb', air: ['#ffffff', '#b9d8ea', 1.6], sun: ['#fff6e4', 2.1] },
    // Blue enough for a white bird to be seen.
    ground: '#cfe6f5',
    path: '#e9f6fd',
    hills: ['#cfe8f7', '#e6f4fc', '#bfdff2'],
    tall: [
      ['icepeak', 1.7],
      ['iceberg', 1.5],
    ],
    mid: [
      ['iceberg', 0.6],
      ['pine', 1],
      ['iceberg', 0.45],
    ],
    small: [
      ['icepeak', 0.26],
      ['rock', 0.3],
    ],
    hiders: ['snowheap', 'ice', 'rock'],
    air: 'snow',
  },
  japan: {
    sky: { ...DAY, top: '#7cc4f4', low: '#ffe3ec', fog: '#fbdfe8' },
    ground: '#9dd27e',
    path: '#cfeaa9',
    hills: ['#79b970', '#8cc67d', '#6cae69'],
    tall: [
      ['sakura', 1.6],
      ['pagoda', 1.5],
      ['sakura', 1.9],
      ['gate', 1.6],
    ],
    mid: [
      ['sakura', 0.9],
      ['lantern', 1.1],
      ['bamboo', 1.2],
    ],
    small: [
      ['bloom', 0.5],
      ['leaves', 0.45],
    ],
    hiders: ['bamboo', 'fan', 'bush'],
    air: 'petals',
    fuji: true,
  },
});

// Puts a place into the scene. `leave` takes it away again.
export function buildLand(stage, id, { tall = false } = {}) {
  const { low, scene, solid, glow } = stage,
    land = LANDS[id],
    made = [],
    own = (thing) => (made.push(thing), thing),
    all = [];
  stage.sky(`eagle-${id}`, land.sky);
  [scene.fog.near, scene.fog.far] = land.fog ?? [70, 230];
  const flat = (colour, w, d, x, y, z) => {
    const m = new Mesh(own(new PlaneGeometry(w, d)), grain(own, own(new MeshStandardMaterial({ color: colour, roughness: 1 }))));
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    m.receiveShadow = true;
    scene.add(m);
    all.push(m);
  };
  flat(land.ground, 700, 460, LAST / 2, 0, -90);
  // Lighter patches, so that the ground is not all the same.
  const spots = new Group();
  for (let i = 0; i < 40; i += 1) {
    const wide = 5 + odd(i + 21) * 8;
    stage.k.egg(spots, land.path, [-36 + i * 6.2, 0, 9 - odd(i * 2 + 5) * 40], [wide, 0.05, wide * 0.42]);
  }
  bake(spots, solid, glow);
  spots.traverse((m) => (m.castShadow = false));
  scene.add(spots);
  all.push(spots);
  // Hills far behind, in two rows.
  const back = new Group();
  for (let i = 0; i < 26; i += 1) {
    const row = i % 2;
    low.egg(
      back,
      land.hills[i % 3],
      [-110 + i * 15, -4, -105 - row * 34],
      [44 + odd(i) * 22, 22 + odd(i + 9) * 26 + row * 18, 30],
    );
  }
  if (land.volcano) {
    low.cone(back, 34, 62, '#7a5b52', LAST / 2 + 24, 24, -128, 9);
    low.ball(back, 8, '#ff7b2e', LAST / 2 + 24, 51, -127, true);
  }
  if (land.fuji) {
    low.cone(back, 70, 74, '#7f9fc4', LAST / 2 - 18, 28, -170, 12);
    low.cone(back, 29, 31, '#ffffff', LAST / 2 - 18, 50, -169.4, 12);
  }
  if (land.moon) low.ball(back, 8, '#fff6cf', LAST / 2 - 40, 66, -150, true);
  bake(back, solid, glow);
  back.traverse((m) => (m.castShadow = false));
  scene.add(back);
  all.push(back);

  const list = [],
    put = ([name, size], x, z, seed) => list.push([name, x, z, size * (0.85 + odd(seed) * 0.3), seed]);
  // Tall things stand behind everybody, further back on a tall screen, where more rows are needed.
  const behind = tall ? -22 : -15;
  for (let i = 0; i < 38; i += 1)
    put(land.tall[i % land.tall.length], -36 + i * 6.4 + odd(i) * 3, behind - 9 - odd(i * 3 + 1) * 34, i + 1);
  for (let i = 0; i < 30; i += 1)
    put(land.mid[i % land.mid.length], -34 + i * 7.8 + odd(i + 50) * 4, behind - odd(i * 5) * 7, i + 60);
  // Between one stop and the next.
  for (let i = -1; i < STOPS; i += 1)
    for (let j = 0; j < 3; j += 1)
      put(land.mid[(i + j + 4) % land.mid.length], stopX(i) + GAP / 2 - 2 + j * 2, -3 - j * 4, i * 3 + j + 120);
  // Little things on the ground, never in front of anybody.
  for (let i = 0; i < 34; i += 1)
    put(land.small[i % land.small.length], -32 + i * 6.7 + odd(i + 7) * 3, 5.2 + odd(i + 3) * 2.4, i + 200);
  for (let i = 0; i < 22; i += 1)
    put(land.small[i % land.small.length], -30 + i * 10 + odd(i) * 5, behind + 1.5 + odd(i * 2) * 2, i + 240);
  all.push(...plant(stage, list));
  return {
    land,
    leave() {
      all.forEach((one) => {
        unbake(one);
        one.removeFromParent();
      });
      made.forEach((one) => one.dispose());
    },
  };
}
// What is in the air: bubbles, snow, petals or little lights.
export const AIR = Object.freeze({
  bubbles: { n: 40, colour: '#d9f7ff', size: 0.9, up: 1.5, sway: 0.5 },
  snow: { n: 70, colour: '#ffffff', size: 0.8, up: -1.3, sway: 0.8 },
  petals: { n: 46, colour: '#ffb3d0', size: 0.9, up: -0.9, sway: 1.6 },
  glow: { n: 26, colour: '#fff07a', size: 0.75, up: 0.12, sway: 1.2 },
});
export const turnOf = (i, n) => (i / n) * TAU;
