import { CanvasTexture, CircleGeometry, Group, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from 'three';
import { INK } from '../worldquest/questKit.js';
import { buildKid } from '../worldquest/crewModels.js';
import { factsOf } from './garagePlan.js';
import { drawShape } from './garageFaces.js';
import { buildFriend } from './friendModels.js';
import { shelf } from '../../shared/sculpted.js';
import { SHAPES } from './carShapes.data.js';

// Cars he builds. They face +x and stand on y = 0. Each has six parts to paint,
// four wheels, a number, a sticker, a driver and a friend.
export const HUBS = Object.freeze([
  [0.88, 1],
  [-0.86, 1],
  [-0.86, -1],
  [0.88, -1],
]); // Eins, Zwei, Drei, Vier: the two he can see first, then the other side
export const PRIMER = '#dfe6f0';
const WHEEL = { beetle: 0.38, pickup: 0.42, racer: 0.36, jeep: 0.48 };
const HUB = { beetle: '#ffffff', pickup: '#ffcf2e', racer: '#ffcf2e', jeep: '#cfd8ea' };
export const wheelSize = (kind) => WHEEL[kind];

// The sculpted panels and tyres (scripts/garage). `k.gloss` is the shiny paint of the world they are in.
const carPart = shelf(SHAPES);
const sculpted = (k, g, name, colours) => k.put(g, carPart(name, colours), k.gloss ?? '#ffffff', 0, 0, 0);
export function buildWheel(k, kind) {
  const w = new Group(),
    r = WHEEL[kind] / 0.64;
  sculpted(k, w, 'wheel', { tyre: '#2b3046', rim: HUB[kind], hub: '#aeb8d2' }).scale.set(r, r, 0.86);
  return w;
}

// A spare tyre, flat on the floor.
export function buildTyre(k, g, x, y, z) {
  const one = sculpted(k, g, 'wheel', { tyre: '#2b3046', rim: null, hub: null });
  one.position.set(x, y, z);
  one.rotation.set(Math.PI / 2, 0, y * 5);
}

// Where to touch each of the six panels: bonnet, his door, the other door, back, front wings, back wings.
const PARTS = {
  beetle: [
    [1, 0.8, 0],
    [0, 0.6, 0.8],
    [0, 0.6, -0.8],
    [-1.1, 0.8, 0],
    [0.88, 0.6, 0.8],
    [-0.86, 0.6, 0.8],
  ],
  pickup: [
    [1, 0.9, 0],
    [0.2, 0.7, 0.8],
    [0.2, 0.7, -0.8],
    [-1.3, 0.8, 0],
    [0.88, 0.7, 0.8],
    [-0.9, 0.8, 0.8],
  ],
  racer: [
    [1.1, 0.7, 0],
    [0, 0.6, 0.8],
    [0, 0.6, -0.8],
    [-1.1, 0.8, 0],
    [1.5, 0.4, 0.3],
    [-1.2, 1.2, 0],
  ],
  jeep: [
    [1, 1, 0],
    [0, 0.8, 0.8],
    [0, 0.8, -0.8],
    [-1.1, 0.9, 0],
    [0.9, 0.9, 0.8],
    [-0.5, 1.6, 0],
  ],
};
export const PARTS_TO_PAINT = 6;
export const partSpots = (kind) => PARTS[kind];

// Things that are never painted, and the face: the car is somebody, so it can ask for things.
const REST = {
  beetle: { eyes: [1.36, 0.86, 0.32, 0.15], grin: [0.19, 1.53, 0.64], low: 0.4, tail: [-1.27, 0.5] },
  pickup: { eyes: [1.4, 0.92, 0.4, 0.15], grin: [0.2, 1.43, 0.72], low: 0.46, tail: [-1.42, 0.56] },
  racer: { eyes: [1.36, 0.76, 0.26, 0.13], grin: [0.14, 1.77, 0.55], low: 0.36, tail: [-1.42, 0.26] },
  jeep: { eyes: [1.4, 1, 0.34, 0.14], grin: [0.19, 1.4, 0.82], low: 0.56, tail: [-1.37, 0.54] },
};
function rest(k, g, kind) {
  const { eyes, grin, low, tail } = REST[kind];
  k.box(g, 2.7, 0.2, 1.24, '#39425f', 0, low, 0, 0.08);
  for (const s of [-1, 1]) {
    k.box(g, 0.2, 0.52, 0.54, '#7a4a2c', -0.5, low + 0.42, s * 0.31, 0.09);
    k.box(g, 0.5, 0.14, 0.54, '#7a4a2c', -0.28, low + 0.16, s * 0.31, 0.06);
    const pipe = k.drum(g, 0.08, 0.1, 0.3, '#aab4cc', -1.46, low, s * 0.36, 12);
    pipe.rotation.z = Math.PI / 2;
    k.egg(g, k.paint('#ff5d5d', true), [tail[0], low + 0.4, s * tail[1]], [0.1, 0.16, 0.2]);
  }
  k.hoop(g, 0.16, 0.035, INK, 0.24, low + 0.58, -0.31).rotation.y = Math.PI / 2;
  for (const [h, c, y] of [
    [0.3, '#39425f', 0.6],
    [0.2, k.paint('#c4ecff', true), 0.63],
  ]) {
    const glass = k.box(g, h > 0.25 ? 0.05 : 0.07, h, h > 0.25 ? 1.2 : 1.08, c, 0.5, low + y, 0, 0.02);
    glass.rotation.z = 0.3;
  }
  k.eyes(g, ...eyes);
  k.smile(g, ...grin);
  k.box(g, 0.12, 0.14, 1.2, '#cfd8ea', kind === 'racer' ? 1.3 : 1.42, low - 0.06, 0, 0.05);
}

// ---- the number and the sticker --------------------------------------------------------------------
function decal(k, id, paint) {
  return k.shape(`decal-${id}`, () => {
    const c = document.createElement('canvas');
    c.width = c.height = 192;
    paint(c.getContext('2d'));
    const map = k.keep(new CanvasTexture(c));
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = 4;
    return new MeshBasicMaterial({ map, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 });
  });
}
const numberDecal = (k, word) =>
  decal(k, word, (p) => {
    p.fillStyle = '#ffffff';
    p.strokeStyle = INK;
    p.lineWidth = 12;
    p.beginPath();
    p.arc(96, 96, 86, 0, Math.PI * 2);
    p.fill();
    p.stroke();
    p.fillStyle = INK;
    const n = factsOf(word).n;
    p.font = `900 ${n > 9 ? 104 : 136}px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif`;
    p.textAlign = 'center';
    p.textBaseline = 'middle';
    p.fillText(n, 96, 105);
  });
const shapeDecal = (k, word) => decal(k, word, (p) => drawShape(p, factsOf(word).shape, 96, 96, 74, 'sticker'));
// A sticker lies on the car like skin: the net that bends it comes with the shapes (scripts/garage/cars.mjs).
function net({ size, bend }, other) {
  const n = Math.sqrt(bend.length) - 1,
    flat = new PlaneGeometry(size, size, n, n),
    spots = flat.attributes.position;
  for (let i = 0; i < bend.length; i += 1) {
    const at = other ? i - (i % (n + 1)) + n - (i % (n + 1)) : i; // the other side of the car is its mirror
    spots.setZ(i, -bend[at] / 1000);
  }
  return flat;
}
function stick(k, g, body, name, material, turn, other = false) {
  const one = SHAPES[`${body}-stickers`][name];
  if (!one) return;
  const [x, y, z] = one.at,
    [rx, ry, rz] = turn,
    shape = k.shape(`sticker ${body} ${name} ${other}`, () => net(one, other)),
    m = k.put(g, shape, material, x, y, other ? -z : z, true);
  m.rotation.order = 'YXZ';
  m.rotation.set(rx, ry, rz);
  m.userData.blink = true; // keeps its own picture when the car is melted into one piece
}
const FLAT = -Math.PI / 2;
const spotOf = (name) => (kind) => SHAPES[`${kind}-stickers`][name].at;
export const numberSpot = spotOf('number');
export const stickerSpot = spotOf('shape');

// The friend sits a little further back, so the driver's face can always be seen.
export const SEATS = Object.freeze({ friend: [-0.46, 0.33], driver: [-0.02, -0.33] });
export const seatY = (kind) => REST[kind].low + 0.22;

// `spec` says how far the car has got: which parts are painted, how many wheels it has, and so on.
export function buildCar(k, spec) {
  const { body, colour, painted = null, wheels = 4, number, shape, friend, driver } = spec,
    g = new Group(),
    paint = colour ? factsOf(colour).hex : PRIMER,
    r = WHEEL[body];
  rest(k, g, body);
  sculpted(k, g, `${body}-in`, { dark: '#2b3149' });
  // Behind a wheel nobody looks into the car.
  if (body !== 'racer')
    for (const [x, side] of HUBS) {
      const wall = k.shape(`well${r}`, () => new CircleGeometry(r + 0.1, 20, 0, Math.PI));
      k.put(g, wall, '#2b3149', x, r, side * 0.605).rotation.y = side > 0 ? 0 : Math.PI;
    }
  PARTS[body].forEach((_, i) =>
    sculpted(k, g, `${body}-${i}`, { paint: colour && (!painted || painted.includes(i)) ? paint : PRIMER }),
  );
  HUBS.forEach(([x, side], i) => {
    const hub = k.part(g, [x, r, side * 0.76], null);
    if (i < wheels) {
      hub.userData.roll = r;
      hub.add(buildWheel(k, body));
    } else k.drum(hub, 0.12, 0.12, 0.3, '#8a94b8', 0, 0, 0, 14).rotation.x = Math.PI / 2;
  });
  if (number) {
    const face = numberDecal(k, number);
    stick(k, g, body, 'number', face, [0, 0, 0]);
    stick(k, g, body, 'number', face, [0, Math.PI, 0], true);
    stick(k, g, body, 'back', face, [0, FLAT, 0]);
  }
  if (shape) {
    const face = shapeDecal(k, shape);
    stick(k, g, body, 'shape', face, [0, 0, 0]);
    stick(k, g, body, 'shape', face, [0, Math.PI, 0], true);
    stick(k, g, body, 'top', face, [FLAT, -FLAT, 0]);
    stick(k, g, body, 'rear', face, [FLAT, FLAT, 0]);
  }
  const y = seatY(body);
  if (friend) {
    const one = buildFriend(k, friend);
    one.scale.setScalar(0.76);
    one.position.set(SEATS.friend[0], y, SEATS.friend[1]);
    g.add(one);
  }
  if (driver) {
    const kid = buildKid(k, driver, true);
    kid.scale.setScalar(0.82);
    kid.position.set(SEATS.driver[0], y, SEATS.driver[1]);
    g.add(kid);
  }
  return g;
}
