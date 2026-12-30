// The chess set for a real game: turned from pale and from dark wood, like the ones that grown-ups play with.
import {
  CanvasTexture,
  Group,
  LatheGeometry,
  Mesh,
  MeshPhysicalMaterial,
  PlaneGeometry,
  RepeatWrapping,
  SRGBColorSpace,
  Vector2,
} from 'three';
import { bake } from '../../little/games/train/trainModels.js';
import { sculptShape } from '../../shared/sculpt.js';
import { slab } from '../gamestable/softShapes.js';

export const WOOD = Object.freeze({ w: '#f6e6c4', b: '#3b211b' });
const FELT = '#2d6a4f';
// Half a piece from the foot to the top: [how wide, how high]. `|` between the parts is a sharp edge.
const FOOT = [
  [0, 0],
  [0.34, 0],
  [0.372, 0.018],
  [0.38, 0.05],
  [0.37, 0.085],
  [0.335, 0.105],
  '|',
  [0.335, 0.105],
  [0.322, 0.125],
  [0.335, 0.15],
  [0.32, 0.18],
  '|',
];
const collar = (y, r, h = 0.05) => ['|', [r * 0.72, y], [r, y + h * 0.28], [r, y + h * 0.62], [r * 0.7, y + h], '|'];
const HALVES = {
  p: [
    ...FOOT,
    [0.29, 0.18],
    [0.2, 0.26],
    [0.135, 0.38],
    [0.115, 0.5],
    ...collar(0.5, 0.205),
    [0.11, 0.55],
    [0.17, 0.6],
    [0.193, 0.69],
    [0.165, 0.79],
    [0.09, 0.85],
    [0, 0.865],
  ],
  r: [
    ...FOOT,
    [0.3, 0.18],
    [0.225, 0.27],
    [0.19, 0.4],
    [0.185, 0.58],
    [0.21, 0.66],
    ...collar(0.66, 0.255),
    [0.215, 0.71],
    [0.25, 0.75],
    [0.262, 0.79],
    '|',
    [0.262, 0.79],
    [0.262, 0.83],
    '|',
    [0.262, 0.83],
    [0.18, 0.83],
    '|',
    [0.18, 0.83],
    [0.17, 0.79],
    [0, 0.785],
  ],
  b: [
    ...FOOT,
    [0.3, 0.18],
    [0.215, 0.27],
    [0.14, 0.42],
    [0.115, 0.62],
    ...collar(0.62, 0.21),
    ...collar(0.675, 0.165, 0.035),
    [0.105, 0.71],
    [0.165, 0.77],
    [0.188, 0.86],
    [0.165, 0.97],
    [0.1, 1.07],
    [0.045, 1.115],
    '|',
    [0.045, 1.115],
    [0.062, 1.145],
    [0.055, 1.18],
    [0, 1.2],
  ],
  q: [
    ...FOOT,
    [0.31, 0.18],
    [0.235, 0.28],
    [0.155, 0.45],
    [0.125, 0.72],
    ...collar(0.72, 0.235),
    ...collar(0.775, 0.185, 0.035),
    [0.115, 0.81],
    [0.14, 0.92],
    [0.215, 1.06],
    [0.232, 1.085],
    '|',
    [0.232, 1.085],
    [0.2, 1.1],
    [0.185, 1.075],
    '|',
    [0.185, 1.075],
    [0.15, 1.13],
    [0.07, 1.17],
    '|',
    [0.05, 1.17],
    [0.068, 1.2],
    [0.06, 1.24],
    [0, 1.262],
  ],
  k: [
    ...FOOT,
    [0.32, 0.18],
    [0.245, 0.29],
    [0.165, 0.46],
    [0.135, 0.76],
    ...collar(0.76, 0.245),
    ...collar(0.815, 0.195, 0.035),
    [0.12, 0.85],
    [0.15, 0.97],
    [0.21, 1.12],
    [0.215, 1.15],
    '|',
    [0.215, 1.15],
    [0.17, 1.19],
    [0.08, 1.225],
    [0, 1.235],
  ],
};
export const TALL = Object.freeze({ p: 0.87, r: 0.9, n: 1.03, b: 1.2, q: 1.26, k: 1.42 });
// Every stretch between two edges is a smooth curve of its own, so that the rings stay crisp.
function halfOf(points, fine) {
  const out = [];
  let run = [];
  const end = () => {
    if (run.length === 1) out.push(run[0]);
    for (let i = 0; i < run.length - 1; i += 1) {
      const [a, b, c, d] = [run[i - 1] ?? run[i], run[i], run[i + 1], run[i + 2] ?? run[i + 1]],
        steps = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) * fine));
      for (let s = 0; s < steps; s += 1) {
        const t = s / steps,
          at = (n) =>
            0.5 *
            (2 * b[n] +
              (c[n] - a[n]) * t +
              (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t +
              (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t * t * t);
        out.push([Math.max(0, at(0)), at(1)]);
      }
      if (i === run.length - 2) out.push(c);
    }
    run = [];
  };
  points.forEach((one) => (one === '|' ? end() : run.push(one)));
  end();
  return out.map(([x, y]) => new Vector2(x, y));
}
const turned = (type) => new LatheGeometry(halfOf(HALVES[type], type === 'p' ? 16 : 20), type === 'p' ? 28 : 34);
// The knight cannot be turned: his head is carved. He looks towards +x.
function horse() {
  const c = '#ffffff',
    limb = (from, to, a, b, melt = 0.07) => ({ colour: c, from, to, thick: [a, b], melt }),
    egg = (at, r, melt = 0.05, turn = 0) => ({ colour: c, at, r, melt, turn });
  return sculptShape(
    'classic-knight',
    [
      limb([-0.02, 0.2, 0], [-0.07, 0.48, 0], 0.235, 0.18),
      limb([-0.07, 0.48, 0], [0.02, 0.76, 0], 0.175, 0.135),
      egg([0.05, 0.8, 0], [0.17, 0.15, 0.125]), // the cheek
      limb([0.06, 0.8, 0], [0.29, 0.62, 0], 0.12, 0.085), // the nose
      egg([0.3, 0.6, 0], [0.085, 0.08, 0.085], 0.04, -0.6),
      egg([0.24, 0.55, 0], [0.09, 0.035, 0.055], 0.025, -0.6), // the lower lip
      ...[-1, 1].flatMap((s) => [
        limb([-0.03, 0.9, s * 0.055], [-0.02, 1.02, s * 0.075], 0.045, 0.02, 0.03), // ears
        egg([0.12, 0.83, s * 0.098], [0.035, 0.03, 0.022], 0.02), // eyes
        egg([0.345, 0.62, s * 0.045], [0.022, 0.026, 0.02], 0.016), // nostrils
      ]),
      // The mane, lock by lock.
      ...[
        [-0.05, 0.93, 0.07],
        [-0.13, 0.85, 0.078],
        [-0.185, 0.75, 0.082],
        [-0.22, 0.64, 0.084],
        [-0.245, 0.52, 0.084],
        [-0.255, 0.4, 0.08],
      ].map(([x, y, r]) => egg([x, y, 0], [r, r * 0.78, 0.062], 0.022, 0.5)),
    ],
    [],
    0.024,
  );
}
export function classicPiece(k, g, type, side) {
  const colour = WOOD[side],
    put = (id, make) => k.put(g, k.shape(`classic-${id}`, make), colour, 0, 0, 0);
  k.drum(g, 0.335, 0.335, 0.012, FELT, 0, 0.004, 0, 28);
  if (type === 'n') {
    put('n-foot', () => new LatheGeometry(halfOf([...FOOT, [0.29, 0.18], [0.25, 0.205], [0, 0.22]], 26), 40));
    // He shows his side, so that everybody knows him, and turns his nose a little to whoever looks.
    put('horse', () => {
      const made = horse();
      made.userData.painted = false; // it takes the colour of its side
      return made;
    }).rotation.y = side === 'w' ? -0.42 : Math.PI + 0.42;
    return;
  }
  put(type, () => turned(type));
  if (type === 'r')
    for (let i = 0; i < 6; i += 1) {
      const a = ((i + 0.5) / 6) * Math.PI * 2,
        one = k.box(g, 0.075, 0.095, 0.165, colour, Math.cos(a) * 0.223, 0.86, Math.sin(a) * 0.223, 0.014);
      one.rotation.y = -a;
    }
  if (type === 'q')
    for (let i = 0; i < 9; i += 1) {
      const a = (i / 9) * Math.PI * 2;
      k.ball(g, 0.036, colour, Math.cos(a) * 0.214, 1.098, Math.sin(a) * 0.214);
    }
  if (type === 'k') {
    k.box(g, 0.062, 0.2, 0.05, colour, 0, 1.32, 0, 0.018);
    k.box(g, 0.165, 0.062, 0.05, colour, 0, 1.335, 0, 0.018);
  }
}

