// The ground of My World: grass with paths of sand and darker patches, a faint grid, and banks along the river.
import * as THREE from 'three';
import { landAt, WORLD_SIZE } from './blockMyWorld.js';

const odd = (n) => {
  const x = Math.sin(n * 91.7 + 3.3) * 43758.5453;
  return x - Math.floor(x);
};
// The patches in each kind of world: their colour, and the colour of the river's banks.
const PATCH = {
  moon: ['#aaa5c4', '#9490b2'],
  dino: ['#e2c98f', '#d9b878'],
  city: ['#b9b2c8', '#a8a0ba'],
  blank: ['#d8c8b8', '#cbb9a7'],
  castle: ['#a8cf74', '#cdb98c'],
  globe: ['#b5e2fb', '#e6f5ff'],
  sea: ['#f8e4ae', '#dfc07c'],
  snow: ['#ffffff', '#cfe3f2'],
};
const USUAL = ['#e9d9a2', '#dcc58c'];
const GRID = { snow: '#9dbdd6', moon: '#ffffff', sea: '#ffffff' };

export function createGround(size) {
  const c = document.createElement('canvas'),
    px = 1024,
    one = px / size;
  c.width = c.height = px;
  const g = c.getContext('2d'),
    map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  // A soft, uneven patch.
  const patch = (colour, x, z, wide, deep, strong, seed) => {
    g.save();
    g.translate(x * one, z * one);
    g.scale(1, deep / wide);
    const glow = g.createRadialGradient(0, 0, wide * one * 0.55, 0, 0, wide * one);
    glow.addColorStop(0, colour);
    glow.addColorStop(1, `${colour}00`);
    g.globalAlpha = strong;
    g.fillStyle = glow;
    g.beginPath();
    for (let i = 0; i < 24; i += 1) {
      const a = (i / 24) * Math.PI * 2,
        far = wide * one * (0.82 + odd(seed + (i % 24)) * 0.18);
      g.lineTo(Math.cos(a) * far, Math.sin(a) * far);
    }
    g.fill();
    g.restore();
  };
  return {
    map,
    paint({ id, plate }) {
      const [spot, bank] = PATCH[id] ?? USUAL;
      g.globalAlpha = 1;
      g.fillStyle = plate;
      g.fillRect(0, 0, px, px);
      // Lighter and darker grass.
      for (let i = 0; i < 46; i += 1)
        patch(
          i % 2 ? '#ffffff' : '#1f4d3a',
          odd(i) * size,
          odd(i + 60) * size,
          2 + odd(i + 9) * 3.5,
          1.6 + odd(i + 30) * 2.5,
          0.075,
          i,
        );
      patch(spot, size * 0.1, size * 0.14, 6.5, 5, 0.9, 3);
      patch(spot, size * 0.9, size * 0.95, 9, 5.5, 0.9, 40);
      patch(spot, size * 0.7, size * 0.48, 3.4, 4.2, 0.6, 77);
      g.globalAlpha = 1;
      for (let z = 0; z < WORLD_SIZE; z += 1)
        for (let x = 0; x < WORLD_SIZE; x += 1) {
          const what = landAt(x, z);
          if (what === 'water') patch(bank, x + 0.5, z + 0.5, 1.7, 1.7, 0.5, x + z);
          else if (what === 'road') patch('#5d6270', x + 0.5, z + 0.5, 0.85, 0.85, 0.16, x * z);
        }
      g.globalAlpha = 0.16;
      g.strokeStyle = GRID[id] ?? '#ffffff';
      g.lineWidth = 2;
      g.beginPath();
      for (let i = 1; i < size; i += 1) {
        g.moveTo(i * one, 0);
        g.lineTo(i * one, px);
        g.moveTo(0, i * one);
        g.lineTo(px, i * one);
      }
      g.stroke();
      map.needsUpdate = true;
    },
  };
}
