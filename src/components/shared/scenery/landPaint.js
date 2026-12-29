// Paints a whole land in one picture: soft fields, sand and ways that run into each other. Rivers are real water on top.
import { BufferAttribute, BufferGeometry, CanvasTexture, Mesh, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace } from 'three';
import { painted } from '../texture.js';

const TAU = Math.PI * 2;
export const odd = (n) => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};
const rgba = (hex, a) => `rgba(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(',')},${a})`;

// Goes softly through all the points.
export function smoothWay(points, steps = 10) {
  const out = [],
    at = (i) => points[Math.max(0, Math.min(points.length - 1, i))];
  for (let i = 0; i < points.length - 1; i += 1)
    for (let s = 0; s < steps; s += 1) {
      const t = s / steps,
        [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
      out.push(
        [0, 1].map(
          (n) =>
            0.5 *
            (2 * b[n] +
              (c[n] - a[n]) * t +
              (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t +
              (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t * t * t),
        ),
      );
    }
  out.push([...points.at(-1)]);
  return out;
}
// How far a place is from a way.
export const farFrom = (way, x, z) => way.reduce((best, [a, b]) => Math.min(best, Math.hypot(a - x, b - z)), Infinity);

// `box`: the part of the ground in the picture, [x, z, wide, deep]. `blobs`: [x, z, half wide, half deep, colour, how hard its
// edge is, how strong]. `ways`: [colour, how wide, points]. `spots`: lighter and darker places everywhere.
export function paintLand({ box, fine = 3, base, spots = [], many = 90, blobs = [], ways = [], seed = 1 }) {
  const c = document.createElement('canvas'),
    p = c.getContext('2d'),
    [bx, bz, wide, deep] = box;
  c.width = Math.round(wide * fine);
  c.height = Math.round(deep * fine);
  p.scale(fine, fine);
  p.translate(-bx, -bz);
  p.fillStyle = base;
  p.fillRect(bx, bz, wide, deep);
  const blob = ([x, z, w, d, colour, hard = 0.6, strong = 1]) => {
    p.save();
    p.translate(x, z);
    p.scale(w, d);
    const g = p.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, rgba(colour, strong));
    g.addColorStop(hard, rgba(colour, strong));
    g.addColorStop(1, rgba(colour, 0));
    p.fillStyle = g;
    p.beginPath();
    p.arc(0, 0, 1, 0, TAU);
    p.fill();
    p.restore();
  };
  for (let i = 0; i < (spots.length ? many : 0); i += 1)
    blob([
      bx + odd(i + seed) * wide,
      bz + odd(i + seed + 40) * deep,
      wide * (0.02 + odd(i + 3) * 0.05),
      deep * (0.02 + odd(i + 5) * 0.045),
      spots[i % spots.length],
      0.15,
      0.8,
    ]);
  blobs.forEach(blob);
  p.lineCap = p.lineJoin = 'round';
  for (const [colour, w, points] of ways) {
    p.strokeStyle = colour;
    p.lineWidth = w;
    p.beginPath();
    points.forEach(([x, z], i) => p[i ? 'lineTo' : 'moveTo'](x, z));
    p.stroke();
  }
  return c;
}
// Lays the picture on the ground. `size`: how far the land goes on beyond the picture. Returns a mesh that can be thrown away.
export function layLand(own, canvas, box, size = 640, y = -0.06) {
  const map = own(new CanvasTexture(canvas));
  map.colorSpace = SRGBColorSpace;
  map.flipY = false;
  map.anisotropy = 4;
  const m = new Mesh(new PlaneGeometry(size, size), painted(own, map, box));
  m.rotation.x = -Math.PI / 2;
  m.position.y = y;
  m.receiveShadow = true;
  m.userData.own = true;
  m.userData.map = map;
  return m;
}
// Water that flows along a way. `width` may change: a number, or a list from beginning to end.
export function river(points, width, { colour = '#45b9ea', y = 0.0, rough = 0.16 } = {}) {
  const at = [],
    index = [],
    n = points.length,
    w = (i) => {
      if (typeof width === 'number') return width;
      const f = (i / (n - 1)) * (width.length - 1),
        a = Math.min(width.length - 2, Math.floor(f));
      return width[a] + (width[a + 1] - width[a]) * (f - a);
    };
  points.forEach(([x, z], i) => {
    const [ax, az] = points[Math.max(0, i - 1)],
      [bx, bz] = points[Math.min(n - 1, i + 1)],
      long = Math.hypot(bx - ax, bz - az) || 1,
      sx = (-(bz - az) / long) * (w(i) / 2),
      sz = ((bx - ax) / long) * (w(i) / 2);
    at.push(x + sx, y, z + sz, x - sx, y, z - sz);
    if (i) index.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2);
  });
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(at), 3));
  g.setIndex(index);
  g.computeVertexNormals();
  const m = new Mesh(g, new MeshStandardMaterial({ color: colour, roughness: rough, side: 2 }));
  m.receiveShadow = true;
  m.userData.own = true;
  return m;
}
