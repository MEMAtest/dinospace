// The place where the boards stand: on top of the clouds, with golden stars, like the pictures on the shelf.
import { Group, MeshStandardMaterial, SphereGeometry } from 'three';
import { bake } from '../../little/games/train/trainModels.js';
import { odd } from '../dinos/stage.js';
import { starShape, thick } from './softShapes.js';

const SKY = {
  top: '#4a82ee',
  low: '#a9d2ff',
  fog: '#dcd9ff',
  air: ['#ffffff', '#b9b4f2', 1.8],
  sun: ['#fff0d2', 2.5],
};

// Shiny gold. It shows the bright room much more than paint does.
export function goldPaint(stage) {
  return stage.own(
    new MeshStandardMaterial({
      vertexColors: true,
      metalness: 0.78,
      roughness: 0.24,
      envMap: stage.scene.environment,
      envMapIntensity: 1.15,
    }),
  );
}
const PUFFS = [
  [0, 0, 0, 1.5],
  [1.5, -0.1, 0.3, 1.15],
  [-1.5, -0.15, 0.2, 1.2],
  [0.7, 0.45, -0.5, 1.15],
  [-0.8, 0.4, -0.4, 1.05],
  [2.5, -0.35, 0, 0.8],
  [-2.5, -0.35, 0.1, 0.78],
  [0.3, -0.2, 1, 1.05],
];
export function cloudTop(stage, gold, { edge }) {
  const { scene, k, own, reduced } = stage,
    white = own(new MeshStandardMaterial({ vertexColors: true, roughness: 0.95, emissive: '#8fb2ff', emissiveIntensity: 0.34 })),
    clouds = [],
    stars = [],
    root = new Group();
  scene.add(root);
  stage.sky('clouds', SKY);
  const ball = own(new SphereGeometry(1, 22, 14));
  function cloud(x, y, z, big, seed) {
    const g = new Group();
    PUFFS.forEach(([px, py, pz, r], i) => {
      const s = r * (0.86 + odd(seed * 9 + i) * 0.3),
        puff = k.put(g, ball, i % 3 === 1 ? '#a3b1e6' : '#b1c0ee', px, py, pz);
      puff.scale.setScalar(s);
    });
    const one = bake(g, white);
    one.traverse((node) => {
      node.castShadow = false;
      node.receiveShadow = false;
    });
    one.position.set(x, y, z);
    one.scale.setScalar(big);
    one.rotation.y = odd(seed) * 6;
    root.add(one);
    clouds.push({ one, x, y, slow: 0.25 + odd(seed + 3) * 0.2, seed });
  }
  // Right under the edge of the board, and then further and further down.
  for (let i = 0; i < 14; i += 1) {
    const a = (i / 14) * Math.PI * 2;
    cloud(Math.cos(a) * (edge - 0.3), -1.95 - odd(i) * 0.35, Math.sin(a) * (edge - 0.3), 0.78 + odd(i + 5) * 0.2, i);
  }
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2 + odd(i) * 0.4,
      far = edge * (2.1 + odd(i + 31) * 1.9);
    cloud(Math.cos(a) * far, -7 - odd(i + 12) * 7, Math.sin(a) * far * 0.9 - 2, 1.5 + odd(i + 8) * 1.2, i + 40);
  }
  const shape = own(thick(starShape(0.5, 0.29), 0.24, 0.09, { along: 6 }));
  for (let i = 0; i < 9; i += 1) {
    const g = new Group(),
      a = (i / 9) * Math.PI * 2 + 0.35,
      far = edge + 1.5 + odd(i + 60) * 2.6;
    k.put(g, shape, '#ffc52e', 0, 0, 0);
    const one = bake(g, gold);
    one.traverse((node) => {
      node.castShadow = false;
    });
    one.position.set(Math.cos(a) * far, -0.6 + odd(i + 70) * 1.2, Math.sin(a) * far);
    one.scale.setScalar(0.6 + odd(i + 80) * 0.7);
    one.rotation.set(-0.75, 0, odd(i) * 1.2 - 0.6);
    root.add(one);
    stars.push({ one, y: one.position.y, turn: one.rotation.z, seed: i });
  }
  return {
    show(yes) {
      root.visible = yes;
      if (yes) stage.sky('clouds', SKY);
    },
    tick(clock) {
      if (reduced || !root.visible) return;
      clouds.forEach(({ one, x, y, slow, seed }) => {
        one.position.x = x + Math.sin(clock * slow * 0.5 + seed) * 0.16;
        one.position.y = y + Math.sin(clock * slow + seed * 2) * 0.08;
      });
      stars.forEach(({ one, y, turn, seed }) => {
        one.position.y = y + Math.sin(clock * 0.9 + seed) * 0.16;
        one.rotation.z = turn + Math.sin(clock * 0.6 + seed * 2) * 0.22;
      });
    },
  };
}
