// Sculpts an animal: soft shapes are melted into one skin, painted, given bones, and made small enough for a tablet.
import { MeshoptSimplifier } from 'three/examples/jsm/libs/meshopt_simplifier.module.js';

export const TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const step = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const rgb = (c) => (Array.isArray(c) ? c : [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)));
export const mix = (a, b, t) => { const p = rgb(a), q = rgb(b), u = clamp(t); return p.map((v, i) => v + (q[i] - v) * u); };
const hash = (x, y, z) => { let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), s = (t) => t * t * (3 - 2 * t), u = s(x - i), v = s(y - j), w = s(z - k), l = (a, b, t) => a + (b - a) * t, h = (a, b, c) => hash(i + a, j + b, k + c);
  return l(l(l(h(0, 0, 0), h(1, 0, 0), u), l(h(0, 1, 0), h(1, 1, 0), u), v), l(l(h(0, 0, 1), h(1, 0, 1), u), l(h(0, 1, 1), h(1, 1, 1), u), v), w);
}
// The nearest spot, and how far the next one is: giraffe patches, rosettes, scales.
export function cells(x, y, z, jitter = 0.8) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let one = 9, two = 9, id = 0;
  for (let a = -1; a < 2; a += 1) for (let b = -1; b < 2; b += 1) for (let c = -1; c < 2; c += 1) { const p = i + a, q = j + b, r = k + c, d = Math.hypot(p + 0.5 + (hash(p, q, r) - 0.5) * jitter - x, q + 0.5 + (hash(p + 91, q, r) - 0.5) * jitter - y, r + 0.5 + (hash(p, q + 57, r) - 0.5) * jitter - z); if (d < one) { two = one; one = d; id = hash(p, q, r + 33); } else if (d < two) two = d; }
  return { near: one, gap: two - one, id };
}
const curve = (list, t) => { const n = list.length - 1, f = clamp(t) * n, i = Math.min(n - 1, Math.floor(f)), u = f - i, at = (j) => list[clamp(j, 0, n)], [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; const one = (p, q, r, s) => 0.5 * (2 * q + (r - p) * u + (2 * p - 5 * q + 4 * r - s) * u * u + (3 * q - p - 3 * r + s) * u ** 3); return Array.isArray(a) ? a.map((_, m) => one(a[m], b[m], c[m], d[m])) : Math.max(0.004, one(a, b, c, d)); };
const smin = (a, b, k) => { if (k <= 0) return Math.min(a, b); const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const turnBy = ([a, b, c]) => { const [sx, cx, sy, cy, sz, cz] = [Math.sin(a), Math.cos(a), Math.sin(b), Math.cos(b), Math.sin(c), Math.cos(c)]; return [cy * cz, cx * sz + sx * sy * cz, sx * sz - cx * sy * cz, -cy * sz, cx * cz - sx * sy * sz, sx * cz + cx * sy * sz, sy, -sx * cy, cx * cy]; };

export function sculptor() {
  const prims = [], bones = [{ n: 'body', at: [0, 0, 0], up: -1 }], eyes = [], bits = [], lines = [];
  let paint = () => [160, 160, 160], ripple = null;
  const boneOf = (n) => { const i = bones.findIndex((b) => b.n === n); if (i < 0) throw Error(`no bone ${n}`); return i; };
  const add = (p, { bone = 'body', k = 0.08, tag = '', cut = false } = {}) => { prims.push({ ...p, bone: boneOf(bone), k, tag, cut }); };
  const s = {
    // A part that moves. `swing` is [axis, how far, how fast, when], as in the game.
    bone: (n, at, more = {}) => { bones.push({ n, at, ...more, up: boneOf(more.up ?? 'body') }); return n; },
    egg: (c, size, o = {}) => { const r = size.map((v) => v / 2), m = turnBy(o.turn ?? [0, 0, 0]), low = Math.min(...r); add({ mid: c, reach: Math.max(...r), d: (x, y, z) => { const a = x - c[0], b = y - c[1], e = z - c[2], p = m[0] * a + m[1] * b + m[2] * e, q = m[3] * a + m[4] * b + m[5] * e, w = m[6] * a + m[7] * b + m[8] * e, k0 = Math.hypot(p / r[0], q / r[1], w / r[2]), k1 = Math.hypot(p / r[0] ** 2, q / r[1] ** 2, w / r[2] ** 2); return k0 < 1e-6 ? -low : k0 * (k0 - 1) / k1; } }, o); },
    // A bending tube. `wide` squashes or widens it from side to side.
    tube: (points, radii, o = {}) => {
      const n = o.n ?? Math.max(3, (points.length - 1) * 5), wide = o.wide ?? 1, tall = o.tall ?? 1, line = [], fat = []; for (let i = 0; i <= n; i += 1) { line.push(curve(points, i / n)); fat.push(curve(radii, i / n)); }
      const mid = [0, 1, 2].map((a) => (Math.min(...line.map((p) => p[a])) + Math.max(...line.map((p) => p[a]))) / 2), reach = Math.max(...line.map((p, i) => Math.hypot(p[0] - mid[0], p[1] - mid[1], p[2] - mid[2]) + fat[i] * Math.max(1, wide, tall))), less = Math.min(1, wide, tall);
      add({ mid, reach, d: (x, y, z) => { const py = y / tall, pz = z / wide; let best = 1e9; for (let i = 0; i < n; i += 1) { const a = line[i], b = line[i + 1], ax = a[0], ay = a[1] / tall, az = a[2] / wide, bx = b[0] - ax, by = b[1] / tall - ay, bz = b[2] / wide - az, t = clamp(((x - ax) * bx + (py - ay) * by + (pz - az) * bz) / (bx * bx + by * by + bz * bz || 1)), d = Math.hypot(x - ax - bx * t, py - ay - by * t, pz - az - bz * t) - (fat[i] + (fat[i + 1] - fat[i]) * t); best = i ? smin(best, d, 0.012) : d; } return best * less; } }, o);
    },
    both: (run) => { run(-1); run(1); },
    // Eyes find the skin by themselves. `at` only has to be close.
    eye: (at, r, o = {}) => eyes.push({ at, r, bone: o.bone ?? 'head', iris: o.iris ?? '#3a2415', lid: o.lid ?? null, out: o.out ?? 0.42, pupil: o.pupil ?? 0.74, rim: o.rim ?? '#1b1512', big: o.big ?? 1.16 }),
    bit: (kind, bone, ...rest) => bits.push([kind, boneOf(bone), ...rest]),
    // A thin line drawn on the skin, such as a mouth.
    line: (bone, colour, points, fat) => lines.push([boneOf(bone), colour, points, fat]),
    paint: (run) => { paint = run; }, ripple: (run) => { ripple = run; },
  };
  // How far a point is from the skin.
  const field = (x, y, z) => {
    let d = 1e9;
    for (const p of prims) { const far = Math.hypot(x - p.mid[0], y - p.mid[1], z - p.mid[2]) - p.reach; if (p.cut) { if (far < p.k + 0.02) d = -smin(-d, p.d(x, y, z), p.k); } else if (far < d + p.k) d = d > 1e8 ? p.d(x, y, z) : smin(d, p.d(x, y, z), p.k); }
    return ripple ? d - ripple(x, y, z, d) : d;
  };
  const slope = (x, y, z, e = 0.004) => { const a = field(x + e, y, z) - field(x - e, y, z), b = field(x, y + e, z) - field(x, y - e, z), c = field(x, y, z + e) - field(x, y, z - e), l = Math.hypot(a, b, c) || 1; return [a / l, b / l, c / l]; };
  return { ...s, field, slope, prims, bones, eyes, bits, lines, painted: (...a) => paint(...a) };
}

// Turns the soft shapes into triangles.
function skin(one, h) {
  const { prims, field } = one, low = [9, 9, 9], high = [-9, -9, -9]; for (const p of prims) if (!p.cut) for (let a = 0; a < 3; a += 1) { low[a] = Math.min(low[a], p.mid[a] - p.reach - h * 3 - 0.02); high[a] = Math.max(high[a], p.mid[a] + p.reach + h * 3 + 0.02); }
  const B = 4, n = [0, 1, 2].map((a) => Math.ceil((high[a] - low[a]) / h / B) * B + 1), at = (i, j, k) => i + n[0] * (j + n[1] * k), v = new Float32Array(n[0] * n[1] * n[2]).fill(1);
  for (let k = 0; k < n[2] - 1; k += B) for (let j = 0; j < n[1] - 1; j += B) for (let i = 0; i < n[0] - 1; i += B) {
    const c = field(low[0] + (i + B / 2) * h, low[1] + (j + B / 2) * h, low[2] + (k + B / 2) * h), all = Math.abs(c) < h * B * 1.6;
    for (let c3 = 0; c3 <= B; c3 += 1) for (let b = 0; b <= B; b += 1) for (let a = 0; a <= B; a += 1) { const m = at(i + a, j + b, k + c3); if (all) v[m] = field(low[0] + (i + a) * h, low[1] + (j + b) * h, low[2] + (k + c3) * h); else if (v[m] === 1) v[m] = c < 0 ? -0.999 : 0.999; }
  }
  const id = new Int32Array(v.length).fill(-1), P = [], T = [];
  for (let k = 0; k < n[2] - 1; k += 1) for (let j = 0; j < n[1] - 1; j += 1) for (let i = 0; i < n[0] - 1; i += 1) {
    let mask = 0, x = 0, y = 0, z = 0, count = 0; const c = []; for (let m = 0; m < 8; m += 1) { const w = v[at(i + (m & 1), j + (m >> 1 & 1), k + (m >> 2))]; c.push(w); if (w < 0) mask |= 1 << m; }
    if (!mask || mask === 255) continue;
    for (let a = 0; a < 8; a += 1) for (const bit of [1, 2, 4]) if (!(a & bit)) { const b = a | bit; if ((c[a] < 0) !== (c[b] < 0)) { const t = c[a] / (c[a] - c[b]); x += (a & 1) + (bit === 1 ? t : 0); y += (a >> 1 & 1) + (bit === 2 ? t : 0); z += (a >> 2) + (bit === 4 ? t : 0); count += 1; } }
    id[at(i, j, k)] = P.length / 3; P.push(low[0] + (i + x / count) * h, low[1] + (j + y / count) * h, low[2] + (k + z / count) * h);
  }
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) T.push(a, c, b, a, d, c); else T.push(a, b, c, a, c, d); };
  for (let k = 1; k < n[2] - 1; k += 1) for (let j = 1; j < n[1] - 1; j += 1) for (let i = 1; i < n[0] - 1; i += 1) {
    const here = v[at(i, j, k)] < 0;
    if (here !== (v[at(i + 1, j, k)] < 0)) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !here);
    if (here !== (v[at(i, j + 1, k)] < 0)) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !here);
    if (here !== (v[at(i, j, k + 1)] < 0)) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !here);
  }
  // Settle every corner on the true skin.
  for (let i = 0; i < P.length; i += 3) for (let r = 0; r < 2; r += 1) { const d = clamp(field(P[i], P[i + 1], P[i + 2]), -h, h), g = one.slope(P[i], P[i + 1], P[i + 2]); for (let a = 0; a < 3; a += 1) P[i + a] -= g[a] * d * 0.8; }
  return { P: new Float32Array(P), T: new Uint32Array(T) };
}

