import { BackSide, CanvasTexture, Group, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace, SphereGeometry } from 'three';
import { bake } from '../../../little/games/train/trainModels.js';
import { recolour } from '../../critters/recolour.js';
import { odd } from '../../dinos/stage.js';
import { createShowStage } from '../../jobs/showStage.js';
import { TINTS } from '../magicPlan.js';
import { cardTrick } from './card.js';
import { feedTrick } from './feed.js';
import { hopTrick } from './hop.js';
import { swapTrick } from './swap.js';
import { buildWord, turnOf } from './wordThings.js';

const MAKERS = { swap: swapTrick, hop: hopTrick, feed: feedTrick, card: cardTrick };
const EVENING = {
  top: '#5b4bd6',
  low: '#ffb9d8',
  fog: '#f3b4da',
  air: ['#fff2fb', '#8f9fd8', 2.1],
  sun: ['#ffe9c8', 2.3],
};
const FONT = '"Comic Sans MS", "Chalkboard SE", system-ui, sans-serif';

// A clearing in the magic wood, and what the tricks may use: things, letters and cards.
function wood({ scene, k, solid, glow, sky, own }) {
  sky('evening', EVENING);
  scene.fog.near = 34;
  scene.fog.far = 80;
  const ground = new Group();
  k.box(ground, 140, 1, 90, '#79cf83', 0, -0.52, -12, 0.05);
  for (let i = 0; i < 26; i += 1) {
    const side = i % 2 ? 1 : -1,
      x = side * (9 + odd(i) * 24),
      z = -9 - odd(i + 40) * 16,
      s = 1.3 + odd(i + 7) * 1.3,
      colour = ['#3f9f78', '#58b98a', '#8a6fd1', '#e07fb4'][i % 4];
    k.drum(ground, 0.24 * s, 0.32 * s, 1.6 * s, '#7a5237', x, 0.8 * s, z, 10);
    k.ball(ground, 1.15 * s, colour, x, 2.4 * s, z);
    k.ball(ground, 0.8 * s, colour, x + 0.75 * s, 1.9 * s, z + 0.3);
  }
  for (let i = 0; i < 5; i += 1) k.ball(ground, 7 + odd(i) * 4, ['#8fd99a', '#74c48f'][i % 2], (i - 2) * 13, -4.5, -30);
  for (let i = 0; i < 22; i += 1)
    k.ball(ground, 0.13, k.paint('#fff3a0', true), (odd(i + 3) - 0.5) * 44, 1.5 + odd(i + 21) * 9, -8 - odd(i + 5) * 5);
  scene.add(bake(ground, solid, glow));

  const paints = new Map(),
    flat = own(new PlaneGeometry(1, 1)),
    ball = own(new SphereGeometry(1, 30, 20)),
    glass = own(
      new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5, depthWrite: false, fog: false, side: BackSide }),
    );
  // Words and letters look like the ones he learns at school.
  function written(text, wide, high, size, ink, paper) {
    const id = `${text}|${wide}|${ink}|${paper}`;
    if (!paints.has(id)) {
      const c = document.createElement('canvas');
      [c.width, c.height] = [wide, high];
      const g = c.getContext('2d');
      if (paper) {
        g.fillStyle = paper;
        g.beginPath();
        g.roundRect(6, 6, wide - 12, high - 12, high * 0.2);
        g.fill();
        g.lineWidth = 10;
        g.strokeStyle = '#24305c';
        g.stroke();
      }
      g.fillStyle = ink;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      let px = size;
      do g.font = `800 ${px}px ${FONT}`;
      while (g.measureText(text).width > wide * 0.88 && (px -= 4) > 20);
      g.fillText(text, wide / 2, high * 0.47);
      const map = own(new CanvasTexture(c));
      map.colorSpace = SRGBColorSpace;
      map.anisotropy = 4;
      paints.set(id, own(new MeshBasicMaterial({ map, transparent: true, fog: false })));
    }
    return paints.get(id);
  }
  const lend = {
    // A thing that stands by itself and looks at him.
    thing(id, { tint = null, size = null } = {}) {
      const g = new Group(),
        body = bake(buildWord(k, id), solid, glow);
      if (tint) recolour(body, TINTS[tint], id);
      body.rotation.y = turnOf(id);
      body.scale.setScalar(size === 'big' ? 1.45 : size === 'tiny' ? 0.6 : 1);
      g.add(body);
      g.userData.wheels = body.userData.wheels;
      return g;
    },
    letter(text, ink = '#24305c') {
      return new Mesh(flat, written(text, 128, 128, 112, ink, null));
    },
    card(text) {
      const m = new Mesh(flat, written(text, 640, 160, 104, '#24305c', '#ffffff'));
      m.scale.set(4, 1, 1);
      return m;
    },
    bubble: () => new Mesh(ball, glass),
  };
  return { lend };
}
export const createTrickWorld = (canvas, options) => createShowStage(canvas, { ...options, makers: MAKERS, dress: wood });
