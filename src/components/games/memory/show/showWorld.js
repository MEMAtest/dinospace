import { Group } from 'three';
import { bake } from '../../../little/games/train/trainModels.js';
import { curtain } from '../../carnival/carnivalModels.js';
import { odd } from '../../dinos/stage.js';
import { createShowStage } from '../../jobs/showStage.js';
import { cupsTrick } from './cups.js';
import { doorsTrick } from './doors.js';
import { goneTrick } from './gone.js';
import { songTrick } from './song.js';

const MAKERS = { cups: cupsTrick, gone: goneTrick, song: songTrick, doors: doorsTrick };
const HALL = {
  top: '#1b1f5e',
  low: '#3b2f86',
  fog: '#3b2f86',
  air: ['#fff4e2', '#8a6bb0', 2.1],
  sun: ['#fff0d0', 2.3],
};

// A little theatre: a wooden floor, two curtains and the stars behind them.
function theatre({ scene, k, solid, glow, sky }) {
  const cloth = (wide, high, a = '#d8344a', b = '#b3243c') => {
    const g = new Group();
    curtain(a, b, wide, high)(k, g);
    return bake(g, solid, glow);
  };
  const drapes = [-1, 1].map((side) => {
    const g = cloth(8, 13);
    g.position.set(side * 9, 0, -2.6);
    scene.add(g);
    return { g, side };
  });
  sky('hall', HALL);
  scene.fog.near = 60;
  const hall = new Group(),
    night = new Group();
  k.box(hall, 70, 1, 34, '#d99a5b', 0, -0.5, 11, 0.05);
  for (let i = -17; i <= 17; i += 1) k.box(hall, 0.05, 0.02, 34, '#b97a3e', i * 2, 0.005, 11, 0.004);
  k.box(night, 90, 44, 0.6, '#2c2f7d', 0, 18, -6.4, 0.05);
  for (let i = 0; i < 70; i += 1)
    k.ball(
      night,
      0.08 + odd(i) * 0.12,
      k.paint(i % 3 ? '#ffe28a' : '#bfe6ff', true),
      (odd(i + 9) - 0.5) * 60,
      1 + odd(i + 33) * 34,
      -6,
    );
  const stars = bake(night, solid, glow);
  stars.traverse((m) => (m.receiveShadow = false)); // the curtains throw no shadow on the stars
  scene.add(bake(hall, solid, glow), stars);
  return {
    lend: { cloth },
    fit: ({ x0, x1 }) => drapes.forEach(({ g, side }) => (g.position.x = side * (Math.max(-x0, x1) + 4.7))),
  };
}
export const createShowWorld = (canvas, options) => createShowStage(canvas, { ...options, makers: MAKERS, dress: theatre });