// `most` is how many triangles it may have.
export async function finish(one, { h = 0.018, most = 6500, soft = 0.045, dark = 0.6 } = {}) {
  await MeshoptSimplifier.ready;
  const { P, T } = skin(one, h), n = P.length / 3, N = new Float32Array(n * 3), C = new Float32Array(n * 3), J = new Uint8Array(n * 2), W = new Uint8Array(n), { prims, bones, field } = one;
  for (let i = 0; i < n; i += 1) {
    const [x, y, z] = P.subarray(i * 3, i * 3 + 3), g = one.slope(x, y, z, h * 0.6); N.set(g, i * 3);
    const by = new Array(bones.length).fill(9), tags = {}; let best = 9, tag = '';
    for (const p of prims) { if (p.cut) continue; const d = p.d(x, y, z); by[p.bone] = Math.min(by[p.bone], d); if (p.tag) tags[p.tag] = Math.min(tags[p.tag] ?? 9, d); if (d < best) { best = d; tag = p.tag; } }
    const power = by.map((d) => Math.exp(-(d - best) / soft)), order = power.map((_, b) => b).sort((a, b) => power[b] - power[a]), [a, b = 0] = order, w = power[a] / (power[a] + power[b]); J[i * 2] = a; J[i * 2 + 1] = b; W[i] = Math.round(w * 255);
    // Folds and undersides are a little darker, as they are on a real animal.
    let shade = 0; for (const [q, e] of [[1, 0.05], [0.7, 0.12], [0.45, 0.24]]) shade += q * clamp((e - field(x + g[0] * e, y + g[1] * e, z + g[2] * e)) / e); const lit = 1 - dark * clamp(shade / 2.15);
    const c = rgb(one.painted({ x, y, z, n: g, tag, side: Math.abs(z), on: (t, s = 0.03) => clamp(Math.exp(-((tags[t] ?? 9) - best) / s) * 1.6 - 0.3), bone: bones[a].n })); for (let m = 0; m < 3; m += 1) C[i * 3 + m] = clamp(c[m] * lit / 255);
  }
  const extra = new Float32Array(n * 6); for (let i = 0; i < n; i += 1) { extra.set(C.subarray(i * 3, i * 3 + 3), i * 6); extra.set(N.subarray(i * 3, i * 3 + 3), i * 6 + 3); }
  const [index, error] = MeshoptSimplifier.simplifyWithAttributes(T, P, 3, extra, 6, [1.1, 1.1, 1.1, 0.25, 0.25, 0.25], null, most * 3, 0.06, []);
  const now = new Map(), I = []; for (const v of index) { if (!now.has(v)) now.set(v, now.size); I.push(now.get(v)); } const keep = [...now.keys()];
  const eyes = one.eyes.map((e) => { let [x, y, z] = e.at; for (let r = 0; r < 14; r += 1) { const d = field(x, y, z), g = one.slope(x, y, z); x -= g[0] * d * 0.8; y -= g[1] * d * 0.8; z -= g[2] * d * 0.8; } const g = one.slope(x, y, z, 0.02), back = e.r * (1 - e.out); return { r: e.r, b: bones.findIndex((b) => b.n === e.bone), at: [x - g[0] * back, y - g[1] * back, z - g[2] * back].map((v) => +v.toFixed(3)), to: g.map((v) => +v.toFixed(3)), iris: e.iris, lid: e.lid, pupil: e.pupil, rim: e.rim, big: e.big }; });
  const onSkin = (p, out) => { let [x, y, z] = p; for (let r = 0; r < 14; r += 1) { const d = field(x, y, z) - out, g = one.slope(x, y, z); x -= g[0] * d * 0.8; y -= g[1] * d * 0.8; z -= g[2] * d * 0.8; } return [x, y, z].map((v) => +v.toFixed(3)); };
  const bits = [...one.bits, ...one.lines.map(([b, colour, points, fat]) => ['hose', b, colour, Array.from({ length: 9 }, (_, i) => onSkin(curve(points, i / 8), 0)), [fat * 0.4, fat, fat, fat * 0.4]])];
  return { P, N, C, J, W, keep, I, eyes, bits, bones: bones.map(({ n: name, ...b }) => ({ ...b, n: name })), error, full: T.length / 3 };
}

