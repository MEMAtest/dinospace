import { leg } from './land.mjs';
import { cells, mix, noise, step } from './sculpt.mjs';

// The dinosaurs of Dino Rescue and Dino Park. They face +x and stand on y = 0.

// Skin: back colour, belly colour, markings, and small soft scales.
function hide({ back, belly, mark, stripes = 0, spots = 0, fade = [-0.55, 0.05], claw = '#3a322c', more = null }) {
  return (p) => {
    const { x, y, z, n, tag, on } = p;
    if (tag === 'claw') return claw;
    if (tag === 'horn') return mix('#f3e6c8', '#c9b48c', noise(x * 9, y * 9, z * 9));
    let c = mix(back, mix(back, '#1c2a1a', 0.35), noise(x * 3, y * 3, z * 3) * 0.6);
    if (stripes) {
      const s = Math.sin(x * stripes + noise(x * 2, y * 2, z * 2) * 2.4);
      c = mix(c, mark, step(0.45, 0.8, s) * step(-0.35, 0.35, n[1]) * 0.85);
    }
    if (spots) {
      const s = cells(x * spots, y * spots, z * spots);
      c = mix(c, mark, step(0.36, 0.26, s.near) * step(-0.3, 0.3, n[1]) * 0.8);
    }
    c = mix(c, belly, step(fade[1], fade[0], n[1]) * (1 - on('leg') * 0.6));
    const scale = cells(x * 15, y * 15, z * 15, 0.7);
    c = mix(c, '#0f1a12', step(0.12, 0.0, scale.gap) * 0.16);
    return more ? more(p, c) : c;
  };
}
const swish = (s, at, at2) => {
  s.bone('tail', at, { swing: ['y', 0.13, 1.7, 0] });
  s.bone('tail2', at2, { swing: ['y', 0.2, 1.7, 0.9], up: 'tail' });
};
// Three toes with claws.
const toes = (s, bone, [x, , z], w, long = 1) => {
  s.egg([x + w * 0.2, w * 0.34, z], [w * 1.5, w * 0.72, w * 1.3], { bone, k: 0.06, tag: 'leg' });
  for (const d of [-0.42, 0, 0.42]) {
    const out = w * (0.95 - Math.abs(d) * 0.3) * long;
    s.egg([x + out * 0.72, w * 0.24, z + d * w * 1.15], [w * 0.95 * long, w * 0.46, w * 0.44], { bone, k: 0.035, tag: 'leg', turn: [0, -d * 0.7, 0] });
    s.egg([x + out * 1.2, w * 0.17, z + d * w * 1.5], [w * 0.4, w * 0.26, w * 0.24], { bone, k: 0.012, tag: 'claw', turn: [0, -d * 0.7, 0] });
  }
};
// A round foot with toenails, for the heavy plant eaters.
const stump = (s, bone, [x, , z], w) => {
  s.tube([[x, w * 0.95, z], [x + w * 0.08, w * 0.24, z]], [w * 0.52, w * 0.62], { bone, k: 0.05, tag: 'leg', n: 2 });
  s.egg([x, -0.05, z], [w * 3, 0.1, w * 3], { bone, cut: true, k: 0.01 });
  for (const d of [-0.36, 0, 0.36]) s.egg([x + w * (0.6 - Math.abs(d) * 0.25), w * 0.17, z + d * w], [w * 0.24, w * 0.3, w * 0.28], { bone, k: 0.012, tag: 'claw' });
};
const four = (s, front, back, w) => s.both((d) => {
  const f = leg(s, `f${d}`, d, ...front, { front: true, by: 0.32, fold: 0.5 }), b = leg(s, `b${d}`, d, ...back, { by: 0.32, fold: 0.45 });
  stump(s, `f${d}2`, f.at(-1), w); stump(s, `b${d}2`, b.at(-1), w * 1.08);
});
const two = (s, back, w, long) => s.both((d) => { const b = leg(s, `b${d}`, d, ...back, { by: 0.46, fold: 0.6 }); toes(s, `b${d}2`, b.at(-1), w, long); });
const arm = (s, d, from, mid, end, r) => {
  s.bone(`a${d}`, [from[0], from[1], d * from[2]], { swing: ['z', 0.18, 2.2, d], arm: 1 });
  s.tube([[from[0], from[1], d * from[2]], [mid[0], mid[1], d * mid[2]], [end[0], end[1], d * end[2]]], [r, r * 0.72, r * 0.6], { bone: `a${d}`, k: 0.05, tag: 'leg' });
  for (const t of [-0.5, 0.5]) s.egg([end[0] + r * 0.6, end[1] - r * 0.5, d * end[2] + t * r], [r * 1.1, r * 0.55, r * 0.5], { bone: `a${d}`, k: 0.012, tag: 'claw', turn: [0, 0, -0.7] });
};
const teeth = (s, list, size = 0.07) => list.forEach(([x, y, z]) => s.both((d) => s.bit('egg', 'head', '#fffaf0', [x, y, d * z], [size * 0.62, size, size * 0.55])));
const nostrils = (s, x, y, z) => s.both((d) => s.line('head', '#2a211d', [[x + 0.012, y - 0.008, d * z], [x, y, d * z], [x - 0.03, y + 0.008, d * (z + 0.008)]], 0.017));

