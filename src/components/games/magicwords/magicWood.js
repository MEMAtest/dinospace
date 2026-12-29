// The enchanted wood where his words come alive: a castle on the hill, toadstool houses, bright trees and fireflies.
import { Group, InstancedMesh, Matrix4, MeshBasicMaterial, SphereGeometry } from 'three';
import { bake } from '../../little/games/train/trainModels.js';
import { LANDMARKS } from '../../shared/scenery/landmarks.js';
import { odd, river, smoothWay } from '../../shared/scenery/landPaint.js';

// How high the meadow is at a place: it falls away a little to all sides.
const dip = (x, z) => 3 * Math.sqrt(Math.max(0, 1 - (x / 40) ** 2 - (z / 17) ** 2)) - 3;
const BROOK = smoothWay([
  [-13, -13],
  [-9.5, -9.5],
  [-10.8, -6.2],
  [-8.6, -3.4],
  [-10.6, -0.4],
  [-9.4, 3],
  [-11.5, 7],
]);
const MARKS = [
  ['castle', 3.6, -17.5, 0.42, -0.2, 1.75],
  ['wishtree', -7, -8.2, 0.95, 0.2],
  ['wishtree', -13.4, -5.4, 1.15, 0.4],
  ['wishtree', 8.4, -7.2, 1.05, -0.2],
  ['wishtree', 12.6, -4.6, 1.2, -0.4],
  ['wishtree', -3.4, -11.2, 0.85, 0],
  ['wishtree', 0.6, -10.6, 0.8, 0.5],
  ['wishtree', 15.6, -9, 1.2, -0.3],
  ['toadhouse', -11.9, -9.4, 0.62, 0.5],
  ['toadhouse', 10.4, -9.8, 0.66, -0.4],
  ['toadhouse', 6.4, -9.6, 0.44, -0.2],
  ['toadhouse', 14.8, -2.4, 0.5, -0.7],
  ['gems', -5.6, -6.2, 0.62, 0],
  ['gems', 9.9, -3.6, 0.6, 0],
  ['gems', -12.9, -1.4, 0.7, 0],
  ['gems', 2.4, -8.4, 0.5, 0],
];
export function buildWood({ low, stage, solid, glow, own, scene, reduced }) {
  const all = new Group();
  MARKS.forEach(([id, x, z, size, turn, high], i) => {
    const g = new Group();
    LANDMARKS[id](low, g, i);
    g.position.set(x, high ?? dip(x, z) - 0.06, z);
    g.scale.setScalar(size);
    g.rotation.y = turn;
    all.add(g);
  });
  // Flowers, clover and little mushrooms, more of them at the sides.
  for (let i = 0; i < 110; i += 1) {
    const x = (odd(i) * 2 - 1) * 14.5,
      z = -8 + odd(i + 50) * 13.5,
      y = dip(x, z) - 0.02;
    if (Math.abs(x) < 8.6 && z > -3.6 && z < 2.2) continue;
    const colour = ['#ff6fa5', '#ffe04a', '#ffffff', '#b48cff', '#7fe3ff'][i % 5];
    if (i % 9 === 0) {
      low.drum(all, 0.05, 0.07, 0.24, '#fff1d8', x, y + 0.12, z, 7);
      low.egg(all, '#ff6b6b', [x, y + 0.27, z], [0.36, 0.24, 0.36]);
      continue;
    }
    low.limb(all, '#3f9d4a', [x, y, z], [x, y + 0.2, z], 0.02);
    for (let j = 0; j < 4; j += 1)
      low.ball(all, 0.055, colour, x + Math.cos(j * 1.57) * 0.07, y + 0.24, z + Math.sin(j * 1.57) * 0.07);
    low.ball(all, 0.05, '#fff3b0', x, y + 0.27, z);
  }
  for (let i = 0; i < 9; i += 1) {
    const [x, z] = BROOK[Math.floor((i / 9) * BROOK.length)];
    low.rock(all, 0.24 + odd(i) * 0.14, ['#a8a498', '#94a09a'][i % 2], x + (i % 2 ? 0.95 : -0.95), dip(x, z) + 0.03, z);
  }
  bake(all, solid, glow);
  stage.add(all);
  const water = river(BROOK, [0.9, 1.3, 1.6], { colour: '#5cc8f2', y: 0 }),
    at = water.geometry.attributes.position;
  for (let i = 0; i < at.count; i += 1) at.setY(i, dip(at.getX(i), at.getZ(i)) + 0.05);
  own(water.geometry);
  own(water.material);
  stage.add(water);

  // Fireflies: by day only a few, at night many.
  const MANY = 46,
    flies = new InstancedMesh(own(new SphereGeometry(0.055, 7, 6)), own(new MeshBasicMaterial({ color: '#fff2a0' })), MANY),
    m4 = new Matrix4();
  flies.frustumCulled = false;
  scene.add(flies);
  return {
    flies,
    tick(clock, night) {
      const t = reduced ? 0 : clock;
      flies.count = night ? MANY : 14;
      for (let i = 0; i < flies.count; i += 1) {
        const x = (odd(i) * 2 - 1) * 13 + Math.sin(t * 0.4 + i) * 1.3,
          y = 0.7 + odd(i + 7) * 3.4 + Math.sin(t * 0.7 + i * 2) * 0.4,
          z = -8.5 + odd(i + 21) * 7 + Math.cos(t * 0.3 + i) * 0.8,
          s = (night ? 1.25 : 0.75) * (0.45 + 0.55 * Math.abs(Math.sin(t * 1.4 + i * 1.7)));
        m4.makeScale(s, s, s).setPosition(x, y, z);
        flies.setMatrixAt(i, m4);
      }
      flies.instanceMatrix.needsUpdate = true;
    },
  };
}