// Packs it small: every column is stored as steps from the one before.
export function pack(made) {
  const { keep, I } = made, low = [9, 9, 9], high = [-9, -9, -9]; for (const v of keep) for (let a = 0; a < 3; a += 1) { low[a] = Math.min(low[a], made.P[v * 3 + a]); high[a] = Math.max(high[a], made.P[v * 3 + a]); }
  const n = keep.length, bytes = [], wide = (list) => { let last = 0; const a = [], b = []; for (const v of list) { const d = (v - last) & 65535; last = v; const zig = ((d << 1) ^ (d & 32768 ? 65535 : 0)) & 65535; a.push(zig & 255); b.push(zig >> 8); } bytes.push(...a, ...b); }, thin = (list) => { let last = 0; for (const v of list) { bytes.push((v - last) & 255); last = v; } };
  for (let a = 0; a < 3; a += 1) wide(keep.map((v) => Math.round((made.P[v * 3 + a] - low[a]) / (high[a] - low[a]) * 4095)));
  for (let a = 0; a < 3; a += 1) thin(keep.map((v) => Math.round(made.N[v * 3 + a] * 42) & 255));
  for (let a = 0; a < 3; a += 1) thin(keep.map((v) => Math.round(made.C[v * 3 + a] * 127)));
  for (let a = 0; a < 2; a += 1) thin(keep.map((v) => made.J[v * 2 + a])); thin(keep.map((v) => made.W[v])); wide(I);
  const num = (v) => +v.toFixed(4); return { bytes: new Uint8Array(bytes), about: { v: n, t: I.length, low: low.map(num), high: high.map(num), bones: made.bones, eyes: made.eyes, bits: made.bits } };
}
