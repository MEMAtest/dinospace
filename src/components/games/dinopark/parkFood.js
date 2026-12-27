import { Group, Vector3 } from 'three';
import { bake } from '../../little/games/train/trainModels.js';
import { buildAny } from '../critters/things.js';
import { odd } from '../dinos/stage.js';

export const LOTS = 12,
  WIDE = 6.4;
const leaf = (k) => {
  const g = new Group();
  for (const [t, s] of [
    [0.5, 1],
    [-0.45, 0.85],
    [0.05, 1.15],
  ]) {
    const one = k.egg(
      g,
      ['#3fae4d', '#66c94f', '#2f9445'][Math.round(s * 10) % 3],
      [Math.sin(-t) * 0.42, 0.62 * s, 0],
      [0.42, 1.2 * s, 0.16],
    );
    one.rotation.z = t;
  }
  k.limb(g, '#7a5a34', [0, 0, 0], [0, 0.5, 0], 0.06);
  return g;
};
const meat = (k) => {
  const g = new Group();
  k.egg(g, '#b5472f', [0.12, 0.5, 0], [1.05, 0.82, 0.8]);
  k.egg(g, '#d3654a', [0.3, 0.62, 0.12], [0.6, 0.42, 0.6]);
  k.limb(g, '#fff3dc', [-0.3, 0.42, 0], [-0.82, 0.26, 0], 0.1);
  k.ball(g, 0.15, '#fff3dc', -0.88, 0.34, 0);
  k.ball(g, 0.15, '#fff3dc', -0.86, 0.16, 0);
  return g;
};
export const buildFood = (k, id) => (id === 'plants' ? leaf(k) : id === 'meat' ? meat(k) : buildAny(k, 'clownfish'));

// One place where food lies about, to be picked up by riding over it.
export function makePatch(stage, food, x, z) {
  const { k, solid, glow, scene } = stage,
    g = new Group(),
    wet = food === 'fish';
  k.egg(g, wet ? '#d9b878' : food === 'meat' ? '#c99a63' : '#4f9f45', [0, -0.05, 0], [WIDE * 2.3, 0.2, WIDE * 1.9]);
  k.egg(g, wet ? '#46bdea' : food === 'meat' ? '#dcb27a' : '#6abf55', [0, 0, 0], [WIDE * 2.05, 0.2, WIDE * 1.66]);
  if (food === 'plants')
    for (let i = 0; i < 11; i += 1) {
      const a = (i / 11) * Math.PI * 2;
      k.egg(g, ['#3a9a47', '#57b953'][i % 2], [Math.cos(a) * WIDE * 1.14, 0.5, Math.sin(a) * WIDE * 0.94], [1.3, 1.2, 1.1]);
    }
  if (food === 'meat')
    for (let i = 0; i < 9; i += 1) {
      const a = (i / 9) * Math.PI * 2 + 0.2;
      k.rock(g, 0.5 + odd(i) * 0.3, ['#9aa39a', '#a8a498'][i % 2], Math.cos(a) * WIDE * 1.14, 0.2, Math.sin(a) * WIDE * 0.94);
    }
  if (wet)
    for (let i = 0; i < 10; i += 1) {
      const a = (i / 10) * Math.PI * 2 + 0.3;
      k.limb(
        g,
        '#4f9f45',
        [Math.cos(a) * WIDE * 1.16, 0, Math.sin(a) * WIDE * 0.98],
        [Math.cos(a) * WIDE * 1.2, 1.2 + odd(i), Math.sin(a) * WIDE * 0.98],
        0.08,
      );
    }
  bake(g, solid, glow);
  g.position.set(x, 0, z);
  scene.add(g);
  const bits = Array.from({ length: LOTS }, (_, i) => {
    const one = bake(buildFood(k, food), solid, glow),
      a = i * 2.39996 + 0.5,
      r = Math.sqrt((i + 0.6) / LOTS) * WIDE * 0.92,
      home = new Vector3(x + Math.cos(a) * r, 0.1, z + Math.sin(a) * r * 0.8);
    one.position.copy(home);
    one.scale.setScalar(1.15);
    one.rotation.y = a;
    scene.add(one);
    return { food, g: one, home, seed: i, state: 'home' };
  });
  return { food, x, z, bits, g };
}