// Big meat eaters share a shape: two strong legs, a long tail, small arms and a big head.
const hunter = (s, { sail = 0, slim = 1, snout = 1, head = 1, long = 1, baby = 0 }) => {
  const g = head;
  swish(s, [-0.75, 1.3, 0], [-1.5 * long, 1.34, 0]);
  s.tube([[-0.7, 1.3, 0], [-0.2, 1.27, 0], [0.25, 1.34, 0], [0.62, 1.55, 0]], [0.31 * slim, 0.43 * slim, 0.42 * slim, 0.32 * slim], { wide: 0.86, tag: 'body', k: 0.12 });
  s.tube([[-0.6, 1.3, 0], [-1.05, 1.3, 0], [-1.55 * long, 1.34, 0]], [0.32 * slim, 0.22 * slim, 0.14 * slim], { bone: 'tail', k: 0.12, wide: 0.85, tag: 'body' });
  s.tube([[-1.5 * long, 1.34, 0], [-1.95 * long, 1.42, 0], [-2.4 * long, 1.56, 0]], [0.14 * slim, 0.08 * slim, 0.025], { bone: 'tail2', k: 0.05, wide: 0.85, tag: 'body' });
  two(s, [[[-0.12, 1.22], [0.12, 0.8], [-0.2, 0.44], [-0.02, 0.12]], [0.3 * slim, 0.22 * slim, 0.105, 0.1], [0.17, 0.27, 0.27, 0.27]], 0.22);
  s.both((d) => arm(s, d, [0.6, 1.36, 0.22], [0.76, 1.16, 0.3], [0.92, 1.2, 0.27], baby ? 0.07 : 0.075));
  s.bone('head', [0.72, 1.72, 0], { swing: ['z', 0.06, 1.4, 0] });
  const H = (x, y, z) => [1.12 + (x - 1.12) * g, 2.04 + (y - 2.04) * g, z * g], S = (...v) => v.map((n) => n * g);
  s.tube([[0.52, 1.5, 0], [0.8, 1.78, 0], H(1.02, 2.0, 0)], [0.32 * slim, 0.25, 0.23 * g], { bone: 'head', k: 0.14, wide: 0.86, tag: 'body' });
  s.egg(H(1.1, 2.08, 0), S(0.62, 0.5, 0.46), { bone: 'head', k: 0.08, tag: 'head' });
  s.egg(H(1.38 + 0.08 * (snout - 1), 2.03, 0), S(0.66 * snout, 0.32, 0.34), { bone: 'head', k: 0.09, tag: 'head' });
  s.egg(H(1.3 + 0.06 * (snout - 1), 1.86, 0), S(0.72 * snout, 0.2, 0.31), { bone: 'head', k: 0.03, tag: 'jaw' });
  s.both((d) => s.egg(H(1.16, 2.25, d * 0.15), S(0.26, 0.12, 0.11), { bone: 'head', k: 0.05, tag: 'head' }));
  const far = 1.38 + 0.33 * snout + 0.08 * (snout - 1);
  s.both((d) => { s.eye(H(1.2, 2.17, d * 0.24), 0.075 * g * (baby ? 1.3 : 1), { iris: '#f0a92a', pupil: 0.62, big: 1.12 }); s.line('head', '#2b1d1a', [H(far - 0.05, 1.93, d * 0.07), H(1.42, 1.915, d * 0.165), H(1.22, 1.9, d * 0.2), H(1.06, 1.97, d * 0.215)], 0.016); });
  nostrils(s, ...H(far - 0.06, 2.08, 0.07));
  teeth(s, [H(far - 0.12, 1.905, 0.1), H(far - 0.24, 1.895, 0.14), H(far - 0.36, 1.89, 0.165)], 0.075 * g);
  if (sail) for (let i = 0; i < 11; i += 1) { const t = i / 10, up = Math.sin(t * Math.PI) ** 0.7; s.tube([[-0.62 + t * 1.12, 1.4, 0], [-0.64 + t * 1.12, 1.6 + up * sail * 0.45, 0], [-0.66 + t * 1.12, 1.66 + up * sail * 0.9, 0]], [0.13, 0.11, 0.06], { k: 0.09, wide: 0.42, tag: 'sail' }); }
};

