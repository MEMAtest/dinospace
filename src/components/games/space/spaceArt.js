import { CanvasTexture, SRGBColorSpace } from 'three';

// Pictures painted by the game itself: soft lights, the deep sky, and the face of the sun.
const TAU = Math.PI * 2;
const sheet = (w, h, paint) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  paint(c.getContext('2d'), w, h);
  const map = new CanvasTexture(c);
  map.colorSpace = SRGBColorSpace;
  return map;
};
const odd = (n) => {
  const x = Math.sin(n * 91.7 + 3.1) * 43758.5;
  return x - Math.floor(x);
};
const cloud = (p, x, y, r, colour, strong) => {
  const g = p.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, colour + strong);
  g.addColorStop(1, `${colour}00`);
  p.fillStyle = g;
  p.fillRect(x - r, y - r, r * 2, r * 2);
};

// A round that fades away: a halo, a glow, or one puff of smoke.
export const softRound = (middle = 0) =>
  sheet(128, 128, (p) => {
    const g = p.createRadialGradient(64, 64, middle * 64, 64, 64, 64);
    g.addColorStop(0, '#ffffffff');
    g.addColorStop(0.5, '#ffffff77');
    g.addColorStop(1, '#ffffff00');
    p.fillStyle = g;
    p.fillRect(0, 0, 128, 128);
  });
// Deep blue, with clouds of violet, rose and turquoise light in it, and far-away stars.
export const deepSky = () =>
  sheet(1024, 640, (p, w, h) => {
    const g = p.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#070a35');
    g.addColorStop(0.55, '#1d1f72');
    g.addColorStop(1, '#3b2a8c');
    p.fillStyle = g;
    p.fillRect(0, 0, w, h);
    p.globalCompositeOperation = 'screen';
    [
      ['#7a3fd6', 0.74, 0.2, 330],
      ['#d2499c', 0.88, 0.1, 190],
      ['#2a6fe8', 0.3, 0.75, 380],
      ['#19a7c4', 0.12, 0.95, 230],
      ['#8a48e0', 0.55, 0.98, 300],
      ['#c2489f', 0.66, 0.86, 170],
      ['#3f5af0', 0.42, 0.1, 260],
    ].forEach(([colour, x, y, r], n) => {
      cloud(p, x * w, y * h, r, colour, '66');
      for (let i = 0; i < 9; i += 1) {
        const a = odd(n * 20 + i) * TAU,
          d = r * (0.25 + odd(n * 31 + i) * 0.6);
        cloud(p, x * w + Math.cos(a) * d * 1.3, y * h + Math.sin(a) * d * 0.6, r * (0.22 + odd(n * 7 + i) * 0.3), colour, '2e');
      }
    });
    for (let i = 0; i < 260; i += 1) {
      p.fillStyle = ['#ffffff', '#ffe9b8', '#bfe4ff'][i % 3];
      p.globalAlpha = 0.25 + odd(i + 900) * 0.5;
      p.beginPath();
      p.arc(odd(i) * w, odd(i + 400) * h, 0.5 + odd(i + 700) ** 4 * 1.4, 0, TAU);
      p.fill();
    }
  });
// The sun is brightest in the middle and has soft spots of light.
export const sunFace = () =>
  sheet(512, 256, (p, w, h) => {
    p.fillStyle = '#ffb52a';
    p.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i += 1)
      cloud(p, odd(i) * w, odd(i + 50) * h, 16 + odd(i + 90) * 40, i % 3 ? '#ffe680' : '#ff8f1f', i % 3 ? '88' : '66');
  });
