import { Group } from 'three';
import { TAU } from './questKit.js';

const SNOW = '#ffffff',
  BLUE = '#d6eafa',
  SHADE = '#86b7e2',
  RED = '#d2432f';
// A pine with snow on every branch.
const pine = (k, g) => {
  k.drum(g, 0.16, 0.2, 0.6, '#7a5236', 0, 0.3, 0, 12);
  for (const [y, r, h] of [
    [0.98, 1.08, 1.2],
    [1.78, 0.84, 1.1],
    [2.5, 0.6, 1],
    [3.14, 0.36, 0.76],
  ]) {
    k.cone(g, r, h, '#2f7a5c', 0, y, 0, 14);
    k.cone(g, r * 0.7, h * 0.66, SNOW, 0, y + h * 0.215, 0, 14);
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * TAU + y;
      k.egg(g, SNOW, [Math.cos(a) * r * 0.8, y - h * 0.36, Math.sin(a) * r * 0.8], [r * 0.5, 0.15, r * 0.5]);
    }
  }
};
// An igloo, block by block. The broken one has a hole in its side.
const igloo = (state) => (k, g) => {
  const lit = state === 'glow',
    R = 1.5;
  k.egg(g, BLUE, [0, 0, 0], [4.2, 0.24, 3.7]);
  k.turned(
    g,
    'dome',
    lit ? '#ffe9b0' : SHADE,
    Array.from({ length: 9 }, (_, i) => [Math.cos((i / 8) * 1.5708) * R * 0.96, Math.sin((i / 8) * 1.5708) * R * 0.97]),
    30,
  );
  for (let r = 0; r < 5; r += 1) {
    const low = (r / 5) * 1.34,
      a0 = low + 0.13,
      n = Math.max(4, Math.round(12 * Math.cos(low + 0.1)));
    for (let i = 0; i < n; i += 1) {
      const a = ((i + (r % 2) / 2) / n) * TAU,
        front = Math.cos(a) * Math.cos(a0);
      // The door is on the +x side.
      if (r < 2 && front > 0.8) continue;
      const side = Math.sin(a) > 0.25 && Math.cos(a) > -0.75 && Math.cos(a) < 0.72;
      if (state === 'broken' && side && r > 0 && r < 4) continue;
      const m = k.box(
        g,
        0.24,
        0.342,
        ((TAU * R * Math.cos(a0)) / n) * 0.9,
        ['#ffffff', '#dcecfb', '#f2f8ff'][(i * 2 + r) % 3],
        Math.cos(a) * Math.cos(a0) * R,
        Math.sin(a0) * R,
        Math.sin(a) * Math.cos(a0) * R,
        0.06,
      );
      m.rotation.order = 'YXZ';
      m.rotation.y = -a;
      m.rotation.z = a0;
    }
  }
  k.egg(g, SNOW, [0, R * 0.985, 0], [0.86, 0.2, 0.86]);
  // The door.
  const c = k.paint(lit ? '#ffd76a' : '#5d7ea8', lit);
  k.egg(g, c, [1.94, 0.3, 0], [0.3, 0.98, 0.84]);
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 6) * Math.PI;
    for (const x of [1.46, 1.84]) {
      const m = k.box(g, 0.37, 0.24, 0.31, i % 2 ? SNOW : '#d3e7fa', x, 0.16 + Math.sin(a) * 0.66, Math.cos(a) * 0.56, 0.06);
      m.rotation.x = -a + Math.PI / 2;
    }
  }
  if (lit) k.egg(g, '#ffe9b0', [2.6, 0.13, 0], [1.4, 0.03, 0.9]);
  if (state === 'broken')
    for (const [x, z, t] of [
      [0.5, 2, 0.4],
      [-0.5, 2.1, 1.1],
      [1.3, 1.8, 0.8],
    ])
      k.box(g, 0.5, 0.32, 0.36, SNOW, x, 0.2, z, 0.07).rotation.y = t;
};
const scope = (up) => (k, g) => {
  k.egg(g, BLUE, [0, 0, 0], [2.2, 0.2, 2]);
  for (let i = 0; i < 3; i += 1) {
    const a = (i / 3) * TAU + 0.5;
    k.limb(g, '#8a5a3a', [Math.cos(a) * 0.7, 0.04, Math.sin(a) * 0.7], [Math.cos(a) * 0.08, 1.2, Math.sin(a) * 0.08], 0.065);
  }
  k.drum(g, 0.2, 0.22, 0.2, '#39425f', 0, 1.24, 0, 16);
  const one = k.part(g, [0, 1.44, 0], null);
  one.rotation.z = up ? 0.78 : -0.12;
  const tube = (r, l, x, c) => {
    const m = k.drum(one, r, r, l, c, x, 0, 0, 22);
    m.rotation.z = Math.PI / 2;
  };
  tube(0.3, 0.9, 0.52, '#7b5be0');
  tube(0.24, 0.8, -0.26, '#9c80f0');
  tube(0.17, 0.36, -0.8, '#39425f');
  tube(0.34, 0.14, 0.98, '#ffcf2e');
  tube(0.28, 0.12, 0.12, '#ffcf2e');
  const glass = k.egg(one, up ? k.paint('#8dffc4', true) : '#bfe6ff', [1.04, 0, 0], [0.1, 0.56, 0.56]);
  glass.rotation.y = 0;
};