export const DINO = {
  trex: { coat: 'hide', h: 0.02, most: 6500, make(s) {
    hunter(s, { head: 1.14 });
    s.paint(hide({ back: '#5da83c', belly: '#e9e7ae', mark: '#2f6f2b', stripes: 7 }));
  } },
  babyrex: { coat: 'hide', h: 0.02, most: 5000, make(s) {
    hunter(s, { head: 1.32, long: 0.8, slim: 0.92, snout: 0.82, baby: 1 });
    s.paint(hide({ back: '#8fd04a', belly: '#f6f2c2', mark: '#4f9a35', stripes: 8 }));
  } },
  spino: { coat: 'hide', h: 0.02, most: 7000, make(s) {
    hunter(s, { sail: 0.85, slim: 0.86, snout: 1.42, head: 0.92, long: 1.05 });
    s.paint(hide({ back: '#c9683a', belly: '#f7dfae', mark: '#7e3526', stripes: 7, more: ({ y, x, tag, on }, c) => (tag === 'sail' || on('sail') > 0.6 ? mix(mix('#e2552f', '#ffc04d', step(1.6, 2.3, y)), '#8c2b2b', step(0.7, 0.95, Math.sin(x * 26)) * 0.6) : c) }));
  } },
  raptor: { coat: 'hide', h: 0.018, most: 6000, make(s) {
    swish(s, [-0.5, 1.02, 0], [-1.15, 1.08, 0]);
    s.tube([[-0.5, 1.02, 0], [-0.1, 1, 0], [0.26, 1.08, 0], [0.5, 1.28, 0]], [0.19, 0.26, 0.25, 0.17], { wide: 0.82, tag: 'body', k: 0.1 });
    s.tube([[-0.4, 1.02, 0], [-0.8, 1.04, 0], [-1.2, 1.08, 0]], [0.2, 0.12, 0.08], { bone: 'tail', k: 0.1, tag: 'body' });
    s.tube([[-1.15, 1.08, 0], [-1.6, 1.16, 0], [-2.05, 1.26, 0]], [0.08, 0.05, 0.02], { bone: 'tail2', k: 0.04, tag: 'body' });
    two(s, [[[-0.08, 0.98], [0.14, 0.66], [-0.16, 0.36], [0, 0.09]], [0.2, 0.13, 0.06, 0.058], [0.11, 0.18, 0.18, 0.18]], 0.14, 1.2);
    s.both((d) => { s.egg([0.1, 0.22, d * 0.11], [0.07, 0.17, 0.05], { bone: `b${d}2`, k: 0.012, tag: 'claw', turn: [0, 0, 0.5] }); arm(s, d, [0.42, 1.08, 0.14], [0.52, 0.84, 0.2], [0.76, 0.86, 0.18], 0.058); });
    s.bone('head', [0.56, 1.42, 0], { swing: ['z', 0.08, 1.9, 0] });
    s.tube([[0.42, 1.2, 0], [0.6, 1.46, 0], [0.7, 1.7, 0]], [0.17, 0.13, 0.13], { bone: 'head', k: 0.1, wide: 0.88, tag: 'body' });
    s.egg([0.76, 1.76, 0], [0.42, 0.32, 0.29], { bone: 'head', k: 0.06, tag: 'head' }); s.egg([1, 1.72, 0], [0.5, 0.19, 0.19], { bone: 'head', k: 0.07, tag: 'head' }); s.egg([0.94, 1.62, 0], [0.52, 0.11, 0.17], { bone: 'head', k: 0.025, tag: 'jaw' });
    s.both((d) => { s.eye([0.84, 1.82, d * 0.15], 0.058, { iris: '#ffcf3a', pupil: 0.6 }); s.line('head', '#1d2a33', [[1.2, 1.67, d * 0.05], [1, 1.655, d * 0.1], [0.78, 1.69, d * 0.135]], 0.012); });
    nostrils(s, 1.19, 1.75, 0.045); teeth(s, [[1.14, 1.65, 0.06], [1.05, 1.645, 0.085]], 0.05);
    for (let i = 0; i < 5; i += 1) s.egg([0.6 - i * 0.05, 1.95 - i * 0.07, 0], [0.18, 0.1, 0.05], { bone: 'head', k: 0.03, tag: 'crest', turn: [0, 0, -0.6 - i * 0.1] });
    s.paint(hide({ back: '#2f9fb8', belly: '#f3ecc8', mark: '#1b4f78', stripes: 11, more: ({ tag, on }, c) => (tag === 'crest' ? '#ff7a3c' : mix(c, '#ff7a3c', on('crest') * 0.8)) }));
  } },
  pachy: { coat: 'hide', h: 0.018, most: 6000, make(s) {
    swish(s, [-0.55, 1.05, 0], [-1.1, 1.08, 0]);
    s.tube([[-0.5, 1.04, 0], [-0.1, 1.02, 0], [0.26, 1.1, 0], [0.48, 1.28, 0]], [0.26, 0.35, 0.33, 0.22], { wide: 0.86, tag: 'body', k: 0.1 });
    s.tube([[-0.45, 1.04, 0], [-0.8, 1.04, 0], [-1.15, 1.08, 0]], [0.25, 0.16, 0.1], { bone: 'tail', k: 0.1, tag: 'body' }); s.tube([[-1.1, 1.08, 0], [-1.45, 1.14, 0], [-1.8, 1.22, 0]], [0.1, 0.06, 0.025], { bone: 'tail2', k: 0.04, tag: 'body' });
    two(s, [[[-0.08, 0.98], [0.1, 0.66], [-0.14, 0.36], [0, 0.1]], [0.25, 0.17, 0.085, 0.08], [0.14, 0.21, 0.21, 0.21]], 0.17);
    s.both((d) => arm(s, d, [0.44, 1.12, 0.17], [0.54, 0.92, 0.23], [0.7, 0.92, 0.2], 0.06));
    s.bone('head', [0.55, 1.42, 0], { swing: ['z', 0.1, 1.6, 0] }); s.tube([[0.4, 1.22, 0], [0.56, 1.44, 0], [0.68, 1.6, 0]], [0.21, 0.17, 0.17], { bone: 'head', k: 0.1, tag: 'body' });
    s.egg([0.74, 1.68, 0], [0.46, 0.38, 0.36], { bone: 'head', k: 0.06, tag: 'head' }); s.egg([0.96, 1.6, 0], [0.34, 0.24, 0.24], { bone: 'head', k: 0.08, tag: 'head' }); s.egg([0.7, 1.87, 0], [0.44, 0.36, 0.34], { bone: 'head', k: 0.03, tag: 'dome' });
    for (let i = 0; i < 9; i += 1) { const a = 1.0 + i / 8 * (Math.PI * 2 - 2); s.egg([0.7 + Math.cos(a) * 0.23, 1.76, Math.sin(a) * 0.19], [0.09, 0.1, 0.09], { bone: 'head', k: 0.012, tag: 'horn' }); }
    s.both((d) => { s.eye([0.88, 1.71, d * 0.17], 0.064, { iris: '#6b3b14' }); s.line('head', '#3b2416', [[1.1, 1.555, d * 0.05], [0.97, 1.535, d * 0.11], [0.84, 1.57, d * 0.155]], 0.013); }); nostrils(s, 1.11, 1.64, 0.05);
    s.paint(hide({ back: '#e2a53a', belly: '#fff0c8', mark: '#a8621e', spots: 5, more: ({ tag }, c) => (tag === 'dome' ? '#e05a3c' : c) }));
  } },
  para: { coat: 'hide', h: 0.02, most: 6500, make(s) {
    swish(s, [-0.8, 1.22, 0], [-1.5, 1.22, 0]);
    s.tube([[-0.8, 1.22, 0], [-0.3, 1.24, 0], [0.2, 1.22, 0], [0.62, 1.32, 0]], [0.28, 0.42, 0.4, 0.26], { wide: 0.84, tag: 'body', k: 0.12 });
    s.tube([[-0.7, 1.22, 0], [-1.1, 1.2, 0], [-1.55, 1.22, 0]], [0.29, 0.2, 0.13], { bone: 'tail', k: 0.12, wide: 0.8, tag: 'body' }); s.tube([[-1.5, 1.22, 0], [-1.95, 1.28, 0], [-2.35, 1.36, 0]], [0.13, 0.08, 0.03], { bone: 'tail2', k: 0.05, wide: 0.8, tag: 'body' });
    s.both((d) => { const f = leg(s, `f${d}`, d, [[0.52, 1.18], [0.5, 0.86], [0.54, 0.5], [0.58, 0.1]], [0.16, 0.12, 0.085, 0.07], [0.16, 0.24, 0.24, 0.24], { front: true, by: 0.34 }); stump(s, `f${d}2`, f.at(-1), 0.16); const b = leg(s, `b${d}`, d, [[-0.35, 1.18], [-0.16, 0.78], [-0.44, 0.44], [-0.3, 0.12]], [0.31, 0.22, 0.11, 0.1], [0.17, 0.27, 0.27, 0.27], { by: 0.36 }); toes(s, `b${d}2`, b.at(-1), 0.2, 0.8); });
    s.bone('head', [0.8, 1.62, 0], { swing: ['z', 0.07, 1.3, 0] }); s.tube([[0.55, 1.36, 0], [0.86, 1.64, 0], [1.02, 1.98, 0]], [0.25, 0.17, 0.15], { bone: 'head', k: 0.13, wide: 0.86, tag: 'body' });
    s.egg([1.1, 2.05, 0], [0.46, 0.33, 0.29], { bone: 'head', k: 0.07, tag: 'head' }); s.egg([1.38, 1.96, 0], [0.44, 0.2, 0.2], { bone: 'head', k: 0.09, tag: 'head' }); s.egg([1.55, 1.92, 0], [0.24, 0.13, 0.27], { bone: 'head', k: 0.06, tag: 'bill' });
    s.tube([[1.22, 2.17, 0], [0.9, 2.42, 0], [0.5, 2.6, 0], [0.18, 2.6, 0]], [0.1, 0.12, 0.1, 0.07], { bone: 'head', k: 0.06, wide: 0.7, tag: 'crest' });
    s.both((d) => { s.eye([1.17, 2.1, d * 0.14], 0.06, { iris: '#5b3414' }); s.line('head', '#1f3a38', [[1.62, 1.885, d * 0.06], [1.42, 1.9, d * 0.095], [1.2, 1.94, d * 0.125]], 0.013); }); nostrils(s, 1.52, 1.995, 0.045);
    s.paint(hide({ back: '#2ea89a', belly: '#f2efcd', mark: '#176b74', stripes: 9, more: ({ tag, on, x }, c) => (tag === 'crest' || on('crest') > 0.7 ? mix('#f0563c', '#ffc246', step(0.6, 1, Math.sin(x * 14))) : c) }));
  } },
  trike: { coat: 'hide', h: 0.02, most: 7500, make(s) {
    s.bone('tail', [-0.85, 1.02, 0], { swing: ['y', 0.16, 1.7, 0] });
    s.tube([[-0.85, 1.02, 0], [-0.4, 1.1, 0], [0.1, 1.06, 0], [0.55, 1.04, 0]], [0.36, 0.49, 0.48, 0.36], { wide: 0.94, tag: 'body', k: 0.12 }); s.tube([[-0.8, 1.02, 0], [-1.2, 0.86, 0], [-1.6, 0.66, 0]], [0.34, 0.18, 0.04], { bone: 'tail', k: 0.12, tag: 'body' });
    four(s, [[[0.42, 0.94], [0.4, 0.66], [0.44, 0.38], [0.45, 0.16]], [0.24, 0.18, 0.13, 0.125], [0.26, 0.36, 0.36, 0.36]], [[[-0.58, 0.98], [-0.46, 0.66], [-0.62, 0.38], [-0.56, 0.16]], [0.3, 0.22, 0.14, 0.135], [0.24, 0.34, 0.34, 0.34]], 0.25);
    s.bone('head', [0.72, 1.12, 0], { swing: ['z', 0.07, 1.3, 0] }); s.tube([[0.5, 1.06, 0], [0.8, 1.14, 0], [0.98, 1.16, 0]], [0.36, 0.29, 0.27], { bone: 'head', k: 0.12, tag: 'body' });
    for (let i = 0; i < 11; i += 1) { const a = -0.35 + i / 10 * (Math.PI + 0.7); s.egg([0.78 - Math.sin(a) * 0.1, 1.36 + Math.sin(a) * 0.36, Math.cos(a) * 0.42], [0.16, 0.36, 0.36], { bone: 'head', k: 0.08, tag: 'frill', turn: [0, 0, 0.3] }); s.egg([0.72 - Math.sin(a) * 0.17, 1.4 + Math.sin(a) * 0.54, Math.cos(a) * 0.6], [0.1, 0.13, 0.13], { bone: 'head', k: 0.012, tag: 'horn' }); }
    s.egg([0.84, 1.38, 0], [0.2, 0.7, 0.8], { bone: 'head', k: 0.08, tag: 'frill', turn: [0, 0, 0.3] });
    s.egg([1.12, 1.2, 0], [0.62, 0.52, 0.5], { bone: 'head', k: 0.09, tag: 'head' }); s.egg([1.42, 1.06, 0], [0.44, 0.34, 0.28], { bone: 'head', k: 0.1, tag: 'head' }); s.egg([1.62, 0.98, 0], [0.22, 0.3, 0.13], { bone: 'head', k: 0.04, tag: 'horn', turn: [0, 0, 0.35] });
    s.both((d) => s.tube([[1.12, 1.4, d * 0.17], [1.34, 1.66, d * 0.23], [1.68, 1.82, d * 0.25]], [0.09, 0.065, 0.015], { bone: 'head', k: 0.025, tag: 'horn' })); s.tube([[1.42, 1.2, 0], [1.52, 1.34, 0], [1.6, 1.46, 0]], [0.08, 0.055, 0.015], { bone: 'head', k: 0.03, tag: 'horn' });
    s.both((d) => { s.eye([1.24, 1.26, d * 0.24], 0.066, { iris: '#7a4316' }); s.line('head', '#3a2420', [[1.6, 0.9, d * 0.05], [1.42, 0.93, d * 0.125], [1.22, 0.99, d * 0.215]], 0.015); }); nostrils(s, 1.53, 1.11, 0.08);
    s.paint(hide({ back: '#e07b3a', belly: '#fbe6bf', mark: '#a8461f', spots: 4, more: ({ tag, on, y, z }, c) => (tag === 'frill' || on('frill') > 0.75 ? mix(mix('#e8743a', '#ffd15c', step(0.3, 0.12, cells(z * 4, y * 4, 0).near)), '#c23c4a', step(0.5, 0.62, Math.hypot(z, y - 1.36))) : c) }));
  } },
  stego: { coat: 'hide', h: 0.02, most: 7500, make(s) {
    swish(s, [-0.85, 1.1, 0], [-1.45, 0.98, 0]);
    s.tube([[-0.85, 1.12, 0], [-0.4, 1.26, 0], [0.1, 1.14, 0], [0.6, 0.9, 0]], [0.32, 0.47, 0.42, 0.24], { wide: 0.82, tag: 'body', k: 0.12 }); s.tube([[-0.75, 1.12, 0], [-1.1, 1.04, 0], [-1.5, 0.98, 0]], [0.32, 0.22, 0.14], { bone: 'tail', k: 0.12, tag: 'body' }); s.tube([[-1.45, 0.98, 0], [-1.8, 0.98, 0], [-2.1, 1.04, 0]], [0.14, 0.09, 0.05], { bone: 'tail2', k: 0.05, tag: 'body' });
    four(s, [[[0.44, 0.86], [0.4, 0.6], [0.46, 0.34], [0.48, 0.14]], [0.2, 0.15, 0.11, 0.11], [0.18, 0.28, 0.28, 0.28]], [[[-0.5, 1.14], [-0.34, 0.74], [-0.54, 0.4], [-0.48, 0.16]], [0.32, 0.22, 0.13, 0.12], [0.18, 0.3, 0.3, 0.3]], 0.22);
    const back = (x) => (x < -0.85 ? 1.36 + (x + 0.85) * 0.42 : 1.68 - Math.max(0, x + 0.35) ** 2 * 0.62 - Math.max(0, -0.45 - x) * 0.7);
    for (let i = 0; i < 9; i += 1) { const x = -1.42 + i * 0.25, size = 0.28 + Math.sin((i + 0.6) / 9 * Math.PI) * 0.4, d = i % 2 ? 1 : -1, b = x < -0.85 ? 'tail' : 'body'; const y = back(x) - 0.06, z = d * 0.08; s.tube([[x + 0.02, y, z], [x, y + size * 0.42, z + d * 0.05], [x - 0.02, y + size * 0.86, z + d * 0.09], [x - 0.05, y + size * 1.24, z + d * 0.12]], [size * 0.3, size * 0.47, size * 0.33, 0.015], { bone: b, k: 0.03, wide: 0.17, tag: 'plate' }); }
    s.both((d) => [[-1.85, 0.04], [-2.02, 0.05]].forEach(([x]) => s.tube([[x, 1.06, d * 0.05], [x - 0.1, 1.24, d * 0.2], [x - 0.2, 1.38, d * 0.32]], [0.05, 0.035, 0.01], { bone: 'tail2', k: 0.02, tag: 'horn' })));
    s.bone('head', [0.72, 0.92, 0], { swing: ['z', 0.08, 1.4, 0] }); s.tube([[0.52, 0.9, 0], [0.84, 0.94, 0], [1.08, 1.04, 0]], [0.24, 0.17, 0.15], { bone: 'head', k: 0.12, tag: 'body' }); s.egg([1.18, 1.08, 0], [0.42, 0.3, 0.29], { bone: 'head', k: 0.07, tag: 'head' }); s.egg([1.38, 1.02, 0], [0.32, 0.21, 0.2], { bone: 'head', k: 0.08, tag: 'head' });
    s.both((d) => { s.eye([1.26, 1.14, d * 0.13], 0.056, { iris: '#5b3414' }); s.line('head', '#2c2440', [[1.52, 0.985, d * 0.04], [1.38, 0.965, d * 0.09], [1.22, 1, d * 0.125]], 0.012); }); nostrils(s, 1.51, 1.05, 0.045);
    s.paint(hide({ back: '#7d6cc4', belly: '#efe3f4', mark: '#4c3b93', spots: 4.5, more: ({ tag, on, x, y }, c) => (tag === 'plate' || on('plate') > 0.75 ? mix('#ff8a3d', '#ffd057', step(0.1, 0.5, y - back(x))) : c) }));
  } },
  ankylo: { coat: 'hide', h: 0.02, most: 7500, make(s) {
    swish(s, [-0.85, 0.72, 0], [-1.4, 0.7, 0]);
    s.tube([[-0.85, 0.72, 0], [-0.4, 0.84, 0], [0.15, 0.84, 0], [0.6, 0.76, 0]], [0.3, 0.4, 0.4, 0.28], { wide: 1.34, tag: 'body', k: 0.12 }); s.tube([[-0.8, 0.72, 0], [-1.1, 0.7, 0], [-1.45, 0.7, 0]], [0.28, 0.17, 0.11], { bone: 'tail', k: 0.12, wide: 1.1, tag: 'body' }); s.tube([[-1.4, 0.7, 0], [-1.7, 0.72, 0], [-1.95, 0.76, 0]], [0.11, 0.085, 0.08], { bone: 'tail2', k: 0.05, tag: 'body' });
    s.both((d) => s.egg([-2.06, 0.78, d * 0.15], [0.42, 0.28, 0.34], { bone: 'tail2', k: 0.05, tag: 'club' }));
    four(s, [[[0.42, 0.68], [0.42, 0.48], [0.46, 0.28], [0.47, 0.13]], [0.18, 0.15, 0.12, 0.115], [0.34, 0.42, 0.42, 0.42]], [[[-0.56, 0.7], [-0.46, 0.48], [-0.58, 0.28], [-0.54, 0.13]], [0.2, 0.17, 0.12, 0.12], [0.32, 0.42, 0.42, 0.42]], 0.22);
    for (let r = 0; r < 5; r += 1) for (let j = -2; j < 3; j += 1) { const x = -0.78 + r * 0.32, a = j * 0.46, w = 0.44 - Math.abs(r - 2) * 0.035; s.egg([x, 0.83 + Math.cos(a) * w * 0.98, Math.sin(a) * w * 1.42], [0.2, 0.15, 0.2], { k: 0.015, tag: 'plate', turn: [a, 0, 0] }); }
    s.both((d) => { for (let r = 0; r < 5; r += 1) s.tube([[-0.75 + r * 0.32, 0.78, d * 0.52], [-0.8 + r * 0.32, 0.8, d * (0.76 - Math.abs(r - 2) * 0.04)]], [0.07, 0.012], { k: 0.015, tag: 'horn', n: 2 }); });
    s.bone('head', [0.76, 0.78, 0], { swing: ['z', 0.07, 1.3, 0] }); s.tube([[0.55, 0.76, 0], [0.84, 0.82, 0]], [0.28, 0.22], { bone: 'head', k: 0.1, wide: 1.2, tag: 'body' }); s.egg([1.0, 0.88, 0], [0.5, 0.38, 0.52], { bone: 'head', k: 0.07, tag: 'head' }); s.egg([1.24, 0.8, 0], [0.32, 0.27, 0.34], { bone: 'head', k: 0.08, tag: 'head' });
    s.both((d) => { s.tube([[0.88, 1.0, d * 0.2], [0.76, 1.12, d * 0.33]], [0.075, 0.015], { bone: 'head', k: 0.02, tag: 'horn', n: 2 }); s.tube([[0.9, 0.78, d * 0.24], [0.8, 0.7, d * 0.37]], [0.065, 0.015], { bone: 'head', k: 0.02, tag: 'horn', n: 2 }); s.egg([1.0, 1.05, d * 0.1], [0.2, 0.08, 0.17], { bone: 'head', k: 0.015, tag: 'plate' }); s.eye([1.13, 0.94, d * 0.21], 0.06, { iris: '#7a4316' }); s.line('head', '#33261c', [[1.39, 0.745, d * 0.06], [1.24, 0.725, d * 0.15], [1.06, 0.77, d * 0.225]], 0.014); }); nostrils(s, 1.38, 0.85, 0.07);
    s.paint(hide({ back: '#8f9b45', belly: '#f1e6b9', mark: '#5d6b2a', spots: 4, more: ({ tag, on, x, y, z }, c) => (tag === 'plate' || on('plate') > 0.8 ? mix('#d9a65a', '#a8743a', noise(x * 8, y * 8, z * 8)) : tag === 'club' ? '#8a5a34' : c) }));
  } },
  brachio: { coat: 'hide', h: 0.022, most: 7000, make(s) {
    swish(s, [-0.8, 1.3, 0], [-1.45, 1.1, 0]);
    s.tube([[-0.8, 1.3, 0], [-0.35, 1.4, 0], [0.15, 1.48, 0], [0.6, 1.62, 0]], [0.32, 0.47, 0.47, 0.32], { wide: 0.86, tag: 'body', k: 0.12 }); s.tube([[-0.7, 1.3, 0], [-1.05, 1.22, 0], [-1.5, 1.08, 0]], [0.32, 0.2, 0.13], { bone: 'tail', k: 0.12, tag: 'body' }); s.tube([[-1.45, 1.1, 0], [-1.85, 0.98, 0], [-2.25, 0.92, 0]], [0.13, 0.075, 0.025], { bone: 'tail2', k: 0.05, tag: 'body' });
    four(s, [[[0.44, 1.46], [0.42, 1.0], [0.46, 0.56], [0.47, 0.18]], [0.24, 0.17, 0.13, 0.13], [0.2, 0.3, 0.3, 0.3]], [[[-0.5, 1.3], [-0.38, 0.9], [-0.54, 0.5], [-0.48, 0.18]], [0.28, 0.2, 0.14, 0.135], [0.2, 0.3, 0.3, 0.3]], 0.25);
    s.bone('head', [0.66, 1.76, 0], { swing: ['z', 0.045, 1.1, 0] }); s.tube([[0.5, 1.6, 0], [0.86, 2.02, 0], [1.06, 2.56, 0], [1.16, 3.1, 0]], [0.32, 0.21, 0.155, 0.135], { bone: 'head', k: 0.14, tag: 'body', n: 14 });
    s.egg([1.24, 3.2, 0], [0.42, 0.33, 0.31], { bone: 'head', k: 0.07, tag: 'head' }); s.egg([1.45, 3.13, 0], [0.38, 0.22, 0.25], { bone: 'head', k: 0.08, tag: 'head' }); s.egg([1.26, 3.36, 0], [0.2, 0.16, 0.15], { bone: 'head', k: 0.06, tag: 'head' });
    s.both((d) => { s.eye([1.33, 3.25, d * 0.14], 0.062, { iris: '#4a2c14' }); s.line('head', '#1c2f4c', [[1.62, 3.09, d * 0.05], [1.48, 3.065, d * 0.1], [1.3, 3.1, d * 0.14]], 0.013); }); nostrils(s, 1.61, 3.17, 0.055);
    s.paint(hide({ back: '#4a96d8', belly: '#e4f1f6', mark: '#2a62a8', spots: 3.6 }));
  } },
  ptero: { coat: 'hide', h: 0.018, most: 6500, make(s) {
    // It flies: wings out to the sides, each one flapping from the shoulder.
    s.tube([[-0.5, 1, 0], [-0.1, 1.02, 0], [0.3, 1.06, 0]], [0.1, 0.19, 0.16], { tag: 'body', k: 0.1 });
    s.both((d) => { s.tube([[-0.4, 0.98, d * 0.06], [-0.72, 0.92, d * 0.1], [-0.92, 0.9, d * 0.11]], [0.06, 0.04, 0.025], { k: 0.04, tag: 'leg' });
      s.bone(`w${d}`, [0.12, 1.08, d * 0.12], { swing: ['x', d * 0.42, 5, 0], arm: 1 }); s.bone(`v${d}`, [0.2, 1.14, d * 0.95], { swing: ['x', d * 0.36, 5, -0.8], arm: 1, up: `w${d}` });
      s.tube([[0.16, 1.08, d * 0.1], [0.34, 1.13, d * 0.55], [0.2, 1.14, d * 1]], [0.075, 0.055, 0.05], { bone: `w${d}`, k: 0.04, tag: 'wing' }); s.tube([[0.2, 1.14, d * 0.95], [0, 1.15, d * 1.6], [-0.34, 1.14, d * 2.2]], [0.05, 0.035, 0.014], { bone: `v${d}`, k: 0.03, tag: 'wing' });
      for (let i = 0; i < 5; i += 1) { const t = i / 4; s.egg([-0.06 - t * 0.02, 1.1, d * (0.2 + t * 0.72)], [0.72 - t * 0.14, 0.05, 0.34], { bone: `w${d}`, k: 0.05, tag: 'web' }); }
      for (let i = 0; i < 6; i += 1) { const t = i / 5; s.egg([-0.04 - t * 0.3, 1.135, d * (1.0 + t * 1.08)], [0.56 - t * 0.44, 0.045, 0.32], { bone: `v${d}`, k: 0.05, tag: 'web' }); } });
    s.bone('head', [0.34, 1.12, 0], { swing: ['z', 0.08, 1.6, 0] }); s.tube([[0.24, 1.08, 0], [0.44, 1.2, 0], [0.6, 1.36, 0]], [0.14, 0.09, 0.09], { bone: 'head', k: 0.08, tag: 'body' }); s.egg([0.68, 1.42, 0], [0.36, 0.26, 0.23], { bone: 'head', k: 0.05, tag: 'head' }); s.tube([[0.74, 1.42, 0], [1.05, 1.36, 0], [1.38, 1.29, 0]], [0.09, 0.055, 0.015], { bone: 'head', k: 0.05, tag: 'beak' }); s.tube([[0.62, 1.48, 0], [0.36, 1.66, 0], [0.12, 1.8, 0]], [0.08, 0.06, 0.02], { bone: 'head', k: 0.05, wide: 0.5, tag: 'crest' });
    s.both((d) => { s.eye([0.76, 1.47, d * 0.1], 0.05, { iris: '#3a2415' }); s.line('head', '#5a2f12', [[1.32, 1.285, d * 0.015], [1.05, 1.325, d * 0.045], [0.8, 1.36, d * 0.09]], 0.01); });
    s.paint(hide({ back: '#d9563f', belly: '#ffe2b8', mark: '#8a2f33', stripes: 9, more: ({ tag, on, z }, c) => (tag === 'beak' ? '#f6b73c' : tag === 'crest' ? '#3f7fd0' : tag === 'web' || on('web') > 0.8 ? mix('#f08a4e', '#c9503f', step(0.4, 0.9, Math.sin(Math.abs(z) * 11)) * 0.5) : c) }));
  } },
};
export const DINOS = Object.fromEntries(Object.entries(DINO).map(([id, kind]) => [id, [kind]]));
