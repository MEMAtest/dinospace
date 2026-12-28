import { Group } from 'three';
import { LANE } from './racePlan.js';
import { balloonColour } from './runPlan.js';

// What stands on the road in the other drives, and the trailer. Everything is made facing the camera.
const GOOD = {
  apple(k, g) {
    k.egg(g, '#ef3b45', [-0.22, 0.75, 0], [1, 1.15, 1.05]);
    k.egg(g, '#ef3b45', [0.22, 0.75, 0], [1, 1.15, 1.05]);
    k.limb(g, '#7a4a2c', [0, 1.2, 0], [0.08, 1.6, 0], 0.06);
    k.egg(g, '#4fbf4a', [0.34, 1.5, 0], [0.5, 0.2, 0.28], 0.4);
  },
  banana(k, g) {
    const path = [
      [-0.7, 1.25, 0],
      [-0.5, 0.7, 0],
      [0, 0.4, 0],
      [0.55, 0.55, 0],
      [0.82, 1, 0],
    ];
    k.hose(g, '#ffd21f', path, [0.1, 0.26, 0.3, 0.26, 0.1], 10, 20);
    k.ball(g, 0.12, '#7a5a1c', -0.71, 1.28, 0);
    k.ball(g, 0.1, '#7a5a1c', 0.83, 1.03, 0);
  },
  carrot(k, g) {
    const m = k.cone(g, 0.42, 1.4, '#ff8a1f', 0, 0.72, 0, 18);
    m.rotation.x = Math.PI;
    for (const x of [-0.22, 0, 0.22]) k.limb(g, '#43ab47', [0, 1.38, 0], [x, 1.95, 0], 0.09);
  },
  fish(k, g) {
    k.egg(g, '#3f9dff', [0.1, 0.85, 0], [1.5, 0.9, 0.5]);
    k.egg(g, '#bfe4ff', [0.15, 0.68, 0.06], [1.15, 0.5, 0.46]);
    for (const s of [-1, 1]) k.egg(g, '#ffb52e', [-0.82, 0.85 + s * 0.24, 0], [0.62, 0.32, 0.16], s * 0.7);
    k.egg(g, '#ffb52e', [0.05, 1.32, 0], [0.6, 0.34, 0.14], 0.2);
    k.ball(g, 0.15, '#ffffff', 0.5, 1, 0.2);
    k.ball(g, 0.08, '#24305c', 0.54, 1, 0.32);
  },
  cake(k, g) {
    k.drum(g, 0.62, 0.45, 0.65, '#ff7ab8', 0, 0.4, 0, 18);
    k.ball(g, 0.64, '#fff3d9', 0, 0.86, 0).scale.y = 0.62;
    k.ball(g, 0.42, '#fff3d9', 0, 1.2, 0).scale.y = 0.7;
    k.ball(g, 0.18, '#ef3b45', 0, 1.56, 0);
  },
  bone(k, g) {
    k.limb(g, '#fff6e2', [-0.52, 0.8, 0], [0.52, 0.8, 0], 0.17);
    for (const x of [-0.6, 0.6]) for (const s of [-1, 1]) k.ball(g, 0.26, '#fff6e2', x, 0.8 + s * 0.2, 0);
  },
  egg(k, g) {
    k.egg(g, '#fff3d9', [0, 0.8, 0], [1.1, 1.45, 1.1]);
    for (const [x, y] of [
      [-0.25, 1.05],
      [0.26, 0.95],
      [0, 0.55],
      [-0.34, 0.6],
      [0.36, 0.5],
    ])
      k.ball(g, 0.12, '#19b58c', x, y, 0.42);
  },
};
export function buildGood(k, id) {
  const g = new Group();
  if (GOOD[id]) GOOD[id](k, g);
  else {
    const c = balloonColour(id);
    k.egg(g, c, [0, 1.35, 0], [1.25, 1.5, 1.25]);
    k.cone(g, 0.14, 0.18, c, 0, 0.55, 0, 10);
    k.limb(g, '#ffffff', [0, 0.5, 0], [0.05, 0, 0], 0.03);
    k.egg(g, k.paint('#ffffff', true), [-0.3, 1.65, 0.48], [0.18, 0.32, 0.08], -0.4);
  }
  return g;
}
export const block = (k, g) => {
  for (const x of [-1.1, 1.1]) k.box(g, 0.24, 1.5, 0.5, '#ffffff', x, 0.75, 0, 0.05);
  for (const y of [0.55, 1.2])
    for (let i = 0; i < 5; i += 1) k.box(g, 0.56, 0.44, 0.26, i % 2 ? '#ffffff' : '#ff4b5c', (i - 2) * 0.56, y, 0, 0.03);
  for (const x of [-1.1, 1.1]) k.ball(g, 0.2, k.paint('#ffcf2e', true), x, 1.68, 0);
};
export const log = (k, g) => {
  const long = LANE * 3 + 0.4;
  k.drum(g, 0.52, 0.52, long, '#9a6535', 0, 0.5, 0, 18).rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) k.drum(g, 0.46, 0.46, 0.08, '#f3d3a0', s * (long / 2 + 0.02), 0.5, 0, 18).rotation.z = Math.PI / 2;
  for (let i = 0; i < 12; i += 1) k.box(g, 0.5, 0.06, 0.1, '#7d4f27', -4.6 + i * 0.84, 0.62 + (i % 3) * 0.1, 0.46, 0.02);
  for (const x of [-3.2, 0.6, 3.6]) k.ball(g, 0.3, '#5cc455', x, 0.95, 0.1).scale.y = 0.5;
};
// The arrow over the lane that is open, and the big up arrow over a log.
export const arrow = (up) => (k, g) => {
  const c = k.paint(up ? '#ffd21f' : '#2fe06a', true);
  k.box(g, 0.5, 1, 0.2, c, 0, 0.5, 0, 0.05);
  const m = k.cone(g, 0.75, 0.85, c, 0, 1.4, 0, 4);
  m.rotation.y = Math.PI / 4;
  m.scale.z = 0.35;
};
// The trailer faces +x like the karts.
export function buildTrailer(k) {
  const g = new Group();
  k.box(g, 2, 0.18, 1.9, '#39425f', 0, 0.42, 0, 0.05);
  k.box(g, 1.9, 0.1, 1.86, '#ffcf2e', 0, 0.55, 0, 0.04);
  for (const s of [-1, 1]) k.box(g, 2, 0.4, 0.1, '#19b58c', 0, 0.72, s * 0.94, 0.04);
  k.box(g, 0.1, 0.4, 1.9, '#19b58c', 0.98, 0.72, 0, 0.04);
  k.box(g, 0.1, 0.22, 1.9, '#19b58c', -0.98, 0.62, 0, 0.04);
  k.limb(g, '#39425f', [1, 0.42, 0], [1.9, 0.42, 0], 0.07);
  for (const s of [-1, 1]) {
    const w = k.part(g, [0, 0.36, s * 1.08], null);
    w.userData.roll = 0.36;
    k.drum(w, 0.36, 0.36, 0.24, '#333b57', 0, 0, 0, 20).rotation.x = Math.PI / 2;
    k.drum(w, 0.2, 0.2, 0.27, '#ffffff', 0, 0, 0, 16).rotation.x = Math.PI / 2;
    k.box(w, 0.4, 0.07, 0.29, '#ff7ab8', 0, 0, 0, 0.01);
  }
  return g;
}
