import { STOP_PIC } from './carWords.js';

// Pictures that are painted here: the road signs, a tyre, and the round boards beside the street.
const INK = '#1d2233',
  RED = '#e3262f';
const line = (p, wide, points, closed = false) => {
  p.lineWidth = wide;
  p.beginPath();
  points.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
  if (closed) p.closePath();
  p.stroke();
};
const blob = (p, x, y, rx, ry = rx, turn = 0) => {
  p.beginPath();
  p.ellipse(x, y, rx, ry, turn, 0, 7);
  p.fill();
};
// Somebody who walks. `big`: how tall.
const walker = (p, x, y, big) => {
  blob(p, x, y - big * 0.86, big * 0.13);
  line(p, big * 0.2, [[x, y - big * 0.62], [x - big * 0.03, y - big * 0.36]]); // prettier-ignore
  line(p, big * 0.11, [[x - big * 0.03, y - big * 0.36], [x + big * 0.16, y - big * 0.16], [x + big * 0.14, y]]); // prettier-ignore
  line(p, big * 0.11, [[x - big * 0.03, y - big * 0.36], [x - big * 0.14, y - big * 0.16], [x - big * 0.26, y - big * 0.02]]); // prettier-ignore
  line(p, big * 0.09, [[x, y - big * 0.64], [x + big * 0.2, y - big * 0.42]]); // prettier-ignore
  line(p, big * 0.09, [[x, y - big * 0.64], [x - big * 0.2, y - big * 0.44]]); // prettier-ignore
};
// Each picture sits in the middle of a triangle: 0, 0 is there, and it is about 100 wide.
const ART = {
  cow(p) {
    blob(p, -2, 2, 34, 17);
    p.fillRect(-34, -10, 14, 24);
    blob(p, 38, -12, 14, 9, 0.5);
    line(p, 9, [[24, -4], [36, -14]]); // prettier-ignore
    line(p, 5, [[34, -20], [40, -30]]); // prettier-ignore
    for (const x of [-30, -18, 14, 26]) line(p, 8, [[x, 8], [x, 36]]); // prettier-ignore
    line(p, 4, [[-34, -8], [-42, 6], [-41, 18]]); // prettier-ignore
    blob(p, -8, 19, 7, 6);
  },
  children(p) {
    walker(p, -17, 36, 66);
    walker(p, 21, 36, 54);
    line(p, 5, [[-6, 8], [10, 13]]); // prettier-ignore
  },
  round(p) {
    for (let i = 0; i < 3; i += 1) {
      const a = (i / 3) * Math.PI * 2 - 1.2;
      p.lineWidth = 9;
      p.beginPath();
      p.arc(0, 10, 25, a, a + 1.35);
      p.stroke();
      const [x, y] = [Math.cos(a + 1.62) * 25, 10 + Math.sin(a + 1.62) * 25],
        t = a + 1.5 + Math.PI / 2;
      p.beginPath();
      p.moveTo(x + Math.cos(t) * 11, y + Math.sin(t) * 11);
      p.lineTo(x + Math.cos(t + 2.2) * 14, y + Math.sin(t + 2.2) * 14);
      p.lineTo(x + Math.cos(t - 2.2) * 14, y + Math.sin(t - 2.2) * 14);
      p.fill();
    }
  },
  works(p) {
    blob(p, -8, -22, 8);
    line(p, 13, [[-12, -8], [-22, 12]]); // prettier-ignore
    line(p, 8, [[-22, 12], [-10, 22], [-14, 38]]); // prettier-ignore
    line(p, 8, [[-22, 12], [-30, 24], [-36, 38]]); // prettier-ignore
    line(p, 6, [[-12, -6], [4, 6]]); // prettier-ignore
    line(p, 5, [[-6, 0], [22, 26]]); // prettier-ignore
    p.beginPath();
    p.moveTo(6, 39);
    p.quadraticCurveTo(26, 6, 46, 39);
    p.fill();
  },
  ice(p) {
    for (let i = 0; i < 3; i += 1) {
      const a = (i / 3) * Math.PI;
      for (const s of [-1, 1]) {
        const at = (r, off) => [Math.cos(a) * r * s - Math.sin(a) * off, 8 + Math.sin(a) * r * s + Math.cos(a) * off];
        line(p, 6, [[0, 8], at(33, 0)]);
        line(p, 5, [at(29, 10), at(20, 0), at(29, -10)]);
      }
    }
  },
  hill(p) {
    p.beginPath();
    p.moveTo(-46, 38);
    p.lineTo(46, 38);
    p.lineTo(46, -6);
    p.fill();
    p.save();
    p.translate(-6, 4);
    p.rotate(-0.45);
    p.fillRect(-19, -9, 38, 11);
    p.fillRect(-11, -19, 22, 12);
    blob(p, -11, 3, 6);
    blob(p, 11, 3, 6);
    p.restore();
  },
  bridge(p) {
    p.beginPath();
    p.moveTo(-48, 34);
    p.bezierCurveTo(-24, 34, -22, -2, 0, -2);
    p.bezierCurveTo(22, -2, 24, 34, 48, 34);
    p.fill();
  },
};
export function drawSign(p, id, size) {
  p.save();
  p.scale(size / 200, size / 200);
  p.lineCap = p.lineJoin = 'round';
  if (id === 'stop') {
    const corners = (r) => Array.from({ length: 8 }, (_, i) => [100 + Math.cos(((i + 0.5) / 8) * Math.PI * 2) * r, 100 + Math.sin(((i + 0.5) / 8) * Math.PI * 2) * r]); // prettier-ignore
    for (const [r, colour] of [
      [98, '#ffffff'],
      [90, RED],
    ]) {
      p.fillStyle = colour;
      p.beginPath();
      corners(r).forEach(([x, y]) => p.lineTo(x, y));
      p.fill();
    }
    p.fillStyle = '#ffffff';
    p.font = '900 58px "Arial Black", Arial, sans-serif';
    p.textAlign = 'center';
    p.textBaseline = 'middle';
    p.fillText('STOP', 100, 104, 150);
  } else {
    const three = [[100, 22], [186, 172], [14, 172]]; // prettier-ignore
    p.fillStyle = p.strokeStyle = RED;
    line(p, 24, three, true);
    p.fill();
    p.fillStyle = p.strokeStyle = '#ffffff';
    line(p, 6, [[100, 52], [160, 157], [40, 157]], true); // prettier-ignore
    p.fill();
    p.fillStyle = p.strokeStyle = INK;
    p.translate(100, 119);
    p.scale(0.82, 0.82);
    ART[id](p);
  }
  p.restore();
}
export function drawTyre(p, x, y, r) {
  const ring = (part, colour) => {
    p.fillStyle = colour;
    blob(p, x, y, r * part);
  };
  ring(1, '#2f3650');
  p.strokeStyle = '#49527a';
  p.lineCap = 'round';
  for (let i = 0; i < 18; i += 1) {
    const [c, s] = [Math.cos((i / 18) * Math.PI * 2), Math.sin((i / 18) * Math.PI * 2)];
    line(p, r * 0.07, [[x + c * r * 0.82, y + s * r * 0.82], [x + c * r * 0.95, y + s * r * 0.95]]); // prettier-ignore
  }
  ring(0.64, '#e6ecf8');
  ring(0.54, '#aab6d4');
  p.strokeStyle = '#f3f6fd';
  for (let i = 0; i < 5; i += 1) {
    const [c, s] = [Math.cos((i / 5) * Math.PI * 2 - 1.57), Math.sin((i / 5) * Math.PI * 2 - 1.57)];
    line(p, r * 0.15, [[x, y], [x + c * r * 0.48, y + s * r * 0.48]]); // prettier-ignore
  }
  ring(0.17, '#f7b92e');
}
const canvas = (size) => Object.assign(document.createElement('canvas'), { width: size, height: size });
let tyre = null;
export function tyrePic() {
  if (!tyre) {
    const c = canvas(96);
    drawTyre(c.getContext('2d'), 48, 48, 45);
    tyre = c.toDataURL();
  }
  return tyre;
}
export function signCanvas(id, size = 256) {
  const c = canvas(size);
  drawSign(c.getContext('2d'), id, size);
  return c;
}
// The round board of a stop.
export function boardCanvas(id) {
  const c = canvas(160),
    p = c.getContext('2d');
  p.fillStyle = '#ffffff';
  blob(p, 80, 80, 78);
  p.font = '96px system-ui, "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji"';
  p.textAlign = 'center';
  p.textBaseline = 'middle';
  p.fillStyle = INK;
  if (id === 'tyres') drawTyre(p, 80, 80, 54);
  else p.fillText(STOP_PIC[id], 80, 88);
  return c;
}
