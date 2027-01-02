// Soft clay: round lumps melt into one smooth skin, with colours that fade into each other like on a painted toy.
// A lump is an egg { at, r: [x, y, z], turn } or a limb { from, to, thick: [a, b] }, with its `colour` and how far it
// melts into the others (`melt`). `paint` colours the skin inside an egg without changing its shape.
import { BufferAttribute, BufferGeometry, Color } from 'three';

const known = new Map(); // the same animal in the next game does not have to be made again
const mix = (a, b, t) => a + (b - a) * t,
  clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

function ready(lump) {
  const c = new Color(lump.colour),
    base = { rgb: [c.r, c.g, c.b], melt: lump.melt ?? 0.1, soft: lump.soft ?? 0.16 };
  if (lump.from) {
    const [ax, ay, az] = lump.from,
      [dx, dy, dz] = lump.to.map((v, n) => v - lump.from[n]),
      [ra, rb] = lump.thick;
    return { ...base, limb: true, a: lump.from, b: lump.to, ax, ay, az, dx, dy, dz, long2: dx * dx + dy * dy + dz * dz, ra, rb };
  }
  const [ax, ay, az] = lump.at,
    [rx, ry, rz] = lump.r,
    turn = lump.turn ?? 0;
  return {
    ...base,
    at: lump.at,
    r: lump.r,
    ax,
    ay,
    az,
    rx,
    ry,
    rz,
    least: Math.min(rx, ry, rz),
    cos: Math.cos(turn),
    sin: Math.sin(turn),
  };
}
// How far a point is from the skin of a lump. Inside it is less than nothing. This is asked a hundred thousand times for
// one animal, so it is written out plainly: `Math.hypot` and lists would make every game open twice as slowly.
function far(l, x, y, z) {
  if (l.limb) {
    const px = x - l.ax,
      py = y - l.ay,
      pz = z - l.az,
      t = clamp((px * l.dx + py * l.dy + pz * l.dz) / l.long2),
      qx = px - l.dx * t,
      qy = py - l.dy * t,
      qz = pz - l.dz * t;
    return Math.sqrt(qx * qx + qy * qy + qz * qz) - (l.ra + (l.rb - l.ra) * t);
  }
  const px = x - l.ax,
    py = y - l.ay,
    qx = (px * l.cos + py * l.sin) / l.rx,
    qy = (py * l.cos - px * l.sin) / l.ry,
    qz = (z - l.az) / l.rz,
    sx = qx / l.rx,
    sy = qy / l.ry,
    sz = qz / l.rz,
    near = Math.sqrt(qx * qx + qy * qy + qz * qz),
    slope = Math.sqrt(sx * sx + sy * sy + sz * sz);
  return slope < 1e-6 ? -l.least : (near * (near - 1)) / slope;
}
function skinAt(lumps, x, y, z, tint) {
  let d = far(lumps[0], x, y, z);
  if (tint) for (let n = 0; n < 3; n += 1) tint[n] = lumps[0].rgb[n];
  for (let i = 1; i < lumps.length; i += 1) {
    const l = lumps[i],
      e = far(l, x, y, z),
      h = clamp(0.5 + (0.5 * (d - e)) / l.melt);
    if (h > 0) d = d + (e - d) * h - l.melt * h * (1 - h);
    if (tint && h > 0) for (let n = 0; n < 3; n += 1) tint[n] = mix(tint[n], l.rgb[n], h);
  }
  return d;
}
function make(lumps, paint, cell) {
  const all = lumps.map(ready),
    coats = paint.map(ready),
    low = [Infinity, Infinity, Infinity],
    high = [-Infinity, -Infinity, -Infinity];
  for (const l of all)
    for (let n = 0; n < 3; n += 1) {
      const reach = l.limb ? 0 : Math.max(...l.r);
      for (const [p, r] of l.limb
        ? [
            [l.a, l.ra],
            [l.b, l.rb],
          ]
        : [[l.at, l.sin ? reach : l.r[n]]]) {
        low[n] = Math.min(low[n], p[n] - r - cell * 2);
        high[n] = Math.max(high[n], p[n] + r + cell * 2);
      }
    }
  const [nx, ny, nz] = low.map((v, n) => Math.ceil((high[n] - v) / cell) + 1),
    at = (i, j, k) => (k * ny + j) * nx + i,
    field = new Float32Array(nx * ny * nz);
  // Block by block: far from the skin one look is enough for the whole block, and there is nothing to make in it.
  const B = 4,
    calm = cell * B * 1.5,
    slice = nx * ny,
    busy = [];
  for (let k = 0; k < nz; k += B)
    for (let j = 0; j < ny; j += B)
      for (let i = 0; i < nx; i += B) {
        const mid = skinAt(all, low[0] + (i + 1.5) * cell, low[1] + (j + 1.5) * cell, low[2] + (k + 1.5) * cell),
          same = Math.abs(mid) > calm,
          c1 = Math.min(nz, k + B),
          b1 = Math.min(ny, j + B),
          a1 = Math.min(nx, i + B);
        if (!same) busy.push(i, j, k);
        for (let c = k; c < c1; c += 1)
          for (let b = j; b < b1; b += 1)
            for (let a = i, n = at(i, b, c); a < a1; a += 1, n += 1)
              field[n] = same ? mid : skinAt(all, low[0] + a * cell, low[1] + b * cell, low[2] + c * cell);
      }
  // One point in every box that the skin goes through, in the middle of where it goes through the edges.
  const spots = [],
    normals = [],
    colours = [],
    index = [],
    of = new Int32Array(nx * ny * nz).fill(-1),
    tint = [0, 0, 0],
    e = 0.012;
  let x = 0,
    y = 0,
    z = 0,
    many = 0;
  // An edge of a box, from a corner (x, y, z are 0 or 1) in one direction.
  const edge = (v, w, cx, cy, cz, way) => {
    if (v < 0 === w < 0) return;
    const t = v / (v - w);
    x += way === 0 ? t : cx;
    y += way === 1 ? t : cy;
    z += way === 2 ? t : cz;
    many += 1;
  };
  const box = (i, j, k) => {
    const o = at(i, j, k),
      a = field[o],
      b = field[o + 1],
      c = field[o + nx],
      d = field[o + nx + 1],
      f = field[o + slice],
      g = field[o + slice + 1],
      h = field[o + slice + nx],
      l = field[o + slice + nx + 1],
      inside = a < 0;
    if (
      inside === b < 0 &&
      inside === c < 0 &&
      inside === d < 0 &&
      inside === f < 0 &&
      inside === g < 0 &&
      inside === h < 0 &&
      inside === l < 0
    )
      return;
    x = y = z = many = 0;
    edge(a, b, 0, 0, 0, 0);
    edge(a, c, 0, 0, 0, 1);
    edge(a, f, 0, 0, 0, 2);
    edge(b, d, 1, 0, 0, 1);
    edge(b, g, 1, 0, 0, 2);
    edge(c, d, 0, 1, 0, 0);
    edge(c, h, 0, 1, 0, 2);
    edge(d, l, 1, 1, 0, 2);
    edge(f, g, 0, 0, 1, 0);
    edge(f, h, 0, 0, 1, 1);
    edge(g, l, 1, 0, 1, 1);
    edge(h, l, 0, 1, 1, 0);
    let px = low[0] + (i + x / many) * cell,
      py = low[1] + (j + y / many) * cell,
      pz = low[2] + (k + z / many) * cell,
      vx = skinAt(all, px + e, py, pz) - skinAt(all, px - e, py, pz),
      vy = skinAt(all, px, py + e, pz) - skinAt(all, px, py - e, pz),
      vz = skinAt(all, px, py, pz + e) - skinAt(all, px, py, pz - e);
    const long = Math.sqrt(vx * vx + vy * vy + vz * vz) || 1,
      off = skinAt(all, px, py, pz);
    vx /= long;
    vy /= long;
    vz /= long;
    // Exactly onto the skin, so that nothing looks like steps.
    px -= vx * off;
    py -= vy * off;
    pz -= vz * off;
    skinAt(all, px, py, pz, tint);
    for (const coat of coats) {
      const m = clamp(0.5 - far(coat, px, py, pz) / coat.soft),
        s = m * m * (3 - 2 * m);
      if (s > 0) for (let n = 0; n < 3; n += 1) tint[n] = mix(tint[n], coat.rgb[n], s);
    }
    of[o] = spots.length / 3;
    spots.push(px, py, pz);
    normals.push(vx, vy, vz);
    colours.push(tint[0], tint[1], tint[2]);
  };
  for (let n = 0; n < busy.length; n += 3) {
    const [i, j, k] = [busy[n], busy[n + 1], busy[n + 2]];
    for (let c = k; c < Math.min(nz - 1, k + B); c += 1)
      for (let b = j; b < Math.min(ny - 1, j + B); b += 1) for (let a = i; a < Math.min(nx - 1, i + B); a += 1) box(a, b, c);
  }
  const quad = (a, b, c, d, turn) => index.push(...(turn ? [a, c, b, b, c, d] : [a, b, c, b, d, c]));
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
  return { spots: new Float32Array(spots), normals: new Float32Array(normals), colours: new Float32Array(colours), index };
}
export function sculptShape(id, lumps, paint = [], cell = 0.052) {
  const name = `${id}-${cell}`;
  if (!known.has(name)) known.set(name, make(lumps, paint, cell));
  const { spots, normals, colours, index } = known.get(name),
    shape = new BufferGeometry();
  shape.setAttribute('position', new BufferAttribute(spots.slice(), 3));
  shape.setAttribute('normal', new BufferAttribute(normals.slice(), 3));
  shape.setAttribute('color', new BufferAttribute(colours.slice(), 3));
  shape.setIndex(index);
  shape.userData.painted = true; // `bake` keeps these colours
  return shape;
}
// Puts it into a group. `k` is a kit of shapes; a kit for scenery makes it from fewer points.
export const sculpt = (k, group, id, lumps, paint, cell = 0.052) =>
  k.put(
    group,
    k.shape(`clay-${id}`, () => sculptShape(id, lumps, paint, k.simple ? cell * 1.7 : cell)),
    '#ffffff',
    0,
    0,
    0,
  );