// ---- the board: maple and walnut, let into a frame ----------------------------------------------
const odd = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
// Long fine lines that wave a little, with darker years between them.
function grain(g, x, y, w, h, [base, dark, light], seed, along = false) {
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  g.fillStyle = base;
  g.fillRect(x, y, w, h);
  g.translate(x, y);
  if (along) {
    g.rotate(Math.PI / 2);
    g.translate(0, -w);
    [w, h] = [h, w];
  }
  const bend = (odd(seed) - 0.5) * h * 0.5,
    lines = Math.round(h / 3.2);
  for (let i = -4; i < lines + 4; i += 1) {
    const at = (i / lines) * h,
      year = Math.sin(i * 0.55 + seed * 3) * 0.5 + 0.5;
    g.globalAlpha = 0.05 + year * 0.16 + odd(seed * 7 + i) * 0.07;
    g.strokeStyle = i % 5 === 2 ? light : dark;
    g.lineWidth = 0.7 + odd(i + seed) * 1.9;
    g.beginPath();
    for (let s = 0; s <= 8; s += 1) {
      const t = s / 8;
      g.lineTo(t * w, at + Math.sin(t * Math.PI + seed) * bend + Math.sin(t * 7 + i * 0.4) * 1.1);
    }
    g.stroke();
  }
  g.restore();
}
const MAPLE = [
    ['#e9c792', '#c3935a', '#f7dfb4'],
    ['#e3bf89', '#bb8a52', '#f3d8aa'],
    ['#eccd9c', '#c89a62', '#f9e4bf'],
  ],
  WALNUT = [
    ['#8a5433', '#57301b', '#a96f49'],
    ['#7e4a2c', '#4d2916', '#9e6440'],
    ['#93603c', '#603720', '#b27a53'],
  ],
  FRAME_WOOD = ['#5a3220', '#331a0f', '#7c4a30'];