// Everything stands on y = 0 and shows its front to +x and +z.
export const ARCTIC = {
  snowpine: (k, g) => pine(k, g),
  // A warm wooden house with snow on its roof.
  cabin(k, g) {
    k.box(g, 2.3, 1.3, 1.7, RED, 0, 0.7, 0, 0.05);
    for (let i = 0; i < 4; i += 1) k.box(g, 2.33, 0.03, 1.73, '#a93322', 0, 0.36 + i * 0.27, 0, 0.01);
    for (const s of [-1, 1]) {
      const m = k.box(g, 2.7, 0.14, 1.36, '#5a3d2c', 0, 1.7, s * 0.52, 0.04);
      m.rotation.x = s * 0.68;
      const t = k.box(g, 2.76, 0.2, 1.36, SNOW, 0, 1.82, s * 0.5, 0.08);
      t.rotation.x = s * 0.68;
      for (const x of [-1.16, 1.16]) k.box(g, 0.08, 1.34, 0.08, SNOW, x, 0.7, s * 0.86, 0.02);
      k.box(g, 0.05, 0.46, 0.44, k.paint('#ffd76a', true), 1.16, 0.84, s * 0.44, 0.03);
      k.box(g, 0.5, 0.46, 0.05, k.paint('#ffd76a', true), s * 0.66, 0.84, 0.86, 0.03);
    }
    k.box(g, 0.5, 0.84, 0.06, '#fff3df', 0, 0.48, 0.87, 0.04);
    k.box(g, 0.34, 0.8, 0.34, '#8b8f9b', -0.6, 2.16, -0.3, 0.04);
    k.egg(g, SNOW, [-0.6, 2.6, -0.3], [0.5, 0.2, 0.5]);
    k.egg(g, SNOW, [0, 0.02, 0], [3.8, 0.4, 3]);
  },
  moss(k, g) {
    k.egg(g, '#c9d6e2', [0, 0.04, 0], [1.6, 0.24, 1.1]);
    for (let i = 0; i < 17; i += 1) {
      const a = i * 2.4,
        r = Math.sqrt(i) * 0.16,
        c = ['#b9d4a0', '#dfe9c4', '#9cc08a'][i % 3],
        x = Math.cos(a) * r,
        z = Math.sin(a) * r * 0.7,
        h = 0.62 - r * 0.42;
      // Each little branch forks at the top, like a tiny antler.
      for (const s of [-1, 0, 1])
        k.hose(
          g,
          c,
          [
            [x, 0.1, z],
            [x * 1.06, h * 0.6, z * 1.06],
            [x * 1.1 + s * 0.09, h, z * 1.1 + s * 0.05],
            [x * 1.1 + s * 0.12, h + 0.15, z * 1.1],
          ],
          [0.05, 0.045, 0.035, 0.012],
          5,
          7,
        );
    }
  },
  clam(k, g) {
    for (const s of [1, -1]) {
      const half = new Group();
      half.position.set(0, s > 0 ? 0.6 : 0.24, 0);
      half.rotation.z = s > 0 ? 0.36 : 0;
      g.add(half);
      k.egg(half, s > 0 ? '#e9b98f' : '#d9a276', [0, 0, 0], [1.5, 0.44, 1.14]);
      // Ridges that fan out from the hinge.
      for (let i = -3; i <= 3; i += 1) {
        const at = (t) => {
          const x = -0.7 + t * 1.32,
            z = i * 0.15 * Math.sin(0.25 + t * 2.1);
          return [x, s * 0.222 * Math.sqrt(Math.max(0, 1 - (x / 0.75) ** 2 - (z / 0.57) ** 2)), z];
        };
        k.hose(half, '#fbe3c6', [0.08, 0.3, 0.55, 0.8, 0.98].map(at), [0.012, 0.03, 0.034, 0.012], 6, 12);
      }
    }
    k.egg(g, '#ff9d8c', [0.12, 0.38, 0], [1.1, 0.24, 0.8]);
    k.ball(g, 0.13, '#ffffff', 0.4, 0.5, 0.14);
  },
  // A soft heap of blown snow, blue where the sun does not reach.
  drift(k, g) {
    k.egg(g, '#a9c6ee', [0, 0.04, 0.03], [2.36, 0.62, 1.4]);
    k.egg(g, SNOW, [-0.08, 0.13, -0.05], [2, 0.66, 1.06]);
    k.egg(g, '#a9c6ee', [0.86, 0.02, 0.38], [1.04, 0.4, 0.86]);
    k.egg(g, SNOW, [0.82, 0.07, 0.29], [0.86, 0.4, 0.66]);
  },
  // Red berries that stick out of the snow.
  berries(k, g) {
    k.egg(g, '#d3e3fa', [0, 0.02, 0], [1.3, 0.3, 1.1]);
    for (let i = 0; i < 6; i += 1) {
      const a = i * 1.05,
        x = Math.cos(a) * 0.42,
        z = Math.sin(a) * 0.42,
        y = 0.7 + (i % 3) * 0.16;
      k.limb(g, '#6b4a35', [x * 0.3, 0, z * 0.3], [x, y, z], 0.035);
      for (const [dx, dy, dz] of [
        [0, 0.05, 0],
        [0.1, -0.1, 0.06],
        [-0.08, -0.14, -0.06],
      ])
        k.ball(g, 0.085, i % 2 ? '#e8354a' : '#ff5a5f', x + dx, y + dy, z + dz);
      k.egg(g, SNOW, [x, y + 0.14, z], [0.2, 0.09, 0.2]);
    }
  },
  snowblock(k, g) {
    const m = k.box(g, 1, 0.62, 0.68, SNOW, 0, 0.32, 0, 0.12);
    m.rotation.y = 0.2;
    k.box(g, 0.6, 0.05, 0.34, BLUE, -0.05, 0.635, 0, 0.02).rotation.y = 0.2;
    for (const [x, y, z] of [
      [0.3, 0.4, 0.38],
      [-0.26, 0.24, 0.4],
      [0.04, 0.46, 0.41],
    ])
      k.ball(g, 0.04, '#a9d6f5', x, y, z);
  },
  igloo: igloo('whole'),
  brokenigloo: igloo('broken'),
  iglooglow: igloo('glow'),
  snowscope: scope(false),
  scopeup: scope(true),
};
