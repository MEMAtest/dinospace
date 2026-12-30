// The pieces of a real game: ivory and dark wood, turned and carved in the classic way.
import {
  BufferGeometry,
  CircleGeometry,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  Shape,
  SphereGeometry,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { carved, evenly, ring, turned } from '../../shared/fine/carve.js';
import { paper } from '../../shared/fine/stuff.js';

export const HIGH_OF = Object.freeze({ p: 0.78, r: 0.86, n: 1.0, b: 1.06, q: 1.22, k: 1.34 });
// The foot that all of them stand on, `s` times as wide.
const foot = (s) => [
  [0, 0],
  '|',
  [0.325 * s, 0],
  [0.338 * s, 0.012],
  [0.338 * s, 0.05],
  [0.326 * s, 0.062],
  '|',
  [0.318 * s, 0.062],
  [0.334 * s, 0.09],
  [0.33 * s, 0.128],
  [0.3 * s, 0.168],
  [0.262 * s, 0.19],
  '|',
];
const HALVES = {
  p: [
    ...foot(0.88),
    ...ring(0.166, 0.22, 0.236, 0.028),
    [0.205, 0.194],
    [0.158, 0.25],
    [0.122, 0.33],
    [0.108, 0.41],
    ...ring(0.41, 0.1, 0.178, 0.05),
    [0.1, 0.46],
    [0.112, 0.485],
    [0.158, 0.53],
    [0.176, 0.605],
    [0.158, 0.69],
    [0.1, 0.757],
    [0, 0.778],
  ],
  r: [
    ...foot(1),
    ...ring(0.188, 0.24, 0.272, 0.03),
    [0.238, 0.218],
    [0.198, 0.3],
    [0.178, 0.42],
    [0.176, 0.55],
    [0.19, 0.62],
    ...ring(0.62, 0.18, 0.232, 0.034),
    [0.2, 0.654],
    [0.236, 0.685],
    [0.252, 0.72],
    '|',
    [0.252, 0.72],
    [0.252, 0.79],
    '|',
    [0.252, 0.79],
    [0.166, 0.79],
    '|',
    [0.166, 0.79],
    [0.166, 0.755],
    '|',
    [0.166, 0.755],
    [0, 0.75],
  ],
  b: [
    ...foot(0.94),
    ...ring(0.178, 0.23, 0.254, 0.03),
    [0.216, 0.208],
    [0.16, 0.29],
    [0.126, 0.4],
    [0.113, 0.52],
    ...ring(0.52, 0.105, 0.196, 0.046),
    ...ring(0.572, 0.105, 0.152, 0.03),
    [0.102, 0.602],
    [0.13, 0.64],
    [0.17, 0.71],
    [0.176, 0.77],
    [0.152, 0.85],
    [0.1, 0.925],
    [0.052, 0.962],
    '|',
    [0.04, 0.962],
    [0.058, 0.985],
    [0.06, 1.015],
    [0.042, 1.045],
    [0, 1.056],
  ],
  q: [
    ...foot(1.04),
    ...ring(0.196, 0.25, 0.284, 0.032),
    [0.246, 0.228],
    [0.184, 0.32],
    [0.146, 0.45],
    [0.128, 0.6],
    ...ring(0.6, 0.12, 0.224, 0.05),
    ...ring(0.656, 0.12, 0.178, 0.034),
    [0.124, 0.69],
    [0.136, 0.78],
    [0.168, 0.9],
    [0.214, 1.01],
    '|',
    [0.214, 1.01],
    [0.236, 1.07],
    '|',
    [0.236, 1.07],
    [0.214, 1.07],
    '|',
    [0.214, 1.07],
    [0.186, 1.0],
    [0.12, 0.965],
    [0, 0.955],
  ],
  k: [
    ...foot(1.08),
    ...ring(0.204, 0.26, 0.296, 0.034),
    [0.256, 0.238],
    [0.194, 0.33],
    [0.156, 0.46],
    [0.138, 0.63],
    ...ring(0.63, 0.13, 0.236, 0.05),
    ...ring(0.687, 0.13, 0.19, 0.034),
    [0.134, 0.721],
    [0.146, 0.82],
    [0.182, 0.95],
    [0.226, 1.045],
    '|',
    [0.226, 1.045],
    [0.234, 1.062],
    [0.226, 1.08],
    '|',
    [0.226, 1.08],
    [0.16, 1.11],
    [0.08, 1.13],
    '|',
    [0.05, 1.13],
    [0.062, 1.146],
    [0.05, 1.162],
    [0, 1.165],
  ],
};
const EDGE = { bevelEnabled: true, bevelThickness: 0.009, bevelSize: 0.009, bevelOffset: -0.009, bevelSegments: 3 };
const plain = (shape) => {
  const flat = shape.index ? shape.toNonIndexed() : shape;
  for (const name of Object.keys(flat.attributes))
    if (!['position', 'normal', 'uv', 'color'].includes(name)) flat.deleteAttribute(name);
  return flat;
};
const join = (parts) => {
  const whole = mergeGeometries(parts.map(plain));
  parts.forEach((one) => one.dispose());
  return whole;
};
// The battlements of the rook: five pieces of a ring.
function walls() {
  const n = 6,
    gap = 0.2;
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 + gap,
      b = ((i + 1) / n) * Math.PI * 2 - gap,
      s = new Shape();
    s.absarc(0, 0, 0.252, a, b, false);
    s.absarc(0, 0, 0.17, b, a, true);
    const one = new ExtrudeGeometry(s, { depth: 0.06, curveSegments: 10, ...EDGE });
    return evenly(one.rotateX(-Math.PI / 2).translate(0, 0.785, 0));
  });
}
// The crown of the queen: the rim of her cup goes up and down, with a pearl on every point.
const POINTS = 8;
function crown(shape) {
  const { position } = shape.attributes;
  for (let i = 0; i < position.count; i += 1) {
    const x = position.getX(i),
      y = position.getY(i),
      z = position.getZ(i),
      r = Math.hypot(x, z),
      up = Math.min(1, Math.max(0, (y - 0.985) / 0.085));
    if (r < 0.17 || !up) continue;
    const wave = 0.5 + 0.5 * Math.cos(Math.atan2(z, x) * POINTS),
      high = up * (wave ** 1.35 * 0.105 - 0.03),
      out = 1 + up * wave * 0.11;
    position.setXYZ(i, x * out, y + high, z * out);
  }
  shape.computeVertexNormals();
  return shape;
}
const pearls = () =>
  Array.from({ length: POINTS }, (_, i) => {
    const a = (i / POINTS) * Math.PI * 2;
    return evenly(new SphereGeometry(0.031, 14, 10).translate(Math.cos(a) * 0.266, 1.158, Math.sin(a) * 0.266));
  });
