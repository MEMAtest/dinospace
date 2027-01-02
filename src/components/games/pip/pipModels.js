// Pip, his friend Pop, and everything that stands on the boards. All of it looks towards +x.
import { ExtrudeGeometry, Group, Shape, TorusGeometry } from 'three';
import { TAU } from '../worldquest/questKit.js';
import { starShape } from '../../little/games/train/trainModels.js';

export const LOOKS = Object.freeze({
  pip: { main: '#3a4677', shell: '#f7eddc', light: '#6fd0ff', top: '#ffb21f' },
  pop: { main: '#ff9d2e', shell: '#fff5e6', light: '#ffe27a', top: '#8a5cff' },
});
// Pip: a round cream and navy robot with a dark face screen, smiling blue eyes and fat wheels.
// Without anything on its head; arms and wheels move by themselves.
export function buildBot(k, who) {
  const { main, shell, light } = LOOKS[who],
    g = new Group();
  k.box(g, 0.66, 0.46, 0.6, shell, 0, 0.47, 0, 0.22);
  k.box(g, 0.1, 0.22, 0.3, main, 0.31, 0.46, 0, 0.05);
  k.ball(g, 0.055, '#ffc53a', 0.37, 0.47, 0);
  k.drum(g, 0.2, 0.22, 0.12, main, 0, 0.72, 0, 20);
  k.box(g, 0.76, 0.66, 0.92, shell, -0.02, 1.08, 0, 0.3);
  k.box(g, 0.16, 0.46, 0.7, '#161d42', 0.33, 1.08, 0, 0.14);
  for (const s of [-1, 1]) {
    // Two happy eyes, like ^ ^.
    const eye = k.put(g, k.shape('pip-eye', () => new TorusGeometry(0.085, 0.028, 8, 18, Math.PI)), k.paint(light, true), 0.425, 1.09, s * 0.16);
    eye.rotation.y = Math.PI / 2;
    k.drum(g, 0.17, 0.17, 0.12, main, -0.02, 1.08, s * 0.49, 22).rotation.x = Math.PI / 2;
    k.drum(g, 0.08, 0.08, 0.14, shell, -0.02, 1.08, s * 0.5, 18).rotation.x = Math.PI / 2;
    const arm = k.part(g, [0, 0.58, s * 0.31], null);
    arm.userData.arm = s;
    k.limb(arm, shell, [0, 0, 0], [0.08, -0.12, s * 0.13], 0.07);
    k.ball(arm, 0.09, main, 0.1, -0.16, s * 0.17);
    const wheel = k.part(g, [0, 0.24, s * 0.36], null);
    wheel.userData.roll = 0.24;
    k.drum(wheel, 0.24, 0.24, 0.2, '#29315a', 0, 0, 0, 26).rotation.x = Math.PI / 2;
    k.drum(wheel, 0.13, 0.13, 0.23, shell, 0, 0, 0, 20).rotation.x = Math.PI / 2;
    k.drum(wheel, 0.055, 0.055, 0.26, main, 0, 0, 0, 14).rotation.x = Math.PI / 2;
    k.box(wheel, 0.3, 0.05, 0.215, main, 0, 0, 0, 0.01);
  }
  return g;
}
// What he wears. The first one is his own aerial; each machine that runs gives him another.
export const HATS = Object.freeze(['aerial', 'captain', 'party', 'crown', 'flower', 'topper', 'bow', 'driver', 'astronaut']);
export const HAT_BUILD = {
  aerial(k, g, who) {
    k.limb(g, '#aab6d6', [0, 0, 0], [0, 0.22, 0], 0.03);
    k.ball(g, 0.09, LOOKS[who].top, 0, 0.27, 0, true);
  },
  captain(k, g) {
    k.drum(g, 0.36, 0.3, 0.18, '#ffffff', 0, 0.1, 0, 24);
    k.drum(g, 0.31, 0.31, 0.08, '#24305c', 0, 0.02, 0, 24);
    k.egg(g, '#24305c', [0.26, -0.01, 0], [0.34, 0.05, 0.44]);
    k.put(g, k.shape('hat-star', starShape), '#ffcf2e', 0.32, 0.11, 0).scale.setScalar(0.24);
    g.children.at(-1).rotation.y = Math.PI / 2;
  },
  party(k, g) {
    k.cone(g, 0.27, 0.56, '#ff5d8f', 0, 0.24, 0, 24);
    for (const [y, r] of [
      [0.08, 0.235],
      [0.26, 0.15],
    ])
      k.hoop(g, r, 0.025, '#ffe27a', 0, y, 0).rotation.x = Math.PI / 2;
    k.ball(g, 0.09, '#ffffff', 0, 0.54, 0);
  },
  crown(k, g) {
    k.drum(g, 0.31, 0.28, 0.16, '#ffc928', 0, 0.05, 0, 24);
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * TAU;
      k.cone(g, 0.09, 0.22, '#ffc928', Math.cos(a) * 0.24, 0.2, Math.sin(a) * 0.24, 10);
      k.ball(g, 0.045, i % 2 ? '#ff5d7a' : '#4fc3ff', Math.cos(a) * 0.25, 0.33, Math.sin(a) * 0.25);
    }
  },
  flower(k, g) {
    k.limb(g, '#3fae55', [0, -0.02, 0], [0, 0.26, 0], 0.03);
    for (let i = 0; i < 6; i += 1)
      k.ball(g, 0.11, '#ff7ab0', 0.02, 0.36 + Math.sin((i / 6) * TAU) * 0.15, Math.cos((i / 6) * TAU) * 0.15);
    k.ball(g, 0.1, '#ffd23c', 0.07, 0.36, 0);
  },
  topper(k, g) {
    k.drum(g, 0.4, 0.4, 0.05, '#3b2f6b', 0, 0, 0, 28);
    k.drum(g, 0.29, 0.25, 0.42, '#3b2f6b', 0, 0.22, 0, 28);
    k.drum(g, 0.267, 0.26, 0.09, '#ff5d5d', 0, 0.09, 0, 28);
  },
  bow(k, g) {
    for (const s of [-1, 1]) k.egg(g, '#a55cff', [0, 0.1, s * 0.2], [0.14, 0.27, 0.32], 0).rotation.x = s * 0.35;
    k.ball(g, 0.09, '#ffd23c', 0.05, 0.1, 0);
  },
  driver(k, g) {
    k.drum(g, 0.31, 0.32, 0.2, '#2f6fe0', 0, 0.06, 0, 24);
    k.egg(g, '#2f6fe0', [0, 0.16, 0], [0.66, 0.16, 0.66]);
    k.egg(g, '#24305c', [0.3, 0, 0], [0.36, 0.05, 0.5]);
    k.hoop(g, 0.32, 0.03, '#ffd23c', 0, 0.02, 0).rotation.x = Math.PI / 2;
  },
  astronaut(k, g) {
    k.hoop(g, 0.48, 0.055, '#ffffff', 0, -0.2, 0).rotation.y = 0;
    g.children.at(-1).rotation.x = 0;
    k.hoop(g, 0.5, 0.06, '#ff8a3c', 0, -0.2, 0).rotation.y = Math.PI / 2;
    k.drum(g, 0.05, 0.05, 0.16, '#ff8a3c', 0, 0.36, 0, 12);
    k.ball(g, 0.08, '#4fe07a', 0, 0.47, 0, true);
  },
};

