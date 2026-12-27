// The twelve instruments, and who plays each. They face +x, like the animals.
import { Group } from 'three';
import { INK } from '../worldquest/questKit.js';
import { buildCritter } from '../critters/critters.js';

const NOTES = ['#ff4b5c', '#ff8a2a', '#ffc91f', '#46c04d', '#2f8cff', '#8d5cf6'];
const GOLD = '#ffcb3d',
  WOOD = '#b8692f',
  DARK = '#7a4120';
const across = (mesh) => {
  mesh.rotation.x = Math.PI / 2;
  return mesh;
};
const facing = (mesh) => {
  mesh.rotation.z = Math.PI / 2;
  return mesh;
};
const legs = (k, g, x, z, h, colour) => {
  for (const s of [-1, 1]) k.drum(g, 0.03, 0.03, h, colour, x, h / 2, s * z, 10);
};

// `y` lifts the ones that are held; the others stand on the floor.
const MODELS = {
  piano: {
    who: 'mouse',
    make(k, g) {
      k.box(g, 0.42, 0.5, 1.16, '#7c4dff', 0, 0.3, 0, 0.08);
      k.box(g, 0.3, 0.07, 1.1, '#ffffff', 0.1, 0.585, 0, 0.02);
      k.box(g, 0.06, 0.1, 1.1, '#ffffff', 0.235, 0.52, 0, 0.02);
      for (let i = 0; i < 7; i += 1) k.box(g, 0.012, 0.1, 0.012, '#b8bfdc', 0.27, 0.52, (i - 3) * 0.15, 0.002);
      for (const i of [-2.5, -1.5, 0.5, 1.5, 2.5]) k.box(g, 0.17, 0.06, 0.07, INK, 0.05, 0.64, i * 0.15, 0.015);
      k.box(g, 0.02, 0.2, 0.76, '#ffd84d', 0.22, 0.25, 0, 0.01);
      for (const s of [-1, 1]) k.box(g, 0.3, 0.08, 0.12, '#5a34c4', 0.02, 0.04, s * 0.5, 0.03);
    },
  },
  guitar: { who: 'fox', y: 0.62, tilt: 0.5, make: (k, g) => strings(k, g, { body: '#ff8a2a', top: '#ffd08a', size: 1 }) },
  violin: {
    who: 'frog',
    y: 0.72,
    tilt: 0.62,
    make(k, g) {
      strings(k, g, { body: '#b5482a', top: '#e0743c', size: 0.76, plain: true });
      const bow = new Group();
      bow.position.set(0.17, 0.02, 0.05);
      bow.rotation.x = 1.25;
      k.drum(bow, 0.016, 0.016, 1, DARK, 0, 0, 0, 8);
      k.drum(bow, 0.009, 0.009, 0.94, '#ffffff', 0.05, 0, 0, 6);
      k.box(bow, 0.08, 0.08, 0.05, INK, 0.03, -0.46, 0, 0.02);
      g.add(bow);
    },
  },
  xylophone: {
    who: 'bunny',
    make(k, g) {
      legs(k, g, 0, 0.5, 0.4, WOOD);
      for (const x of [-0.13, 0.13]) across(k.drum(g, 0.03, 0.03, 1.2, WOOD, x, 0.42, 0, 10));
      NOTES.forEach((colour, i) => {
        k.box(g, 0.56 - i * 0.05, 0.07, 0.15, colour, 0, 0.49, (2.5 - i) * 0.19, 0.03);
        k.ball(g, 0.022, '#ffffff', 0.2 - i * 0.022, 0.53, (2.5 - i) * 0.19);
      });
      for (const s of [-1, 1]) {
        k.limb(g, '#ffe7c2', [-0.12, 0.86, s * 0.42], [0.1, 0.6, s * 0.2], 0.022);
        k.ball(g, 0.07, s > 0 ? '#ff5fae' : '#18b7b0', 0.1, 0.6, s * 0.2);
      }
    },
  },
  drums: {
    who: 'bear',
    make(k, g) {
      facing(k.drum(g, 0.36, 0.36, 0.34, '#ff4b5c', 0, 0.37, 0, 32));
      facing(k.drum(g, 0.32, 0.32, 0.36, '#fff8e6', 0, 0.37, 0, 32));
      facing(k.drum(g, 0.13, 0.13, 0.37, GOLD, 0, 0.37, 0, 24));
      for (const s of [-1, 1]) {
        const top = k.drum(g, 0.2, 0.2, 0.2, '#2f8cff', 0.02, 0.8, s * 0.25, 26);
        top.rotation.z = -0.25;
        const skin = k.drum(g, 0.185, 0.185, 0.215, '#fff8e6', 0.02, 0.8, s * 0.25, 26);
        skin.rotation.z = -0.25;
        k.drum(g, 0.016, 0.016, 0.95, '#c9d2e6', -0.08, 0.475, s * 0.62, 8);
        const plate = k.drum(g, 0.03, 0.24, 0.05, GOLD, -0.08, 0.96, s * 0.62, 26);
        plate.rotation.set(s * 0.2, 0, -0.15);
      }
    },
  },
  trumpet: {
    who: 'panda',
    y: 0.93,
    turn: -1.3,
    size: 1.15,
    make(k, g) {
      facing(k.drum(g, 0.035, 0.035, 0.7, GOLD, 0, 0, 0, 12));
      const horn = k.turned(
        g,
        'horn',
        GOLD,
        [
          [0.035, 0],
          [0.05, 0.14],
          [0.1, 0.25],
          [0.24, 0.33],
        ],
        26,
      );
      horn.position.set(0.33, 0, 0);
      horn.rotation.z = -Math.PI / 2;
      facing(k.drum(g, 0.2, 0.08, 0.05, '#f0b429', 0.6, 0, 0, 26)).rotation.z = -Math.PI / 2;
      k.ball(g, 0.055, '#ffe9a6', -0.36, 0, 0);
      const pipe = k.hoop(g, 0.13, 0.03, '#e8a91c', 0, -0.12, 0);
      pipe.scale.x = 1.7;
      for (const x of [-0.1, 0, 0.1]) {
        k.drum(g, 0.035, 0.035, 0.24, '#ffe9a6', x, -0.02, 0, 12);
        k.ball(g, 0.036, '#ff4b5c', x, 0.13, 0);
      }
    },
  },
  flute: {
    who: 'duck',
    y: 0.9,
    make(k, g) {
      const pipe = new Group();
      pipe.position.set(0.06, 0, -0.18);
      pipe.rotation.x = -0.16;
      across(k.drum(pipe, 0.045, 0.045, 1.1, '#cfd9ee', 0, 0, 0, 14));
      for (const z of [-0.54, -0.2, 0.53]) across(k.drum(pipe, 0.055, 0.055, 0.05, '#8fa2cc', 0, 0, z, 14));
      for (let i = 0; i < 5; i += 1) k.ball(pipe, 0.034, NOTES[i], 0.04, 0.02, -0.42 + i * 0.13);
      g.add(pipe);
    },
  },
  harp: {
    who: 'hen',
    make(k, g) {
      k.hose(
        g,
        GOLD,
        [
          [0, 0.05, 0.4],
          [0, 0.55, 0.47],
          [0, 1.02, 0.42],
          [0, 1.13, 0.22],
          [0, 1, 0],
          [0, 1.02, -0.24],
          [0, 0.94, -0.42],
        ],
        [0.05, 0.055, 0.06, 0.055, 0.05, 0.05, 0.06],
      );
      k.limb(g, '#f0a62a', [0, 0.08, 0.38], [0, 0.94, -0.42], 0.07);
      k.box(g, 0.3, 0.09, 0.4, '#f0a62a', 0, 0.05, 0.36, 0.04);
      NOTES.forEach((colour, i) => {
        const t = (i + 0.8) / 6.6;
        k.limb(g, colour, [0, 0.08 + t * 0.86, 0.38 - t * 0.8], [0, 1.02, 0.38 - t * 0.8], 0.011);
      });
    },
  },
  bells: {
    who: 'cow',
    make(k, g) {
      legs(k, g, 0, 0.56, 0.95, '#8d5cf6');
      across(k.drum(g, 0.04, 0.04, 1.2, '#8d5cf6', 0, 0.95, 0, 12));
      for (let i = 0; i < 4; i += 1) {
        const size = 1.12 - i * 0.12,
          bell = k.turned(
            g,
            `bell${i}`,
            [NOTES[0], NOTES[2], NOTES[3], NOTES[4]][i],
            [
              [0.02, 0],
              [0.09, -0.03],
              [0.11, -0.16],
              [0.17, -0.27],
            ].map(([a, b]) => [a * size, b * size]),
            22,
          );
        bell.position.set(0, 0.9, (1.5 - i) * 0.29);
        k.ball(g, 0.045, GOLD, 0, 0.9 - 0.28 * size, (1.5 - i) * 0.29);
      }
    },
  },
  steel: {
    who: 'pig',
    make(k, g) {
      legs(k, g, 0, 0.42, 0.5, '#ff8a2a');
      k.drum(g, 0.46, 0.4, 0.3, '#18b7b0', 0, 0.55, 0, 36);
      k.drum(g, 0.48, 0.48, 0.05, '#eef4ff', 0, 0.7, 0, 36);
      k.drum(g, 0.4, 0.4, 0.052, '#b9cbe6', 0, 0.705, 0, 36);
      for (let i = 0; i < 6; i += 1)
        k.egg(g, NOTES[i], [Math.cos(i) * 0.25, 0.735, Math.sin(i * 1.05) * 0.27], [0.15, 0.03, 0.15]);
    },
  },
  cat: { who: 'cat', y: 0.8, make: (k, g) => microphone(k, g, '#ff5fae') },
  robot: {
    who: 'robot',
    make(k, g) {
      legs(k, g, 0, 0.4, 0.5, '#5b6b94');
      k.box(g, 0.34, 0.14, 1.05, INK, 0, 0.54, 0, 0.05);
      NOTES.forEach((colour, i) => k.box(g, 0.17, 0.05, 0.13, k.paint(colour, true), 0.06, 0.62, (i - 2.5) * 0.16, 0.02));
      for (const z of [-0.36, -0.2]) k.drum(g, 0.045, 0.045, 0.06, '#ffffff', -0.1, 0.63, z, 14);
    },
  },
};
function strings(k, g, { body, top, size, plain }) {
  const lean = new Group();
  lean.scale.setScalar(size);
  for (const [y, r] of [
    [-0.24, 0.31],
    [0.08, 0.235],
  ]) {
    facing(k.drum(lean, r, r, 0.17, body, 0, y, 0, 30));
    facing(k.drum(lean, r * 0.88, r * 0.88, 0.19, top, 0, y, 0, 30));
  }
  if (plain) for (const s of [-1, 1]) k.box(lean, 0.012, 0.2, 0.026, INK, 0.1, -0.1, s * 0.12, 0.005);
  else facing(k.drum(lean, 0.095, 0.095, 0.2, INK, 0, -0.04, 0, 24));
  k.box(lean, 0.07, 0.68, 0.11, DARK, 0.08, 0.52, 0, 0.03);
  k.box(lean, 0.08, 0.2, 0.17, body, 0.07, 0.93, 0, 0.04);
  k.box(lean, 0.05, 0.05, 0.22, DARK, 0.11, -0.32, 0, 0.02);
  for (const s of [-1, 1]) {
    for (const y of [0.88, 0.98]) k.ball(lean, 0.035, GOLD, 0.07, y, s * 0.11);
    for (const z of [0.012, 0.034]) k.box(lean, 0.006, 1.22, 0.007, '#ffffff', 0.135, 0.28, s * z, 0.002);
  }
  g.add(lean);
}
function microphone(k, g, colour) {
  k.drum(g, 0.07, 0.045, 0.34, colour, 0.02, -0.12, 0, 18);
  k.ball(g, 0.13, '#dfe6f7', 0.02, 0.14, 0);
  const ring = k.hoop(g, 0.12, 0.022, INK, 0.02, 0.09, 0);
  ring.rotation.x = Math.PI / 2;
}
function robot(k, g) {
  k.box(g, 0.6, 0.62, 0.74, '#7fd6ff', 0, 0.5, 0, 0.12);
  k.box(g, 0.05, 0.24, 0.42, '#ffffff', 0.3, 0.54, 0, 0.04);
  for (const [z, c] of [
    [-0.12, '#ff4b5c'],
    [0, GOLD],
    [0.12, '#46c04d'],
  ])
    k.ball(g, 0.045, k.paint(c, true), 0.33, 0.54, z);
  k.box(g, 0.66, 0.6, 0.86, '#a9e4ff', 0.02, 1.16, 0, 0.16);
  k.box(g, 0.05, 0.36, 0.66, INK, 0.33, 1.2, 0, 0.1);
  for (const s of [-1, 1]) {
    k.ball(g, 0.09, k.paint('#7dffb0', true), 0.35, 1.24, s * 0.17);
    k.box(g, 0.3, 0.16, 0.26, '#5b6b94', 0.06, 0.09, s * 0.2, 0.06);
    facing(k.drum(g, 0.1, 0.1, 0.12, '#ff8a2a', 0.02, 1.16, s * 0.46, 18)).rotation.set(Math.PI / 2, 0, 0);
    const arm = k.part(g, [0.02, 0.74, s * 0.4], ['x', 0.4, 6, s]);
    arm.userData.arm = s;
    k.limb(arm, '#5b6b94', [0, 0, 0], [0.14, -0.2, s * 0.12], 0.07);
    k.ball(arm, 0.1, '#ff8a2a', 0.16, -0.25, s * 0.14);
  }
  const grin = k.box(g, 0.02, 0.035, 0.22, k.paint('#7dffb0', true), 0.362, 1.08, 0, 0.01);
  grin.castShadow = false;
  k.drum(g, 0.02, 0.02, 0.22, '#5b6b94', 0, 1.55, 0, 8);
  k.ball(g, 0.075, k.paint('#ff4b5c', true), 0, 1.68, 0);
}
export const playerOf = (sound) => MODELS[sound].who;

// Just the instrument, turned a little so its picture has some depth.
export function buildInstrument(k, sound) {
  const g = new Group(),
    one = new Group(),
    { make, tilt = 0 } = MODELS[sound];
  make(k, one);
  one.rotation.x = tilt;
  g.add(one);
  return g;
}
// The animal with its instrument in its paws, or standing in front of it.
export function buildPlayer(k, sound) {
  const { who, y = 0, turn = 0, size = y ? 1 : 0.9 } = MODELS[sound];
  let animal;
  if (who === 'robot') robot(k, (animal = new Group()));
  else animal = buildCritter(k, who);
  const thing = buildInstrument(k, sound);
  thing.position.set(y ? 0.62 : 0.78, y, 0);
  thing.rotation.y = turn;
  thing.scale.setScalar(size);
  animal.add(thing);
  return animal;
}
