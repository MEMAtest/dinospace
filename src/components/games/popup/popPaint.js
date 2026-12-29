// The painted card behind each page and the picture on the ground. All drawn here: no picture files.
// Everything is measured like the book itself: x from -W to W, up from 0.
import { odd } from '../../shared/scenery/landPaint.js';

const TAU = Math.PI * 2;
export const W = 7.1,
  D = 4.4,
  CARD = Object.freeze({ wide: 14.4, high: 6.8 }),
  CUT = Object.freeze({ wide: 14, high: 3.6 });
export const SKY = Object.freeze({
  day: ['#3fa9ff', '#a8e0ff', '#eefaff'],
  sunset: ['#6a63d9', '#ff9d7a', '#ffe2a8'],
  night: ['#141b56', '#3b3c9c', '#7b6fd0'],
  rain: ['#53668f', '#8ea3c4', '#cfdae8'],
  snow: ['#7db4f0', '#c5e2fb', '#f7fcff'],
});
const make = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
};
const round = (p, x, y, r) => {
  p.beginPath();
  p.arc(x, y, r, 0, TAU);
  p.fill();
};
const cloud = (p, x, y, s, colour = '#ffffff') => {
  p.fillStyle = colour;
  for (const [a, b, r] of [
    [0, 0, 0.5],
    [-0.55, -0.08, 0.36],
    [0.58, -0.06, 0.38],
    [-0.2, 0.26, 0.36],
    [0.26, 0.28, 0.32],
    [-0.95, -0.16, 0.22],
    [1, -0.16, 0.22],
  ])
    round(p, x + a * s, y + b * s, r * s);
};
// A cut-out shape with a white edge round it, like a sticker.
function sticker(inner, edge) {
  const c = make(inner.width, inner.height),
    p = c.getContext('2d');
  for (let i = 0; i < 20; i += 1) p.drawImage(inner, Math.cos((i / 20) * TAU) * edge, Math.sin((i / 20) * TAU) * edge);
  p.globalCompositeOperation = 'source-in';
  p.fillStyle = '#ffffff';
  p.fillRect(0, 0, c.width, c.height);
  p.globalCompositeOperation = 'source-over';
  p.drawImage(inner, 0, 0);
  return c;
}
const scene = (wide, high, px) => {
  const c = make(Math.round(wide * px), Math.round(high * px)),
    p = c.getContext('2d');
  p.setTransform(px, 0, 0, -px, c.width / 2, c.height);
  return [c, p];
};
const BUMPS = [
  [-6, 3.5, 0.95],
  [-4.7, 4.5, 1.25],
  [-2.7, 4.85, 1.45],
  [-0.3, 4.9, 1.5],
  [2.1, 4.85, 1.45],
  [4.3, 4.6, 1.3],
  [5.9, 3.6, 1],
];
export function paintSky(mood, back) {
  const px = 72,
    [c, p] = scene(CARD.wide, CARD.high, px),
    [top, mid, low] = SKY[mood] ?? SKY.day,
    night = mood === 'night';
  p.beginPath();
  p.rect(-6.9, 0, 13.8, 3.6);
  p.rect(-5.4, 3, 10.8, 2);
  for (const [x, y, r] of BUMPS) {
    p.moveTo(x + r, y);
    p.arc(x, y, r, 0, TAU);
  }
  p.save();
  p.clip();
  const paint = p.createLinearGradient(0, 6.6, 0, 0);
  paint.addColorStop(0, top);
  paint.addColorStop(0.55, mid);
  paint.addColorStop(1, low);
  p.fillStyle = paint;
  p.fillRect(-8, 0, 16, 7);
  if (night) {
    for (let i = 0; i < 70; i += 1) {
      p.globalAlpha = 0.45 + odd(i) * 0.55;
      p.fillStyle = i % 5 ? '#ffffff' : '#ffe27a';
      round(p, (odd(i + 9) - 0.5) * 13.6, 1.6 + odd(i + 31) * 4.8, 0.025 + odd(i + 3) * 0.045);
    }
    p.globalAlpha = 1;
  }
  back?.(p, mood);
  if (mood === 'day' || mood === 'snow') {
    cloud(p, -3.1, 4.7, 0.95, '#ffffffe8');
    cloud(p, 0.5, 5.5, 0.7, '#ffffffd0');
    cloud(p, 5.1, 3.9, 0.7, '#ffffffd8');
  }
  if (mood === 'rain')
    for (const [x, y, s] of [
      [-4.4, 4.7, 1.3],
      [-0.6, 5.5, 1.3],
      [3.6, 4.9, 1.4],
    ])
      cloud(p, x, y, s, '#6d7da0');
  p.restore();
  return sticker(c, px * 0.1);
}
// What can be drawn on a card. `n`: is it night?
const pens = (p, n) => {
  const fill = (colour) => {
    p.fillStyle = colour;
  };
  const blob = (points) => {
    p.beginPath();
    points.forEach(([x, y], i) => p[i ? 'lineTo' : 'moveTo'](x, y));
    p.closePath();
    p.fill();
  };
  return {
    p,
    night: n,
    hills(y, much, colour, seed = 1, far = 6.7) {
      fill(colour);
      const list = [[-far, 0]];
      for (let x = -far; x <= far + 0.01; x += 0.2)
        list.push([x, y + Math.sin(x * 0.7 + seed * 2.1) * much + Math.sin(x * 1.7 + seed) * much * 0.35]);
      list.push([far, 0]);
      blob(list);
    },
    tree(x, y, s, colour, trunk = '#8a5a3a') {
      fill(trunk);
      p.fillRect(x - 0.08 * s, y, 0.16 * s, 0.7 * s);
      fill(colour);
      round(p, x, y + 1 * s, 0.52 * s);
      round(p, x - 0.38 * s, y + 0.78 * s, 0.36 * s);
      round(p, x + 0.38 * s, y + 0.8 * s, 0.36 * s);
      p.globalAlpha = 0.22;
      fill('#ffffff');
      round(p, x - 0.16 * s, y + 1.14 * s, 0.24 * s);
      p.globalAlpha = 1;
    },
    pine(x, y, s, colour, snowy) {
      fill('#8a5a3a');
      p.fillRect(x - 0.07 * s, y, 0.14 * s, 0.4 * s);
      for (let i = 0; i < 3; i += 1) {
        const w = (0.62 - i * 0.15) * s,
          b = y + (0.3 + i * 0.42) * s;
        fill(colour);
        blob([
          [x - w, b],
          [x + w, b],
          [x, b + 0.72 * s],
        ]);
        if (!snowy) continue;
        fill('#ffffff');
        blob([
          [x - w * 0.42, b + 0.42 * s],
          [x + w * 0.42, b + 0.42 * s],
          [x, b + 0.72 * s],
        ]);
      }
    },
    peak(x, w, h, colour, cap = '#ffffff') {
      fill(colour);
      blob([
        [x - w, 0],
        [x, h],
        [x + w, 0],
      ]);
      if (!cap) return;
      fill(cap);
      blob([
        [x - w * 0.34, h * 0.66],
        [x, h],
        [x + w * 0.34, h * 0.66],
        [x + w * 0.16, h * 0.58],
        [x + w * 0.03, h * 0.68],
        [x - w * 0.12, h * 0.57],
      ]);
    },
    house(x, y, w, h, colour, roof, lit) {
      fill(colour);
      p.fillRect(x - w / 2, y, w, h);
      if (roof) {
        fill(roof);
        blob([
          [x - w * 0.62, y + h],
          [x + w * 0.62, y + h],
          [x, y + h + w * 0.55],
        ]);
      }
      fill(lit || n ? '#ffe27a' : '#e6f5ff');
      const rows = Math.max(1, Math.floor(h / 0.62));
      for (let r = 0; r < rows; r += 1)
        for (const s of w > 1 ? [-0.27, 0.27] : [0]) p.fillRect(x + s * w - 0.11, y + 0.22 + r * 0.6, 0.24, 0.3);
    },
    palm(x, y, s, lean = 0.3) {
      p.strokeStyle = n ? '#5a4238' : '#a9713f';
      p.lineWidth = 0.13 * s;
      p.lineCap = 'round';
      p.beginPath();
      p.moveTo(x, y);
      p.quadraticCurveTo(x + lean * 0.2, y + 0.9 * s, x + lean * s, y + 1.6 * s);
      p.stroke();
      p.strokeStyle = n ? '#2f7a63' : '#38b05c';
      p.lineWidth = 0.15 * s;
      for (const a of [-2.7, -2.1, -1.2, -0.5, 0.15, 3.2]) {
        p.beginPath();
        p.moveTo(x + lean * s, y + 1.6 * s);
        p.quadraticCurveTo(
          x + lean * s + Math.cos(a) * 0.5 * s,
          y + 1.95 * s,
          x + lean * s + Math.cos(a) * 0.85 * s,
          y + 1.5 * s + Math.sin(a) * -0.1 * s,
        );
        p.stroke();
      }
    },
    sea(y, colours) {
      colours.forEach((colour, i) => {
        fill(colour);
        const list = [[-7, 0]];
        for (let x = -7; x <= 7; x += 0.1) list.push([x, y - i * 0.42 + Math.abs(Math.sin(x * 2.2 + i * 1.3)) * 0.14]);
        list.push([7, 0]);
        blob(list);
      });
    },
    disc(x, y, r, colour) {
      fill(colour);
      round(p, x, y, r);
    },
    sun(x = 4.2, y = 4.6, r = 0.7) {
      p.strokeStyle = '#ffd94a';
      p.lineWidth = 0.14;
      p.lineCap = 'round';
      for (let i = 0; i < 12; i += 1) {
        const a = (i / 12) * TAU;
        p.beginPath();
        p.moveTo(x + Math.cos(a) * r * 1.25, y + Math.sin(a) * r * 1.25);
        p.lineTo(x + Math.cos(a) * r * 1.55, y + Math.sin(a) * r * 1.55);
        p.stroke();
      }
      fill('#ffd23c');
      round(p, x, y, r);
      fill('#ffe98a');
      round(p, x - r * 0.2, y + r * 0.2, r * 0.6);
    },
    crescent(x = 4.3, y = 4.6, r = 0.72) {
      p.save();
      p.shadowColor = '#fff3b0';
      p.shadowBlur = 40;
      fill('#fff3b0');
      p.beginPath();
      p.arc(x, y, r, -1.9, 1.5, false);
      p.arc(x - r * 0.42, y + r * 0.08, r * 0.84, 1.2, -1.62, true);
      p.fill();
      p.restore();
    },
  };
};
export const withPens = (draw) => (p, mood) => draw(pens(p, mood === 'night'), mood);
export function paintCut(mood, draw) {
  const px = 72,
    [c, p] = scene(CUT.wide, CUT.high, px);
  draw(pens(p, mood === 'night'), mood);
  return sticker(c, px * 0.085);
}
// The two open pages, seen from above. z grows towards him.
export function paintPages({ base, spots = [], ways = [], ponds = [], dark = 0 }, seed = 1) {
  const px = 72,
    c = make(Math.round(W * 2 * px), Math.round(D * 2 * px)),
    p = c.getContext('2d');
  p.fillStyle = '#fffaf0';
  p.fillRect(0, 0, c.width, c.height);
  p.setTransform(px, 0, 0, px, c.width / 2, c.height / 2);
  p.beginPath();
  p.roundRect(-W + 0.22, -D + 0.1, W * 2 - 0.44, D * 2 - 0.34, 0.5);
  p.clip();
  p.fillStyle = base;
  p.fillRect(-W, -D, W * 2, D * 2);
  const oval = (x, z, w, d, colour, a = 1) => {
    p.globalAlpha = a;
    p.fillStyle = colour;
    p.beginPath();
    p.ellipse(x, z, w, d, 0, 0, TAU);
    p.fill();
    p.globalAlpha = 1;
  };
  for (let i = 0; i < (spots.length ? 34 : 0); i += 1)
    oval(
      (odd(i + seed) - 0.5) * W * 2,
      (odd(i + seed + 40) - 0.5) * D * 2,
      0.5 + odd(i + 3) * 1.3,
      0.25 + odd(i + 5) * 0.6,
      spots[i % spots.length],
      0.55,
    );
  p.lineCap = p.lineJoin = 'round';
  for (const [colour, wide, points] of ways) {
    p.strokeStyle = colour;
    p.lineWidth = wide;
    p.beginPath();
    points.forEach(([x, z], i) => p[i ? 'lineTo' : 'moveTo'](x, z));
    p.stroke();
  }
  for (const [x, z, w, d, colour] of ponds) {
    oval(x, z, w + 0.16, d + 0.12, '#ffffff', 0.75);
    oval(x, z, w, d, colour);
    oval(x - w * 0.25, z - d * 0.25, w * 0.4, d * 0.16, '#ffffff', 0.35);
  }
  if (dark) {
    p.globalAlpha = dark;
    p.fillStyle = '#1c2a78';
    p.fillRect(-W, -D, W * 2, D * 2);
    p.globalAlpha = 1;
  }
  // The fold in the middle.
  const fold = p.createLinearGradient(-0.7, 0, 0.7, 0);
  fold.addColorStop(0, '#00000000');
  fold.addColorStop(0.5, '#00000028');
  fold.addColorStop(1, '#00000000');
  p.fillStyle = fold;
  p.fillRect(-0.7, -D, 1.4, D * 2);
  return c;
}
// The table: long boards of warm wood.
export function paintWood() {
  const c = make(1024, 1024),
    p = c.getContext('2d'),
    BOARDS = 9,
    high = 1024 / BOARDS;
  for (let i = 0; i < BOARDS; i += 1) {
    p.fillStyle = ['#d9a871', '#cf9c65', '#dfb07a', '#d4a26b'][i % 4];
    p.fillRect(0, i * high, 1024, high);
    for (let j = 0; j < 16; j += 1) {
      const y = i * high + odd(i * 20 + j) * high,
        bend = (odd(i * 7 + j) - 0.5) * 16;
      p.strokeStyle = j % 3 ? '#a9713f' : '#f0cb9b';
      p.globalAlpha = 0.16 + odd(j + i) * 0.16;
      p.lineWidth = 1 + odd(j * 3 + i) * 3;
      p.beginPath();
      p.moveTo(0, y);
      p.bezierCurveTo(340, y + bend, 680, y - bend, 1024, y);
      p.stroke();
    }
    p.globalAlpha = 0.55;
    p.fillStyle = '#8a5a34';
    p.fillRect(0, i * high - 2, 1024, 4);
    p.fillStyle = '#f3d2a4';
    p.fillRect(0, i * high + 2, 1024, 3);
    p.fillStyle = '#8a5a34';
    p.fillRect(odd(i + 5) * 1024, i * high, 4, high);
    p.globalAlpha = 1;
  }
  return c;
}