// ---- things on the board ----------------------------------------------------------------------------
const boltShape = (k) =>
  k.shape('pip-bolt', () => {
    const s = new Shape();
    [
      [0.12, 0.5],
      [-0.3, -0.08],
      [-0.03, -0.08],
      [-0.12, -0.5],
      [0.3, 0.1],
      [0.03, 0.1],
    ].forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x, y));
    s.closePath();
    const g = new ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 });
    g.translate(0, 0, -0.05);
    return g;
  });
// Stands up and looks towards the camera (+z).
export function buildBattery(k) {
  const g = new Group();
  k.drum(g, 0.4, 0.4, 0.86, '#4be37c', 0, 0.48, 0, 26);
  k.drum(g, 0.42, 0.42, 0.16, '#ffffff', 0, 0.1, 0, 26);
  k.drum(g, 0.42, 0.42, 0.14, '#ffffff', 0, 0.88, 0, 26);
  k.drum(g, 0.18, 0.18, 0.16, '#ffc928', 0, 1, 0, 16);
  k.put(g, boltShape(k), k.paint('#fff6a8', true), 0, 0.49, 0.38).scale.setScalar(0.62);
  return g;
}
// Where the battery has to go: a socket in the ground with a flash on it.
export function buildPlug(k, colour = '#ffc928') {
  const g = new Group();
  k.drum(g, 0.8, 0.86, 0.12, '#24305c', 0, 0.06, 0, 32);
  k.drum(g, 0.68, 0.68, 0.06, colour, 0, 0.14, 0, 32);
  const flash = k.put(g, boltShape(k), '#ffffff', 0, 0.2, 0);
  flash.rotation.x = -Math.PI / 2;
  flash.scale.set(1.15, 1.15, 0.5);
  return g;
}
// The arrow lies flat and points to +x; the sign is turned by whoever holds it.
export function arrowLine(s) {
  [
    [-0.62, -0.2],
    [0.02, -0.2],
    [0.02, -0.52],
    [0.68, 0],
    [0.02, 0.52],
    [0.02, 0.2],
    [-0.62, 0.2],
  ].forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x, y));
  s.closePath();
}
export function buildSign(k) {
  const g = new Group();
  k.drum(g, 0.9, 0.94, 0.14, '#ffffff', 0, 0.07, 0, 36);
  k.drum(g, 0.8, 0.8, 0.06, '#ff8a2e', 0, 0.15, 0, 36);
  const arrow = k.put(
    g,
    k.shape('pip-arrow', () => {
      const s = new Shape();
      arrowLine(s);
      const e = new ExtrudeGeometry(s, {
        depth: 0.12,
        bevelEnabled: true,
        bevelSize: 0.04,
        bevelThickness: 0.04,
        bevelSegments: 2,
      });
      e.rotateX(-Math.PI / 2);
      return e;
    }),
    '#ffffff',
    0,
    0.19,
    0,
  );
  arrow.scale.set(0.98, 1, 0.98);
  return g;
}
export function buildRing(k) {
  const g = new Group();
  k.hoop(g, 0.62, 0.17, '#ff5d5d', 0, 0, 0).rotation.x = Math.PI / 2;
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * TAU;
    k.box(g, 0.2, 0.37, 0.37, '#ffffff', Math.cos(a) * 0.62, 0, Math.sin(a) * 0.62, 0.1).rotation.y = -a;
  }
  return g;
}

