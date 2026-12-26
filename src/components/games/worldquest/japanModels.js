import { Group } from 'three';
import { INK, TAU } from './questKit.js';

const PINK = ['#ffb7d3', '#ffd0e2', '#fb9cc2'],
  RED = '#e0452f',
  WOOD = '#8a5a3a',
  ROOF = '#4a5670',
  PAPER = '#fff7e2';
// A carp kite. Its tail hangs down until the wind blows.
function carp(k, g, long, colour, pale, up = true) {
  const at = (t) =>
      up
        ? [-t * long, Math.sin(t * 5) * 0.05 * long, Math.sin(t * 7) * 0.05 * long]
        : [-0.12 * long * Math.sin(t * 2), -t * long * 0.86, 0],
    r = long * 0.17;
  k.hose(g, colour, [0, 0.2, 0.5, 0.8, 1].map(at), [r * 0.9, r * 1.12, r, r * 0.62, r * 0.36], 12, 16);
  const [mx, my, mz] = at(0),
    rim = k.hoop(g, r * 0.86, r * 0.16, '#ffffff', mx, my, mz);
  if (up) rim.rotation.y = Math.PI / 2;
  else rim.rotation.x = Math.PI / 2;
  for (const t of [0.34, 0.52, 0.7]) {
    const [x, y, z] = at(t),
      h = k.hoop(g, r * (1.08 - t * 0.42), r * 0.12, pale, x, y, z);
    if (up) h.rotation.y = Math.PI / 2;
    else h.rotation.x = Math.PI / 2;
  }
  const [ex, ey, ez] = at(0.13);
  for (const s of [-1, 1]) {
    const m = k.drum(g, r * 0.4, r * 0.4, 0.03, '#ffffff', ex, ey + (up ? r * 0.2 : 0), ez + s * r * 1.02, 16);
    m.rotation.x = Math.PI / 2;
    const p = k.drum(g, r * 0.22, r * 0.22, 0.05, INK, ex, ey + (up ? r * 0.2 : 0), ez + s * r * 1.03, 14);
    p.rotation.x = Math.PI / 2;
  }
  const [tx, ty, tz] = at(1);
  for (const s of [-1, 1])
    k.egg(
      g,
      pale,
      up ? [tx - long * 0.1, ty + s * r * 0.55, tz] : [tx + s * r * 0.55, ty - long * 0.1, tz],
      up ? [long * 0.3, r * 0.6, 0.06] : [r * 0.6, long * 0.3, 0.06],
      up ? s * -0.5 : s * 0.5,
    );
}
const KOI = { koiL: [1.7, '#2f3f66', '#9fb4e6'], koiM: [1.22, '#e8483f', '#ffc9b8'], koiS: [0.82, '#2f9fd8', '#c4ecff'] };
const pole = (state) => (k, g) => {
  k.drum(g, 0.46, 0.56, 0.24, '#a9aebb', 0, 0.12, 0, 20);
  k.drum(g, 0.055, 0.08, 4.3, '#e6c79a', 0, 2.3, 0, 12);
  k.ball(g, 0.16, '#f2b632', 0, 4.54, 0);
  const top = k.part(g, [0, 4.24, 0.05], state === 'up' ? null : ['z', 0.1, 1, 0]);
  if (state === 'up') top.userData.spin = 5;
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * TAU;
    k.egg(top, i % 2 ? RED : '#ffffff', [0.12, Math.cos(a) * 0.17, Math.sin(a) * 0.17], [0.05, 0.24, 0.13]).rotation.x = a;
  }
  if (state)
    Object.values(KOI).forEach(([long, c, p], i) => {
      const one = k.part(g, [0.08, [3.8, 2.95, 2.2][i], 0], state === 'up' ? ['y', 0.16, 2.6, i] : ['z', 0.05, 1.2, i]),
        turned = new Group();
      turned.rotation.y = state === 'up' ? Math.PI : 0;
      one.add(turned);
      carp(k, turned, long * 0.94, c, p, state === 'up');
    });
};
const blossom = (k, g, y, s) => {
  for (const [x, h, z, w, i] of [
    [0, 0.3, 0, 1.7, 1],
    [0.8, 0, 0.2, 1.3, 0],
    [-0.8, 0.04, -0.1, 1.3, 0],
    [0.1, 0, 0.7, 1.2, 2],
    [0, 0.05, -0.7, 1.2, 2],
    [0.3, 0.66, 0, 1.1, 1],
  ])
    k.egg(g, PINK[i], [x * s, y + h * s, z * s], [w * s, w * 0.7 * s, w * 0.92 * s]);
};
// A roof with corners that turn up.
const eaves = (k, g, w, d, y, colour = ROOF) => {
  const m = k.cone(g, 1, 0.5, colour, 0, y + 0.25, 0, 4);
  m.scale.set(w * 0.72, 1, d * 0.72);
  m.rotation.y = Math.PI / 4;
  const e = k.box(g, w, 0.09, d, colour, 0, y, 0, 0.03);
  e.scale.y = 1;
  for (const s of [-1, 1])
    for (const t of [-1, 1]) k.egg(g, colour, [s * w * 0.5, y + 0.07, t * d * 0.5], [0.3, 0.14, 0.3], s * 0.4);
};
const wheels = (k, g, xs, z, r) => {
  for (const x of xs)
    for (const s of [-1, 1]) {
      const w = k.part(g, [x, r, s * z], null);
      w.userData.roll = r;
      const t = k.drum(w, r, r, 0.1, '#39425f', 0, 0, 0, 18);
      t.rotation.x = Math.PI / 2;
      const h = k.drum(w, r * 0.45, r * 0.45, 0.13, '#c3c8d3', 0, 0, 0, 12);
      h.rotation.x = Math.PI / 2;
    }
};
const track = (k, g, l) => {
  for (const s of [-1, 1]) k.box(g, l, 0.07, 0.07, '#8f96a3', 0, 0.06, s * 0.42, 0.02);
  for (let i = 0; i < Math.round(l / 0.5); i += 1) k.box(g, 0.16, 0.05, 1.2, '#7a5a42', -l / 2 + 0.25 + i * 0.5, 0.02, 0, 0.01);
};

