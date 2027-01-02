import { Group, LatheGeometry, SphereGeometry, SplineCurve, Vector2 } from 'three';
import { shelf } from '../../../shared/sculpted.js';
import { SHAPES } from '../rescue/streetShapes.data.js';

// What lies behind the marble wall in each place, and the picture on the wall itself. The land is made once, baked into
// one shape and never moves. y = 0 is the ground; the wall stands at z = 0 and everything here is behind it.
const seeded = (n) => {
  const x = Math.sin(n * 91.7 + 4.3) * 43758.5453;
  return x - Math.floor(x);
};
const TAU = Math.PI * 2;

// A smooth hill, a cloud: balls pulled out of shape.
const egg = (k, g, colour, [x, y, z], [w, h, d]) => {
  const one = k.put(
    g,
    k.shape('land-egg', () => new SphereGeometry(0.5, 30, 20)),
    colour,
    x,
    y,
    z,
  );
  one.scale.set(w, h, d);
  return one;
};
const cloud = (k, g, x, y, z, size, colour = '#ffffff') => {
  for (const [dx, dy, r] of [[-1, 0, 0.9], [0, 0.3, 1.3], [1.1, 0.05, 1], [0.1, -0.25, 1.1]]) egg(k, g, colour, [x + dx * size, y + dy * size, z], [r * 1.7 * size, r * 1.25 * size, r * size]); // prettier-ignore
};
const hills = (k, g, colours, z, tall) => {
  for (let i = 0; i < 9; i += 1) egg(k, g, colours[i % colours.length], [(i - 4) * 7 + seeded(i + z) * 3, 0, z - seeded(i) * 4], [13 + seeded(i + 2) * 5, tall * (0.7 + seeded(i + 5) * 0.7), 9]); // prettier-ignore
};
// The sculpted trees and bushes of Rescue Street (scripts/street) grow here too.
const wood = shelf(SHAPES);
const grow = (k, g, name, x, z, s, { flower = null, snow = false } = {}) => {
  const one = k.put(g, wood(name, { flower }, snow), '#ffffff', x, 0, z);
  one.scale.setScalar(s);
  one.rotation.y = seeded(x + z) * TAU;
};
// A mountain with a round top; its cap is the same line, a little wider.
const mountain = (k, g, x, z, wide, high, colour) => {
  const line = [
    [1, 0],
    [0.72, 0.3],
    [0.4, 0.66],
    [0.16, 0.93],
    [0, 1],
  ];
  const turned = (id, points) =>
    k.shape(id, () => new LatheGeometry(new SplineCurve(points.map(([r, y]) => new Vector2(r, y))).getPoints(18), 30));
  k.put(g, turned('peak', line), colour, x, -1, z).scale.set(wide, high, wide);
  const cap = [[0.37, 0.72], [0.42, 0.66], [0.3, 0.8], [0.17, 0.95], [0, 1.03]]; // prettier-ignore
  k.put(g, turned('cap', cap), '#ffffff', x, -1, z + 0.1).scale.set(wide, high, wide);
};

