import { Group } from 'three';
import { INK, TAU } from './questKit.js';

const RED = '#d9302c',
  GOLD = '#f6bd2e',
  BRICK = ['#c9b28e', '#d8c39f', '#b79e7a'],
  CLAY = '#b98a63',
  CLAY2 = '#a27450',
  CLAY3 = '#cfa27a';
// A cane of bamboo with its joints and leaves.
const cane = (k, g, x, z, h, r = 0.09, lean = 0, colour = '#7cbf4e') => {
  const n = Math.max(2, Math.round(h / 0.5));
  for (let i = 0; i < n; i += 1) {
    const at = (t) => [x + lean * ((i + t) / n), ((i + t) / n) * h, z];
    k.limb(g, i % 2 ? colour : '#8fd05e', at(0.04), at(0.96), r);
    const [a, b, c] = at(1);
    k.egg(g, '#5c9a3a', [a, b, c], [r * 2.5, r * 0.7, r * 2.5]);
  }
};
const blade = (k, g, x, y, z, turn, s = 1, c = '#5fae42') => k.egg(g, c, [x, y, z], [0.56 * s, 0.13 * s, 0.05], turn);
const lantern = (k, g, x, y, z, s = 1, part = g) => {
  k.egg(part, RED, [x, y, z], [0.9 * s, 0.74 * s, 0.9 * s]);
  for (let i = 0; i < 4; i += 1) {
    const m = k.hoop(part, 0.43 * s, 0.014 * s, '#ff7a5c', x, y, z);
    m.scale.y = 0.84;
    m.rotation.y = (i / 4) * Math.PI;
  }
  k.egg(part, k.paint('#ffd76a', true), [x, y, z], [0.62 * s, 0.76 * s, 0.62 * s]);
  for (const t of [-1, 1]) k.drum(part, 0.2 * s, 0.2 * s, 0.09 * s, GOLD, x, y + t * 0.37 * s, z, 16);
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * TAU;
    k.limb(
      part,
      GOLD,
      [x + Math.cos(a) * 0.05 * s, y - 0.42 * s, z + Math.sin(a) * 0.05 * s],
      [x + Math.cos(a) * 0.08 * s, y - 0.8 * s, z + Math.sin(a) * 0.08 * s],
      0.022 * s,
    );
  }
  k.limb(part, '#8a5a3a', [x, y + 0.4 * s, z], [x, y + 0.62 * s, z], 0.02 * s);
};
// One tower of the Great Wall.
const tower = (k, g, x, y, z, s = 1, half = false) => {
  k.box(g, 1.34 * s, 1.7 * s, 1.34 * s, BRICK[0], x, y + 0.85 * s, z, 0.04);
  k.box(g, 1.46 * s, 0.14 * s, 1.46 * s, BRICK[2], x, y + 1.56 * s, z, 0.03);
  if (!half)
    for (let i = 0; i < 4; i += 1)
      for (const [dx, dz] of [
        [-0.54 + i * 0.36, 0.62],
        [-0.54 + i * 0.36, -0.62],
        [0.62, -0.54 + i * 0.36],
        [-0.62, -0.54 + i * 0.36],
      ])
        k.box(g, 0.21 * s, 0.24 * s, 0.21 * s, BRICK[1], x + dx * s, y + 1.76 * s, z + dz * s, 0.03);
  for (const [dx, dz, t] of [
    [-0.3, 0.68, 0],
    [0.3, 0.68, 0],
    [0.68, 0.3, 1],
    [0.68, -0.3, 1],
  ]) {
    const m = k.box(g, 0.24 * s, 0.4 * s, 0.05, '#5b4636', x + dx * s, y + 1.06 * s, z + dz * s, 0.04);
    if (t) m.rotation.y = Math.PI / 2;
  }
};
// The Great Wall runs over the hills like a long snake, with little watch towers on it.
const onHill = (x) => [x, 0.5 + Math.sin(x * 1.25 + 0.5) * 0.42, Math.sin(x * 1.15) * 0.62];
const wall = (whole) => (k, g) => {
  for (let i = -3; i <= 3; i += 1) {
    const [x, y, z] = onHill(i * 1.05);
    k.egg(g, i % 2 ? '#86b95c' : '#74a84e', [x, 0, z - 0.3], [2, y * 2 - 0.12, 1.9]);
  }
  k.egg(g, '#7fb256', [0, -0.05, 0], [7, 0.4, 3.2]);
  const n = 26;
  for (let i = 0; i < n; i += 1) {
    const x0 = -3.3 + (i / n) * 6.6;
    if (!whole && x0 > -0.62 && x0 < 0.66) continue;
    const [x, y, z] = onHill(x0 + 3.3 / n),
      [, , next] = onHill(x0 + 3.3 / n + 0.1),
      one = new Group();
    one.position.set(x, y, z);
    one.rotation.y = -Math.atan2(next - z, 0.1);
    g.add(one);
    k.box(one, 0.36, 0.92, 0.66, BRICK[i % 2], 0, 0.1, 0, 0.03);
    k.box(one, 0.38, 0.05, 0.42, '#efe0c2', 0, 0.57, 0, 0.01);
    for (const s of [-1, 1]) {
      k.box(one, 0.37, 0.16, 0.1, BRICK[2], 0, 0.62, s * 0.29, 0.02);
      if (i % 2) k.box(one, 0.2, 0.15, 0.1, BRICK[1], 0, 0.76, s * 0.29, 0.03);
    }
  }
  for (const at of [-1.9, 1.75]) {
    const [x, y, z] = onHill(at);
    k.box(g, 0.98, 1.5, 0.98, BRICK[0], x, y + 0.45, z, 0.04);
    k.box(g, 1.08, 0.1, 1.08, BRICK[2], x, y + 0.98, z, 0.03);
    for (const [dx, dz] of [
      [-0.22, 0.5],
      [0.22, 0.5],
      [0.5, -0.22],
      [0.5, 0.22],
    ])
      k.box(g, dz === 0.5 ? 0.2 : 0.04, 0.32, dz === 0.5 ? 0.04 : 0.2, '#5b4636', x + dx, y + 0.68, z + dz, 0.02);
    // A roof whose corners turn up.
    k.box(g, 0.8, 0.22, 0.8, RED, x, y + 1.32, z, 0.03);
    k.box(g, 0.94, 0.08, 0.94, BRICK[1], x, y + 1.24, z, 0.02);
    k.cone(g, 0.98, 0.52, '#4d7f78', x, y + 1.66, z, 4).rotation.y = Math.PI / 4;
    for (const s of [-1, 1]) for (const t of [-1, 1]) k.ball(g, 0.09, '#5f978f', x + s * 0.66, y + 1.47, z + t * 0.66);
    k.ball(g, 0.1, GOLD, x, y + 1.95, z);
  }
  if (whole) return;
  // The gap, and the bricks that fell out of it.
  for (const [x, y, z, s, t] of [
    [-0.36, 0.86, 0.02, 0.36, 0.3],
    [0.06, 0.86, 0.12, 0.34, 0.9],
    [0.42, 0.98, 0.26, 0.34, 0.5],
    [0.1, 0.62, 1.05, 0.34, 0.2],
    [0.7, 0.5, 1.4, 0.3, 1.1],
    [-0.56, 0.5, 1.2, 0.32, 0.7],
  ]) {
    const m = k.box(g, s * 1.5, s * 0.8, s, BRICK[Math.round(t * 10) % 3], x, y, z, 0.04);
    m.rotation.set(t * 0.3, t * 2, t * 0.2);
  }
};
// A clay soldier. The broken one has lost his head and his arm.
const soldier = (whole) => (k, g) => {
  k.box(g, 1.24, 0.16, 1, CLAY2, 0, 0.08, 0, 0.05);
  for (const s of [-1, 1]) {
    k.limb(g, CLAY, [0, 0.3, s * 0.19], [0, 0.86, s * 0.17], 0.15);
    k.egg(g, CLAY2, [0.08, 0.24, s * 0.19], [0.46, 0.2, 0.26]);
  }
  k.turned(
    g,
    'claycoat',
    CLAY,
    [
      [0.52, 0.66],
      [0.47, 0.84],
      [0.4, 1.16],
      [0.42, 1.44],
      [0.3, 1.68],
      [0.14, 1.76],
      [0, 1.77],
    ],
    24,
  );
  // His armour is made of little square plates.
  for (let r = 0; r < 4; r += 1)
    for (let i = -2; i <= 2; i += 1) {
      const a = i * 0.36,
        d = 0.435 - Math.abs(r - 1.6) * 0.006,
        m = k.box(g, 0.045, 0.15, 0.145, r % 2 ? CLAY3 : CLAY2, Math.cos(a) * d, 0.98 + r * 0.17, Math.sin(a) * d, 0.02);
      m.rotation.y = -a;
    }
  k.hoop(g, 0.42, 0.05, CLAY2, 0, 0.94, 0).rotation.x = Math.PI / 2;
  const arm = (s) => {
    k.egg(g, CLAY3, [0, 1.52, s * 0.42], [0.36, 0.3, 0.3]);
    k.limb(g, CLAY, [0, 1.48, s * 0.46], [0.08, 1.12, s * 0.52], 0.115);
    k.limb(g, CLAY, [0.08, 1.12, s * 0.52], [0.4, 1.12, s * 0.42], 0.1);
    k.ball(g, 0.12, CLAY3, 0.46, 1.13, s * 0.4);
  };
  arm(1);
  if (!whole) {
    k.drum(g, 0.13, 0.15, 0.12, CLAY2, 0, 1.8, 0, 12);
    for (const [x, z, s] of [
      [0.8, 0.5, 0.2],
      [0.66, -0.62, 0.24],
      [-0.7, 0.6, 0.18],
    ])
      k.rock(g, s, CLAY3, x, 0.1, z);
    return;
  }
  arm(-1);
  k.drum(g, 0.13, 0.15, 0.16, CLAY, 0, 1.82, 0, 14);
  k.egg(g, CLAY3, [0.02, 2.08, 0], [0.46, 0.54, 0.42]);
  k.egg(g, CLAY2, [-0.05, 2.2, 0], [0.48, 0.42, 0.45]);
  k.egg(g, CLAY2, [-0.06, 2.46, 0.05], [0.24, 0.26, 0.24]);
  k.hoop(g, 0.1, 0.03, CLAY3, -0.06, 2.4, 0.05).rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) {
    k.egg(g, '#4a3020', [0.225, 2.1, s * 0.09], [0.05, 0.085, 0.07]);
    k.hose(
      g,
      CLAY2,
      [
        [0.22, 2.17, s * 0.045],
        [0.21, 2.2, s * 0.09],
        [0.19, 2.17, s * 0.135],
      ],
      [0.012, 0.016, 0.01],
      6,
      6,
    );
    k.egg(g, CLAY, [0, 2.06, s * 0.21], [0.12, 0.16, 0.06]);
  }
  k.egg(g, CLAY, [0.25, 2.04, 0], [0.09, 0.12, 0.08]);
  k.smile(g, 0.07, 0.235, 1.97, '#7d583c');
};
// The head of a friendly dragon, facing +x.
export function dragonHead(k, g, [x, y, z], s = 1) {
  const p = (a, b, c) => [x + a * s, y + b * s, z + c * s],
    z3 = (a, b, c) => [a * s, b * s, c * s];
  k.egg(g, RED, p(0, 0, 0), z3(0.96, 0.86, 0.94));
  k.egg(g, RED, p(0.5, -0.12, 0), z3(0.84, 0.44, 0.72));
  k.egg(g, '#ff6a4c', p(0.78, 0, 0), z3(0.4, 0.3, 0.56));
  k.egg(g, GOLD, p(0.42, -0.36, 0), z3(0.76, 0.2, 0.62));
  k.egg(g, '#7d1420', p(0.56, -0.26, 0), z3(0.64, 0.12, 0.52));
  for (const t of [-1, 1]) {
    k.egg(g, '#7d1420', p(0.93, 0.05, t * 0.14), z3(0.07, 0.08, 0.1));
    k.egg(g, '#ffffff', p(0.3, 0.32, t * 0.26), z3(0.34, 0.38, 0.3));
    k.egg(g, INK, p(0.42, 0.33, t * 0.29), z3(0.17, 0.24, 0.19));
    k.ball(g, Math.round(5 * s) / 100, '#ffffff', ...p(0.49, 0.41, t * 0.33), true);
    k.egg(g, GOLD, p(0.24, 0.55, t * 0.28), z3(0.4, 0.1, 0.22), 0.25);
    k.hose(
      g,
      GOLD,
      [p(-0.12, 0.36, t * 0.22), p(-0.36, 0.7, t * 0.32), p(-0.3, 1, t * 0.42)],
      [0.085 * s, 0.065 * s, 0.02 * s],
      8,
      10,
    );
    k.hose(
      g,
      GOLD,
      [p(0.8, -0.06, t * 0.26), p(1, -0.2, t * 0.52), p(0.86, -0.02, t * 0.76), p(0.98, 0.14, t * 0.86)],
      [0.035 * s, 0.03 * s, 0.022 * s, 0.008 * s],
      6,
      14,
    );
    k.egg(g, '#2fa36b', p(-0.24, -0.02, t * 0.46), z3(0.42, 0.5, 0.12), 0.5);
    for (const [a, b] of [
      [0.36, -0.2],
      [0.62, -0.2],
    ])
      k.egg(g, '#ffffff', p(a, b, t * 0.27), z3(0.09, 0.13, 0.07));
  }
  for (let i = 0; i < 5; i += 1)
    k.egg(g, i % 2 ? GOLD : '#ff8a3c', p(-0.42 - (i % 2) * 0.06, 0.4 - i * 0.17, 0), z3(0.34, 0.2, 0.56), -0.5);
}
// The long dragon that people dance with. It lies down until the drum is banged.
const dragon = (up) => (k, g) => {
  const y = (t) => (up ? 1.16 + Math.sin(t * 9.4) * 0.34 : 0.42 + Math.sin(t * 9.4) * 0.05),
    at = (t) => [1.5 - t * 3.6, y(t), Math.sin(t * 7) * (up ? 0.36 : 0.5)];
  for (let i = 0; i < 9; i += 1) {
    const t = i / 8,
      [a, b, c] = at(t),
      r = 0.42 - t * 0.17,
      one = k.part(g, [a, b, c], up ? ['y', 0.12, 3.4, i * 0.8] : null);
    k.egg(one, i % 2 ? '#ff6a3c' : RED, [0, 0, 0], [0.72, r * 2, r * 2]);
    k.egg(one, GOLD, [0, -r * 0.55, 0], [0.58, r * 1.05, r * 1.5]);
    k.egg(one, i % 2 ? '#2fa36b' : GOLD, [0, r * 1.02, 0], [0.36, 0.3 - t * 0.1, 0.09], -0.4);
    if (up && i % 2 === 0 && i < 8) {
      k.limb(g, '#8a5a3a', [a, 0, c], [a, b - r * 0.7, c], 0.04);
      k.egg(g, '#39425f', [a, 0.03, c], [0.3, 0.08, 0.3]);
    }
  }
  const [ta, tb, tc] = at(1);
  for (const s of [-1, 0, 1]) k.egg(g, s ? GOLD : '#ff8a3c', [ta - 0.4, tb + s * 0.14, tc], [0.6, 0.15, 0.1], -s * 0.5);
  const [ha, hb, hc] = at(0),
    head = k.part(g, [ha + 0.36, hb + (up ? 0.24 : 0.04), hc], up ? ['z', 0.12, 3.4, 0] : null);
  dragonHead(k, head, [0, 0, 0], 0.86);
  if (!up) return;
  k.limb(g, '#8a5a3a', [2.7, 0, 0.5], [2.7, 1.5, 0.5], 0.04);
  k.ball(g, 0.24, k.paint('#ffd76a', true), 2.7, 1.68, 0.5);
};

