// The workshop for the heads of Funny Faces. It runs on the computer, not on the tablet: shapes are told as distances,
// melted together, cut, and turned into a skin with its colours, soft shadows, and how the fur lies.
// Units: 10 cm. x right, y up, z towards who is looking. Most heads are the same left and right, so x is taken as |x|.
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const mix = (a, b, t) => a + (b - a) * t;
export const step = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const ball = (x, y, z, r) => (p) => Math.hypot(p[0] - x, p[1] - y, p[2] - z) - r;
// An egg. `turn` is [about x, about y, about z].
export function egg([x, y, z], [a, b, c], turn) {
  const m = turn && matrix(turn);
  return (p) => {
    let u = p[0] - x,
      v = p[1] - y,
      w = p[2] - z;
    if (m) [u, v, w] = [m[0] * u + m[3] * v + m[6] * w, m[1] * u + m[4] * v + m[7] * w, m[2] * u + m[5] * v + m[8] * w];
    const near = Math.hypot(u / a, v / b, w / c),
      slope = Math.hypot(u / (a * a), v / (b * b), w / (c * c));
    return slope < 1e-6 ? -Math.min(a, b, c) : (near * (near - 1)) / slope;
  };
}
function matrix([x, y, z]) {
  const [a, b, c, d, e, f] = [Math.cos(x), Math.sin(x), Math.cos(y), Math.sin(y), Math.cos(z), Math.sin(z)];
  return [c * e, -c * f, d, a * f + b * e * d, a * e - b * f * d, -b * c, b * f - a * e * d, b * e + a * f * d, a * c];
}
export function limb(a, b, ra, rb = ra) {
  const d = b.map((v, i) => v - a[i]),
    l = d[0] ** 2 + d[1] ** 2 + d[2] ** 2;
  return (p) => {
    const t = clamp(((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1] + (p[2] - a[2]) * d[2]) / l);
    return Math.hypot(p[0] - a[0] - d[0] * t, p[1] - a[1] - d[1] * t, p[2] - a[2] - d[2] * t) - mix(ra, rb, t);
  };
}
// A limb through several points, [x, y, z, how thick].
export const hose = (points, k = 0.02) =>
  melt(k, ...points.slice(1).map((b, i) => limb(points[i].slice(0, 3), b.slice(0, 3), points[i][3], b[3])));
export const melt =
  (k, ...all) =>
  (p) => {
    let d = all[0](p);
    for (let i = 1; i < all.length; i += 1) {
      const e = all[i](p),
        h = clamp(0.5 + (0.5 * (d - e)) / k);
      d = mix(d, e, h) - k * h * (1 - h);
    }
    return d;
  };
export const cut = (k, a, b) => (p) => {
  const d = a(p),
    e = -b(p),
    h = clamp(0.5 - (0.5 * (d - e)) / k);
  return mix(d, e, h) + k * h * (1 - h);
};
export const both = (k, a, b) => (p) => {
  const d = a(p),
    e = b(p),
    h = clamp(0.5 - (0.5 * (d - e)) / k);
  return mix(d, e, h) + k * h * (1 - h);
};
export const puff = (a, r) => (p) => a(p) - r;
export const shell = (a, t) => (p) => Math.abs(a(p)) - t;
export const moved = (a, [x, y, z], turn) => {
  const m = turn && matrix(turn);
  return (p) => {
    const u = p[0] - x,
      v = p[1] - y,
      w = p[2] - z;
    return a(m ? [m[0] * u + m[3] * v + m[6] * w, m[1] * u + m[4] * v + m[7] * w, m[2] * u + m[5] * v + m[8] * w] : [u, v, w]);
  };
};
export const twin = (a) => (p) => a([Math.abs(p[0]), p[1], p[2]]);