const LANDS = {
  playroom(k, g) {
    // The far wall of the room, with a window, a shelf and little flags.
    k.pane(g, 60, 26, 0.3, '#ffe7ba', 0, 13, -9.2);
    for (let i = 0; i < 21; i += 1) k.pane(g, 1.1, 26, 0.02, '#ffdfa6', (i - 10) * 2.4, 13, -9);
    k.pane(g, 60, 1.1, 0.4, '#ffffff', 0, 0.55, -8.9);
    k.drum(g, 7.6, 7.6, 0.06, '#5cc5d8', 0, 0.03, 0.4, 48);
    k.drum(g, 6.7, 6.7, 0.07, '#fff3d6', 0, 0.04, 0.4, 48);
    k.drum(g, 5.9, 5.9, 0.08, '#ff8f7d', 0, 0.05, 0.4, 48);
    for (const x of [-7.6, 7.6]) {
      k.box(g, 5.2, 5, 0.3, '#ffffff', x, 7, -8.8, 0.12);
      k.pane(g, 4.5, 4.3, 0.1, '#8fd8ff', x, 7, -8.6);
      cloud(k, g, x + 0.6, 7.6, -8.5, 0.55);
      egg(k, g, '#74cc66', [x, 4.95, -8.5], [4.4, 1.5, 0.1]);
      k.box(g, 0.16, 4.4, 0.2, '#ffffff', x, 7, -8.45);
      k.box(g, 4.6, 0.16, 0.2, '#ffffff', x, 7, -8.45);
      k.box(g, 5.6, 0.26, 0.7, '#ffffff', x, 4.4, -8.5, 0.1);
      // Books and toys on a low shelf.
      k.box(g, 5.4, 2.5, 1.2, '#c98a4b', x, 1.3, -7.9, 0.12);
      k.pane(g, 4.9, 1, 0.2, '#8d5a2b', x, 1.85, -7.32);
      k.pane(g, 4.9, 0.8, 0.2, '#8d5a2b', x, 0.7, -7.32);
      for (let i = 0; i < 14; i += 1) k.box(g, 0.24, 0.6 + seeded(i + x) * 0.3, 0.5, ['#ff5b6e', '#4fb4ff', '#ffd23c', '#8b5cf6', '#3ccf6e'][i % 5], x - 2.2 + i * 0.32, 1.72, -7.2, 0.04); // prettier-ignore
      for (let i = 0; i < 4; i += 1)
        k.ball(g, 0.3, ['#ff8f3c', '#3ccf6e', '#ff5fa8', '#4fb4ff'][i], x - 1.6 + i * 1.05, 0.62, -7.1);
    }
    for (let i = 0; i < 15; i += 1) {
      const x = (i - 7) * 1.5,
        flag = k.cone(g, 0.5, 0.95, ['#ff5b6e', '#ffd23c', '#4fb4ff', '#3ccf6e'][i % 4], x, 9.6 + (x / 11) ** 2 * 1.3, -8.4, 3);
      flag.rotation.z = Math.PI;
      flag.scale.z = 0.1;
    }
  },
  garden(k, g) {
    hills(k, g, ['#8ed77a', '#79cb68', '#a0e08a'], -24, 9);
    hills(k, g, ['#66bf55', '#74ca61'], -15, 4.6);
    for (let i = 0; i < 9; i += 1)
      grow(k, g, i % 2 ? 'tree' : 'tree2', (i - 4) * 3.9 + seeded(i) * 1.6, -11.5 - seeded(i + 3) * 3, 1.15 + seeded(i + 6) * 0.45);
    for (let i = 0; i < 8; i += 1)
      grow(k, g, 'bush', (i - 3.5) * 3.3, -8.4, 0.95 + seeded(i) * 0.3, { flower: ['#ff6fa3', '#ffd23c', '#ffffff'][i % 3] });
    for (let i = 0; i < 25; i += 1) {
      const x = (i - 12) * 0.95;
      k.box(g, 0.5, 1.6, 0.16, '#ffffff', x, 0.8, -7.2, 0.07);
      k.cone(g, 0.33, 0.4, '#ffffff', x, 1.75, -7.2, 4).scale.z = 0.35;
    }
    for (const y of [0.6, 1.2]) k.box(g, 24, 0.18, 0.12, '#f1ece2', 0, y, -7.32);
    for (let i = 0; i < 16; i += 1) {
      const x = (i - 7.5) * 1.4,
        z = -6.4 + seeded(i) * 0.5;
      k.ball(g, 0.42, '#48a94e', x, 0.2, z);
      k.ball(g, 0.2, ['#ff5fa8', '#ffd23c', '#ff7a4f', '#b07bff'][i % 4], x + 0.1, 0.62, z + 0.22);
      k.ball(g, 0.08, '#fff6c8', x + 0.1, 0.66, z + 0.4);
    }
    for (const [x, y, s] of [[-9, 11, 1.3], [8, 12.4, 1.6], [0, 14.5, 1.1]]) cloud(k, g, x, y, -26, s); // prettier-ignore
  },
  ocean(k, g) {
    hills(k, g, ['#2f9fc0', '#2a8fb5'], -24, 10);
    hills(k, g, ['#f0d49a', '#e8c884'], -10, 2.2);
    // Two rocks to swim through, with coral on them.
    for (const s of [-1, 1]) {
      for (const [x, y, z, r, c] of [[7.4, 1.2, -9, 2.4, '#6f7fb8'], [9, 3.4, -10, 2.2, '#7c8cc4'], [7, 5.6, -10, 1.7, '#6f7fb8'], [5, 0.7, -8, 1.3, '#8796cc']]) egg(k, g, c, [s * x, y, z], [r * 2.1, r * 1.8, r * 1.9]); // prettier-ignore
      for (let i = 0; i < 7; i += 1) {
        const arm = k.pill(
          g,
          0.18,
          1.1 + seeded(i) * 0.7,
          ['#ff6f91', '#ffb03c', '#b07bff'][i % 3],
          s * (4.2 + i * 0.42),
          0.9,
          -6.6 - (i % 2) * 0.5,
        );
        arm.rotation.z = (seeded(i + 4) - 0.5) * 0.9;
      }
      for (let j = 0; j < 3; j += 1) for (let y = 0; y < 10; y += 1) egg(k, g, y % 2 ? '#1f9a68' : '#37bd80', [s * (10.4 + j * 0.9) + Math.sin(y * 0.8 + j) * 0.3, 0.4 + y * 0.72, -8.5], [0.75, 1, 0.3]); // prettier-ignore
    }
    // A little school of fish, far away.
    for (let i = 0; i < 9; i += 1) {
      const x = -7 + (i % 5) * 1.5 + (i > 4 ? 7.5 : 0),
        y = 7.4 + seeded(i) * 2.6;
      egg(k, g, i % 2 ? '#ffd23c' : '#ff8f5c', [x, y, -13], [1, 0.62, 0.4]);
      k.cone(g, 0.3, 0.42, i % 2 ? '#ffb02e' : '#ff7043', x - 0.62, y, -13, 4).rotation.z = -Math.PI / 2;
      k.ball(g, 0.07, '#24305c', x + 0.28, y + 0.08, -12.8);
    }
    k.box(g, 2, 1, 1.2, '#a5673a', -6.2, 0.5, -5.6, 0.2);
    k.box(g, 2.1, 0.3, 1.3, '#ffcf2e', -6.2, 1.05, -5.6, 0.1);
  },
  space(k, g) {
    hills(k, g, ['#7a78a8', '#6d6b9c'], -22, 6);
    for (let i = 0; i < 12; i += 1) {
      const r = 0.6 + seeded(i) * 0.9,
        x = (i - 5.5) * 2.1,
        z = -5.5 - seeded(i + 3) * 6;
      const rim = k.hoop(g, r, r * 0.22, '#a5a3cb', x, 0.02, z);
      rim.rotation.x = Math.PI / 2;
      k.drum(g, r, r, 0.03, '#77759f', x, 0.03, z, 24);
    }
    // Home, and a moon base with lights on.
    egg(k, g, '#3f9bff', [-10.5, 11.5, -26], [7.4, 7.4, 7.4]);
    for (const [x, y, w, h] of [[-11.6, 12.6, 3, 2.4], [-9, 11, 2.4, 3], [-10.8, 9.4, 2.8, 1.4]]) egg(k, g, '#58cf7c', [x, y, -23.2], [w, h, 1.6]); // prettier-ignore
    egg(k, g, '#ffb870', [11.5, 13, -28], [5, 5, 5]);
    k.hoop(g, 4, 0.22, '#ffe6b8', 11.5, 13, -28).rotation.set(1.25, 0.25, 0);
    for (const s of [-1, 1]) {
      egg(k, g, '#e8ecff', [s * 7.6, 0, -9.5], [5.4, 5.6, 5.4]);
      k.hoop(g, 2.62, 0.16, '#ff7a4f', s * 7.6, 0.5, -9.5).rotation.x = Math.PI / 2;
      for (const dx of [-1.1, 0, 1.1]) k.ball(g, 0.42, '#ffe27a', s * 7.6 + dx, 1.45, -7.35 + Math.abs(dx) * 0.28);
      k.drum(g, 0.08, 0.08, 2.4, '#ffffff', s * 7.6, 3.6, -9.5, 8);
      k.ball(g, 0.24, '#ff4f6d', s * 7.6, 4.8, -9.5);
    }
  },
  snow(k, g) {
    for (let i = 0; i < 7; i += 1) {
      const x = (i - 3) * 8 + seeded(i) * 3,
        h = 11 + seeded(i + 2) * 6;
      mountain(k, g, x, -30 - seeded(i + 4) * 4, 7.6, h, i % 2 ? '#8fb0d8' : '#9dbbe0');
    }
    hills(k, g, ['#e6f1fc', '#f6fbff', '#d7e8f8'], -16, 4.4);
    for (let i = 0; i < 10; i += 1) {
      const x = (i - 4.5) * 3.2 + seeded(i + 8) * 1.2,
        z = -9.5 - seeded(i) * 4,
        s = 1.15 + seeded(i + 5) * 0.5;
      grow(k, g, i % 4 === 3 ? 'tree' : 'pine', x, z, s, { snow: true });
    }
    for (const s of [-1, 1]) {
      // A warm cabin on either side.
      k.box(g, 3.4, 2.1, 2.4, '#b0713f', s * 7.6, 1.05, -7.4, 0.12);
      const roof = k.box(g, 2.5, 2.5, 2.9, '#ffffff', s * 7.6, 2.2, -7.4, 0.2);
      roof.rotation.z = Math.PI / 4;
      roof.scale.y = 1;
      for (const dx of [-0.9, 0.9]) k.box(g, 0.75, 0.8, 0.1, '#ffdf7a', s * 7.6 + dx, 1.25, -6.15, 0.05);
      k.box(g, 0.7, 1.2, 0.1, '#e5414d', s * 7.6, 0.62, -6.15, 0.05);
    }
  },
  sweets(k, g) {
    hills(k, g, ['#ffb3d6', '#ffc7e2', '#ffa3cc'], -24, 9);
    hills(k, g, ['#fff0f6', '#ffd9ea'], -14, 3.6);
    for (let i = 0; i < 8; i += 1) {
      // Lollipops as big as trees.
      const x = (i - 3.5) * 3.9 + seeded(i) * 1.2,
        z = -9.6 - seeded(i + 4) * 3,
        h = 3 + seeded(i + 1) * 1.8,
        [a, b] = [['#ff5d8f', '#ffffff'], ['#4fc3ff', '#ffffff'], ['#ffb02e', '#fff3c4'], ['#8b5cf6', '#e9dcff']][i % 4]; // prettier-ignore
      k.drum(g, 0.11, 0.11, h, '#ffffff', x, h / 2, z, 10);
      for (const [r, c, d] of [[1.15, a, 0], [0.86, b, 0.07], [0.58, a, 0.14], [0.3, b, 0.21]]) k.drum(g, r, r, 0.34, c, x, h + 0.8, z + d, 32).rotation.x = Math.PI / 2; // prettier-ignore
    }
    for (const s of [-1, 1]) {
      // A gingerbread house with icing on the roof, and a striped cane beside it.
      k.box(g, 3.2, 2.3, 2.2, '#c98246', s * 7.4, 1.15, -7, 0.14);
      const roof = k.box(g, 2.45, 2.45, 2.7, '#fff6fb', s * 7.4, 2.35, -7, 0.22);
      roof.rotation.z = Math.PI / 4;
      for (let i = 0; i < 5; i += 1) k.ball(g, 0.2, ['#ff5d8f', '#4fc3ff', '#ffd23c', '#5fd08a', '#a066ff'][i], s * 7.4 + (i - 2) * 0.66, 3.75 - Math.abs(i - 2) * 0.66, -5.6); // prettier-ignore
      k.box(g, 0.75, 1.3, 0.1, '#8a5136', s * 7.4, 0.66, -5.85, 0.05);
      for (const dx of [-1, 1]) k.box(g, 0.6, 0.6, 0.1, '#ffffff', s * 7.4 + dx, 1.4, -5.85, 0.08);
      for (let i = 0; i < 9; i += 1) k.drum(g, 0.2, 0.2, 0.34, i % 2 ? '#ffffff' : '#f0414f', s * 5, 0.17 + i * 0.33, -6, 14);
      for (let i = 0; i < 7; i += 1) k.ball(g, 0.2, i % 2 ? '#f0414f' : '#ffffff', s * 5 + s * (0.45 - Math.cos((i / 6) * Math.PI) * 0.45), 3.1 + Math.sin((i / 6) * Math.PI) * 0.45, -6); // prettier-ignore
    }
    for (const [x, y, s] of [[-8, 11.5, 1.4], [7, 13, 1.7]]) cloud(k, g, x, y, -26, s, '#fff6fb'); // prettier-ignore
  },
};