// Everything stands on y = 0 and shows its front to +x and +z.
export const CHINA = {
  bamboogrove(k, g) {
    for (const [x, z, h, l] of [
      [0, 0, 4.2, 0.2],
      [0.42, 0.24, 3.5, 0.34],
      [-0.4, 0.14, 3.8, -0.26],
      [0.14, -0.42, 4.5, 0.05],
      [-0.26, -0.36, 3.2, -0.4],
    ]) {
      cane(k, g, x, z, h, 0.085, l);
      for (let i = 0; i < 7; i += 1)
        blade(
          k,
          g,
          x + l * (0.6 + i * 0.05) + (i % 2 ? 0.3 : -0.3),
          h * (0.56 + i * 0.066),
          z + ((i % 3) - 1) * 0.16,
          i % 2 ? -0.5 : 0.5,
          1.2,
          ['#5fae42', '#79c457'][i % 2],
        );
    }
  },
  bamboostick(k, g) {
    const one = new Group();
    one.rotation.z = -0.62;
    one.position.set(-0.52, 0.12, 0);
    g.add(one);
    cane(k, one, 0, 0, 1.6, 0.12);
    for (const [x, y, t] of [
      [0.3, 1.02, 0.5],
      [-0.3, 1.1, -0.5],
      [0.26, 1.5, 0.8],
      [-0.24, 1.56, -0.8],
      [0.02, 1.86, 1.5],
    ])
      blade(k, one, x, y, 0, t, 1.15, t > 0 ? '#5fae42' : '#79c457');
  },
  // Tall green mountains that stand up like fingers.
  karst(k, g) {
    for (const [x, z, w, h, c] of [
      [0, 0, 1.2, 3.2, 0],
      [0.95, 0.12, 0.9, 2.3, 1],
      [-0.94, 0.06, 1, 2.6, 2],
      [0.42, 0.5, 0.7, 1.5, 1],
      [-0.44, 0.46, 0.76, 1.3, 0],
    ]) {
      k.egg(g, ['#8fbfa0', '#a3ccae', '#7db092'][c], [x, h * 0.34, z], [w * 1.18, h * 1.34, w]);
      k.egg(g, ['#6fae72', '#86c084', '#62a066'][c], [x, h * 0.74, z + 0.02], [w * 0.86, h * 0.6, w * 0.92]);
    }
  },
  archway(k, g) {
    for (const s of [-1, 1]) {
      k.box(g, 0.46, 0.36, 0.5, '#c3c8d3', s * 1.3, 0.18, 0, 0.05);
      k.drum(g, 0.15, 0.17, 2.6, RED, s * 1.3, 1.5, 0, 16);
      for (const y of [0.6, 2.6]) k.hoop(g, 0.16, 0.035, GOLD, s * 1.3, y, 0).rotation.x = Math.PI / 2;
      lantern(k, g, s * 0.76, 1.94, 0.1, 0.52);
    }
    k.box(g, 3.3, 0.34, 0.3, RED, 0, 2.62, 0, 0.05);
    k.box(g, 1.2, 0.46, 0.1, '#2c6d9c', 0, 2.62, 0.16, 0.04);
    k.box(g, 1, 0.3, 0.05, GOLD, 0, 2.62, 0.22, 0.03);
    for (const [y, w] of [
      [2.92, 3.9],
      [3.42, 2.3],
    ]) {
      k.box(g, w, 0.13, 0.9, '#2f8a62', 0, y, 0, 0.05);
      k.box(g, w * 0.86, 0.14, 0.5, '#3fa678', 0, y + 0.12, 0, 0.05);
      for (const s of [-1, 1]) {
        k.egg(g, '#2f8a62', [(s * w) / 2, y + 0.1, 0], [0.42, 0.14, 0.9], s * 0.5);
        k.ball(g, 0.07, GOLD, s * (w / 2 + 0.16), y + 0.22, 0.3);
      }
    }
    k.box(g, 1.7, 0.3, 0.26, RED, 0, 3.2, 0, 0.04);
    k.ball(g, 0.13, GOLD, 0, 3.72, 0);
  },
  wallbrick(k, g) {
    for (const [x, y, z, c, t] of [
      [-0.36, 0.2, 0.05, 0, 0.1],
      [0.42, 0.2, -0.04, 1, -0.12],
      [0.03, 0.58, 0, 2, 0.05],
    ]) {
      const m = k.box(g, 0.74, 0.36, 0.52, BRICK[c], x, y, z, 0.07);
      m.rotation.y = t;
    }
  },
  greatwall: wall(true),
  brokenwall: wall(false),
  // A tower with a fire on top.
  beacon(k, g) {
    tower(k, g, 0, 0, 0, 1);
    for (const a of [0, 1, 2])
      k.limb(
        g,
        '#7a5232',
        [Math.cos(a * 2.1) * 0.3, 1.66, Math.sin(a * 2.1) * 0.3],
        [-Math.cos(a * 2.1) * 0.24, 1.86, -Math.sin(a * 2.1) * 0.24],
        0.06,
      );
    const f = k.part(g, [0, 1.9, 0], ['z', 0.1, 6, 0]);
    k.cone(f, 0.36, 0.96, k.paint('#ff7a2e', true), 0, 0.42, 0, 14);
    k.cone(f, 0.22, 0.62, k.paint('#ffd23c', true), 0.02, 0.32, 0.05, 12);
    for (const [x, y, s] of [
      [0.1, 3, 0.4],
      [0.32, 3.36, 0.5],
      [0.1, 3.76, 0.58],
    ])
      k.egg(g, '#9aa2b4', [x, y, 0], [s * 1.2, s, s]);
  },
  silkworm(k, g) {
    k.egg(g, '#6fae4a', [0, 0.05, 0], [2.7, 0.12, 1.7]);
    k.hose(
      g,
      '#9ad070',
      [
        [-1.2, 0.12, 0],
        [0, 0.13, 0],
        [1.2, 0.1, 0],
      ],
      [0.02, 0.035, 0.015],
      6,
      10,
    );
    for (const s of [-1, 1])
      for (let i = 0; i < 4; i += 1)
        k.limb(g, '#9ad070', [-0.8 + i * 0.46, 0.115, 0], [-0.5 + i * 0.46, 0.1, s * (0.54 - Math.abs(i - 1.5) * 0.1)], 0.014);
    const worm = new Group();
    worm.scale.setScalar(1.45);
    worm.position.y = -0.04;
    g.add(worm);
    for (let i = 0; i < 7; i += 1) {
      const one = k.part(worm, [-0.78 + i * 0.25, 0.34, 0], ['z', 0.09, 3, i * 0.7]);
      k.egg(one, i % 2 ? '#fffaf0' : '#efe6d4', [0, i === 6 ? 0.07 : 0, 0], [0.36, i === 6 ? 0.52 : 0.46, i === 6 ? 0.5 : 0.46]);
      if (i < 6) for (const s of [-1, 1]) k.egg(one, '#e9cfae', [0, -0.2, s * 0.13], [0.11, 0.14, 0.1]);
    }
    k.eyes(worm, 0.86, 0.48, 0.13, 0.075);
    k.smile(worm, 0.07, 0.96, 0.34);
    for (const s of [-1, 1]) k.egg(worm, '#f7b7a8', [0.9, 0.34, s * 0.19], [0.06, 0.07, 0.09]);
  },
  // The little silk bed it makes for itself.
  cocoon(k, g) {
    k.hose(
      g,
      '#9a6f4a',
      [
        [-0.9, 0.2, 0],
        [0, 0.28, -0.1],
        [0.9, 0.5, 0],
      ],
      [0.06, 0.055, 0.04],
      8,
      12,
    );
    k.egg(g, '#fffaf0', [0, 0.62, 0.02], [1.2, 0.76, 0.76], 0.2);
    for (let i = 0; i < 6; i += 1) {
      const m = k.hoop(g, 0.36 - Math.abs(i - 2.5) * 0.05, 0.014, '#e2d6bf', -0.38 + i * 0.155, 0.545 + i * 0.03, 0.02);
      m.rotation.set(0.3, Math.PI / 2 + (i % 2 ? 0.3 : -0.3), 0);
    }
    for (const s of [-1, 1]) blade(k, g, s * 0.8, 0.36 + s * 0.2, 0.05, s * 0.6, 0.9, '#6fae4a');
  },
  // A roll of soft cloth, with one end spread out.
  silk(k, g) {
    const c = '#e0476f',
      d = '#ff86a5';
    const roll = k.drum(g, 0.36, 0.36, 1.3, c, -0.62, 0.38, 0, 26);
    roll.rotation.x = Math.PI / 2;
    for (const s of [-1, 1]) {
      const end = k.drum(g, 0.13, 0.13, 0.12, '#d9ab6c', -0.62, 0.38, s * 0.66, 16);
      end.rotation.x = Math.PI / 2;
      for (const r of [0.2, 0.28]) k.hoop(g, r, 0.014, d, -0.62, 0.38, s * 0.655);
    }
    for (let i = 0; i < 12; i += 1) {
      const x = -0.5 + i * 0.13,
        y = i < 2 ? 0.62 - i * 0.2 : 0.16 + Math.sin(i * 1.05) * 0.07,
        m = k.box(g, 0.21, 0.07, 1.22, i % 3 ? d : c, x, y, 0, 0.03);
      m.rotation.z = i < 2 ? -0.9 : Math.cos(i * 1.05) * 0.4;
    }
    for (const [x, z] of [
      [0.24, 0.3],
      [0.62, -0.24],
      [0.86, 0.34],
    ])
      for (let i = 0; i < 6; i += 1)
        k.egg(
          g,
          i < 5 ? GOLD : '#ffffff',
          [x + (i < 5 ? Math.cos(i * 1.256) * 0.09 : 0), 0.29, z + (i < 5 ? Math.sin(i * 1.256) * 0.09 : 0)],
          [0.11, 0.05, 0.11],
        );
  },
  soldier: soldier(true),
  brokensoldier: soldier(false),
  redlantern(k, g) {
    lantern(k, g, 0, 0.86, 0, 1.06);
  },
  bigdrum(k, g) {
    for (const s of [-1, 1])
      for (const t of [-1, 1]) k.limb(g, '#7a3a22', [s * 0.5, 0.02, t * 0.32], [s * 0.3, 0.62, t * 0.2], 0.05);
    k.drum(g, 0.62, 0.62, 0.74, RED, 0, 0.82, 0, 26);
    k.egg(g, RED, [0, 0.82, 0], [1.4, 0.66, 1.4]);
    for (const y of [0.45, 1.19]) k.drum(g, 0.63, 0.63, 0.07, GOLD, 0, y, 0, 26);
    k.drum(g, 0.57, 0.57, 0.05, '#fff3dc', 0, 1.24, 0, 26);
    for (let i = 0; i < 12; i += 1)
      k.ball(g, 0.045, GOLD, Math.cos((i / 12) * TAU) * 0.66, 1.08, Math.sin((i / 12) * TAU) * 0.66);
    for (const s of [-1, 1]) {
      k.limb(g, '#e6c79a', [s * 0.1, 1.34, 0.1], [s * 0.76, 1.76, 0.34], 0.04);
      k.ball(g, 0.1, '#ff8a3c', s * 0.08, 1.34, 0.08);
    }
  },
  dumplings(k, g) {
    k.drum(g, 0.92, 0.86, 0.34, '#d9ab6c', 0, 0.2, 0, 28);
    for (const y of [0.09, 0.33]) k.hoop(g, 0.9, 0.035, '#b98648', 0, y, 0).rotation.x = Math.PI / 2;
    k.drum(g, 0.82, 0.82, 0.03, '#f4e0b8', 0, 0.375, 0, 28);
    for (const [x, z, t] of [
      [-0.38, 0.22, 0.3],
      [0.36, 0.28, -0.4],
      [0.02, -0.34, 0],
    ]) {
      const one = new Group();
      one.position.set(x, 0.5, z);
      one.rotation.y = t;
      g.add(one);
      k.egg(one, '#fff6e4', [0, 0, 0], [0.7, 0.42, 0.46]);
      for (let i = 0; i < 5; i += 1)
        k.egg(one, '#f0dfc0', [-0.24 + i * 0.12, 0.17 - Math.abs(i - 2) * 0.035, 0], [0.1, 0.17, 0.09]);
    }
    for (const s of [0, 1])
      k.hose(
        g,
        '#ffffff',
        [
          [-0.1 + s * 0.34, 0.8, 0],
          [0.02 + s * 0.34, 1.02, 0],
          [-0.1 + s * 0.34, 1.24, 0],
        ],
        [0.03, 0.045, 0.012],
        6,
        10,
      );
  },
  dragonrest: dragon(false),
  dragondance: dragon(true),
};
