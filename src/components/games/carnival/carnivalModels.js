import { CanvasTexture, SRGBColorSpace } from 'three';
import { TAU } from '../worldquest/questKit.js';

// Everything that is built once: wagons, drums, tents, lamps, blocks and signs.
export const COLOUR = Object.freeze({ red: '#ff4b5c', blue: '#2f8cff', yellow: '#ffc91f', green: '#46c04d', purple: '#8d5cf6' });
export const MOVE_COLOUR = Object.freeze({ jump: '#ff8a2a', spin: '#2f8cff', wave: '#ff5fae' });
export const SHAPE_COLOUR = Object.freeze({ star: '#ffc91f', circle: '#ff4b5c', square: '#2f8cff', heart: '#ff5fae' });
export const DRUMS = Object.freeze([
  { colour: '#ff4b5c', r: 1.05, h: 1.25, x: -2.7, sound: 'kick', note: 0 },
  { colour: '#2f8cff', r: 0.88, h: 1.05, x: 0, sound: 'high', note: 5 },
  { colour: '#ffc91f', r: 0.74, h: 0.9, x: 2.5, sound: 'bell', note: 7 },
]);

// A long flat cart, for something wide.
export const longCart = (wide, colour) => (k, g) => {
  k.box(g, wide, 0.45, 1.4, colour, 0, 0.72, 0, 0.1);
  k.box(g, wide + 0.2, 0.12, 1.6, '#fff3d9', 0, 0.98, 0, 0.05);
  const n = Math.max(2, Math.round(wide / 2.6));
  for (let i = 0; i < n; i += 1) {
    const x = -wide / 2 + 0.8 + (i * (wide - 1.6)) / (n - 1);
    for (const z of [-0.72, 0.72]) {
      k.drum(g, 0.44, 0.44, 0.18, '#37405c', x, 0.44, z).rotation.x = Math.PI / 2;
      k.drum(g, 0.22, 0.22, 0.24, '#ffd23c', x, 0.44, z).rotation.x = Math.PI / 2;
    }
  }
};
export const wagon =
  (colour, trim = '#fff3d9') =>
  (k, g) => {
    k.box(g, 4.4, 0.5, 1.9, colour, 0, 0.75, 0, 0.12);
    k.box(g, 4.6, 0.14, 2.1, trim, 0, 1.03, 0, 0.05);
    for (let i = 0; i < 9; i += 1) k.ball(g, 0.15, i % 2 ? '#ffffff' : trim, -2 + i * 0.5, 0.52, 0.98);
    for (const x of [-1.5, 1.5])
      for (const z of [-0.95, 0.95]) {
        const wheel = k.drum(g, 0.42, 0.42, 0.18, '#37405c', x, 0.42, z);
        wheel.rotation.x = Math.PI / 2;
        k.drum(g, 0.22, 0.22, 0.24, '#ffd23c', x, 0.42, z).rotation.x = Math.PI / 2;
      }
  };
export const stageBox =
  (colour, wide = 11) =>
  (k, g) => {
    k.box(g, wide, 0.36, 2.5, colour, 0, 0.18, 0, 0.08);
    k.box(g, wide + 0.2, 0.1, 2.7, '#fff3d9', 0, 0.38, 0, 0.04);
    for (let i = 0; i < wide * 2; i += 1) k.ball(g, 0.1, i % 2 ? '#ffd23c' : '#ffffff', -wide / 2 + 0.25 + i * 0.5, 0.2, 1.28);
  };