const hash = (x, y, z) => {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
};
export function noise(x, y, z) {
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)],
    [f, g, h] = [x - i, y - j, z - k].map((v) => v * v * (3 - 2 * v)),
    q = (a, b, c) => hash(i + a, j + b, k + c);
  return mix(
    mix(mix(q(0, 0, 0), q(1, 0, 0), f), mix(q(0, 1, 0), q(1, 1, 0), f), g),
    mix(mix(q(0, 0, 1), q(1, 0, 1), f), mix(q(0, 1, 1), q(1, 1, 1), f), g),
    h,
  );
}
// '#rrggbb' as light, not as ink: the same way three.js counts.
export const ink = (hex) =>
  [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
// Colours on top of each other: [colour, how much at p (0..1)].
export const coats = (under, ...list) => {
  const base = ink(under),
    all = list.map(([colour, much]) => [ink(colour), much]);
  return (p, n) => {
    let c = base;
    for (const [colour, much] of all) {
      const t = much(p, n);
      if (t > 0) c = c.map((v, i) => mix(v, colour[i], clamp(t)));
    }
    return c;
  };
};
export const inside =
  (shape, soft = 0.1) =>
  (p) =>
    step(soft, -soft, shape(p));

const unit = (v) => {
  const l = Math.hypot(...v) || 1;
  return v.map((n) => n / l);
};
// The skin of a shape inside the box [low, high], with boxes of `cell`.
export function skin(shape, { low, high, cell, without = null, back = -0.62, trims = [] }) {
  const [nx, ny, nz] = low.map((v, i) => Math.ceil((high[i] - v) / cell) + 1),
    at = (i, j, k) => (k * ny + j) * nx + i,
    field = new Float32Array(nx * ny * nz),
    B = 4;
  const spot = (i, j, k) => [low[0] + i * cell, low[1] + j * cell, low[2] + k * cell];
  for (let k = 0; k < nz; k += B)
    for (let j = 0; j < ny; j += B)
      for (let i = 0; i < nx; i += B) {
        const mid = shape(spot(i + 1.5, j + 1.5, k + 1.5)),
          same = Math.abs(mid) > cell * B * 2.4;
        for (let c = k; c < Math.min(nz, k + B); c += 1)
          for (let b = j; b < Math.min(ny, j + B); b += 1)
            for (let a = i; a < Math.min(nx, i + B); a += 1) field[at(a, b, c)] = same ? mid : shape(spot(a, b, c));
      }
  const slope = (p, e = 0.01) =>
    unit([0, 1, 2].map((m) => shape(p.map((v, i) => v + (i === m ? e : 0))) - shape(p.map((v, i) => v - (i === m ? e : 0)))));
  const spots = [],
    normals = [],
    index = [],
    of = new Int32Array(nx * ny * nz).fill(-1),
    ways = [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ];
  for (let k = 0; k < nz - 1; k += 1)
    for (let j = 0; j < ny - 1; j += 1)
      for (let i = 0; i < nx - 1; i += 1) {
        const sum = [0, 0, 0];
        let many = 0;
        for (let c = 0; c < 8; c += 1) {
          const o = [c & 1, (c >> 1) & 1, c >> 2],
            v = field[at(i + o[0], j + o[1], k + o[2])];
          for (const w of ways) {
            const q = o.map((n, m) => n + w[m]);
            if (q.some((n) => n > 1)) continue;
            const u = field[at(i + q[0], j + q[1], k + q[2])];
            if (v < 0 === u < 0) continue;
            const t = v / (v - u);
            for (let m = 0; m < 3; m += 1) sum[m] += o[m] + w[m] * t;
            many += 1;
          }
        }
        if (!many) continue;
        let p = spot(i + sum[0] / many, j + sum[1] / many, k + sum[2] / many),
          n = slope(p);
        // Onto the skin itself, but never out of its own box.
        for (let r = 0; r < 2; r += 1) {
          const off = clamp(shape(p), -cell * 0.5, cell * 0.5);
          p = p.map((v, m) => v - n[m] * off);
          n = slope(p);
        }
        of[at(i, j, k)] = spots.length;
        spots.push(p);
        normals.push(n);
      }
  const quad = (a, b, c, d, turn) => {
    if (Math.min(a, b, c, d) < 0) return;
    // Nobody ever sees the back of his head in a mirror.
    if (spots[a][2] < back && spots[d][2] < back) return;
    if (without?.(spots[a], normals[a])) return;
    index.push(...(turn ? [a, c, b, b, c, d] : [a, b, c, b, d, c]));
  };
  for (let k = 1; k < nz - 1; k += 1)
    for (let j = 1; j < ny - 1; j += 1)
      for (let i = 1; i < nx - 1; i += 1) {
        const v = field[at(i, j, k)] < 0;
        if (v !== field[at(i + 1, j, k)] < 0)
          quad(of[at(i, j - 1, k - 1)], of[at(i, j, k - 1)], of[at(i, j - 1, k)], of[at(i, j, k)], !v);
        if (v !== field[at(i, j + 1, k)] < 0)
          quad(of[at(i - 1, j, k - 1)], of[at(i, j, k - 1)], of[at(i - 1, j, k)], of[at(i, j, k)], v);
        if (v !== field[at(i, j, k + 1)] < 0)
          quad(of[at(i - 1, j - 1, k)], of[at(i, j - 1, k)], of[at(i - 1, j, k)], of[at(i, j, k)], !v);
      }
  return tidy(trims.reduce(trim, { spots, normals, index }));
}
// Cuts a finished skin along a clean line: only where `keep` is below nothing stays. Cutting the shape itself would leave an
// edge with steps, because its boxes are bigger than the edge is sharp.
function trim({ spots, normals, index }, keep) {
  const side = spots.map(keep),
    fresh = new Map(),
    out = [];
  const cross = (a, b) => {
    const key = a < b ? `${a} ${b}` : `${b} ${a}`;
    if (!fresh.has(key)) {
      const [from, to] = side[a] < 0 ? [a, b] : [b, a],
        spot = (t) => spots[from].map((v, m) => mix(v, spots[to][m], t));
      let low = 0,
        high = 1;
      for (let r = 0; r < 14; r += 1) {
        const t = (low + high) / 2;
        if (keep(spot(t)) < 0) low = t;
        else high = t;
      }
      fresh.set(key, spots.length);
      spots.push(spot(low));
      normals.push(unit(normals[from].map((v, m) => mix(v, normals[to][m], low))));
      side.push(-1);
    }
    return fresh.get(key);
  };
  for (let i = 0; i < index.length; i += 3) {
    const three = [index[i], index[i + 1], index[i + 2]],
      ring = [];
    three.forEach((a, m) => {
      const b = three[(m + 1) % 3];
      if (side[a] < 0) ring.push(a);
      if (side[a] < 0 !== side[b] < 0) ring.push(cross(a, b));
    });
    for (let m = 2; m < ring.length; m += 1) out.push(ring[0], ring[m - 1], ring[m]);
  }
  return { spots, normals, index: out };
}
// Without the points that nobody uses any more.
function tidy({ spots, normals, index }) {
  const now = new Map(),
    used = index.map((i) => {
      if (!now.has(i)) now.set(i, now.size);
      return now.get(i);
    }),
    order = [...now.keys()];
  return { spots: order.map((i) => spots[i]), normals: order.map((i) => normals[i]), index: used };
}
// How much light reaches a point: dark in folds, under the chin and round the eyes.
export function shade(shape, p, n, reach = 0.5) {
  let dark = 0,
    weight = 1;
  for (let i = 1; i <= 6; i += 1) {
    const d = (reach * i * i) / 36 + 0.015;
    dark += (weight * Math.max(0, d - shape(p.map((v, m) => v + n[m] * d)))) / d;
    weight *= 0.72;
  }
  return clamp(1 - dark * 0.42, 0.12, 1);
}
// The middle of the colours round a point. Without it a thin line has steps, because it falls between two points.
function soft(colour, p, n, cell) {
  const a = unit(Math.abs(n[1]) < 0.8 ? [n[2], 0, -n[0]] : [0, -n[2], n[1]]),
    b = [n[1] * a[2] - n[2] * a[1], n[2] * a[0] - n[0] * a[2], n[0] * a[1] - n[1] * a[0]],
    sum = colour(p, n).map((v) => v * 1.5);
  let all = 1.5;
  for (const [far, many] of [
    [0.45, 6],
    [0.95, 9],
  ])
    for (let i = 0; i < many; i += 1) {
      const t = (i / many) * Math.PI * 2 + far,
        x = Math.cos(t) * far * cell,
        y = Math.sin(t) * far * cell,
        c = colour(
          p.map((v, m) => v + a[m] * x + b[m] * y),
          n,
        );
      for (let m = 0; m < 3; m += 1) sum[m] += c[m];
      all += 1;
    }
  return sum.map((v) => v / all);
}
// One part of a head: { name, kind, at, shape, colour, fur, comb, cell, low, high, around }.
// It is modelled where it sits in the head; `at` is the hinge it turns about.
export function part({
  name,
  kind = 'skin',
  at = [0, 0, 0],
  shape,
  colour,
  fur = () => 0,
  comb = null,
  jaw = () => 0, // how much of it goes down with his jaw
  cell = 0.045,
  low = [-1.9, -1.9, -1.9],
  high = [1.9, 2.3, 1.7],
  around = null,
  reach = 0.5,
  without = null, // (p, n) => what nobody has to see
  trims, // where its skin is cut with a clean edge: [(p) => below nothing where it stays]
  back, // nothing is made behind this; a head that is seen from all sides says -9
}) {
  const made = skin(shape, { low, high, cell, without, back, trims }),
    all = around ? (p) => Math.min(shape(p), around(p)) : shape,
    n = made.spots.length,
    out = {
      name,
      kind,
      at,
      spots: new Float32Array(n * 3),
      normals: new Float32Array(n * 3),
      colours: new Float32Array(n * 3),
      light: new Float32Array(n),
      jaw: new Float32Array(n),
      fur: new Float32Array(n),
      comb: new Float32Array(n * 3),
      index: made.index,
    };
  if (!n) throw new Error(`${name} has no skin`);
  for (let i = 0; i < n; i += 1) {
    const p = made.spots[i],
      q = made.normals[i],
      way = comb ? comb(p, q) : [0, -1, 0],
      along = way[0] * q[0] + way[1] * q[1] + way[2] * q[2],
      flat = way.map((v, m) => v - q[m] * along),
      long = Math.hypot(...flat);
    out.spots.set(
      p.map((v, m) => v - at[m]),
      i * 3,
    );
    out.normals.set(q, i * 3);
    out.colours.set(kind === 'fur' ? colour(p, q) : soft(colour, p, q, cell), i * 3);
    out.light[i] = shade(all, p, q, reach);
    out.jaw[i] = clamp(jaw(p, q));
    out.fur[i] = clamp(fur(p, q), 0, 0.5);
    out.comb.set(long > 1e-4 ? flat.map((v) => (v / long) * Math.min(1, long * 3)) : [0, 0, 0], i * 3);
  }
  return out;
}
// All parts in one file: a line of words that says what is where, and then the numbers, as small as they can be.
export function pack(parts, more = {}) {
  const list = [],
    blocks = [];
  let size = 0;
  const put = (array) => {
    const from = size,
      bytes = Buffer.from(array.buffer, array.byteOffset, array.byteLength),
      rest = (4 - (bytes.length % 4)) % 4;
    blocks.push(bytes, Buffer.alloc(rest));
    size += bytes.length + rest;
    return from;
  };
  for (const one of parts) {
    const n = one.light.length,
      big = Math.max(...one.spots.reduce((m, v) => [Math.max(m[0], Math.abs(v))], [0])) / 32767;
    if (n > 65535) throw new Error(`${one.name} has too many points`);
    const signed = (list3) => {
      const a = new Int8Array(n * 4);
      for (let i = 0; i < n; i += 1)
        for (let m = 0; m < 3; m += 1) a[i * 4 + m] = Math.round(clamp(list3[i * 3 + m], -1, 1) * 127);
      return a;
    };
    const spots = new Int16Array(n * 4),
      tint = new Uint8Array(n * 4),
      coat = signed(one.comb),
      ways = signed(one.normals);
    for (let i = 0; i < n; i += 1) {
      for (let m = 0; m < 3; m += 1) {
        spots[i * 4 + m] = Math.round(one.spots[i * 3 + m] / big);
        // Kept as the square root: dark colours need the finer steps.
        tint[i * 4 + m] = Math.round(Math.sqrt(clamp(one.colours[i * 3 + m])) * 255);
      }
      tint[i * 4 + 3] = Math.round(one.light[i] * 255);
      coat[i * 4 + 3] = Math.round((one.fur[i] / 0.5) * 127);
      ways[i * 4 + 3] = Math.round(one.jaw[i] * 127);
    }
    list.push({
      name: one.name,
      kind: one.kind,
      at: one.at,
      n,
      big,
      spots: put(spots),
      normals: put(ways),
      tint: put(tint),
      coat: put(coat),
      index: put(Uint16Array.from(one.index)),
      corners: one.index.length,
    });
  }
  let words = JSON.stringify({ ...more, parts: list });
  words += ' '.repeat((4 - ((Buffer.byteLength(words) + 4) % 4)) % 4);
  const head = Buffer.alloc(4);
  head.writeUInt32LE(Buffer.byteLength(words));
  return Buffer.concat([head, Buffer.from(words), ...blocks]);
}