const paper = (size, draw) => {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const map = new CanvasTexture(c);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  return map;
};
// `wide` is how wide the squares are together, `frame` how wide the wood around them, `high` the top of the board.
export function classicBoard(stage, { wide, frame, high }) {
  const { k, own } = stage,
    all = wide + frame * 2,
    group = new Group(),
    varnish = (map) =>
      own(
        new MeshPhysicalMaterial({
          map: own(map),
          roughness: 0.46,
          clearcoat: 0.55,
          clearcoatRoughness: 0.22,
          envMapIntensity: 0.9,
        }),
      );
  const top = varnish(
      paper(2048, (g, S) => {
        const f = (frame / all) * S,
          c = (S - f * 2) / 8;
        // Four planks with slanting corners.
        for (let side = 0; side < 4; side += 1) {
          g.save();
          g.translate(S / 2, S / 2);
          g.rotate((side * Math.PI) / 2);
          g.translate(-S / 2, -S / 2);
          g.beginPath();
          g.moveTo(0, 0);
          g.lineTo(S, 0);
          g.lineTo(S - f, f);
          g.lineTo(f, f);
          g.closePath();
          g.clip();
          grain(g, 0, 0, S, f, FRAME_WOOD, side + 60);
          g.restore();
        }
        for (let y = 0; y < 8; y += 1)
          for (let x = 0; x < 8; x += 1) {
            const n = y * 8 + x,
              woods = (x + y) % 2 ? WALNUT : MAPLE;
            grain(g, f + x * c, f + y * c, c + 1, c + 1, woods[Math.floor(odd(n + 5) * 3)], n * 1.7 + 1, false);
          }
        // A thin line of pale wood around the squares, and one of dark.
        g.strokeStyle = '#2a140b';
        g.lineWidth = S * 0.0045;
        g.strokeRect(f, f, S - f * 2, S - f * 2);
        g.strokeStyle = '#e8c48c';
        g.lineWidth = S * 0.0052;
        const e = f - S * 0.011;
        g.strokeRect(e, e, S - e * 2, S - e * 2);
        // Letters and numbers, for whoever wants to read them.
        g.fillStyle = '#e8c48c';
        g.globalAlpha = 0.85;
        g.font = `600 ${Math.round(f * 0.34)}px Georgia, serif`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        for (let i = 0; i < 8; i += 1) {
          g.fillText('abcdefgh'[i], f + (i + 0.5) * c, S - f * 0.46);
          g.fillText(String(8 - i), f * 0.46, f + (i + 0.5) * c);
        }
      }),
    ),
    face = new Mesh(own(new PlaneGeometry(all * 0.985, all * 0.985).rotateX(-Math.PI / 2)), top);
  face.position.y = high + 0.036;
  face.receiveShadow = true;
  slab(k, group, all, 0.42, '#4a2616', 0, high + 0.034, 0, { corner: 0.12, edge: 0.05 });
  slab(k, group, all + 0.1, 0.12, '#c99a55', 0, high - 0.3, 0, { corner: 0.14, edge: 0.03 });
  return { group, face };
}
// The table under it: one big piece of dark, warm wood that fades away at the edges.
export function classicTable(stage, y) {
  const { own } = stage,
    map = paper(1024, (g, S) => {
      grain(g, 0, 0, S, S, ['#0f3438', '#0a2629', '#164549'], 9);
      const soft = g.createRadialGradient(S / 2, S / 2, S * 0.1, S / 2, S / 2, S * 0.62);
      soft.addColorStop(0, 'rgba(255,200,130,.2)');
      soft.addColorStop(0.42, 'rgba(60,110,110,.08)');
      soft.addColorStop(1, 'rgba(6,20,26,.9)');
      g.fillStyle = soft;
      g.fillRect(0, 0, S, S);
    });
  map.wrapS = map.wrapT = RepeatWrapping;
  const one = new Mesh(
    own(new PlaneGeometry(40, 40).rotateX(-Math.PI / 2)),
    own(new MeshPhysicalMaterial({ map: own(map), roughness: 0.9, envMapIntensity: 0.25 })),
  );
  one.position.y = y;
  one.receiveShadow = true;
  return one;
}

// Copies of the pieces, for a board (see createPieces in gamestable/tablePieces.js).
export function classicPieces(stage) {
  const { k, solid, glow } = stage,
    made = new Map(),
    make = (kind) => {
      const g = new Group();
      classicPiece(k, g, kind[1], kind[0]);
      return bake(g, solid, glow);
    };
  return {
    get(kind) {
      if (!made.has(kind)) made.set(kind, make(kind));
      const one = made.get(kind).clone();
      one.userData = { kind };
      return one;
    },
    straight: make,
    dispose: () => made.forEach((one) => one.traverse((node) => node.userData.baked && node.geometry.dispose())),
  };
}
