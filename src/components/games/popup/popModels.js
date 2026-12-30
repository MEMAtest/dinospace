// Everything that can stand up out of a pop-up book. Every model faces +x and stands on y = 0.
import { Box3, Group, Vector3 } from 'three';
import { INK, TAU } from '../worldquest/questKit.js';
import { MODELS } from '../worldquest/questModels.js';
import { buildStar } from '../story/storyModels.js';
import { LANDMARKS } from '../../shared/scenery/landmarks.js';
import { LAND_PLANTS } from '../dinopark/landPlants.js';

const puff = (k, g, colour, spots) => spots.forEach(([x, y, z, r]) => k.ball(g, r, colour, z, y, x));
const snow = (k, g) => {
  k.ball(g, 0.85, '#ffffff', 0, 0.74, 0);
  k.ball(g, 0.64, '#ffffff', 0, 1.86, 0);
  k.ball(g, 0.5, '#ffffff', 0, 2.76, 0);
  k.eyes(g, 0.43, 2.9, 0.17, 0.085);
  k.smile(g, 0.13, 0.47, 2.62);
  k.cone(g, 0.1, 0.5, '#ff8a2e', 0.68, 2.76, 0, 10).rotation.z = -Math.PI / 2;
  for (const s of [-1, 1]) {
    const arm = k.part(g, [0, 2, s * 0.52], ['x', 0.3, 5, s]);
    arm.userData.arm = s;
    k.limb(arm, '#8a5a34', [0, 0, 0], [0.1, 0.34, s * 0.74], 0.05);
    k.limb(arm, '#8a5a34', [0.08, 0.28, s * 0.6], [0.2, 0.52, s * 0.62], 0.035);
  }
};
const lid = (k, g, x, y, open) => {
  const top = new Group();
  top.position.set(x, y, 0);
  top.rotation.z = open ? 1.9 : 0;
  g.add(top);
  const curve = k.drum(top, 0.55, 0.55, 1.7, '#a8642f', 0.55, 0, 0, 24);
  curve.rotation.x = Math.PI / 2;
  for (const z of [-0.62, 0.62]) k.drum(top, 0.58, 0.58, 0.16, '#ffc93c', 0.55, 0, z, 24).rotation.x = Math.PI / 2;
  if (!open) k.box(top, 0.12, 0.34, 0.3, '#ffe27a', 1.12, -0.06, 0, 0.04);
};
const chest = (k, g, open) => {
  k.box(g, 1.1, 0.8, 1.7, '#8d4f22', 0, 0.42, 0, 0.08);
  for (const z of [-0.62, 0.62]) k.box(g, 1.16, 0.84, 0.16, '#ffc93c', 0, 0.42, z, 0.04);
  k.box(g, 0.06, 0.3, 0.28, '#ffe27a', 0.57, 0.6, 0, 0.03);
  lid(k, g, -0.55, 0.82, open);
  if (!open) return;
  ['#7fe3ff', '#ff7ab0', '#ffe04a', '#8dff9e', '#c79bff', '#ff9d3c', '#7fe3ff', '#ffe04a'].forEach((c, i) =>
    k.ball(g, 0.17, k.paint(c, true), ((i % 2) - 0.5) * 0.5, 0.92 + (i % 3) * 0.08, (i - 3.5) * 0.19),
  );
};
// Models of our own.
const OWN = {
  snowbare: snow,
  snowman(k, g) {
    snow(k, g);
    k.drum(g, 0.56, 0.6, 0.24, '#e2474a', 0, 2.34, 0, 20);
    k.pill(g, 0.11, 0.46, '#e2474a', 0.5, 2.04, 0.3);
    k.drum(g, 0.66, 0.66, 0.08, '#2c3566', 0, 3.14, 0, 24);
    k.drum(g, 0.4, 0.44, 0.56, '#2c3566', 0, 3.42, 0, 24);
    k.drum(g, 0.45, 0.45, 0.14, '#ffc93c', 0, 3.24, 0, 24);
    for (const y of [1.65, 1.95]) k.ball(g, 0.07, INK, 0.61, y, 0);
  },
  cloud(k, g) {
    puff(k, g, k.paint('#f4f8ff', true), [
      [0, 0.66, 0, 0.66],
      [-0.7, 0.5, 0, 0.5],
      [0.72, 0.52, 0, 0.52],
      [-0.32, 0.92, 0.05, 0.46],
      [0.36, 0.98, -0.02, 0.42],
      [-1.14, 0.36, 0, 0.32],
      [1.18, 0.36, 0, 0.32],
    ]);
  },
  raincloud(k, g) {
    puff(k, g, '#7583a8', [
      [0, 0.66, 0, 0.66],
      [-0.7, 0.5, 0, 0.5],
      [0.72, 0.52, 0, 0.52],
      [-0.32, 0.92, 0.05, 0.46],
      [0.36, 0.98, -0.02, 0.42],
    ]);
    k.eyes(g, 0.6, 0.74, 0.2, 0.09);
    for (const s of [-1, 1]) k.limb(g, INK, [0.7, 0.98, s * 0.12], [0.62, 1.06, s * 0.34], 0.03);
    for (const x of [-0.6, 0, 0.6]) k.egg(g, k.paint('#6fc8ff', true), [0, -0.06, x], [0.12, 0.3, 0.12]);
  },
  bowl(k, g) {
    k.turned(
      g,
      'mixbowl',
      '#4aa3ff',
      [
        [0.02, 0.02],
        [0.5, 0.04],
        [0.92, 0.42],
        [1.08, 0.98],
        [1.14, 1.02],
        [1.02, 1],
        [0.9, 0.6],
      ],
      36,
    );
    k.hoop(g, 1.09, 0.07, '#ffffff', 0, 1, 0).rotation.x = Math.PI / 2;
    k.drum(g, 0.98, 0.9, 0.12, '#ffe2a0', 0, 0.8, 0, 30);
    k.egg(g, '#fff1c9', [0.2, 0.87, 0.2], [0.8, 0.1, 0.6]);
    k.limb(g, '#c98a4b', [-0.3, 0.8, -0.2], [-0.75, 1.75, -0.5], 0.07);
  },
  bucket(k, g) {
    k.drum(g, 0.72, 0.5, 1.1, '#ff5d6c', 0, 0.55, 0, 28);
    k.hoop(g, 0.72, 0.06, '#ffd23c', 0, 1.1, 0).rotation.x = Math.PI / 2;
    k.ball(g, 0.16, '#ffd23c', 0.62, 0.6, 0);
    k.limb(g, '#4aa3ff', [0, 1, 0.3], [0.1, 1.8, 0.62], 0.06);
  },
  snowheap(k, g) {
    k.egg(g, '#ffffff', [0, 0.35, 0], [1.7, 1.3, 2]);
    k.egg(g, '#f1f7ff', [0.3, 0.2, 0.7], [1.1, 0.8, 1.1]);
    k.egg(g, '#f1f7ff', [0.2, 0.18, -0.75], [1, 0.7, 1]);
  },
  present(k, g) {
    k.box(g, 1.2, 1, 1.3, '#8d5cf6', 0, 0.5, 0, 0.08);
    k.box(g, 1.3, 0.26, 1.4, '#a67dff', 0, 1.04, 0, 0.07);
    k.box(g, 1.34, 1.18, 0.26, '#ffd23c', 0, 0.6, 0, 0.03);
    for (const s of [-1, 1]) k.egg(g, '#ffd23c', [0, 1.36, s * 0.28], [0.2, 0.34, 0.56]).rotation.x = s * 0.5;
  },
  // A soft blue cloth with a frill of lace.
  hankie(k, g) {
    const cloth = new Group();
    cloth.position.y = 0.86;
    cloth.rotation.x = 0.14;
    g.add(cloth);
    k.box(cloth, 0.12, 1.24, 1.36, '#5fb8ff', 0, 0, 0, 0.05);
    k.box(cloth, 0.14, 0.92, 1.04, '#9fd6ff', 0, 0, 0, 0.05);
    for (let i = 0; i < 28; i += 1) {
      const side = Math.floor(i / 7),
        far = (i % 7) / 3.5 - 1,
        [y, z] = [
          [0.62, far * 0.68],
          [-far * 0.62, 0.68],
          [-0.62, -far * 0.68],
          [far * 0.62, -0.68],
        ][side];
      k.ball(cloth, 0.13, '#ffffff', 0, y, z);
    }
    for (const [y, z] of [
      [0.2, -0.24],
      [0.2, 0.24],
      [-0.2, 0],
    ])
      k.ball(cloth, 0.1, '#ffffff', 0.05, y, z);
  },
  // Three curls of wind.
  gust(k, g) {
    [
      [1.95, 0.5, '#4db4ff', 0],
      [0.95, 0.62, '#8fd2ff', 0.3],
      [0.1, 0.42, '#4db4ff', -0.1],
    ].forEach(([y, r, colour, shift]) => {
      const points = [
        [0, y, 1.2 + shift],
        [0, y + 0.05, 0.5 + shift],
      ];
      for (let i = 0; i <= 6; i += 1) {
        const a = -Math.PI / 2 + i * 0.75;
        points.push([0, y + r + Math.sin(a) * r * (1 - i * 0.07), -0.45 + shift - Math.cos(a) * r * (1 - i * 0.07)]);
      }
      k.hose(
        g,
        colour,
        points,
        points.map((_, i) => 0.12 - Math.abs(i - 4) * 0.012),
        12,
        44,
      );
      for (const p of [points[0], points.at(-1)]) k.ball(g, 0.075, colour, ...p);
    });
  },
  // Black and white squares: who will be first?
  raceflag(k, g) {
    k.drum(g, 0.08, 0.08, 2.5, '#ff5d6c', 0, 1.25, 0.9, 14);
    k.ball(g, 0.15, '#ffd23c', 0, 2.56, 0.9);
    for (let y = 0; y < 4; y += 1)
      for (let z = 0; z < 5; z += 1)
        k.box(g, 0.1, 0.33, 0.33, (y + z) % 2 ? '#ffffff' : '#2b3252', 0, 1.28 + y * 0.32, 0.66 - z * 0.32, 0.02);
  },
  // Two pink ears behind a heap of snow.
  hideout(k, g) {
    k.ball(g, 0.5, '#ff9fc4', -0.35, 1.1, 0);
    for (const s of [-1, 1]) {
      k.egg(g, '#ff9fc4', [-0.35, 1.86, s * 0.24], [0.24, 0.95, 0.3]);
      k.egg(g, '#ffd6e7', [-0.25, 1.86, s * 0.24], [0.12, 0.7, 0.16]);
    }
    k.eyes(g, 0.05, 1.26, 0.18, 0.1);
    k.egg(g, '#dcebfb', [0.35, 0.42, 0], [1.1, 1.24, 2.3]);
    k.egg(g, '#ffffff', [0.5, 0.3, 0.75], [1, 0.9, 1.2]);
    k.egg(g, '#ffffff', [0.5, 0.28, -0.8], [1, 0.84, 1.1]);
  },
  // Tipped towards him, so that its round top can be seen.
  sunshade(k, g) {
    const one = new Group();
    OWN.parasol(k, one);
    k.drum(one, 0.15, 0.15, 3, '#ffd23c', 0, 1.5, 0, 18);
    one.rotation.z = -0.42;
    g.add(one);
    k.egg(g, '#ffffff', [0, 0.1, 0], [1.6, 0.7, 1.6]);
  },
  // The cake on its way down the hill.
  rollcake(k, g) {
    const cake = buildStar(k, 'cake'),
      box = new Box3().setFromObject(cake),
      s = 1.5 / (box.max.y - box.min.y);
    cake.scale.multiplyScalar(s);
    const tipped = new Group();
    tipped.add(cake);
    tipped.position.set(0, 0.62, 0.1);
    tipped.rotation.x = -0.75;
    g.add(tipped);
    k.limb(g, '#4db35a', [0, 0.86, 1.5], [0, -0.3, -1.6], 0.17);
    const points = Array.from({ length: 6 }, (_, i) => {
      const a = 2 - i * 0.36;
      return [0.3, 0.95 + Math.sin(a) * 1.35, Math.cos(a) * -1.35 - 0.1];
    });
    k.hose(
      g,
      '#ff9f1a',
      points,
      points.map(() => 0.1),
      12,
      24,
    );
    k.cone(g, 0.3, 0.5, '#ff9f1a', ...points.at(-1), 20).rotation.x = Math.PI;
  },
  wheel(k, g) {
    const tyre = k.hoop(g, 0.7, 0.2, '#2b3252', 0, 0.9, 0);
    tyre.rotation.y = Math.PI / 2;
    k.drum(g, 0.52, 0.52, 0.2, '#ffcf2e', 0, 0.9, 0, 28).rotation.z = Math.PI / 2;
    k.drum(g, 0.16, 0.16, 0.34, '#ffffff', 0, 0.9, 0, 20).rotation.z = Math.PI / 2;
  },
  flag(k, g) {
    k.drum(g, 0.07, 0.07, 2.4, '#ffffff', 0, 1.2, 0, 14);
    k.ball(g, 0.13, '#ffd23c', 0, 2.44, 0);
    k.box(g, 0.08, 0.8, 1.2, '#ff5d6c', 0, 1.94, -0.64, 0.03);
    k.ball(g, 0.2, '#ffffff', 0.02, 1.94, -0.64).scale.x = 0.4;
  },
  sandpile(k, g) {
    k.cone(g, 1.5, 1.3, '#f1cd84', 0, 0.62, 0, 26);
    k.egg(g, '#e8bf70', [0, 0.1, 0], [3.4, 0.6, 3.2]);
    for (const s of [-1, 1]) {
      const bar = k.box(g, 0.14, 0.95, 0.24, '#e2474a', 0.68, 0.78, 0, 0.05);
      bar.rotation.set(s * 0.75, 0, 0.72, 'ZXY');
    }
  },
  chest: (k, g) => chest(k, g, false),
  chestopen: (k, g) => chest(k, g, true),
  banana(k, g) {
    [-0.34, 0, 0.34].forEach((turn, i) => {
      const one = new Group();
      k.hose(
        one,
        ['#ffd23c', '#ffdb57', '#ffcb2e'][i],
        [
          [-0.05, 1.5, 0],
          [0.42, 1.12, 0],
          [0.62, 0.62, 0],
          [0.44, 0.12, 0],
          [0.02, -0.2, 0],
        ],
        [0.1, 0.22, 0.26, 0.21, 0.07],
        14,
        18,
      );
      k.ball(one, 0.085, '#6b4a2b', 0, -0.21, 0);
      one.rotation.y = -0.5 - turn * 2;
      one.position.y = 0.3;
      g.add(one);
    });
    k.drum(g, 0.1, 0.16, 0.36, '#7a5a30', 0, 1.9, 0, 12);
  },
  parasol(k, g) {
    k.drum(g, 0.08, 0.08, 3.5, '#ffffff', 0, 1.75, 0, 14);
    const dome = (id, colour, points) => k.turned(g, `parasol-${id}`, colour, points, 48);
    // From the edge up to the point, so that the outside is the side one sees.
    dome('top', '#ff5d6c', [
      [1.92, 2.56],
      [1.66, 3],
      [1.2, 3.42],
      [0.6, 3.74],
      [0.02, 3.86],
    ]);
    dome('band', '#ffffff', [
      [1.56, 3.16],
      [1.34, 3.39],
      [1.04, 3.61],
      [0.76, 3.75],
    ]);
    for (let i = 0; i < 14; i += 1) {
      const a = (i / 14) * TAU;
      k.ball(g, 0.2, i % 2 ? '#ffffff' : '#ffd23c', Math.cos(a) * 1.86, 2.58, Math.sin(a) * 1.86);
    }
    k.ball(g, 0.16, '#ffd23c', 0, 3.94, 0);
  },
  bush(k, g) {
    puff(k, g, '#4db35a', [
      [0, 0.55, 0, 0.62],
      [-0.62, 0.4, 0.05, 0.46],
      [0.62, 0.42, 0, 0.48],
    ]);
    [
      [0.3, 0.8, 0.45],
      [-0.4, 0.6, 0.44],
      [0.75, 0.5, 0.42],
      [0, 0.45, 0.6],
    ].forEach(([x, y, z], i) => k.ball(g, 0.09, ['#ff7ab0', '#ffe04a'][i % 2], z, y, x));
  },
  moonrock(k, g) {
    k.rock(g, 0.9, '#a9aecb', 0, 0.35, 0);
    k.rock(g, 0.55, '#bfc4dc', 0.3, 0.2, 0.8);
  },
};
const LAND = new Set([
  'lighthouse',
  'sailboat',
  'windmill',
  'barn',
  'igloo',
  'sandcastle',
  'castle',
  'toadhouse',
  'townhouse',
  'balloon',
  'gems',
  'baobab',
  'stall',
  'lodge',
  'temple',
]);
const known = (id) => OWN[id] || LAND.has(id) || LAND_PLANTS[id];
export function buildPop(k, id, seed = 0) {
  if (!known(id)) return buildStar(k, id);
  const g = new Group();
  if (OWN[id]) {
    OWN[id](k, g);
    return g;
  }
  // Landmarks and plants look towards +z: turned round to match the rest.
  const one = new Group();
  (LAND.has(id) ? LANDMARKS : LAND_PLANTS)[id](k, one, seed);
  one.rotation.y = Math.PI / 2;
  g.add(one);
  g.userData.wheels = one.userData.wheels;
  one.userData.wheels = undefined;
  return g;
}
export const sizeUp = (g) => {
  g.updateMatrixWorld(true);
  const box = new Box3().setFromObject(g);
  return { box, size: box.getSize(new Vector3()) };
};
// How tall each star of a story is when it stands on the page. The rest are 1.9.
export const TALL = Object.freeze({
  dragon: 2,
  giant: 3.9,
  lion: 1.9,
  elephant: 1.9,
  crab: 1.5,
  frog: 1.4,
  star: 1.5,
  mouse: 0.8,
  hen: 1.8,
  turtle: 1.6,
  whale: 2.6,
  monkey: 1.8,
  squirrel: 1.8,
  bunny: 2,
  snowbare: 2.1,
  snowman: 2.5,
  emperor: 1.8,
  dinosaur: 1.9,
});
// The people of the story are bigger than the trees would like: small hands must be able to touch them.
export const tallOf = (id) => (TALL[id] ?? 1.9) * (id === 'giant' ? 1.1 : 1.2);
export const isModel = (id) => Boolean(known(id)) || MODELS.includes(id);