// Each island has its own ground and its own thing in the way.
export const LANDS = Object.freeze([
  { tiles: ['#8fdc6a', '#79cf58'], edge: '#b98a55', block: 'tree', sky: 'day' },
  { tiles: ['#ffc4dd', '#ffb0d0'], edge: '#d778a8', block: 'lolly', sky: 'day' },
  { tiles: ['#ffe08a', '#ffd569'], edge: '#d99a3a', block: 'cactus', sky: 'day' },
  { tiles: ['#aee9f5', '#97dff0'], edge: '#5aa9c4', block: 'crystal', sky: 'day' },
  { tiles: ['#c9b6ff', '#b9a2fa'], edge: '#7d63c9', block: 'mushroom', sky: 'sunset' },
  { tiles: ['#ffcf9e', '#ffc185'], edge: '#cf8550', block: 'pumpkin', sky: 'sunset' },
  { tiles: ['#ffffff', '#e6f3ff'], edge: '#9cc3e6', block: 'snowman', sky: 'day' },
  { tiles: ['#c3cadf', '#b3bbd4'], edge: '#7a86ab', block: 'moonrock', sky: 'night' },
]);
export const MAZE_LAND = Object.freeze({ tiles: ['#9be27a', '#84d565'], edge: '#b98a55', block: 'tree', sky: 'day' });
export const BLOCKS = {
  tree(k, g) {
    k.drum(g, 0.14, 0.2, 0.6, '#8a5a34', 0, 0.3, 0, 10);
    k.ball(g, 0.56, '#2f9d4b', 0, 1.02, 0);
    k.ball(g, 0.4, '#43b85c', 0.18, 1.42, 0.1);
    for (const [x, y, z] of [
      [0.3, 0.95, 0.42],
      [-0.28, 1.15, 0.42],
      [0.1, 1.5, 0.42],
    ])
      k.ball(g, 0.1, '#ff5d5d', x, y, z);
  },
  lolly(k, g) {
    k.drum(g, 0.08, 0.08, 1, '#ffffff', 0, 0.5, 0, 12);
    const top = k.drum(g, 0.6, 0.6, 0.24, '#ff4f8b', 0, 1.3, 0, 32);
    top.rotation.x = Math.PI / 2;
    for (const r of [0.42, 0.22]) k.hoop(g, r, 0.06, '#ffffff', 0, 1.3, 0.12);
  },
  cactus(k, g) {
    k.pill(g, 0.27, 0.85, '#36a35a', 0, 0.68, 0);
    for (const s of [-1, 1]) {
      k.limb(g, '#36a35a', [s * 0.2, 0.62 + s * 0.1, 0], [s * 0.52, 0.66 + s * 0.1, 0], 0.13);
      k.limb(g, '#36a35a', [s * 0.52, 0.66 + s * 0.1, 0], [s * 0.52, 1.02 + s * 0.1, 0], 0.13);
    }
    for (let i = 0; i < 5; i += 1) k.ball(g, 0.1, '#ff7ab0', Math.cos(i * 1.26) * 0.12, 1.42, Math.sin(i * 1.26) * 0.12);
  },
  crystal(k, g) {
    [
      [0, 0, 0.34, 1.7, '#6b7cff'],
      [0.36, 0.14, 0.22, 1.1, '#4fc3ff'],
      [-0.34, 0.16, 0.24, 1.25, '#a55cff'],
    ].forEach(([x, z, r, h, c]) => {
      k.drum(g, r, r * 0.8, h * 0.62, c, x, h * 0.31, z, 6);
      k.cone(g, r, h * 0.38, c, x, h * 0.81, z, 6);
    });
  },
  mushroom(k, g) {
    k.drum(g, 0.2, 0.26, 0.7, '#fff1d8', 0, 0.35, 0, 16);
    k.egg(g, '#e64a5e', [0, 0.86, 0], [1.4, 0.9, 1.4]);
    for (let i = 0; i < 5; i += 1)
      k.ball(g, 0.12, '#ffffff', Math.cos(i * 1.26 + 0.6) * 0.45, 1.1, Math.sin(i * 1.26 + 0.6) * 0.45);
    k.ball(g, 0.14, '#ffffff', 0, 1.27, 0);
  },
  pumpkin(k, g) {
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * TAU;
      k.egg(g, i % 2 ? '#ff8a2e' : '#ff7a14', [Math.cos(a) * 0.28, 0.52, Math.sin(a) * 0.28], [0.66, 1, 0.66]);
    }
    k.limb(g, '#4b8f3a', [0, 0.95, 0], [0.1, 1.25, 0], 0.08);
  },
  snowman(k, g) {
    k.ball(g, 0.5, '#ffffff', 0, 0.45, 0);
    k.ball(g, 0.36, '#ffffff', 0, 1.12, 0);
    for (const s of [-1, 1]) k.ball(g, 0.05, '#24305c', s * 0.13, 1.2, 0.32);
    const nose = k.cone(g, 0.07, 0.3, '#ff8a2e', 0, 1.1, 0.46, 10);
    nose.rotation.x = Math.PI / 2;
    k.hoop(g, 0.3, 0.08, '#ff5d5d', 0, 0.86, 0).rotation.x = Math.PI / 2;
  },
  moonrock(k, g) {
    k.rock(g, 0.62, '#8791b3', 0, 0.5, 0);
    k.rock(g, 0.36, '#6f79a0', 0.4, 0.28, 0.32);
    k.rock(g, 0.3, '#9aa4c4', -0.42, 0.25, 0.3);
  },
};
