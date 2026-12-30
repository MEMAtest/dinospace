import { buildCritter } from '../critters/critters.js';

// The little dinosaur king who plays against him: round and green, with a cape and a crown. He looks towards +x.
const RED = '#e8334f',
  GOLD = '#ffc52e';

export function buildDinoKing(k) {
  const g = buildCritter(k, 'dino');
  // A red cape with a white collar.
  k.egg(g, RED, [-0.2, 0.6, 0], [0.62, 0.8, 0.86]);
  k.egg(g, RED, [-0.28, 0.32, 0], [0.62, 0.42, 0.96]);
  for (let i = 0; i < 11; i += 1) {
    const a = (i / 10 - 0.5) * 4.4;
    k.ball(g, 0.08, '#ffffff', -Math.cos(a) * 0.36 + 0.04, 0.93, Math.sin(a) * 0.37);
  }
  k.drum(g, 0.24, 0.215, 0.13, GOLD, 0.06, 1.68, 0, 30);
  k.hoop(g, 0.222, 0.035, GOLD, 0.06, 1.63, 0).rotation.x = Math.PI / 2;
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    k.cone(g, 0.075, 0.17, GOLD, 0.06 + Math.cos(a) * 0.205, 1.81, Math.sin(a) * 0.205, 14);
    k.ball(g, 0.04, i % 2 ? '#38bdf8' : '#ff3d5e', 0.06 + Math.cos(a) * 0.21, 1.91, Math.sin(a) * 0.21);
  }
  return g;
}
