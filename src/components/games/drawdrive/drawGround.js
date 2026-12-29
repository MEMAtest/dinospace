// The painted ground under his road: ponds, fields and flowers in the meadow, ice in the snow, chocolate in candy land.
// Nothing painted ever lies under the road he has to draw.
import { layLand, odd, paintLand } from '../../shared/scenery/landPaint.js';
import { clearOf } from './drawPath.js';

// Each picture is a list of rings from outside to inside: [how big, colour, how hard its edge is, how strong].
const KINDS = {
  meadow: {
    base: '#82cc5a',
    spots: ['#93da69', '#74bf4f', '#a4e07c'],
    things: [
      [
        [1.18, '#ecd9a0', 0.9],
        [1, '#4fbdec', 0.95],
        [0.6, '#74d0f5', 0.2],
      ], // a pond
      [
        [1.1, '#e6cf62', 0.86],
        [0.7, '#f0dc7c', 0.2],
      ], // wheat
      [[1.05, '#f7a8cc', 0.3, 0.8]], // flowers
      [[1.1, '#5fb24a', 0.4, 0.9]], // long grass
      [[1.05, '#c99bf0', 0.25, 0.7]],
      [
        [1.1, '#c89a5c', 0.88],
        [0.8, '#b98a4d', 0.3],
      ], // a ploughed field
    ],
  },
  dino: {
    base: '#bfa955',
    spots: ['#cdb867', '#ae9848', '#d8c578'],
    things: [
      [
        [1.2, '#8a7a45', 0.85],
        [1, '#5bb6c9', 0.94],
      ],
      [[1.1, '#7fae4c', 0.4, 0.9]],
      [
        [1.2, '#6f5a4a', 0.85],
        [1, '#ff8a35', 0.9],
        [0.6, '#ffc24a', 0.3],
      ], // lava
      [[1.1, '#a87b4c', 0.5, 0.9]],
      [[1.1, '#8fbf56', 0.3, 0.9]],
    ],
  },
  snow: {
    base: '#eef6fe',
    spots: ['#ffffff', '#dcebf9', '#e4f0fb'],
    things: [
      [
        [1.15, '#ffffff', 0.9],
        [1, '#aee0f8', 0.95],
        [0.6, '#cdeffd', 0.2],
      ], // ice
      [[1.1, '#c9dff3', 0.3, 0.8]],
      [[1.1, '#d6e6fb', 0.4]],
    ],
  },
  candy: {
    base: '#ffc6e2',
    spots: ['#ffd9ec', '#ffb5d8', '#ffe3f1'],
    things: [
      [
        [1.16, '#fff4e0', 0.9],
        [1, '#8a5433', 0.95],
        [0.6, '#a5683f', 0.2],
      ], // chocolate
      [[1.1, '#c8b2ff', 0.4, 0.9]],
      [[1.1, '#a9ecd2', 0.4, 0.9]],
      [[1.1, '#fff0b8', 0.4, 0.9]],
    ],
    dots: ['#ff5fa8', '#5ec8ff', '#ffd23c', '#8d5cf6', '#ffffff', '#45c98a'],
  },
  space: {
    base: '#50549a',
    spots: ['#5d62ac', '#474b8c', '#676cb8'],
    things: [
      [
        [1.15, '#7f84cc', 0.9],
        [1, '#3a3d78', 0.93],
        [0.6, '#444888', 0.3],
      ], // a crater
      [
        [1.12, '#7f84cc', 0.9],
        [1, '#3f4280', 0.93],
      ],
      [[1.1, '#8a5cc8', 0.3, 0.6]],
      [[1.1, '#3f8fc0', 0.3, 0.45]],
    ],
    dots: ['#8f94dc', '#c0c4ff'],
  },
};
const FAR = 62;
// Where things are painted. Pure: [x, z, half wide, half deep, which one].
export function placesFor(land, strokes, box, seed, clear = clearOf) {
  const { things } = KINDS[land],
    out = [];
  for (let i = 0; i < 160 && out.length < 26; i += 1) {
    const x = box.left - FAR * 0.7 + odd(i * 3 + seed) * (box.right - box.left + FAR * 1.4),
      z = box.top - FAR * 0.7 + odd(i * 7 + seed + 2) * (box.bottom - box.top + FAR * 1.4),
      w = 5 + odd(i + seed + 5) * 7,
      d = w * (0.6 + odd(i + 8) * 0.25);
    if (clear(strokes, x, z) < w * 1.2 + 4.5 || out.some(([a, b, r]) => Math.hypot(a - x, b - z) < r + w + 2)) continue;
    out.push([x, z, w, d, out.length % things.length]);
  }
  return out;
}
export function makeGround(own, scene) {
  let mesh = null;
  const drop = () => {
    if (!mesh) return;
    mesh.geometry.dispose();
    mesh.material.dispose();
    mesh.userData.map.dispose();
    mesh.removeFromParent();
    mesh = null;
  };
  return {
    drop,
    // Lays the ground and tells where the water and fields are, so that nothing stands in them.
    lay(land, strokes, box, seed, light) {
      drop();
      const { base, spots, things, dots } = KINDS[land],
        area = [box.left - FAR, box.top - FAR, box.right - box.left + FAR * 2, box.bottom - box.top + FAR * 2],
        places = placesFor(land, strokes, box, seed),
        blobs = [];
      places.forEach(([x, z, w, d, n], i) => {
        // Two or three circles together make a pond, not a coin.
        const parts = [
          [0, 0, 1],
          [odd(i + seed) * 0.7 - 0.35, 0.34, 0.72],
          [0.5, odd(i + 4) * 0.5 - 0.3, 0.62],
        ];
        for (const [size, colour, hard, strong = 1] of things[n])
          for (const [px, pz, s] of parts) blobs.push([x + px * w, z + pz * d, w * s * size, d * s * size, colour, hard, strong]);
      });
      if (dots)
        for (let i = 0; i < 260; i += 1) {
          const x = area[0] + odd(i + seed) * area[2],
            z = area[1] + odd(i * 5 + seed) * area[3];
          if (clearOf(strokes, x, z) > 5) blobs.push([x, z, 0.42, 0.42, dots[i % dots.length], 0.8]);
        }
      const wide = Math.max(area[2], area[3]);
      mesh = layLand(
        own,
        paintLand({ box: area, fine: (light ? 900 : 1500) / wide, base, spots, many: 70, blobs, seed }),
        area,
        640,
        -0.015,
      );
      scene.add(mesh);
      return places.map(([x, z, w]) => [x, z, w * 0.95]);
    },
  };
}
