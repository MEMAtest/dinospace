import { CanvasTexture, SRGBColorSpace } from 'three';
import { COLOURS } from './facesPlan.js';

// Face paint, drawn flat on the map of a face (faceMap.js): x -8.4..8.4, y -10..9, in its own centimetres.
export const PAPER = Object.freeze({ left: -8.4, bottom: -10, wide: 16.8, high: 19 });
const SIZE = 640;

const both = (draw) => [-1, 1].forEach(draw);
// A soft spot: strong in the middle, gone at the edge.
function mist(c, colour, x, y, rx, ry, strong = 1, core = 0.45) {
  c.save();
  c.translate(x, y);
  c.scale(rx, ry);
  const fade = c.createRadialGradient(0, 0, 0, 0, 0, 1),
    rgb = [1, 3, 5].map((i) => parseInt(colour.slice(i, i + 2), 16)).join();
  fade.addColorStop(0, `rgba(${rgb},${strong})`);
  fade.addColorStop(core, `rgba(${rgb},${strong})`);
  fade.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = fade;
  c.fillRect(-1, -1, 2, 2);
  c.restore();
}
const dot = (c, colour, x, y, r) => {
  c.fillStyle = colour;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
};
// A brush stroke that is thin at both ends.
function stroke(c, colour, [ax, ay], [mx, my], [bx, by], thick) {
  const dx = bx - ax,
    dy = by - ay,
    long = Math.hypot(dx, dy) || 1,
    nx = (-dy / long) * thick,
    ny = (dx / long) * thick;
  c.fillStyle = colour;
  c.beginPath();
  c.moveTo(ax, ay);
  c.quadraticCurveTo(mx + nx, my + ny, bx, by);
  c.quadraticCurveTo(mx - nx, my - ny, ax, ay);
  c.fill();
}
// The whole face in one colour, softer towards the edge, where the skin shows again.
const base = (c, colour, strong = 0.72) => mist(c, colour, 0, -0.4, 8.6, 10.4, strong, 0.66);
const muzzle = (c, colour, strong = 0.92) => {
  both((s) => mist(c, colour, s * 1.9, -3.1, 3.2, 2.6, strong, 0.55));
  mist(c, colour, 0, -6.6, 3.4, 2.6, strong, 0.5);
};
const lids = (c, colour, strong = 0.9, r = 1) => both((s) => mist(c, colour, s * 3.2, 3.5, 2.5 * r, 2.2 * r, strong, 0.5));
const cheeks = (c, colour = '#ff7fa3', strong = 0.55) => both((s) => mist(c, colour, s * 5, -1.4, 1.9, 1.7, strong, 0.2));
const freckles = (c, colour) =>
  both((s) =>
    [
      [1.5, -2.5],
      [2.4, -2.9],
      [1.8, -3.4],
    ].forEach(([x, y]) => dot(c, colour, s * x, y, 0.17)),
  );

