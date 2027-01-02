// The things on a mission board, each built from the shared toy shapes. A square is two wide.
import { DodecahedronGeometry, ExtrudeGeometry, Group, Shape, TorusGeometry } from 'three';
import { TAU } from '../worldquest/questKit.js';

const odd = (n) => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};

// A stone with flat faces, like one that has broken off a cliff.
const cut = (k, parent, r, colour, x, y, z) =>
  k.put(
    parent,
    k.shape(`cadet-stone${r}`, () => new DodecahedronGeometry(r, 0)),
    colour,
    x,
    y,
    z,
  );

// A few stones together. `n` makes each group its own.
export function buildRocks(k, place, n) {
  const g = new Group(),
    [dark, light] = place.rocks,
    turn = odd(n) * TAU;
  const stone = (r, colour, x, z, squash) => {
    const m = cut(k, g, r, colour, x, r * squash * 0.62, z);
    m.scale.set(1, squash, 1);
    m.rotation.set(odd(n + r) * 0.35, odd(n * 3 + x) * TAU, odd(n + z) * 0.3);
  };
  stone(0.66, dark, -0.08, -0.08, 1.02 + odd(n + 5) * 0.3);
  stone(0.4, light, 0.42, 0.3, 0.9);
  stone(0.24, dark, -0.46, 0.42, 0.85);
  g.rotation.y = turn * 0.2;
  return g;
}
// A bunch of round leaves.
export function buildTuft(k, n, colour = '#86ad78') {
  const g = new Group();
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * TAU + odd(n + i),
      tall = 0.3 + odd(n * 7 + i) * 0.35,
      leaf = k.pill(g, 0.09, tall, i % 2 ? colour : '#9cc48a', Math.cos(a) * 0.17, tall * 0.5 + 0.03, Math.sin(a) * 0.17);
    leaf.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5);
  }
  return g;
}
export function buildBloom(k, n) {
  const g = buildTuft(k, n);
  for (let i = 0; i < 3; i += 1) {
    const x = (odd(n + i) - 0.5) * 0.9,
      z = (odd(n * 3 + i) - 0.5) * 0.9;
    k.ball(g, 0.13, ['#ff8fb4', '#ffd45a', '#ffffff'][i], x, 0.5, z);
    k.ball(g, 0.06, '#ffb21f', x, 0.6, z);
  }
  return g;
}
export function buildCrater(k, place, r) {
  const g = new Group();
  const rim = k.hoop(g, 1, 0.26, place.ground, 0, 0, 0);
  rim.rotation.x = Math.PI / 2;
  k.drum(g, 0.86, 0.86, 0.06, place.slab, 0, -0.02, 0, 28);
  g.scale.set(r, r * 0.8, r);
  return g;
}
// The stone bridge far off, as a landmark.
export function buildArch(k, place) {
  const g = new Group(),
    [dark, light] = place.rocks;
  k.put(
    g,
    k.shape('cadet-arch', () => new TorusGeometry(1.9, 0.62, 10, 26, Math.PI)),
    light,
    0,
    0,
    0,
  );
  for (const [x, r] of [
    [-2.2, 0.9],
    [2.3, 0.75],
    [-3.2, 0.5],
  ]) {
    const stone = cut(k, g, r, dark, x, r * 0.5, 0.2);
    stone.rotation.set(x, r * 5, 0);
  }
  return g;
}
export function buildStar(k) {
  const g = new Group();
  const geo = k.shape('cadet-star', () => {
    const s = new Shape();
    for (let i = 0; i < 10; i += 1) {
      const a = Math.PI / 2 + (i * Math.PI) / 5,
        r = i % 2 ? 0.36 : 0.74;
      s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
    }
    s.closePath();
    const made = new ExtrudeGeometry(s, {
      depth: 0.14,
      bevelEnabled: true,
      bevelSize: 0.09,
      bevelThickness: 0.1,
      bevelSegments: 3,
    });
    made.translate(0, 0, -0.07);
    return made;
  });
  k.put(g, geo, '#ffc93a', 0, 0, 0);
  return g;
}
export function buildFlag(k) {
  const g = new Group();
  k.drum(g, 0.34, 0.42, 0.16, '#ffc93a', 0, 0.08, 0, 22);
  k.drum(g, 0.06, 0.06, 1.9, '#4a4d72', 0, 1, 0, 10);
  k.ball(g, 0.11, '#ffc93a', 0, 1.98, 0);
  k.box(g, 0.9, 0.58, 0.07, '#ffc93a', 0.48, 1.6, 0, 0.03);
  const star = buildStar(k);
  star.scale.set(0.28, 0.28, 0.5);
  star.position.set(0.48, 1.6, 0.04);
  star.traverse((one) => one.isMesh && (one.material = k.paint('#3a4677')));
  g.add(star);
  return g;
}
// A dark way through: a ring of dark ground under two stone arches that cross, with a lamp sign on top.
// It is open all round, so he can be seen inside from above.
export function buildTunnel(k) {
  const g = new Group();
  k.drum(g, 0.96, 0.96, 0.05, '#232747', 0, 0.03, 0, 30);
  for (const turn of [Math.PI / 4, -Math.PI / 4]) {
    const arch = k.put(
      g,
      k.shape('cadet-tunnel', () => new TorusGeometry(1.12, 0.2, 10, 30, Math.PI)),
      '#4d548a',
      0,
      0.04,
      0,
    );
    arch.rotation.y = turn;
    arch.scale.y = 1.6;
  }
  for (const x of [-0.8, 0.8]) for (const z of [-0.8, 0.8]) k.drum(g, 0.27, 0.32, 0.3, '#6a72a8', x, 0.15, z, 16);
  k.ball(g, 0.27, '#3a4070', 0, 2.02, 0);
  k.drum(g, 0.16, 0.16, 0.14, '#ffc93a', 0, 2.26, 0, 14);
  return g;
}
// The friend who waits beside the way.
export function buildFriend(k) {
  const g = new Group();
  k.egg(g, '#8fd6a0', [0, 0.45, 0], [0.62, 0.7, 0.56]);
  k.egg(g, '#9fe0ae', [0, 1.02, 0], [0.86, 0.7, 0.74]);
  for (const s of [-1, 1]) {
    k.ball(g, 0.13, '#ffffff', s * 0.18, 1.08, 0.31);
    k.ball(g, 0.065, '#24305c', s * 0.18, 1.08, 0.43);
    k.limb(g, '#8fd6a0', [s * 0.18, 1.3, 0], [s * 0.34, 1.62, 0], 0.035);
    k.ball(g, 0.09, '#ffb21f', s * 0.35, 1.66, 0);
    k.limb(g, '#8fd6a0', [s * 0.26, 0.58, 0], [s * 0.52, 0.82, 0.08], 0.07);
    k.egg(g, '#6fbf86', [s * 0.18, 0.1, 0.1], [0.24, 0.16, 0.34]);
  }
  const grin = k.smile(g, 0.1, 0, 0.9);
  grin.position.set(0, 0.93, 0.38);
  grin.rotation.set(0, 0, Math.PI * 1.05);
  return g;
}
export function buildPool(k) {
  const g = new Group();
  k.box(g, 1.72, 0.08, 1.72, '#5aa7e6', 0, 0.04, 0, 0.04);
  for (const [x, z, w] of [
    [-0.3, -0.35, 0.6],
    [0.28, 0.3, 0.45],
  ])
    k.box(g, w, 0.02, 0.09, '#cdeaff', x, 0.09, z, 0.01);
  return g;
}
// A gate across the way: two posts, and a striped bar that goes up. The bar turns about its own foot, at the origin.
export function buildGate(k) {
  const posts = new Group(),
    bar = new Group();
  for (const z of [-0.86, 0.86]) {
    k.drum(posts, 0.2, 0.26, 0.2, '#4d548a', 0, 0.1, z, 20);
    k.drum(posts, 0.15, 0.17, 1.1, '#6a72a8', 0, 0.62, z, 18);
    k.ball(posts, 0.19, '#ffc93a', 0, 1.24, z);
  }
  k.drum(bar, 0.2, 0.2, 0.3, '#ffc93a', 0, 0, 0, 20).rotation.z = Math.PI / 2;
  for (let i = 0; i < 5; i += 1) k.box(bar, 0.2, 0.28, 0.335, i % 2 ? '#fff6e6' : '#ee6253', 0, 0, 0.2 + i * 0.33, 0.06);
  // Stripes on the ground, so that it looks like a gate from every side.
  for (let i = 0; i < 6; i += 1) k.box(posts, 0.5, 0.05, 0.25, i % 2 ? '#fff6e6' : '#ee6253', 0, 0.01, -0.62 + i * 0.25, 0.02);
  return { posts, bar };
}
export const BAR = { y: 0.86, z: -0.86 }; // where the foot of the bar is
// The round button beside a machine: red while it waits, green once it runs.
export function buildKnob(k, on) {
  const g = new Group();
  k.drum(g, 0.3, 0.36, 0.34, '#5d76ad', 0, 0.17, 0, 24);
  k.drum(g, 0.24, 0.24, on ? 0.08 : 0.16, on ? '#5dba5c' : '#ee4b3c', 0, on ? 0.38 : 0.42, 0, 24);
  return g;
}
// The cable on the ground, through these points [x, z]. Yellow once there is power in it.
export function buildCable(k, points, on) {
  const g = new Group();
  points.slice(1).forEach(([x, z], i) => {
    const [px, pz] = points[i],
      long = Math.abs(x - px) + Math.abs(z - pz);
    if (long > 0)
      k.box(
        g,
        Math.abs(x - px) + 0.13,
        0.08,
        Math.abs(z - pz) + 0.13,
        on ? '#ffd23c' : '#5b5a7d',
        (x + px) / 2,
        0.05,
        (z + pz) / 2,
        0.04,
      );
  });
  return g;
}