// The cut in the hat of the bishop: what lies in it is taken away, and something darker shows behind.
const CUT = { way: [-0.62, 0.785, 0], at: [0.1, 0.79, 0], wide: 0.0165, from: 0.035 };
function clip(poly, side) {
  const out = [];
  poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length],
      da = side(a),
      db = side(b);
    if (da >= 0) out.push(a);
    if (da >= 0 !== db >= 0) out.push(a.map((v, n) => v + ((b[n] - v) * da) / (da - db)));
  });
  return out;
}
function cut(shape) {
  const flat = shape.toNonIndexed(),
    names = ['position', 'normal', 'uv', 'color'],
    sizes = [3, 3, 2, 3],
    many = flat.attributes.position.count,
    out = [],
    off = (p) => CUT.way.reduce((sum, v, n) => sum + v * (p[n] - CUT.at[n]), 0),
    fan = (poly) => {
      for (let n = 1; n < poly.length - 1; n += 1) out.push(poly[0], poly[n], poly[n + 1]);
    };
  for (let i = 0; i < many; i += 3) {
    const tri = [0, 1, 2].map((n) =>
      names.flatMap((name, a) => Array.from({ length: sizes[a] }, (_, c) => flat.attributes[name].array[(i + n) * sizes[a] + c])),
    );
    if (tri.every((p) => p[1] < 0.62 || p[1] > 0.955 || Math.abs(off(p)) > 0.09)) {
      out.push(...tri);
      continue;
    }
    fan(clip(tri, (p) => off(p) - CUT.wide));
    fan(clip(tri, (p) => -off(p) - CUT.wide));
    const inside = clip(
      clip(tri, (p) => CUT.wide - off(p)),
      (p) => CUT.wide + off(p),
    );
    if (inside.length) fan(clip(inside, (p) => CUT.from - p[0]));
  }
  const made = new BufferGeometry();
  let from = 0;
  names.forEach((name, a) => {
    const start = from;
    made.setAttribute(
      name,
      new Float32BufferAttribute(
        out.flatMap((p) => p.slice(start, start + sizes[a])),
        sizes[a],
      ),
    );
    from += sizes[a];
  });
  shape.dispose();
  flat.dispose();
  // The wood behind the cut.
  const inner = turned(
    [
      [0, 0.66],
      [0.13, 0.69],
      [0.143, 0.77],
      [0.122, 0.85],
      [0.06, 0.92],
      [0, 0.93],
    ],
    { sides: 40, fine: 30 },
  );
  inner.attributes.color.array.fill(0.45);
  return [made, inner];
}
function cross() {
  const s = new Shape(),
    [w, t, h] = [0.026, 0.05, 0.085];
  // Four arms that get wider to the outside.
  for (let i = 0; i < 4; i += 1) {
    const a = (i * Math.PI) / 2,
      at = (x, y) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
    [
      [w * 0.8, -w * 0.8],
      [h, -t],
      [h, t],
      [w * 0.8, w * 0.8],
    ].forEach(([x, y], n) => s[i || n ? 'lineTo' : 'moveTo'](...at(x, y)));
  }
  return evenly(new ExtrudeGeometry(s, { depth: 0.05, ...EDGE }).translate(0, 1.24, -0.025));
}
// ---- the knight, seen from the side; he looks towards -x. The third number is a sharp corner.
const HORSE = [
  [-0.115, 0.79, 1],
  [-0.075, 0.735],
  [-0.03, 0.742],
  [0.045, 0.752],
  [0.135, 0.722],
  [0.215, 0.65],
  [0.268, 0.535],
  [0.288, 0.37],
  [0.278, 0.19],
  [0.262, 0.06],
  [0.245, -0.13, 1],
  [-0.245, -0.13, 1],
  [-0.248, 0.05],
  [-0.2, 0.135],
  [-0.128, 0.24],
  [-0.075, 0.325],
  [-0.058, 0.372, 1],
  [-0.115, 0.345],
  [-0.175, 0.312],
  [-0.215, 0.28],
  [-0.25, 0.268],
  [-0.278, 0.288],
  [-0.276, 0.316, 1],
  [-0.312, 0.318],
  [-0.342, 0.35],
  [-0.336, 0.402],
  [-0.292, 0.47],
  [-0.24, 0.548],
  [-0.196, 0.618],
  [-0.162, 0.682],
  [-0.142, 0.73],
];
const step = (a, b, v) => {
    const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
    return t * t * (3 - 2 * t);
  },
  egg = (x, y, cx, cy, rx, ry, turn = 0) => {
    const c = Math.cos(turn),
      s = Math.sin(turn),
      dx = x - cx,
      dy = y - cy;
    return Math.hypot((dx * c + dy * s) / rx, (dy * c - dx * s) / ry);
  },
  // How far from a line of points, and how far along it.
  line = (points) => (x, y) => {
    let best = Infinity;
    for (let i = 0; i < points.length - 1; i += 1) {
      const [ax, ay] = points[i],
        ex = points[i + 1][0] - ax,
        ey = points[i + 1][1] - ay,
        t = Math.min(1, Math.max(0, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey)));
      best = Math.min(best, Math.hypot(x - ax - ex * t, y - ay - ey * t));
    }
    return best;
  };
