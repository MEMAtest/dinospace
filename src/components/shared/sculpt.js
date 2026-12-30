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
  if (lump.from) return { ...base, limb: true, a: lump.from, b: lump.to, ra: lump.thick[0], rb: lump.thick[1] };
  return { ...base, at: lump.at, r: lump.r, cos: Math.cos(lump.turn ?? 0), sin: Math.sin(lump.turn ?? 0) };
}
// How far a point is from the skin of a lump. Inside it is less than nothing.
function far(l, x, y, z) {
  if (l.limb) {
    const [ax, ay, az] = l.a,
      dx = l.b[0] - ax,
      dy = l.b[1] - ay,
      dz = l.b[2] - az,
      t = clamp(((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / (dx * dx + dy * dy + dz * dz));
    return Math.hypot(x - ax - dx * t, y - ay - dy * t, z - az - dz * t) - mix(l.ra, l.rb, t);
  }
  const px = x - l.at[0],
    py = y - l.at[1],
    pz = z - l.at[2],
    qx = px * l.cos + py * l.sin,
    qy = py * l.cos - px * l.sin,
    [rx, ry, rz] = l.r,
    near = Math.hypot(qx / rx, qy / ry, pz / rz),
    slope = Math.hypot(qx / (rx * rx), qy / (ry * ry), pz / (rz * rz));
  return slope < 1e-6 ? -Math.min(rx, ry, rz) : (near * (near - 1)) / slope;
}
function skinAt(lumps, x, y, z, tint) {
  let d = far(lumps[0], x, y, z);
  if (tint) for (let n = 0; n < 3; n += 1) tint[n] = lumps[0].rgb[n];
  for (let i = 1; i < lumps.length; i += 1) {
    const l = lumps[i],
      e = far(l, x, y, z),
      h = clamp(0.5 + (0.5 * (d - e)) / l.melt);
    d = mix(d, e, h) - l.melt * h * (1 - h);
    if (tint) for (let n = 0; n < 3; n += 1) tint[n] = mix(tint[n], l.rgb[n], h);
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
  // Block by block: far from the skin one look is enough for the whole block.
  const B = 4,
    calm = cell * B * 1.5;
  for (let k = 0; k < nz; k += B)
    for (let j = 0; j < ny; j += B)
      for (let i = 0; i < nx; i += B) {
        const mid = skinAt(all, low[0] + (i + 1.5) * cell, low[1] + (j + 1.5) * cell, low[2] + (k + 1.5) * cell),
          same = Math.abs(mid) > calm;
        for (let c = k; c < Math.min(nz, k + B); c += 1)
          for (let b = j; b < Math.min(ny, j + B); b += 1)
            for (let a = i; a < Math.min(nx, i + B); a += 1)
              field[at(a, b, c)] = same ? mid : skinAt(all, low[0] + a * cell, low[1] + b * cell, low[2] + c * cell);
      }
  // One point in every box that the skin goes through, in the middle of where it goes through the edges.
  const spots = [],
    normals = [],
    colours = [],
    index = [],
    of = new Int32Array(nx * ny * nz).fill(-1),
    tint = [0, 0, 0];
  for (let k = 0; k < nz - 1; k += 1)
    for (let j = 0; j < ny - 1; j += 1)
      for (let i = 0; i < nx - 1; i += 1) {
        let x = 0,
          y = 0,
          z = 0,
          many = 0;
        for (let c = 0; c < 8; c += 1) {
          const ci = c & 1,
            cj = (c >> 1) & 1,
            ck = c >> 2,
            v = field[at(i + ci, j + cj, k + ck)];
          for (const [di, dj, dk] of [
            [1, 0, 0],
            [0, 1, 0],
            [0, 0, 1],
          ]) {
            if (ci + di > 1 || cj + dj > 1 || ck + dk > 1) continue;
            const w = field[at(i + ci + di, j + cj + dj, k + ck + dk)];
            if (v < 0 === w < 0) continue;
            const t = v / (v - w);
            x += ci + di * t;
            y += cj + dj * t;
            z += ck + dk * t;
            many += 1;
          }
        }
        if (!many) continue;
        const p = [low[0] + (i + x / many) * cell, low[1] + (j + y / many) * cell, low[2] + (k + z / many) * cell],
          e = 0.012,
          n = [0, 1, 2].map((m) => {
            const a = [...p],
              b = [...p];
            a[m] += e;
            b[m] -= e;
            return skinAt(all, ...a) - skinAt(all, ...b);
          }),
          long = Math.hypot(...n) || 1;
        // Exactly onto the skin, so that nothing looks like steps.
        const off = skinAt(all, ...p);
        for (let m = 0; m < 3; m += 1) p[m] -= (n[m] / long) * off;
        skinAt(all, ...p, tint);
        for (const coat of coats) {
          const h = clamp(0.5 - far(coat, ...p) / coat.soft),
            s = h * h * (3 - 2 * h);
          for (let m = 0; m < 3; m += 1) tint[m] = mix(tint[m], coat.rgb[m], s);
        }
        of[at(i, j, k)] = spots.length / 3;
        spots.push(...p);
        normals.push(...n.map((v) => v / long));
        colours.push(...tint);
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
