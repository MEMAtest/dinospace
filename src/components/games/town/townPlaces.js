// Where each town stands: a river valley, an island, the snowy mountains, a blossom garden.
import { CircleGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, RingGeometry } from 'three';
import { bake } from '../../little/games/train/trainModels.js';
import { LANDMARKS } from '../../shared/scenery/landmarks.js';
import { farFrom, layLand, paintLand, river, smoothWay } from '../../shared/scenery/landPaint.js';

const BOX = [-110, -110, 220, 170];
const VALLEY = smoothWay([
    [-112, -22],
    [-66, -33],
    [-38, -38],
    [-12, -33],
    [14, -36],
    [44, -44],
    [112, -36],
  ]),
  STREAM = smoothWay([
    [-112, -48],
    [-60, -40],
    [-32, -31],
    [-6, -36],
    [22, -32],
    [40, -20],
    [62, -4],
    [112, 8],
  ]);

// `marks`: [what, x, z, how big, which way]. `free`: places where no tree grows.
export const PLACES = Object.freeze({
  meadow: {
    base: '#84c95a',
    spots: ['#93d467', '#78bd50', '#a3dc72'],
    blobs: [
      [-44, -10, 11, 7, '#c9a35c', 0.9],
      [46, -6, 12, 7.5, '#e9d26b', 0.9],
      [44, 12, 10, 7, '#c9a35c', 0.9],
      [0, 0, 27, 26, '#a4dc78', 0.86],
      [-52, 14, 13, 8, '#b9e08a', 0.5],
    ],
    ways: [
      ['#e3cd94', 9.5, VALLEY],
      [
        '#e8d4a0',
        2.6,
        smoothWay([
          [13, -8],
          [22, -20],
          [27, -30],
          [30, -44],
          [40, -70],
        ]),
      ],
      [
        '#e8d4a0',
        2.2,
        smoothWay([
          [-13, -4],
          [-28, -14],
          [-34, -24],
        ]),
      ],
    ],
    rivers: [[VALLEY, 6, '#48b8ea']],
    marks: [
      ['windmill', -35, -24, 1.35, 0.5],
      ['windmill', -52, -27, 1.1, 0.7],
      ['barn', 34, -22, 1.1, -0.5],
      ['bridge', 28.6, -39.6, 1.35, Math.PI / 2 - 0.15],
      ['field', -46, -9, 1.35, 0.1],
      ['field', 47, -5, 1.4, -0.12],
      ['field', 45, 13, 1.2, 0.1],
      ['balloon', -20, -46, 1.2, 0, 7],
      ['balloon', 48, -34, 1, 0, 9],
    ],
    free: (x, z) => farFrom(VALLEY, x, z) < 6 || (Math.abs(x) > 34 && Math.abs(x) < 58 && z > -16 && z < 22),
  },
  beach: {
    base: '#f3dba2',
    spots: ['#f8e4b4', '#ecd092', '#f6dfaa'],
    blobs: [
      [0, 0, 31, 29, '#c4e08c', 0.5, 0.75],
      [-20, -22, 16, 10, '#a8d67a', 0.4],
      [24, -20, 15, 9, '#a8d67a', 0.4],
    ],
    ways: [],
    rivers: [],
    sea: 41,
    marks: [
      ['lighthouse', -29, -28, 1.05, 0.4],
      ['umbrella', 32, -17, 1.15, -0.4],
      ['umbrella', 35, -8, 1.15, -0.7],
      ['umbrella', 34, 4, 1.15, -0.9],
      ['umbrella', -35, -5, 1.15, 0.9],
      ['umbrella', -34, 6, 1.15, 1.1],
      ['sandcastle', 29, -25, 1.2, -0.4],
      ['sandcastle', -36, -14, 1.1, 0.4],
    ],
    boats: [
      ['sailboat', 0, -49, 1.3],
      ['sailboat', 26, -46, 1.1],
      ['sailboat', -56, -20, 1.2],
      ['sailboat', 54, -14, 1.1],
      ['balloon', 43, -31, 0.95, 5],
    ],
    free: (x, z) => Math.hypot(x, z) > 38 || (Math.abs(x) > 26 && z > -20) || z > 8,
  },
  snow: {
    base: '#e9f3fc',
    spots: ['#ffffff', '#d9e8f6', '#f4faff'],
    blobs: [
      [-40, -14, 16, 12, '#ffffff', 0.86],
      [0, 0, 27, 26, '#f7fbff', 0.8],
      [38, -8, 12, 8, '#d5e5f4', 0.4],
    ],
    ways: [
      [
        '#cfe0f0',
        2.6,
        smoothWay([
          [13, -8],
          [24, -18],
          [34, -26],
        ]),
      ],
    ],
    rivers: [],
    ice: [-40, -14, 12.6, 9.2],
    marks: [
      ['lodge', 35, -27, 1.4, -0.5],
      ['lodge', 48, -12, 1.1, -0.9],
      ['igloo', -36, -29, 1.4, 0.7],
      ['igloo', -29, -33, 1.05, 0.2],
      ['snowman', 31, -14, 1.25, -0.6],
      ['snowman', -32, 1, 1.3, 0.8],
      ['snowman', 29, 6, 1.1, -0.9],
      ['peak', -52, -50, 0.95, 0],
      ['peak', -30, -58, 1.15, 0],
      ['peak', -6, -62, 1.3, 0],
      ['peak', 18, -56, 1, 0],
      ['peak', 42, -58, 1.2, 0],
      ['peak', 64, -46, 1, 0],
    ],
    free: (x, z) => Math.hypot((x + 40) / 15, (z + 14) / 12) < 1,
  },
  blossom: {
    base: '#a5d884',
    spots: ['#b6e296', '#98cd78', '#f6c9dc', '#c0e8a4'],
    blobs: [
      [0, 0, 27, 26, '#bfe8a2', 0.86],
      [-38, -18, 14, 9, '#f8cfe0', 0.35],
      [38, -26, 13, 8, '#f8cfe0', 0.35],
      [46, 8, 12, 9, '#f8cfe0', 0.35],
    ],
    ways: [
      ['#efe0b8', 8.6, STREAM],
      [
        '#f3e8cb',
        2.4,
        smoothWay([
          [-13, -4],
          [-26, -12],
          [-36, -20],
        ]),
      ],
    ],
    rivers: [[STREAM, 5.6, '#63c6ea']],
    marks: [
      ['pagoda', -36, -21, 1.15, 0.5],
      ['pagoda', 44, -36, 1, -0.5],
      ['bridge', 31, -27.4, 1.25, 1.05],
      ['bridge', -18, -34, 1.25, Math.PI / 2],
      ['lantern', -30, -13, 1.2, 0.5],
      ['lantern', -27.5, -17, 1.2, 0.5],
      ['lantern', 29.5, -16, 1.2, -0.5],
      ['lantern', 33, -11, 1.2, -0.5],
      ['peak', -44, -62, 1.1, 0],
      ['peak', 12, -64, 1.25, 0],
    ],
    free: (x, z) => farFrom(STREAM, x, z) < 5.4,
  },
});
// Puts the place into `land`, a group that goes away with the old town. Returns what moves.
export function buildPlace({ look, land, low, solid, glow, own }) {
  const place = PLACES[look],
    moving = [],
    add = (m) => {
      m.userData.own = true;
      land.add(m);
      return m;
    };
  land.add(layLand(own, paintLand({ box: BOX, fine: 4.2, many: 130, ...place }), BOX));
  place.rivers.forEach(([way, wide, colour]) => add(river(way, wide, { colour, y: 0.01 })));
  const round = (shape, colour, y, more = {}) => {
    const m = add(new Mesh(shape, new MeshStandardMaterial({ color: colour, roughness: 0.16, ...more })));
    m.rotation.x = -Math.PI / 2;
    m.position.y = y;
    return m;
  };
  if (place.ice) {
    const [x, z, w, d] = place.ice,
      m = round(new CircleGeometry(1, 40), '#c4eafc', -0.01, { roughness: 0.05 });
    m.position.set(x, -0.01, z);
    m.scale.set(w, d, 1);
  }
  if (place.sea) {
    round(new RingGeometry(place.sea, 330, 72), '#37b6e4', -0.03);
    [
      [0, '#ffffff', 0.9, 0.8],
      [1.4, '#a9eafa', 1.6, 0.6],
      [4.4, '#8fdff7', 0.8, 0.5],
    ].forEach(([out, colour, wide, opacity], i) => {
      const m = add(
        new Mesh(
          new RingGeometry(place.sea + out - 0.2, place.sea + out + wide, 72),
          new MeshBasicMaterial({ color: colour, transparent: true, opacity }),
        ),
      );
      m.rotation.x = -Math.PI / 2;
      m.position.y = -0.02 + i * 0.004;
      moving.push({ m, kind: 'foam', n: i });
    });
  }
  const still = new Group(),
    build = (id, seed) => {
      const g = new Group();
      LANDMARKS[id](low, g, seed);
      return g;
    };
  place.marks.forEach(([id, x, z, size, turn, high = 0], i) => {
    const g = build(id, i + 2),
      free = Boolean(g.userData.wheels) || high > 0;
    g.position.set(x, high, z);
    g.scale.setScalar(size);
    g.rotation.y = turn;
    if (!free) still.add(g);
    else {
      const wheels = g.userData.wheels ?? [];
      land.add(bake(g, solid, glow));
      wheels.forEach((m) => moving.push({ m, kind: 'sail', n: i }));
      if (high) moving.push({ m: g, kind: 'float', n: i, x, y: high });
    }
  });
  (place.boats ?? []).forEach(([id, x, z, size, high = 0], i) => {
    const g = build(id, i + 1);
    g.position.set(x, high, z);
    g.scale.setScalar(size);
    land.add(bake(g, solid, glow));
    moving.push({ m: g, kind: high ? 'float' : 'boat', n: i, x, y: high });
  });
  land.add(bake(still, solid, glow));
  return {
    free: place.free,
    hills: !place.sea,
    tick(clock) {
      for (const { m, kind, n, x, y } of moving) {
        if (kind === 'sail') m.rotation.z = -clock * 0.7;
        else if (kind === 'foam') m.scale.setScalar(1 + Math.sin(clock * 0.8 - n * 0.5) * 0.012);
        else if (kind === 'boat') {
          m.position.x = x + Math.sin(clock * 0.12 + n * 2) * 7;
          m.position.y = Math.sin(clock * 1.2 + n) * 0.12;
          m.rotation.z = Math.sin(clock * 0.9 + n) * 0.05;
          m.rotation.y = Math.cos(clock * 0.12 + n * 2) > 0 ? 0 : Math.PI;
        } else {
          m.position.y = y + Math.sin(clock * 0.5 + n) * 0.7;
          m.position.x = x + Math.sin(clock * 0.09 + n) * 4;
        }
      }
    },
  };
}