// The mouth, the strong round jaw, and the eye.
const MOUTH = line([
    [-0.3, 0.322],
    [-0.255, 0.342],
    [-0.21, 0.368],
  ]),
  JAW = line([
    [-0.075, 0.352],
    [-0.02, 0.378],
    [0.026, 0.428],
    [0.04, 0.49],
    [0.028, 0.55],
    [0, 0.592],
  ]),
  EYE = (x, y) => egg(x, y, -0.178, 0.566, 0.031, 0.02, -0.72),
  groove = (d, w) => Math.exp(-((d / w) ** 2)),
  // The mane follows the back: three long locks, from the ears to the foot.
  LOCKS = [
    [0.083, 0.0125, 0.021],
    [0.055, 0.0095, 0.009],
    [0.029, 0.0085, 0.008],
  ],
  mane = (x, y) => step(-0.055, 0.015, x) * step(-0.02, 0.05, y);
function horse() {
  return carved(HORSE, {
    cell: 0.0074,
    round: 0.115,
    // Broad at the foot, narrow at the nose.
    thick: (x, y) => {
      const neck = 0.112 + 0.12 * (1 - step(0, 0.4, y)) ** 1.4,
        head = 0.06 + 0.062 * step(-0.34, -0.06, x);
      return neck + (head - neck) * step(0.04, -0.12, x) * step(0.22, 0.38, y);
    },
    more: (x, y, d) => {
      const e = EYE(x, y),
        cheek = 0.021 * (1 - step(0.55, 1.12, egg(x, y, -0.055, 0.472, 0.098, 0.112))),
        brow = 0.017 * (1 - step(0.2, 1.25, egg(x, y, -0.166, 0.598, 0.062, 0.026, -0.86))),
        eye = e < 1 ? 0.013 * Math.sqrt(1 - e * e) : 0,
        nose = 0.013 * (1 - step(0.1, 1.35, egg(x, y, -0.298, 0.376, 0.052, 0.056))),
        hole = -0.016 * (1 - step(0.2, 1.1, egg(x, y, -0.306, 0.392, 0.014, 0.021, 0.5))),
        ear = 0.013 * (1 - step(0.2, 1.15, egg(x, y, -0.103, 0.73, 0.026, 0.066, -0.3))),
        locks = mane(x, y);
      let v = cheek + brow + eye + nose + hole + ear - 0.009 * groove(e - 1.12, 0.2);
      v -= 0.018 * groove(MOUTH(x, y), 0.0095);
      v -= 0.02 * groove(JAW(x, y), 0.019);
      v += 0.013 * locks * (1 - step(0.07, 0.086, d));
      for (const [at, w, deep] of LOCKS) v -= deep * locks * groove(d - at, w);
      return v;
    },
    dark: (x, y, d) =>
      Math.min(
        0.58,
        0.42 * groove(MOUTH(x, y), 0.012) +
          0.36 * groove(JAW(x, y), 0.026) +
          mane(x, y) * (0.42 * groove(d - 0.084, 0.015) + 0.2 * groove(d - 0.055, 0.01) + 0.18 * groove(d - 0.029, 0.01)) +
          0.5 * (1 - step(0.3, 1.2, egg(x, y, -0.306, 0.392, 0.016, 0.023, 0.5))) +
          0.4 * groove(EYE(x, y) - 1.14, 0.24) +
          0.4 * (1 - step(-0.01, 0.075, y)),
      ),
  });
}
const MAKE = {
  p: () => [turned(HALVES.p, { sides: 44 })],
  r: () => [turned(HALVES.r, { sides: 52 }), ...walls()],
  b: () => cut(turned(HALVES.b, { sides: 60, fine: 30 })),
  q: () => [crown(turned(HALVES.q, { sides: 112, fine: 40 })), ...pearls()],
  k: () => [turned(HALVES.k, { sides: 52 }), cross()],
  n: () => [turned([...foot(1), [0.262, 0.19], [0.255, 0.2], [0, 0.202]], { sides: 52 }), horse().translate(0, 0.196, 0)],
};
// The two sides of every piece use the same shape, each in its own material.
export function finePieces(stage, stuff) {
  const { own } = stage,
    shapes = new Map(),
    made = new Map(),
    dim = own(
      new MeshBasicMaterial({
        map: own(
          paper(128, 128, (g, w) => {
            const soft = g.createRadialGradient(w / 2, w / 2, w * 0.2, w / 2, w / 2, w * 0.5);
            soft.addColorStop(0, 'rgba(34,20,10,.72)');
            soft.addColorStop(0.45, 'rgba(34,20,10,.36)');
            soft.addColorStop(1, 'rgba(34,20,10,0)');
            g.fillStyle = soft;
            g.fillRect(0, 0, w, w);
          }),
        ),
        transparent: true,
        depthWrite: false,
      }),
    ),
    round = own(new CircleGeometry(0.5, 32).rotateX(-Math.PI / 2)),
    shapeOf = (type) => {
      if (!shapes.has(type)) shapes.set(type, own(join(MAKE[type]())));
      return shapes.get(type);
    },
    make = (kind, still = false) => {
      const g = new Group(),
        [side, type] = kind,
        one = new Mesh(shapeOf(type), side === 'w' ? stuff.ivory : stuff.wood);
      one.castShadow = one.receiveShadow = true;
      // Knights look to the left, a little towards whoever plays; the cut of the bishop can be seen.
      one.rotation.y = type === 'n' ? 0.42 : type === 'b' ? -0.95 : type === 'k' ? 0.12 : 0;
      g.add(one);
      if (!still) {
        const foggy = new Mesh(round, dim);
        foggy.position.y = 0.006;
        foggy.renderOrder = 2;
        g.add(foggy);
      }
      return g;
    };
  return {
    get(kind) {
      if (!made.has(kind)) made.set(kind, make(kind));
      const one = made.get(kind).clone();
      one.userData = { kind };
      return one;
    },
    straight: (kind) => make(kind, true),
    dispose() {},
  };
}