export const JAPAN = {
  kitepole: pole(null),
  kiteslow: pole('low'),
  kitesup: pole('up'),
  ...Object.fromEntries(
    Object.entries(KOI).map(([id, [long, c, p]]) => [
      id,
      (k, g) => {
        const one = new Group();
        one.position.set(long / 2, 0.42, 0);
        one.rotation.y = Math.PI;
        one.position.x = -long / 2;
        g.add(one);
        carp(k, one, long, c, p);
      },
    ]),
  ),
  // A warm pool with steam, and rocks all round it.
  // The calm one has hardly any steam, so whoever is in it can be counted.
  hotpool: (k, g) => JAPAN.hotspring(k, g, 'calm'),
  hotspring(k, g, how) {
    k.egg(g, '#8b8f9b', [0, -0.12, 0], [5.4, 0.5, 4]);
    k.egg(g, '#5fd0d8', [0, 0.06, 0], [4.3, 0.3, 3]);
    k.egg(g, '#b5f0f0', [-0.7, 0.18, 0.5], [1.4, 0.06, 0.5]);
    for (let i = 0; i < 14; i += 1) {
      const a = (i / 14) * TAU,
        s = 0.42 + (i % 3) * 0.12;
      k.rock(g, s, ['#8f96a3', '#a7adb8', '#7b818e'][i % 3], Math.cos(a) * 2.45, 0.16, Math.sin(a) * 1.75);
      if (i % 3 === 0)
        k.egg(g, '#ffffff', [Math.cos(a) * 2.45, 0.16 + s * 0.62, Math.sin(a) * 1.75], [s * 1.3, s * 0.5, s * 1.2]);
    }
    for (let i = 0; i < (how === 'calm' ? 0 : 5); i += 1) {
      const puff = k.part(g, [-1.3 + i * 0.66, 0.9 + (i % 2) * 0.4, -0.4 + (i % 3) * 0.3], ['z', 0.5, 1.1, i]);
      k.egg(puff, '#ffffff', [0, 0, 0], [0.56, 0.44, 0.4]);
      k.egg(puff, '#eefafc', [0.14, 0.42, 0], [0.4, 0.34, 0.3]);
    }
  },
  // Paper, and what it turns into.
  paper(k, g) {
    const m = k.box(g, 1.1, 1.1, 0.04, '#ff6f91', 0, 0.6, 0, 0.01);
    m.rotation.z = 0.06;
    const n = k.box(g, 0.5, 0.5, 0.02, '#ffd0dc', 0.02, 0.6, 0.03, 0.005);
    n.rotation.z = Math.PI / 4;
  },
  paperfold(k, g) {
    const a = k.cone(g, 0.72, 0.9, '#ff6f91', 0, 0.5, 0, 3);
    a.scale.z = 0.1;
    const b = k.cone(g, 0.46, 0.6, '#ffb0c4', 0.1, 0.4, 0.06, 3);
    b.scale.z = 0.08;
    k.box(g, 0.03, 0.8, 0.03, '#d9486c', 0, 0.5, 0.085, 0.005);
  },
  papercrane(k, g) {
    const c = '#ff6f91',
      p = '#ffb0c4',
      d = '#e8547a';
    const body = k.cone(g, 0.3, 0.6, c, 0, 0.44, 0, 4);
    body.scale.set(1.5, 1, 0.8);
    body.rotation.x = Math.PI;
    for (const s of [-1, 1]) {
      const w = k.cone(g, 0.34, 1, s > 0 ? p : c, 0, 0.94, s * 0.42, 4);
      w.scale.z = 0.12;
      w.rotation.x = s * 0.75;
    }
    const neck = k.cone(g, 0.12, 0.95, c, 0.52, 0.8, 0, 4);
    neck.rotation.z = -0.62;
    const tail = k.cone(g, 0.12, 0.95, d, -0.52, 0.8, 0, 4);
    tail.rotation.z = 0.62;
    const beak = k.cone(g, 0.08, 0.3, d, 0.92, 1.1, 0, 4);
    beak.rotation.z = -2;
  },
  // Trains, oldest first.
  steamtrain(k, g) {
    track(k, g, 2.6);
    const c = '#2f3542';
    const b = k.drum(g, 0.36, 0.36, 1.4, c, 0.3, 0.74, 0, 20);
    b.rotation.z = Math.PI / 2;
    const f = k.drum(g, 0.38, 0.38, 0.06, '#f2b632', 1.02, 0.74, 0, 20);
    f.rotation.z = Math.PI / 2;
    k.box(g, 0.76, 1.1, 0.9, RED, -0.74, 0.96, 0, 0.05);
    k.box(g, 0.96, 0.1, 1.06, c, -0.74, 1.54, 0, 0.03);
    k.box(g, 0.34, 0.34, 0.03, '#cfeaf7', -0.74, 1.16, 0.45, 0.02);
    k.box(g, 2.2, 0.14, 0.8, '#39425f', 0, 0.36, 0, 0.03);
    k.drum(g, 0.17, 0.11, 0.42, c, 0.76, 1.28, 0, 14);
    k.egg(g, '#f2b632', [0.24, 1.14, 0], [0.3, 0.26, 0.3]);
    wheels(k, g, [-0.7, -0.1, 0.5], 0.4, 0.25);
    for (const [x, y, s] of [
      [0.74, 1.72, 0.17],
      [0.56, 1.98, 0.22],
      [0.28, 2.18, 0.26],
    ])
      k.ball(g, s, '#eef2f7', x, y, 0);
  },
  oldtrain(k, g) {
    track(k, g, 2.8);
    k.box(g, 2.5, 0.96, 0.96, '#3f8f5f', 0, 0.86, 0, 0.12);
    k.box(g, 2.52, 0.34, 0.98, '#fff0c4', 0, 1.0, 0, 0.05);
    for (const x of [-0.84, -0.28, 0.28, 0.84]) k.box(g, 0.36, 0.3, 0.03, '#8fd0ee', x, 1.02, 0.49, 0.02);
    for (const z of [-0.22, 0.22]) k.box(g, 0.03, 0.3, 0.32, '#8fd0ee', 1.255, 1.02, z, 0.02);
    k.ball(g, 0.09, '#fff7b8', 1.26, 0.64, 0, true);
    k.box(g, 2.4, 0.1, 0.86, '#c3c8d3', 0, 1.36, 0, 0.04);
    k.hose(
      g,
      '#39425f',
      [
        [-0.2, 1.4, 0],
        [0.2, 1.66, 0],
        [-0.1, 1.9, 0],
      ],
      [0.03, 0.03, 0.03],
      6,
      6,
    );
    k.box(g, 0.1, 0.04, 0.7, '#39425f', -0.1, 1.92, 0, 0.01);
    wheels(k, g, [-0.85, -0.45, 0.45, 0.85], 0.4, 0.2);
  },
  bullettrain(k, g) {
    track(k, g, 4.4);
    const w = '#ffffff',
      b = '#2f6fd8';
    k.box(g, 2.7, 0.94, 0.98, w, -0.7, 0.82, 0, 0.2);
    k.hose(
      g,
      w,
      [
        [0.5, 0.82, 0],
        [1.1, 0.78, 0],
        [1.7, 0.62, 0],
        [2.2, 0.46, 0],
      ],
      [0.5, 0.48, 0.34, 0.09],
      18,
      18,
    );
    k.egg(g, w, [1.1, 0.5, 0], [2.1, 0.5, 0.92]);
    k.egg(g, '#24305c', [1.2, 1.08, 0], [0.8, 0.34, 0.66], -0.36);
    for (const s of [-1, 1]) {
      k.box(g, 2.9, 0.12, 0.03, b, -0.6, 0.62, s * 0.5, 0.01);
      k.hose(
        g,
        b,
        [
          [0.8, 0.62, s * 0.48],
          [1.4, 0.54, s * 0.38],
          [1.95, 0.46, s * 0.18],
        ],
        [0.06, 0.055, 0.02],
        7,
        10,
      );
      for (let i = 0; i < 6; i += 1) k.box(g, 0.24, 0.24, 0.03, '#24305c', -1.85 + i * 0.42, 0.96, s * 0.49, 0.05);
      k.egg(g, k.paint('#fff7b8', true), [1.72, 0.6, s * 0.27], [0.26, 0.1, 0.08]);
    }
    k.box(g, 2.5, 0.1, 0.7, '#d5deec', -0.7, 1.3, 0, 0.04);
    wheels(k, g, [-1.6, -1, 0.2, 0.7], 0.38, 0.17);
  },
  bolt(k, g) {
    const c = '#ffd23c',
      a = k.box(g, 0.34, 0.66, 0.16, c, -0.08, 0.82, 0, 0.04);
    a.rotation.z = -0.42;
    const b = k.box(g, 0.62, 0.2, 0.16, c, 0.02, 0.56, 0, 0.04);
    b.rotation.z = 0.1;
    const d = k.cone(g, 0.2, 0.7, c, 0.1, 0.22, 0, 4);
    d.rotation.z = Math.PI - 0.42;
    d.scale.z = 0.5;
  },
  // A Japanese house, and what stays at the door.
  teahouse(k, g) {
    k.box(g, 3.1, 0.24, 2.3, WOOD, 0, 0.16, 0, 0.05);
    k.box(g, 2.5, 1.24, 1.7, PAPER, 0, 0.88, -0.12, 0.04);
    for (const x of [-1.25, -0.42, 0.42, 1.25]) k.box(g, 0.1, 1.3, 0.1, WOOD, x, 0.9, 0.76, 0.02);
    for (const x of [-0.84, 0.84]) for (const o of [-0.2, 0, 0.2]) k.box(g, 0.03, 1.1, 0.04, WOOD, x + o, 0.86, 0.75, 0.01);
    for (const y of [0.56, 0.96, 1.3]) for (const x of [-0.84, 0.84]) k.box(g, 0.74, 0.03, 0.04, WOOD, x, y, 0.75, 0.01);
    k.box(g, 0.74, 1.12, 0.05, '#5d4030', 0, 0.84, 0.73, 0.02);
    k.box(g, 0.8, 0.34, 0.04, '#3f5fae', 0, 1.3, 0.79, 0.02);
    eaves(k, g, 3.4, 2.7, 1.6);
    k.box(g, 1.3, 0.12, 0.2, ROOF, 0, 2.08, 0, 0.04);
    for (const x of [-1.4, 1.4]) {
      k.egg(g, k.paint('#ffb35c', true), [x, 1.2, 1.1], [0.3, 0.38, 0.3]);
      k.box(g, 0.16, 0.05, 0.16, INK, x, 1.4, 1.1, 0.01);
    }
    k.box(g, 0.9, 0.12, 0.42, '#a9aebb', 0, 0.06, 1.32, 0.03);
  },
  shoes(k, g) {
    for (const [x, z, t] of [
      [-0.3, 0, 0.12],
      [0.3, 0.08, -0.12],
    ]) {
      const one = new Group();
      one.position.set(x, 0, z);
      one.rotation.y = -Math.PI / 2 + t;
      g.add(one);
      k.box(one, 0.96, 0.12, 0.42, '#ffffff', 0, 0.08, 0, 0.05);
      k.egg(one, '#ff5d3c', [0.2, 0.25, 0], [0.6, 0.36, 0.42]);
      k.egg(one, '#ff5d3c', [-0.22, 0.34, 0], [0.54, 0.5, 0.42]);
      k.egg(one, '#3a2a30', [-0.24, 0.52, 0], [0.34, 0.2, 0.26]);
      for (const y of [0.05, 0.17]) k.box(one, 0.05, 0.04, 0.3, '#ffffff', 0.02 + y, 0.46 - y * 0.6, 0, 0.01);
    }
  },
  dogbowl(k, g) {
    k.drum(g, 0.52, 0.66, 0.34, '#4a90f0', 0, 0.18, 0, 26);
    k.drum(g, 0.46, 0.46, 0.05, '#7a4a2a', 0, 0.35, 0, 24);
    for (let i = 0; i < 12; i += 1) {
      const a = i * 2.4,
        r = 0.36 * Math.sqrt(i / 12);
      k.egg(
        g,
        i % 2 ? '#a86a3a' : '#c98347',
        [Math.cos(a) * r, 0.42 + (i < 5 ? 0.09 : 0), Math.sin(a) * r],
        [0.22, 0.15, 0.2],
        a,
      );
    }
    k.limb(g, '#ffffff', [-0.14, 0.17, 0.62], [0.14, 0.17, 0.62], 0.045);
    for (const s of [-1, 1]) for (const y of [0.13, 0.21]) k.ball(g, 0.05, '#ffffff', s * 0.16, y, 0.62);
  },
  // For the scenery.
  sakura(k, g) {
    k.hose(
      g,
      '#6d4a42',
      [
        [0, 0, 0],
        [0.14, 0.7, 0],
        [-0.04, 1.4, 0],
      ],
      [0.22, 0.15, 0.12],
      9,
    );
    for (const s of [-1, 1])
      k.hose(
        g,
        '#6d4a42',
        [
          [0.04, 1, 0],
          [s * 0.42, 1.5, 0.1],
          [s * 0.8, 1.8, 0],
        ],
        [0.1, 0.08, 0.04],
        7,
      );
    blossom(k, g, 1.95, 1);
  },
  pine(k, g) {
    k.hose(
      g,
      '#6d4f3a',
      [
        [0, 0, 0],
        [0.22, 0.8, 0],
        [0, 1.7, 0],
        [0.16, 2.3, 0],
      ],
      [0.18, 0.13, 0.1, 0.05],
      8,
    );
    for (const [x, y, w] of [
      [0.6, 1.1, 1.2],
      [-0.5, 1.6, 1.2],
      [0.4, 2, 1.1],
      [0.1, 2.5, 1],
    ])
      k.egg(g, y > 1.8 ? '#4f9a5c' : '#3d8450', [x, y, 0], [w, 0.4, w * 0.8]);
  },
  bamboo(k, g) {
    for (let i = 0; i < 6; i += 1) {
      const x = Math.cos(i * 2.4) * 0.12 * i,
        z = Math.sin(i * 2.4) * 0.12 * i,
        h = 2.4 + (i % 3) * 0.5;
      k.drum(g, 0.055, 0.065, h, i % 2 ? '#86bf4e' : '#6faa3f', x, h / 2, z, 8);
      for (let j = 1; j < 4; j += 1) k.drum(g, 0.075, 0.075, 0.04, '#5a8f34', x, (h * j) / 4, z, 8);
      for (let j = 0; j < 3; j += 1)
        k.egg(
          g,
          '#8fcf57',
          [x + Math.cos(i + j * 2) * 0.24, h * 0.72 + j * 0.24, z + Math.sin(i + j * 2) * 0.24],
          [0.5, 0.08, 0.16],
          j - 1,
        );
    }
  },
  gate(k, g) {
    for (const s of [-1, 1]) {
      k.drum(g, 0.13, 0.16, 2.5, RED, s * 1.05, 1.25, 0, 14);
      k.drum(g, 0.2, 0.22, 0.24, INK, s * 1.05, 0.12, 0, 14);
    }
    k.box(g, 2.7, 0.16, 0.2, RED, 0, 1.96, 0, 0.03);
    k.box(g, 3.1, 0.18, 0.28, RED, 0, 2.48, 0, 0.03);
    k.box(g, 3.4, 0.12, 0.34, INK, 0, 2.62, 0, 0.03);
    for (const s of [-1, 1]) k.egg(g, INK, [s * 1.7, 2.68, 0], [0.4, 0.14, 0.34], s * 0.3);
    k.box(g, 0.26, 0.38, 0.1, '#f2b632', 0, 2.22, 0, 0.02);
  },
  pagoda(k, g) {
    k.box(g, 2.3, 0.24, 2.3, '#a9aebb', 0, 0.12, 0, 0.04);
    for (let i = 0; i < 4; i += 1) {
      const w = 1.6 - i * 0.24,
        y = 0.24 + i * 0.92;
      k.box(g, w, 0.62, w, i % 2 ? '#f7ecd6' : RED, 0, y + 0.31, 0, 0.03);
      for (const x of [-0.3, 0.3]) k.box(g, 0.18, 0.34, 0.03, '#5d4030', x * w * 0.8, y + 0.3, w / 2, 0.01);
      eaves(k, g, w + 0.8, w + 0.8, y + 0.68);
    }
    k.drum(g, 0.03, 0.05, 0.9, '#f2b632', 0, 4.5, 0, 8);
    for (const y of [4.3, 4.5, 4.7]) k.drum(g, 0.1, 0.1, 0.04, '#f2b632', 0, y, 0, 12);
  },
  lantern(k, g) {
    const c = '#a9aebb';
    k.drum(g, 0.3, 0.36, 0.14, c, 0, 0.07, 0, 6);
    k.drum(g, 0.11, 0.14, 0.6, c, 0, 0.42, 0, 10);
    k.drum(g, 0.28, 0.2, 0.14, c, 0, 0.78, 0, 6);
    k.box(g, 0.32, 0.3, 0.32, k.paint('#ffd98a', true), 0, 0.98, 0, 0.03);
    for (const s of [-1, 1]) for (const t of [-1, 1]) k.box(g, 0.07, 0.3, 0.07, c, s * 0.16, 0.98, t * 0.16, 0.01);
    k.cone(g, 0.42, 0.26, c, 0, 1.26, 0, 6);
    k.ball(g, 0.07, c, 0, 1.42, 0);
  },
  fuji(k, g) {
    k.turned(
      g,
      'fuji',
      '#7d93c9',
      [
        [1, 0],
        [0.7, 0.12],
        [0.42, 0.33],
        [0.2, 0.58],
        [0.13, 0.66],
        [0, 0.65],
      ],
      30,
    );
    k.turned(
      g,
      'fujicap',
      '#ffffff',
      [
        [0.41, 0.35],
        [0.3, 0.46],
        [0.205, 0.59],
        [0.135, 0.672],
        [0, 0.66],
      ],
      30,
    );
    for (let i = 0; i < 9; i += 1) {
      const a = (i / 9) * TAU;
      k.egg(g, '#ffffff', [Math.cos(a) * 0.385, 0.35, Math.sin(a) * 0.385], [0.13, 0.13, 0.13]);
    }
  },
  bridge(k, g) {
    for (let i = 0; i < 9; i += 1) {
      const t = i / 8,
        x = -1.8 + t * 3.6,
        y = 0.12 + Math.sin(t * Math.PI) * 0.66,
        m = k.box(g, 0.5, 0.1, 1.2, '#c9553f', x, y, 0, 0.02);
      m.rotation.z = Math.cos(t * Math.PI) * 0.5;
    }
    for (const s of [-1, 1]) {
      k.hose(
        g,
        RED,
        [
          [-1.9, 0.66, s * 0.58],
          [-0.9, 1.2, s * 0.58],
          [0, 1.36, s * 0.58],
          [0.9, 1.2, s * 0.58],
          [1.9, 0.66, s * 0.58],
        ],
        [0.06, 0.06, 0.06],
        7,
        16,
      );
      for (const [x, y] of [
        [-1.8, 0.1],
        [-0.9, 0.6],
        [0, 0.78],
        [0.9, 0.6],
        [1.8, 0.1],
      ])
        k.limb(g, RED, [x, y, s * 0.58], [x, y + 0.56, s * 0.58], 0.05);
    }
  },
};