// Stripes behind the stage, so that whoever stands there is easy to see.
export const curtain =
  (a, b, wide = 11.4, high = 4.4) =>
  (k, g) => {
    const n = 12,
      w = wide / n;
    for (let i = 0; i < n; i += 1) k.box(g, w + 0.02, high, 0.16, i % 2 ? a : b, -wide / 2 + (i + 0.5) * w, high / 2, 0, 0.05);
    for (let i = 0; i < n; i += 1) k.ball(g, w * 0.5, i % 2 ? b : a, -wide / 2 + (i + 0.5) * w, high, 0.02).scale.z = 0.4;
    for (const s of [-1, 1]) {
      k.drum(g, 0.14, 0.18, high + 0.9, '#ffd23c', s * (wide / 2 + 0.1), (high + 0.9) / 2, 0.1);
      k.ball(g, 0.26, '#ff5fae', s * (wide / 2 + 0.1), high + 1, 0.1);
    }
  };
export const drum = (colour, r, h) => (k, g) => {
  k.drum(g, r, r * 0.94, h, colour, 0, h / 2, 0, 30);
  k.drum(g, r * 1.05, r * 1.05, 0.12, '#fff3d9', 0, h, 0, 30);
  k.drum(g, r * 1.02, r * 1.02, 0.12, '#fff3d9', 0, 0.08, 0, 30);
  k.drum(g, r * 0.93, r * 0.93, 0.14, '#fffaf0', 0, h + 0.03, 0, 30);
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * TAU,
      b = ((i + 0.5) / 10) * TAU;
    k.limb(g, '#ffffff', [Math.cos(a) * r, h - 0.1, Math.sin(a) * r], [Math.cos(b) * r, 0.16, Math.sin(b) * r], 0.03);
  }
};
export const bell = (k, g) => {
  for (const s of [-1, 1]) k.drum(g, 0.09, 0.12, 2.3, '#8d5cf6', s * 0.75, 1.15, 0);
  k.box(g, 1.8, 0.16, 0.2, '#8d5cf6', 0, 2.32, 0);
};
export const bellCup = (k, g) => {
  k.turned(g, 'bell', '#ffc91f', [
    [0.12, 0],
    [0.34, -0.16],
    [0.42, -0.62],
    [0.66, -0.94],
  ]);
  k.ball(g, 0.16, '#d9862b', 0, -0.98, 0);
};
export const block = (colour) => (k, g) => {
  k.box(g, 1.1, 0.42, 1.1, colour, 0, 0.21, 0, 0.09);
  k.box(g, 0.2, 0.44, 1.12, '#ffffff', 0, 0.21, 0, 0.03);
  k.box(g, 1.12, 0.44, 0.2, '#ffffff', 0, 0.21, 0, 0.03);
};
export const pile = (k, g) => {
  for (const [x, y, z, c] of [
    [-0.62, 0, 0, '#ff4b5c'],
    [0.62, 0, 0, '#2f8cff'],
    [0, 0, 0.9, '#ffc91f'],
    [0, 0.44, 0.2, '#46c04d'],
  ]) {
    k.box(g, 1.1, 0.42, 1.1, c, x, y + 0.21, z, 0.09);
    k.box(g, 0.2, 0.44, 1.12, '#ffffff', x, y + 0.21, z, 0.03);
    k.box(g, 1.12, 0.44, 0.2, '#ffffff', x, y + 0.21, z, 0.03);
  }
};
export const pot = (colour) => (k, g) => {
  k.drum(g, 0.72, 0.6, 0.95, '#cfd8ea', 0, 0.48, 0, 28);
  k.drum(g, 0.76, 0.76, 0.12, '#ffffff', 0, 0.96, 0, 28);
  k.drum(g, 0.66, 0.66, 0.1, colour, 0, 1, 0, 28);
  k.egg(g, colour, [0.1, 0.72, 0.62], [0.36, 0.6, 0.2]);
  k.egg(g, colour, [-0.25, 0.82, 0.58], [0.24, 0.4, 0.2]);
};
export const brush = (colour) => (k, g) => {
  k.limb(g, '#d79a5b', [0, 0.35, 0], [0, 1.7, 0], 0.09);
  k.drum(g, 0.17, 0.17, 0.3, '#cfd8ea', 0, 0.32, 0);
  k.egg(g, colour, [0, 0.02, 0], [0.42, 0.6, 0.3]);
};
export const podium = (colour) => (k, g) => {
  k.drum(g, 1, 1.1, 0.4, colour, 0, 0.2, 0, 34);
  k.drum(g, 0.9, 0.9, 0.08, '#fffaf0', 0, 0.42, 0, 34);
};
export const ring = (colour) => (k, g) => {
  k.hoop(g, 0.5, 0.07, k.paint(colour, true), 0, 0, 0).rotation.x = Math.PI / 2;
};
export const lampBulb = (colour) => (k, g) => {
  k.drum(g, 0.16, 0.2, 0.24, '#39425f', 0, 0.42, 0, 14);
  k.egg(g, k.paint(colour, true), [0, 0, 0], [0.78, 0.86, 0.78]);
  k.egg(g, k.paint('#ffffff', true), [-0.16, 0.14, 0.32], [0.16, 0.22, 0.1]);
};
export const bulbBox = (k, g) => {
  k.box(g, 5.4, 0.5, 1.6, '#c98a4b', 0, 0.25, 0, 0.08);
  k.box(g, 5.1, 0.1, 1.3, '#8b5a2b', 0, 0.48, 0, 0.04);
};
export const lily = (k, g) => {
  k.drum(g, 0.78, 0.82, 0.14, '#3fa653', 0, 0.07, 0, 26);
  k.drum(g, 0.68, 0.7, 0.05, '#7ddc7f', 0, 0.16, 0, 26);
};
export const pond = (wide, deep) => (k, g) => {
  k.box(g, wide, 0.12, deep, '#4cc3f5', 0, 0.02, 0, 0.05);
  for (let i = 0; i < 26; i += 1) {
    const side = i % 2 ? 1 : -1,
      x = -wide / 2 + (i / 25) * wide;
    k.egg(g, ['#d9cdb8', '#c6b89f', '#ebe2d0'][i % 3], [x, 0.08, (side * deep) / 2], [0.8, 0.4, 0.55]);
  }
};
export const tent = (a, b) => (k, g) => {
  const n = 12;
  k.drum(g, 2.7, 2.7, 2.2, b, 0, 1.1, 0, 24);
  for (let i = 0; i < n; i += 2) {
    const t = (i / n) * TAU;
    k.box(g, 0.75, 2.2, 0.12, a, Math.cos(t) * 2.68, 1.1, Math.sin(t) * 2.68, 0.03).rotation.y = Math.PI / 2 - t;
  }
  k.cone(g, 3.2, 2.3, a, 0, 3.3, 0, 24);
  k.cone(g, 1.6, 1.2, b, 0, 3.98, 0, 24);
  k.drum(g, 0.06, 0.06, 1.2, '#ffffff', 0, 4.9, 0, 8);
  k.box(g, 0.8, 0.4, 0.05, '#ffd23c', 0.42, 5.3, 0, 0.03);
  k.box(g, 1.1, 1.5, 0.2, '#5b3a6e', 0, 0.76, 2.66, 0.05);
};
// Flags from one pole to the next.
export const bunting = (long, high) => (k, g) => {
  const n = Math.round(long / 0.7);
  for (const s of [-1, 1]) k.drum(g, 0.08, 0.1, high, '#ffffff', (s * long) / 2, high / 2, 0, 8);
  const place = (t) => [-long / 2 + t * long, high - 0.1 - Math.sin(t * Math.PI) * 0.8];
  for (let i = 0; i < n; i += 1) {
    const [x, y] = place((i + 0.5) / n),
      flag = k.cone(g, 0.28, 0.55, Object.values(COLOUR)[i % 5], x, y - 0.26, 0, 3);
    flag.rotation.x = Math.PI;
    flag.scale.z = 0.2;
    const [x1, y1] = place(i / n),
      [x2, y2] = place((i + 1) / n);
    k.limb(g, '#ffffff', [x1, y1, 0], [x2, y2, 0], 0.025);
  }
};
export const wheelStand = (k, g) => {
  for (const z of [-0.9, 0.9]) for (const s of [-1, 1]) k.limb(g, '#ffffff', [s * 2.6, 0, z], [0, 6.2, z], 0.16);
};
export const bigWheel = (k, g) => {
  for (const z of [-0.45, 0.45]) k.hoop(g, 4.6, 0.12, '#ff5fae', 0, 0, z);
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * TAU,
      [x, y] = [Math.cos(a) * 4.6, Math.sin(a) * 4.6];
    k.limb(g, '#ffffff', [0, 0, 0], [x, y, 0], 0.06);
    k.ball(g, 0.6, Object.values(COLOUR)[i % 5], x, y, 0);
    k.ball(g, 0.15, k.paint('#fff3b0', true), Math.cos(a + 0.31) * 4.6, Math.sin(a + 0.31) * 4.6, 0.55);
  }
  k.ball(g, 0.55, '#ffd23c', 0, 0, 0);
};

