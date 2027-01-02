import { Box3, Group } from 'three';
import { bake, unbake } from '../../little/games/train/trainModels.js';
import { buildAny } from '../critters/things.js';
import { recolour } from '../critters/recolour.js';
import { snapThing } from '../worldquest/questModels.js';
import { PRINTS } from '../dinopark/parkList.js';
import { dinoPicture } from '../dinopark/parkTrail.js';
import { PAINT, modelOf, phraseOf } from './rescueList.js';

// Where somebody stands on each seat, and where a hat sits on each head.
const TOP = { bed: [-0.1, 0.62], box: [0, 1.05], bus: [0, 1.3] };
const HEAD = { cat: 1.5, dog: 1.5, hen: 1.5, frog: 1.66, duck: 1.5, fox: 1.55 };

// A plain cardboard box, so nobody reads it as a present. The lid is shut when somebody stands on it.
const cardboard = (k, shut) => {
  const g = new Group();
  k.box(g, 1.3, 1, 1.3, '#d9a566', 0, 0.5, 0, 0.05);
  if (shut) k.box(g, 1.32, 0.03, 0.24, '#f0d09a', 0, 1, 0, 0.01);
  else {
    k.box(g, 1.14, 0.04, 1.14, '#8f6334', 0, 1, 0, 0.01);
    for (const [x, z] of [
      [0.86, 0],
      [-0.86, 0],
      [0, 0.86],
      [0, -0.86],
    ]) {
      const flap = k.box(g, x ? 0.5 : 1.26, 0.05, z ? 0.5 : 1.26, '#e8bb7f', x, 0.94, z, 0.02);
      flap.rotation.set(z * 0.55, 0, -x * 0.55);
    }
  }
  k.box(g, 0.02, shut ? 0.4 : 1, 0.24, '#f0d09a', 0.655, shut ? 0.8 : 0.5, 0, 0.005);
  return g;
};
const OWN = {
  box: (k) => cardboard(k, false),
  shutbox: (k) => cardboard(k, true),
  nest(k) {
    const g = new Group();
    g.add(buildAny(k, 'nest'));
    const top = new Box3().setFromObject(g).max.y;
    for (const [x, z, c] of [
      [0.2, 0.2, '#bfe6ff'],
      [-0.24, 0.14, '#fff3d6'],
      [0.02, -0.26, '#bfe6ff'],
    ])
      k.egg(g, c, [x, top + 0.06, z], [0.4, 0.54, 0.4]);
    return g;
  },
  // Seen from a little above, so its wings show.
  jet(k) {
    const g = new Group(),
      m = buildAny(k, 'jet');
    m.rotation.set(0.85, 0, 0.3);
    g.add(m);
    return g;
  },
  moon(k) {
    const g = new Group(),
      m = buildAny(k, 'moon');
    m.rotation.y = -Math.PI / 2;
    g.add(m);
    return g;
  },
};
const thing = (k, word) => OWN[word]?.(k) ?? buildAny(k, modelOf(word));

// One picture, made from the models: a thing, or a few of them put together to read about.
export function buildPicture(stage, id) {
  const { k, solid, glow } = stage,
    whole = new Group(),
    add = (word, x = 0, y = 0, size = 1, colour = null) => {
      const g = bake(thing(k, word), solid, glow);
      if (colour) recolour(g, PAINT[colour], modelOf(word));
      g.position.set(x, y, 0);
      g.scale.multiplyScalar(size);
      whole.add(g);
      return g;
    };
  if (!id.includes('-')) {
    add(id);
    return whole;
  }
  const one = phraseOf(id);
  if (one.kind === 'paint') add(one.who, 0, 0, 1, one.colour);
  if (one.kind === 'count') for (let i = 0; i < one.n; i += 1) add(one.who, i * 1.65, 0);
  if (one.kind === 'on') {
    const seat = add(one.seat === 'box' ? 'shutbox' : one.seat, 0, 0, 1.35),
      top = new Box3().setFromObject(seat).max.y,
      [x, y] = TOP[one.seat];
    add(one.who, x, one.seat === 'bed' ? y * 1.35 : top - 0.02, 0.95);
  }
  if (one.kind === 'in') {
    add(one.who);
    add('hat', 0.04, HEAD[one.who], 0.72, one.colour);
  }
  return whole;
}
// A footprint, toes up.
function printPicture(id, px) {
  const c = document.createElement('canvas'),
    g = c.getContext('2d');
  c.width = c.height = px;
  g.translate(px / 2, px * 0.54);
  g.scale(px * 0.5, px * 0.5);
  g.fillStyle = '#7a4a22';
  for (const [x, y, rx, ry, turn] of PRINTS[id]) {
    g.beginPath();
    g.ellipse(x, -y, rx, ry, -turn, 0, Math.PI * 2);
    g.fill();
  }
  return c.toDataURL();
}
export function snapPicture(stage, id, px = 300) {
  const [kind, name] = id.split(':');
  if (kind === 'print') return printPicture(name, px);
  const url = snapThing(stage.renderer, stage.k, id, {
    ratio: stage.ratio(),
    px,
    build: () => (kind === 'dino' ? new Group().add(dinoPicture(stage.k, name)) : buildPicture(stage, id)),
  });
  stage.renderer.setClearColor('#000000', 1);
  return url;
}
export const leavePicture = unbake;
