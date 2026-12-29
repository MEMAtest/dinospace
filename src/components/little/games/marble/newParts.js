import { ConeGeometry, Group, LatheGeometry, Shape, SphereGeometry, Vector2 } from 'three';
import { bake, starShape } from '../train/trainModels.js';
import { FRONT, RADIUS } from './motion.js';

// The balloon that lifts a marble up and the cannon that shoots it across. Both face right, like every other part, and
// what moves is in a group called `spin`.
export const BALLOON_Z = FRONT + 0.1;

export function balloon(k, paints, arm) {
  const group = new Group(),
    solid = new Group(),
    spin = new Group(),
    up = new Group();
  spin.name = 'spin';
  arm(k, solid, 0, -0.36, FRONT - 0.1, '#8a5a34', 0.045);
  k.drum(solid, 0.15, 0.17, 0.04, '#8a5a34', 0, -0.385, BALLOON_Z, 22);
  bake(solid, paints.toy);
  // The balloon hangs behind the marble, and its basket in front of it.
  const colours = ['#ff4d6d', '#ffd23c', '#ff4d6d', '#ffffff'];
  for (let i = 0; i < 8; i += 1) {
    const slice = k.put(
      up,
      k.shape(`slice${i}`, () => new SphereGeometry(0.3, 8, 22, (i * Math.PI) / 4, Math.PI / 4)),
      colours[i % 4],
      0,
      0.19,
      0.22,
    );
    slice.scale.set(1, 1.05, 0.62);
  }
  k.put(up, k.shape('neck', () => new LatheGeometry([[0.14, 0.05], [0.1, 0], [0.105, -0.02]].map(([x, y]) => new Vector2(x, y)), 20)), '#ff4d6d', 0, -0.13, 0.22).scale.z = 0.7; // prettier-ignore
  for (const x of [-1, 1]) {
    const rope = k.drum(up, 0.011, 0.011, 0.24, '#8a5a34', x * 0.15, -0.16, BALLOON_Z - 0.06, 6);
    rope.rotation.x = 0.5;
  }
  const basket = [[0, -0.36], [0.13, -0.36], [0.17, -0.2], [0.185, -0.19], [0.185, -0.17], [0.155, -0.17], [0.12, -0.33], [0, -0.33]]; // prettier-ignore
  k.put(
    up,
    k.shape(
      'basket',
      () =>
        new LatheGeometry(
          basket.map(([x, y]) => new Vector2(x, y)),
          22,
        ),
    ),
    '#c98a4b',
    0,
    0,
    BALLOON_Z,
  );
  for (const y of [-0.32, -0.26]) k.hoop(up, y < -0.3 ? 0.143 : 0.16, 0.012, '#a5673a', 0, y, BALLOON_Z).rotation.x = Math.PI / 2;
  // Which way it lets the marble go.
  const flag = k.put(
    up,
    k.shape('way', () => new ConeGeometry(0.09, 0.15, 3)),
    '#2f86ff',
    0.245,
    -0.26,
    BALLOON_Z,
  );
  flag.rotation.z = -Math.PI / 2;
  flag.scale.z = 0.4;
  bake(up, paints.toy);
  spin.add(...up.children);
  group.add(...solid.children, spin);
  return group;
}

