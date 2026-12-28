import { CanvasTexture, Color, SRGBColorSpace } from 'three';

// The light and the colours of each street.
export const LOOK = {
  day: {
    sky: ['#4bb2f5', '#d3f1ff'],
    fog: '#d6f1ff',
    land: '#86cf5f',
    path: '#e9e2d3',
    road: '#5d6680',
    sun: ['#fff4d8', 2.6],
    air: ['#ffffff', '#c9d8a8', 1.8],
  },
  sunset: {
    sky: ['#8a6fd6', '#ffcf9e'],
    fog: '#ffd9b8',
    land: '#a9b85a',
    path: '#f0d9c0',
    road: '#665f7c',
    sun: ['#ffc48a', 2.6],
    air: ['#ffe9dc', '#c0a07a', 1.7],
  },
  snow: {
    sky: ['#7db8ee', '#eef8ff'],
    fog: '#eaf5ff',
    land: '#f4f9ff',
    path: '#dfeaf6',
    road: '#7c8db0',
    sun: ['#ffffff', 2],
    air: ['#ffffff', '#cfe2f5', 1.9],
  },
  night: {
    sky: ['#101a4d', '#44489c'],
    fog: '#3a3f8a',
    land: '#4f8a68',
    path: '#8a90b8',
    road: '#434a70',
    sun: ['#b9c8ff', 1.7],
    air: ['#c6d0ff', '#4b5a8c', 1.7],
  },
};

export function paintSky(id, odd) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const g = c.getContext('2d'),
    paint = g.createLinearGradient(0, 0, 0, 512);
  paint.addColorStop(0, LOOK[id].sky[0]);
  paint.addColorStop(0.7, LOOK[id].sky[1]);
  g.fillStyle = paint;
  g.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 70 && id === 'night'; i += 1) {
    g.fillStyle = '#ffffff';
    g.globalAlpha = 0.4 + odd(i) * 0.6;
    g.fillRect(odd(i + 7) * 256, odd(i + 31) * 260, 1.5, 1.5);
  }
  const map = new CanvasTexture(c);
  map.colorSpace = SRGBColorSpace;
  return map;
}

// How dark it is: 0 is the street as it is, 1 is only just light enough to see the houses.
export function setDusk({ scene, air, sun }, look, dark) {
  const night = new Color('#0b1238');
  sun.intensity = look.sun[1] * (1 - dark * 0.93);
  air.intensity = look.air[2] * (1 - dark * 0.72);
  scene.backgroundIntensity = 1 - dark * 0.8;
  scene.fog.color.set(look.fog).lerp(night, dark * 0.85);
}