export function buildLand(kit, name) {
  const g = new Group();
  LANDS[name](kit, g);
  return g;
}

// The wall: soft tiles pressed out of one board, with a hole for a peg at every corner. Two pictures: its colours, and
// how high it is (white is high), so that the light runs along the edges.
export function boardFace(cols, rows, at) {
  const S = 128,
    [colour, height] = [0, 1].map(() => Object.assign(document.createElement('canvas'), { width: cols * S, height: rows * S })),
    g = colour.getContext('2d'),
    h = height.getContext('2d');
  g.fillStyle = at.peg;
  g.fillRect(0, 0, cols * S, rows * S);
  h.fillStyle = '#555';
  h.fillRect(0, 0, cols * S, rows * S);
  for (let r = 0; r < rows; r += 1)
    for (let c = 0; c < cols; c += 1) {
      const x = c * S + 4,
        y = r * S + 4,
        w = S - 8,
        shine = g.createLinearGradient(x, y, x, y + w);
      g.fillStyle = (r + c) % 2 ? at.light : at.dark;
      g.beginPath();
      g.roundRect(x, y, w, w, 20);
      g.fill();
      shine.addColorStop(0, 'rgba(255,255,255,.28)');
      shine.addColorStop(0.3, 'rgba(255,255,255,0)');
      shine.addColorStop(1, 'rgba(30,20,60,.07)');
      g.fillStyle = shine;
      g.fill();
      for (const [inset, tone] of [
        [0, '#888'],
        [2, '#aaa'],
        [4, '#ccc'],
        [6, '#e8e8e8'],
        [9, '#fff'],
      ]) {
        // prettier-ignore
        h.fillStyle = tone;
        h.beginPath();
        h.roundRect(x + inset, y + inset, w - inset * 2, w - inset * 2, 20 - inset);
        h.fill();
      }
    }
  for (let r = 0; r <= rows; r += 1)
    for (let c = 0; c <= cols; c += 1) {
      for (const [size, tone, up] of [
        [15, at.peg, '#fff'],
        [9, 'rgba(30,20,60,.35)', '#000'],
      ]) {
        // prettier-ignore
        g.fillStyle = tone;
        h.fillStyle = up;
        for (const pen of [g, h]) {
          pen.beginPath();
          pen.arc(c * S, r * S, size, 0, TAU);
          pen.fill();
        }
      }
    }
  return [colour, height];
}
