import { CanvasTexture, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from 'three';
import { unbake } from '../../../little/games/train/trainModels.js';
import { buildAlien } from './alienModels.js';

// What belongs to one picture or one puzzle, and goes away before the next one comes.
export function makeSet() {
  const mine = new Set();
  const drop = (g) => {
    unbake(g);
    g.removeFromParent();
    mine.delete(g);
  };
  return {
    own(g) {
      mine.add(g);
      return g;
    },
    drop,
    clear: () => [...mine].forEach(drop),
  };
}
export const putAlien = (ctx, one, at, big = 1) => ctx.put((k, g) => buildAlien(k, g, one), ...at, null, big);
// Jumping for joy.
export const cheer = (ctx, g, times = 3) => {
  for (let i = 0; i < times; i += 1) ctx.later(0.05 + i * 0.36, () => ctx.hop(g, 0.7));
};

// A word on a card, in letters like the ones he learns at school.
export function makeCards(own) {
  const shape = own(new PlaneGeometry(1, 0.46)),
    made = new Map();
  return (text, at, big) => {
    if (!made.has(text)) {
      const c = document.createElement('canvas');
      [c.width, c.height] = [320, 147];
      const g = c.getContext('2d');
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.roundRect(5, 5, 310, 137, 34);
      g.fill();
      g.lineWidth = 9;
      g.strokeStyle = '#24305c';
      g.stroke();
      g.fillStyle = '#24305c';
      g.font = '800 98px "Comic Sans MS", "Chalkboard SE", system-ui, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(text, 160, 70);
      const map = own(new CanvasTexture(c));
      map.colorSpace = SRGBColorSpace;
      made.set(text, own(new MeshBasicMaterial({ map, transparent: true, fog: false })));
    }
    const m = new Mesh(shape, made.get(text));
    m.position.set(...at);
    m.scale.setScalar(big);
    return m;
  };
}
