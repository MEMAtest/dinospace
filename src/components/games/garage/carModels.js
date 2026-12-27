import { CanvasTexture, Group, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from 'three';
import { INK } from '../worldquest/questKit.js';
import { buildKid } from '../worldquest/crewModels.js';
import { factsOf } from './garagePlan.js';
import { drawShape } from './garageFaces.js';
import { buildFriend } from './friendModels.js';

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

export function buildWheel(k, kind) {
  const w = new Group(),
    r = WHEEL[kind],
    tyre = k.drum(w, r, r, 0.38, '#333b57', 0, 0, 0, 24),
    cap = k.drum(w, r * 0.56, r * 0.56, 0.41, HUB[kind], 0, 0, 0, 18);
  tyre.rotation.x = Math.PI / 2;
  cap.rotation.x = Math.PI / 2;
  for (let i = 0; i < 2; i += 1) k.box(w, r * 1.05, r * 0.2, 0.43, '#8a94b8', 0, 0, 0, 0.01).rotation.z = (i * Math.PI) / 2;
  return w;
}

// Each part: where to touch it, and how it is drawn in a colour.
const PARTS = {
  beetle: [
    [[1, 0.8, 0], (k, g, c) => k.egg(g, c, [0.86, 0.66, 0], [1.3, 0.76, 1.36])],
    [[0, 0.6, 0.8], (k, g, c) => k.box(g, 1.3, 0.5, 0.16, c, 0, 0.66, 0.7, 0.07)],
    [[0, 0.6, -0.8], (k, g, c) => k.box(g, 1.3, 0.5, 0.16, c, 0, 0.66, -0.7, 0.07)],
    [[-1.1, 0.8, 0], (k, g, c) => k.egg(g, c, [-0.94, 0.72, 0], [1.16, 0.86, 1.36])],
    [[0.88, 0.6, 0.8], (k, g, c) => [-1, 1].forEach((s) => k.egg(g, c, [0.88, 0.62, s * 0.74], [0.98, 0.5, 0.34]))],
    [[-0.86, 0.6, 0.8], (k, g, c) => [-1, 1].forEach((s) => k.egg(g, c, [-0.86, 0.64, s * 0.76], [1.04, 0.54, 0.36]))],
  ],
  pickup: [
    [[1, 0.9, 0], (k, g, c) => k.box(g, 0.94, 0.5, 1.4, c, 0.92, 0.76, 0, 0.16)],
    [[0.2, 0.7, 0.8], (k, g, c) => k.box(g, 0.94, 0.52, 0.16, c, 0.04, 0.74, 0.7, 0.06)],
    [[0.2, 0.7, -0.8], (k, g, c) => k.box(g, 0.94, 0.52, 0.16, c, 0.04, 0.74, -0.7, 0.06)],
    [
      [-1.3, 0.8, 0],
      (k, g, c) => {
        k.box(g, 0.14, 0.5, 1.4, c, -1.36, 0.78, 0, 0.05);
        k.box(g, 0.14, 0.62, 1.4, c, -0.5, 0.84, 0, 0.05);
      },
    ],
    [[0.88, 0.7, 0.8], (k, g, c) => [-1, 1].forEach((s) => k.box(g, 0.98, 0.16, 0.36, c, 0.88, 0.9, s * 0.78, 0.07))],
    [[-0.9, 0.8, 0.8], (k, g, c) => [-1, 1].forEach((s) => k.box(g, 1, 0.5, 0.14, c, -0.92, 0.78, s * 0.72, 0.05))],
  ],
  racer: [
    [[1.1, 0.7, 0], (k, g, c) => k.egg(g, c, [1, 0.58, 0], [1.6, 0.56, 1.02])],
    [[0, 0.6, 0.8], (k, g, c) => k.egg(g, c, [-0.05, 0.56, 0.68], [1.6, 0.5, 0.36])],
    [[0, 0.6, -0.8], (k, g, c) => k.egg(g, c, [-0.05, 0.56, -0.68], [1.6, 0.5, 0.36])],
    [[-1.1, 0.8, 0], (k, g, c) => k.egg(g, c, [-0.98, 0.66, 0], [1.1, 0.7, 1.16])],
    [[1.5, 0.4, 0.3], (k, g, c) => k.box(g, 0.36, 0.1, 1.72, c, 1.56, 0.34, 0, 0.04)],
    [
      [-1.2, 1.2, 0],
      (k, g, c) => {
        k.box(g, 0.44, 0.1, 1.7, c, -1.28, 1.22, 0, 0.04);
        [-1, 1].forEach((s) => k.box(g, 0.34, 0.34, 0.08, c, -1.28, 1.24, s * 0.84, 0.03));
      },
    ],
  ],
  jeep: [
    [[1, 1, 0], (k, g, c) => k.box(g, 0.96, 0.42, 1.06, c, 0.9, 0.9, 0, 0.1)],
    [[0, 0.8, 0.8], (k, g, c) => k.box(g, 1.02, 0.42, 0.14, c, 0, 0.84, 0.68, 0.05)],
    [[0, 0.8, -0.8], (k, g, c) => k.box(g, 1.02, 0.42, 0.14, c, 0, 0.84, -0.68, 0.05)],
    [[-1.1, 0.9, 0], (k, g, c) => k.box(g, 0.74, 0.54, 1.36, c, -1, 0.9, 0, 0.09)],
    [[0.9, 0.9, 0.8], (k, g, c) => [-1, 1].forEach((s) => k.box(g, 1.02, 0.12, 0.42, c, 0.9, 1.04, s * 0.76, 0.05))],
    [
      [-0.5, 1.6, 0],
      (k, g, c) => {
        [-1, 1].forEach((s) => k.limb(g, c, [-0.62, 1, s * 0.6], [-0.62, 1.9, s * 0.56], 0.055));
        k.limb(g, c, [-0.62, 1.9, -0.56], [-0.62, 1.9, 0.56], 0.055);
      },
    ],
  ],
};
export const PARTS_TO_PAINT = 6;
export const partSpots = (kind) => PARTS[kind].map(([at]) => at);

// Things that are never painted, and the face: the car is somebody, so it can ask for things.
const REST = {
  beetle: { eyes: [1.36, 0.86, 0.32, 0.15], grin: [0.17, 1.47, 0.62], low: 0.4 },
  pickup: { eyes: [1.4, 0.92, 0.4, 0.15], grin: [0.17, 1.4, 0.68], low: 0.46 },
  racer: { eyes: [1.36, 0.76, 0.26, 0.13], grin: [0.13, 1.74, 0.53], low: 0.36 },
  jeep: { eyes: [1.4, 1, 0.34, 0.14], grin: [0.17, 1.39, 0.78], low: 0.56 },
};
function rest(k, g, kind) {
  const { eyes, grin, low } = REST[kind];
  k.box(g, 2.7, 0.2, 1.24, '#39425f', 0, low, 0, 0.08);
  for (const s of [-1, 1]) {
    k.box(g, 0.2, 0.52, 0.54, '#7a4a2c', -0.5, low + 0.42, s * 0.31, 0.09);
    k.box(g, 0.5, 0.14, 0.54, '#7a4a2c', -0.28, low + 0.16, s * 0.31, 0.06);
    const pipe = k.drum(g, 0.08, 0.1, 0.3, '#aab4cc', -1.46, low, s * 0.36, 12);
    pipe.rotation.z = Math.PI / 2;
    k.egg(g, k.paint('#ff5d5d', true), [-1.44, low + 0.42, s * 0.52], [0.1, 0.16, 0.2]);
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
function stick(k, g, material, size, [x, y, z], [rx, ry, rz]) {
  const m = k.put(
    g,
    k.shape(`flat${size}`, () => new PlaneGeometry(size, size)),
    material,
    x,
    y,
    z,
    true,
  );
  m.rotation.order = 'YXZ';
  m.rotation.set(rx, ry, rz);
  m.userData.blink = true; // keeps its own picture when the car is melted into one piece
  return m;
}
const FLAT = -Math.PI / 2;
const DECALS = {
  beetle: { side: [0, 0.68, 0.79], back: [-1.53, 0.76], top: [0.74, 1.05, -0.02], rear: [-0.95, 1.16, 0.02] },
  pickup: { side: [0.04, 0.76, 0.79], back: [-1.44, 0.78], top: [0.92, 1.03, 0], rear: null },
  racer: { side: [-0.05, 0.6, 0.875], back: [-1.54, 0.7], top: [0.86, 0.87, -0.05], rear: [-1.28, 1.29, 0] },
  jeep: { side: [0, 0.86, 0.76], back: [-1.38, 0.9], top: [0.9, 1.13, 0], rear: [-1, 1.19, 0] },
};
export const numberSpot = (kind) => DECALS[kind].side;
export const stickerSpot = (kind) => DECALS[kind].side.map((v, i) => (i ? v : v + 0.31));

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
  PARTS[body].forEach(([, draw], i) => draw(k, g, colour && (!painted || painted.includes(i)) ? paint : PRIMER));
  HUBS.forEach(([x, side], i) => {
    const hub = k.part(g, [x, r, side * 0.76], null);
    if (i < wheels) {
      hub.userData.roll = r;
      hub.add(buildWheel(k, body));
    } else k.drum(hub, 0.12, 0.12, 0.3, '#8a94b8', 0, 0, 0, 14).rotation.x = Math.PI / 2;
  });
  const at = DECALS[body];
  if (number) {
    const face = numberDecal(k, number),
      [x, y, z] = at.side;
    stick(k, g, face, 0.5, [x - 0.31, y, z], [0, 0, 0]);
    stick(k, g, face, 0.5, [x - 0.31, y, -z], [0, Math.PI, 0]);
    stick(k, g, face, 0.5, [at.back[0], at.back[1], 0], [0, FLAT, 0]);
  }
  if (shape) {
    const face = shapeDecal(k, shape);
    const [x, y, z] = at.side;
    stick(k, g, face, 0.56, [x + 0.31, y, z], [0, 0, 0]);
    stick(k, g, face, 0.56, [x + 0.31, y, -z], [0, Math.PI, 0]);
    stick(k, g, face, 0.72, at.top, [FLAT, -FLAT, 0]);
    if (at.rear) stick(k, g, face, 0.5, at.rear, [FLAT, FLAT, 0]);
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