export function cannon(k, paints, arm) {
  const group = new Group(),
    solid = new Group(),
    spin = new Group(),
    barrel = new Group(),
    tube = new Group();
  spin.name = 'spin';
  arm(k, solid, -0.06, -0.22, FRONT - 0.12, '#3b2f63', 0.05);
  for (const side of [-1, 1]) {
    const z = FRONT + side * 0.19;
    k.hoop(solid, 0.15, 0.036, '#b3541e', -0.06, -0.25, z);
    k.drum(solid, 0.05, 0.05, 0.05, '#ffd23c', -0.06, -0.25, z, 14).rotation.x = Math.PI / 2;
    for (let i = 0; i < 3; i += 1) k.pane(solid, 0.27, 0.03, 0.03, '#b3541e', -0.06, -0.25, z).rotation.z = (i * Math.PI) / 3;
  }
  bake(solid, paints.toy);
  const shape = [[0, -0.2], [0.12, -0.19], [0.19, -0.1], [0.2, 0], [0.18, 0.32], [0.215, 0.34], [0.215, 0.42], [0.165, 0.42], [0.15, 0.1], [0, 0.08]]; // prettier-ignore
  k.put(
    tube,
    k.shape(
      'barrel',
      () =>
        new LatheGeometry(
          shape.map(([x, y]) => new Vector2(x, y)),
          30,
        ),
    ),
    '#4453d6',
    0,
    0,
    0,
  );
  for (const y of [0.03, 0.24]) k.hoop(tube, y > 0.1 ? 0.187 : 0.2, 0.02, '#ffd23c', 0, y, 0).rotation.x = Math.PI / 2;
  k.ball(tube, 0.06, '#ffd23c', 0, -0.23, 0);
  const star = k.put(tube, k.shape('gunstar', starShape), '#ffd23c', 0, 0.135, 0.185);
  star.scale.setScalar(0.24);
  tube.rotation.z = -0.42;
  tube.position.set(-0.08, -0.13, 0);
  barrel.add(tube);
  bake(barrel, paints.toy);
  spin.position.z = FRONT;
  spin.add(...barrel.children);
  group.add(...solid.children, spin);
  return group;
}

// ---- two kinds of slope: a striped tunnel, and a rocket track ---------
const around = (r, from, to, steps) => Array.from({ length: steps + 1 }, (_, i) => { const a = from + ((to - from) * i) / steps; return [FRONT + r * Math.sin(a), RADIUS - r * Math.cos(a)]; }); // prettier-ignore
export function tunnel(k, flat, from, to, pushed) {
  const ring = (inner, outer) => [
      ...around(outer, -Math.PI, Math.PI - 0.001, 26),
      ...around(inner, Math.PI - 0.001, -Math.PI, 26),
    ],
    a = from + 0.01,
    b = to - 0.01,
    many = Math.max(3, Math.round((b - a) / 0.16));
  for (let i = 0; i < many; i += 1) {
    const x0 = a + ((b - a) * i) / many,
      x1 = a + ((b - a) * (i + 1)) / many;
    k.put(
      flat,
      k.shape(`tube${x0.toFixed(3)}${x1.toFixed(3)}`, () => pushed(ring(RADIUS + 0.03, RADIUS + 0.075), x0, x1)),
      i % 2 ? '#ffffff' : '#14b8a6',
      0,
      0,
      0,
    );
  }
  for (const x of [a, b])
    k.put(
      flat,
      k.shape(`collar${x}`, () => pushed(ring(RADIUS + 0.03, RADIUS + 0.105), x - 0.02, x + 0.02)),
      '#ffcf2e',
      0,
      0,
      0,
    );
}
export function rocketTrack(k, flat, from, to) {
  // Arrows on the back, and a little rocket underneath that pushes.
  for (let i = 0; i < 3; i += 1) {
    const x = from + 0.14 + i * 0.2;
    if (x > to - 0.04) continue;
    for (const side of [-1, 1]) {
      const wing = k.pane(flat, 0.12, 0.04, 0.03, '#ffe04a', x, RADIUS + 0.15 + side * 0.034, FRONT - 0.2);
      wing.rotation.z = -side * 0.75;
    }
  }
  const middle = (from + to) / 2,
    body = k.pill(flat, 0.075, Math.min(0.36, to - from - 0.2), '#ffffff', middle, -0.16, FRONT);
  body.rotation.z = Math.PI / 2;
  const nose = k.cone(flat, 0.075, 0.16, '#2f86ff', Math.min(to - 0.02, middle + 0.28), -0.16, FRONT, 18);
  nose.rotation.z = -Math.PI / 2;
  for (const [r, long, colour] of [
    [0.075, 0.24, '#ff9f1f'],
    [0.045, 0.2, '#fff06a'],
  ]) {
    // prettier-ignore
    const flame = k.cone(flat, r, long, colour, middle - 0.3 - (colour === '#ff9f1f' ? 0.04 : 0), -0.16, FRONT, 14);
    flame.rotation.z = Math.PI / 2;
  }
}