export const PAINTS = Object.freeze({
  lion(c, [main, light, dark]) {
    base(c, main);
    lids(c, light);
    muzzle(c, light);
    cheeks(c, dark, 0.22);
    both((s) => stroke(c, dark, [s * 0.9, 5], [s * 1.5, 7], [s * 1.2, 8], 0.35));
    stroke(c, dark, [0, 4.4], [0, 6.4], [0, 8.1], 0.4);
    freckles(c, dark);
  },
  tiger(c, [main, light, dark]) {
    base(c, main, 0.82);
    lids(c, light);
    muzzle(c, light, 1);
    both((s) => {
      for (const [a, m, b, t] of [
        [[7.6, 3.4], [5.8, 2.5], [5.4, 0.9], 0.62],
        [[7.6, 1.1], [6, 0.5], [4.7, -0.7], 0.62],
        [[7.2, -1.4], [5.8, -1.6], [4.3, -2.4], 0.62],
        [[6.6, -4], [5.4, -3.9], [4.2, -4.5], 0.55],
        [[5.4, -6.6], [4.4, -6.2], [3.4, -6.4], 0.5],
        [[1, 5.2], [2.2, 6.1], [3.9, 6.3], 0.5],
        [[0.8, 6.8], [1.9, 7.6], [3.3, 7.6], 0.45],
      ])
        stroke(c, dark, [s * a[0], a[1]], [s * m[0], m[1]], [s * b[0], b[1]], t);
    });
    stroke(c, dark, [0, 3.9], [0, 6], [0, 8], 0.5);
    freckles(c, dark);
  },
  bunny(c, [main, light, dark]) {
    base(c, main, 0.62);
    muzzle(c, '#ffffff');
    cheeks(c, light, 0.95);
    lids(c, light, 0.5);
    freckles(c, dark);
  },
  panda(c, [main, light, dark]) {
    base(c, main, 0.8);
    both((s) => {
      c.save();
      c.translate(s * 3.55, 2.3);
      c.rotate(s * 0.45);
      mist(c, dark, 0, 0, 2.7, 3.3, 0.94, 0.72);
      c.restore();
    });
    cheeks(c, light, 0.7);
  },
  fox(c, [main, light, dark]) {
    base(c, main, 0.82);
    both((s) => mist(c, light, s * 4.6, -3.4, 3.8, 4.2, 1, 0.6));
    mist(c, light, 0, -6.5, 4, 3.4, 1, 0.6);
    both((s) => mist(c, light, s * 3.3, 4.9, 2, 1, 0.95, 0.4));
    both((s) => stroke(c, dark, [s * 4.6, 2.9], [s * 5.6, 3.3], [s * 6.9, 4.6], 0.5));
  },
  dog(c, [main, light, dark]) {
    base(c, light, 0.7);
    mist(c, main, 3.5, 2.6, 3.3, 3.7, 0.9, 0.66);
    mist(c, main, -5.8, 6, 3, 3, 0.7, 0.4);
    muzzle(c, '#ffffff');
    freckles(c, dark);
    cheeks(c);
  },
  elephant(c, [main, light, dark]) {
    base(c, main, 0.78);
    cheeks(c, light, 0.9);
    lids(c, dark, 0.35);
    for (const y of [5.8, 6.7, 7.5]) stroke(c, dark, [-2.6, y - 0.3], [0, y + 0.3], [2.6, y - 0.3], 0.2);
  },
  owl(c, [main, light, dark]) {
    base(c, main, 0.8);
    both((s) => {
      mist(c, light, s * 3.5, 2.5, 3.9, 4.1, 1, 0.78);
      for (let i = 0; i < 12; i += 1) {
        const a = (i / 12) * Math.PI * 2;
        stroke(
          c,
          dark,
          [s * 3.5 + Math.cos(a) * 2.6, 2.5 + Math.sin(a) * 2.7],
          [s * 3.5 + Math.cos(a) * 3, 2.5 + Math.sin(a) * 3.1],
          [s * 3.5 + Math.cos(a) * 3.6, 2.5 + Math.sin(a) * 3.7],
          0.18,
        );
      }
    });
    for (let row = 0; row < 3; row += 1)
      for (let i = -3 + row; i <= 3 - row; i += 1) mist(c, light, i * 1.4, -5.6 - row * 1.3, 0.7, 0.75, 0.9, 0.5);
  },
  frog(c, [main, light, dark]) {
    base(c, main, 0.84);
    mist(c, light, 0, -6.2, 5, 3.6, 0.95, 0.5);
    cheeks(c, '#ff8f8f', 0.7);
    for (const [x, y, r] of [
      [-4.6, 6, 0.7],
      [-2.6, 7.1, 0.5],
      [4.2, 6.4, 0.8],
      [6, 4.2, 0.5],
      [-6.3, 3.9, 0.45],
      [2, 7.4, 0.4],
    ])
      dot(c, dark, x, y, r);
  },
  dino(c, [main, light, dark]) {
    base(c, main, 0.84);
    mist(c, light, 0, -6.6, 4.4, 3.4, 0.95, 0.5);
    lids(c, light, 0.8);
    both((s) => {
      for (const [x, y, r] of [
        [6.4, 2.2, 0.65],
        [5.4, 0.7, 0.5],
        [6.6, 0, 0.4],
        [5.7, -2.6, 0.6],
        [6.2, -4.4, 0.4],
      ])
        dot(c, dark, s * x, y, r);
      stroke(c, dark, [s * 1.2, 5.6], [s * 2.4, 6.6], [s * 4.2, 6.8], 0.3);
      stroke(c, dark, [s * 0.8, 7], [s * 1.7, 7.8], [s * 3, 8], 0.25);
    });
  },
  unicorn(c, [main, light, dark]) {
    base(c, light, 0.6);
    both((s) => {
      mist(c, main, s * 3.4, 3.8, 2.9, 2.3, 0.95, 0.35);
      mist(c, '#7fd8ff', s * 5.4, 2.4, 1.8, 2.4, 0.75, 0.2);
      mist(c, dark, s * 5, 5.2, 1.9, 1.4, 0.6, 0.2);
      mist(c, main, s * 5, -1.6, 2, 1.8, 0.9, 0.25);
      for (const [x, y, r] of [
        [5.6, 0.7, 0.55],
        [6.5, -0.6, 0.4],
        [4.8, -3.6, 0.42],
      ])
        star(c, '#ffffff', s * x, y, r);
    });
    star(c, '#ffd84a', 0, 4.8, 0.7);
  },
  shark(c, [main, light, dark]) {
    base(c, main, 0.84);
    mist(c, light, 0, -6, 6, 4.6, 1, 0.62);
    both((s) => {
      for (const y of [1.2, -0.2, -1.6]) stroke(c, dark, [s * 7.2, y + 0.9], [s * 6, y], [s * 6.5, y - 1], 0.3);
    });
    lids(c, light, 0.55);
  },
});
function star(c, colour, x, y, r) {
  c.fillStyle = colour;
  c.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2,
      far = i % 2 ? r * 0.45 : r;
    c.lineTo(x + Math.cos(a) * far, y + Math.sin(a) * far);
  }
  c.fill();
}
// Eyes and lips stay his own.
function clear(c) {
  c.globalCompositeOperation = 'destination-out';
  both((s) => mist(c, '#000000', s * 3.15, 2.55, 1.62, 0.78, 1, 0.72));
  mist(c, '#000000', 0, -4.35, 2.75, 0.95, 1, 0.66);
  c.globalCompositeOperation = 'source-over';
}
export function paintOf(paint, colour) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const c = canvas.getContext('2d');
  c.scale(SIZE / PAPER.wide, -SIZE / PAPER.high);
  c.translate(-PAPER.left, -(PAPER.bottom + PAPER.high));
  PAINTS[paint](c, COLOURS[colour]);
  clear(c);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
