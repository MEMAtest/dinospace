import { INK } from '../../worldquest/questKit.js';

export const SKIN = Object.freeze({
  green: '#4fcf5f',
  blue: '#3f9df5',
  purple: '#a06bf0',
  orange: '#ff9233',
  pink: '#ff78b4',
  yellow: '#ffd02e',
});
// His body is an egg: its middle, and how far it goes out on each side.
const MID = 1.45,
  [OUT, TALL, DEEP] = [0.86, 0.95, 0.72];
const front = (x, y) => DEEP * Math.sqrt(Math.max(0.05, 1 - (x / OUT) ** 2 - ((y - MID) / TALL) ** 2));
const spread = (n, gap) => Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * gap);

// Where each of his eyes, legs and horns is, and how big.
export const PLACE = Object.freeze({
  eyes(n) {
    const top = n > 5 ? Math.ceil(n / 2) : n,
      size = n > 5 ? 0.17 : n > 3 ? 0.19 : 0.25,
      line = (many, y) => spread(many, Math.min(size * 2.1, 1.35 / many)).map((x) => [x, y, front(x, y), size]);
    return n > 5 ? [...line(top, MID + 0.42), ...line(n - top, MID + 0.06)] : line(n, MID + 0.3);
  },
  legs(n) {
    const gap = Math.min(0.5, 1.75 / n);
    return spread(n, gap).map((x) => [x, 0, 0.05, Math.min(0.24, gap * 0.52)]);
  },
  horns(n) {
    return spread(n, Math.min(0.42, 2.1 / n)).map((a) => [Math.sin(a) * OUT * 0.97, MID + Math.cos(a) * TALL * 0.97, 0, a]);
  },
});
export const eye = (k, g, x, y, z, r) => {
  k.ball(g, r, '#ffffff', x, y, z);
  const pupil = k.ball(g, r * 0.58, INK, x, y, z + r * 0.55);
  pupil.scale.z = 0.8;
  k.ball(g, r * 0.2, k.paint('#ffffff', true), x + r * 0.2, y + r * 0.24, z + r * 0.98);
};
export const boot = (k, g, x, y, z, r, colour = '#ef4d4d') => {
  k.egg(g, colour, [x, y + r * 0.75, z + r * 0.5], [r * 1.7, r * 1.5, r * 2.9]);
  k.drum(g, r * 0.62, r * 0.72, r * 1.6, colour, x, y + r * 1.5, z, 14);
};
export const horn = (k, g, x, y, z, turn, long = 0.42) => {
  const [a, b] = [Math.sin(turn) * long, Math.cos(turn) * long];
  k.limb(g, '#5a4fb8', [x, y, z], [x + a, y + b, z], 0.05);
  k.ball(g, 0.13, '#ffcf2e', x + a * 1.15, y + b * 1.15, z);
};

// An alien who looks at the child. `bare`: what is still missing is not there at all.
export function buildAlien(k, g, { colour, eyes = 2, legs = 2, horns = 0 }) {
  const skin = SKIN[colour];
  k.egg(g, skin, [0, MID, 0], [OUT * 2, TALL * 2, DEEP * 2]);
  k.egg(g, '#fff6d8', [0, MID - 0.38, DEEP * 0.42], [0.95, 0.85, 0.86]);
  for (const s of [-1, 1]) {
    k.limb(g, skin, [s * 0.74, MID - 0.1, 0.1], [s * 1.16, MID + 0.22, 0.3], 0.11);
    k.ball(g, 0.17, skin, s * 1.2, MID + 0.27, 0.32);
  }
  // A smile.
  const y = MID - 0.24;
  k.egg(g, INK, [0, y, front(0, y) + 0.1], [0.42, 0.2, 0.16]);
  k.egg(g, '#ff7a8a', [0, y - 0.045, front(0, y) + 0.15], [0.24, 0.09, 0.1]);
  PLACE.eyes(eyes).forEach(([x, up, z, r]) => eye(k, g, x, up, z, r));
  PLACE.legs(legs).forEach(([x, , z, r]) => {
    k.limb(g, skin, [x, 0.85, 0], [x, 0.25, z], Math.min(0.11, r * 0.5));
    boot(k, g, x, 0, z, r);
  });
  PLACE.horns(horns).forEach(([x, up, z, turn]) => horn(k, g, x, up, z, turn));
}
// Their space ship.
export function buildSaucer(k, g) {
  k.drum(g, 1.2, 2.5, 0.5, '#c9d3ea', 0, 1.35, 0, 34);
  k.drum(g, 2.5, 1.3, 0.45, '#8f9cc4', 0, 0.88, 0, 34);
  k.egg(g, '#8fe6ff', [0, 1.75, 0], [2, 1.7, 2]);
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * Math.PI * 2;
    k.ball(g, 0.17, k.paint(['#ffcf2e', '#ff7ab0', '#6dffa0'][i % 3], true), Math.cos(a) * 2.32, 1.14, Math.sin(a) * 2.32);
  }
  for (const [x, z] of [
    [-1.2, 0.9],
    [1.2, 0.9],
    [0, -1.4],
  ])
    k.limb(g, '#5d6a92', [x * 0.7, 0.8, z * 0.7], [x, 0.05, z], 0.1);
}