// ---- pictures on plates --------------------------------------------------------------------
const heart = (p) => {
  p.beginPath();
  p.moveTo(64, 102);
  p.bezierCurveTo(6, 60, 22, 22, 46, 24);
  p.bezierCurveTo(58, 25, 64, 38, 64, 42);
  p.bezierCurveTo(64, 38, 70, 25, 82, 24);
  p.bezierCurveTo(106, 22, 122, 60, 64, 102);
  p.fill();
};
const DRAW = {
  star(p) {
    p.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5,
        r = i % 2 ? 19 : 45;
      p.lineTo(64 + Math.cos(a) * r, 67 + Math.sin(a) * r);
    }
    p.closePath();
    p.fill();
  },
  circle(p) {
    p.beginPath();
    p.arc(64, 64, 38, 0, TAU);
    p.fill();
  },
  square: (p) => p.fillRect(29, 29, 70, 70),
  heart,
  jump(p) {
    p.beginPath();
    for (const [x, y] of [
      [64, 20],
      [102, 64],
      [80, 64],
      [80, 104],
      [48, 104],
      [48, 64],
      [26, 64],
    ])
      p.lineTo(x, y);
    p.fill();
  },
  spin(p) {
    p.lineWidth = 15;
    p.beginPath();
    p.arc(64, 66, 31, -0.5, 4.3);
    p.stroke();
    p.beginPath();
    p.moveTo(100, 74);
    p.lineTo(108, 34);
    p.lineTo(70, 42);
    p.fill();
  },
  // Two arms up.
  wave(p) {
    p.lineWidth = 15;
    p.lineCap = 'round';
    p.beginPath();
    p.arc(64, 36, 15, 0, TAU);
    p.fill();
    p.beginPath();
    p.moveTo(64, 66);
    p.lineTo(64, 100);
    p.moveTo(28, 28);
    p.lineTo(64, 68);
    p.lineTo(100, 28);
    p.stroke();
  },
  ask(p) {
    p.font = '900 92px system-ui, sans-serif';
    p.textAlign = 'center';
    p.textBaseline = 'middle';
    p.fillText('?', 64, 69);
  },
  blank() {},
};
export function plate(name, colour) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const p = c.getContext('2d');
  p.fillStyle = '#ffffff';
  p.beginPath();
  p.arc(64, 64, 63, 0, TAU);
  p.fill();
  p.lineWidth = 9;
  p.strokeStyle = colour;
  p.beginPath();
  p.arc(64, 64, 58, 0, TAU);
  p.stroke();
  p.fillStyle = colour;
  if (DRAW[name]) DRAW[name](p);
  else {
    // A sum is longer than a number.
    p.font = `900 ${[78, 78, 78, 54, 42][String(name).length] ?? 40}px system-ui, sans-serif`;
    p.textAlign = 'center';
    p.textBaseline = 'middle';
    p.fillText(name, 64, 69);
  }
  const map = new CanvasTexture(c);
  map.colorSpace = SRGBColorSpace;
  return map;
}
