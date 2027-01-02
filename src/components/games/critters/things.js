import { Box3, ExtrudeGeometry, Group, Shape } from 'three';
import { INK, TAU } from '../worldquest/questKit.js';
import { buildThing } from '../worldquest/questModels.js';
import { buildGood } from '../../little/games/shop/shopGoods.js';
import { CRITTERS, buildCritter } from './critters.js';

// Everyday things, each about 1.5 tall, standing on y = 0 and facing +x.
const flat = (id, k, draw, deep = 0.3) =>
  k.shape(`flat-${id}`, () => {
    const s = new Shape();
    draw(s);
    const g = new ExtrudeGeometry(s, {
      depth: deep,
      bevelEnabled: true,
      bevelSize: 0.07,
      bevelThickness: 0.07,
      bevelSegments: 3,
      curveSegments: 20,
    });
    g.translate(0, 0, -deep / 2);
    g.rotateY(Math.PI / 2);
    return g;
  });
const starLine = (s, R = 0.72, r = 0.36) => {
  for (let i = 0; i < 10; i += 1) {
    const a = Math.PI / 2 + (i * Math.PI) / 5,
      q = i % 2 ? r : R;
    s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q);
  }
  s.closePath();
};
const heartLine = (s) => {
  s.moveTo(0, -0.62);
  s.bezierCurveTo(-1.05, 0.05, -0.78, 0.82, -0.3, 0.72);
  s.bezierCurveTo(-0.1, 0.68, 0, 0.5, 0, 0.42);
  s.bezierCurveTo(0, 0.5, 0.1, 0.68, 0.3, 0.72);
  s.bezierCurveTo(0.78, 0.82, 1.05, 0.05, 0, -0.62);
};
const looks = (k, g, x, y, { z = 0.2, r = 0.1, grin = 0.12, blush = true } = {}) => {
  k.eyes(g, x, y, z, r);
  k.smile(g, grin, x + 0.03, y - 0.17);
  if (blush) for (const s of [-1, 1]) k.egg(g, '#ff8fab', [x, y - 0.16, s * (z + 0.13)], [0.06, 0.09, 0.14]);
};
const wheel = (k, g, x, z, r = 0.24) => {
  const w = k.part(g, [x, r, z], null);
  w.userData.roll = r;
  const t = k.drum(w, r, r, 0.18, '#2b3252', 0, 0, 0, 24);
  t.rotation.x = Math.PI / 2;
  const h = k.drum(w, r * 0.5, r * 0.5, 0.2, '#ffffff', 0, 0, 0, 16);
  h.rotation.x = Math.PI / 2;
  for (const a of [0, Math.PI / 2]) {
    const b = k.box(w, r * 0.86, 0.06, 0.215, '#ffcf2e', 0, 0, 0, 0.01);
    b.rotation.z = a;
  }
};
const glass = '#bfeaff';

export const THINGS = Object.freeze({
  star(k, g) {
    k.put(g, flat('star', k, starLine), k.paint('#ffd21f'), 0, 0.78, 0);
    looks(k, g, 0.24, 0.86);
  },
  heart(k, g) {
    k.put(g, flat('heart', k, heartLine), k.paint('#ff4b6e'), 0, 0.78, 0);
    looks(k, g, 0.24, 0.96);
  },
  sun(k, g) {
    const r = k.part(g, [0, 0.85, 0], ['x', 0.3, 1, 0]);
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * TAU,
        c = k.cone(r, 0.14, 0.34, '#ff9f1f', 0, Math.cos(a) * 0.74, Math.sin(a) * 0.74, 12);
      c.rotation.x = a;
    }
    k.egg(g, '#ffd21f', [0, 0.85, 0], [0.5, 1.2, 1.2]);
    looks(k, g, 0.24, 0.96, { z: 0.22, r: 0.11, grin: 0.16 });
  },
  moon(k, g) {
    k.put(
      g,
      flat('moon', k, (s) => {
        s.absarc(0, 0, 0.8, -2.2, 2.2, false);
        s.absarc(-0.62, 0, 0.67, 1.35, -1.35, true);
        s.closePath();
      }),
      k.paint('#fff0a8'),
      0,
      0.8,
      0,
    );
    for (const [z, y] of [
      [-0.18, 0.95],
      [-0.5, 0.95],
    ]) {
      k.egg(g, INK, [0.23, y, z], [0.06, 0.16, 0.1]);
    }
    const grin = k.smile(g, 0.1, 0.24, 0.72);
    grin.position.z = -0.36;
  },
  tree(k, g) {
    k.drum(g, 0.14, 0.2, 0.7, '#8a5a34', 0, 0.35, 0, 14);
    for (const [y, r] of [
      [0.78, 0.62],
      [1.16, 0.5],
      [1.5, 0.36],
    ])
      k.cone(g, r, 0.62, '#2fae5a', 0, y, 0, 22);
    for (let i = 0; i < 11; i += 1) {
      const a = i * 2.4,
        y = 0.62 + i * 0.095,
        r = 0.56 - i * 0.036;
      k.ball(g, 0.075, ['#ff4b5c', '#ffcf2e', '#4fc3ff'][i % 3], Math.cos(a) * r, y, Math.sin(a) * r);
    }
    k.put(g, flat('star', k, starLine), k.paint('#ffd21f', true), 0, 1.88, 0).scale.setScalar(0.3);
  },
  boat(k, g) {
    k.egg(g, '#4fb8ff', [0, 0.08, 0], [2.3, 0.18, 1.5]);
    for (const [x, w] of [
      [-0.2, 1.1],
      [0.34, 0.5],
    ])
      k.box(g, w, 0.4, 0.74, '#ef4b4b', x, 0.36, 0, 0.12);
    k.box(g, 1.62, 0.09, 0.84, '#ffffff', 0, 0.58, 0, 0.04);
    k.limb(g, '#8a5a34', [0.05, 0.6, 0], [0.05, 1.75, 0], 0.045);
    const sail = k.put(
      g,
      k.shape('flat-sail', () => {
        const s = new Shape();
        s.moveTo(0, 0);
        s.lineTo(-0.78, 0);
        s.lineTo(0, 1);
        s.closePath();
        return new ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false });
      }),
      k.paint('#ffffff'),
      0,
      0.72,
      -0.02,
    );
    sail.position.x = 0;
    const jib = k.put(g, sail.geometry, k.paint('#ffcf2e'), 0.1, 0.72, 0.02);
    jib.scale.set(-0.66, 0.8, 1);
    jib.rotation.y = Math.PI;
    jib.scale.x = 0.66;
  },
  bell(k, g) {
    k.turned(g, 'bell', '#ffc91f', [
      [0, 1.42],
      [0.24, 1.36],
      [0.36, 1.06],
      [0.42, 0.6],
      [0.66, 0.26],
      [0.68, 0.18],
      [0, 0.2],
    ]);
    k.hoop(g, 0.12, 0.045, '#e59b0f', 0, 1.5, 0);
    k.ball(g, 0.15, '#e59b0f', 0, 0.12, 0);
    looks(k, g, 0.36, 0.86, { z: 0.15, r: 0.075, grin: 0.1, blush: false });
  },
  bridge(k, g) {
    k.egg(g, '#4fb8ff', [0, 0.05, 0], [1.6, 0.14, 2.7]);
    for (const s of [-1, 1]) {
      k.box(g, 0.42, 1.3, 0.42, '#d8b98a', 0, 0.68, s * 0.52, 0.04);
      k.box(g, 0.5, 0.1, 0.5, '#b99763', 0, 1.34, s * 0.52, 0.02);
      k.cone(g, 0.32, 0.42, '#3f6fd8', 0, 1.6, s * 0.52, 4).rotation.y = Math.PI / 4;
      k.box(g, 0.03, 0.24, 0.16, '#5b4a33', 0.215, 0.95, s * 0.52, 0.01);
      k.box(g, 0.34, 0.1, 0.62, '#7a86a8', 0, 0.42, s * 1.02, 0.02);
      k.hose(
        g,
        '#4fa3ff',
        [
          [0.18, 1.2, s * 0.72],
          [0.18, 0.72, s * 1.02],
          [0.18, 0.5, s * 1.32],
        ],
        [0.03, 0.03, 0.03],
      );
    }
    for (const y of [0.42, 1.02]) k.box(g, 0.32, 0.1, 0.72, y > 1 ? '#4fa3ff' : '#7a86a8', 0, y, 0, 0.02);
  },
  bus(k, g) {
    for (const x of [-0.5, 0.5]) for (const z of [-0.36, 0.36]) wheel(k, g, x, z);
    k.box(g, 1.8, 1.24, 0.78, '#ef3b3b', 0, 0.94, 0, 0.14);
    k.box(g, 1.84, 0.09, 0.82, '#ffffff', 0, 0.94, 0, 0.02);
    for (const y of [0.7, 1.24])
      for (const s of [-1, 1])
        for (let i = 0; i < 4; i += 1) k.box(g, 0.32, 0.3, 0.03, glass, -0.6 + i * 0.4, y, s * 0.395, 0.04);
    k.box(g, 0.03, 0.3, 0.6, glass, 0.905, 1.24, 0, 0.04);
    k.eyes(g, 0.9, 0.76, 0.18, 0.1);
    k.smile(g, 0.13, 0.92, 0.55);
  },
  car(k, g) {
    for (const x of [-0.46, 0.46]) for (const z of [-0.36, 0.36]) wheel(k, g, x, z, 0.25);
    k.box(g, 1.7, 0.46, 0.8, '#ffb52e', 0, 0.5, 0, 0.16);
    k.box(g, 0.92, 0.46, 0.68, '#ffb52e', -0.1, 0.88, 0, 0.16);
    k.box(g, 0.03, 0.3, 0.52, glass, 0.365, 0.88, 0, 0.05);
    for (const s of [-1, 1]) k.box(g, 0.66, 0.28, 0.03, glass, -0.1, 0.89, s * 0.345, 0.05);
    k.eyes(g, 0.83, 0.58, 0.2, 0.09);
    k.smile(g, 0.11, 0.86, 0.42);
  },
  jet(k, g) {
    const p = k.part(g, [0, 0.9, 0], ['y', 0.05, 3, 0]);
    k.egg(p, '#ffffff', [0, 0, 0], [2, 0.56, 0.56]);
    k.egg(p, glass, [0.58, 0.16, 0], [0.5, 0.26, 0.4]);
    k.box(p, 0.5, 0.07, 2, '#2f8cff', -0.05, -0.04, 0, 0.03);
    k.box(p, 0.26, 0.05, 0.8, '#2f8cff', -0.86, 0.06, 0, 0.02);
    const fin = k.box(p, 0.34, 0.5, 0.06, '#ff4b5c', -0.84, 0.3, 0, 0.02);
    fin.rotation.z = 0.3;
    for (const s of [-1, 1]) {
      const e = k.drum(p, 0.12, 0.12, 0.4, '#ff4b5c', 0.04, -0.18, s * 0.5, 16);
      e.rotation.z = Math.PI / 2;
    }
    k.eyes(p, 0.84, 0.04, 0.12, 0.06);
  },
  van(k, g) {
    for (const x of [-0.5, 0.5]) for (const z of [-0.36, 0.36]) wheel(k, g, x, z, 0.25);
    k.box(g, 1.24, 0.98, 0.8, '#38c7b4', -0.28, 0.86, 0, 0.12);
    k.box(g, 0.66, 0.66, 0.8, '#38c7b4', 0.56, 0.7, 0, 0.12);
    k.box(g, 0.03, 0.26, 0.6, glass, 0.89, 0.84, 0, 0.04);
    for (const s of [-1, 1]) {
      k.box(g, 0.34, 0.26, 0.03, glass, 0.56, 0.84, s * 0.405, 0.04);
    }
    k.eyes(g, 0.89, 0.6, 0.2, 0.08);
    k.smile(g, 0.1, 0.91, 0.46);
  },
  bed(k, g) {
    k.box(g, 1.8, 0.24, 1.04, '#a8703f', 0, 0.36, 0, 0.05);
    for (const x of [-0.82, 0.82]) for (const z of [-0.44, 0.44]) k.box(g, 0.12, 0.36, 0.12, '#8a5a34', x, 0.18, z, 0.02);
    k.box(g, 0.13, 1.1, 1.1, '#a8703f', -0.9, 0.62, 0, 0.06);
    k.box(g, 0.12, 0.62, 1.1, '#a8703f', 0.9, 0.42, 0, 0.06);
    k.box(g, 1.62, 0.22, 0.94, '#ffffff', 0, 0.56, 0, 0.1);
    k.box(g, 1.06, 0.26, 1.02, '#5b8cff', 0.28, 0.6, 0, 0.12);
    k.egg(g, '#fff3b0', [-0.6, 0.76, 0], [0.42, 0.26, 0.74]);
  },
  hat(k, g) {
    k.drum(g, 0.86, 0.86, 0.08, '#6d3bd1', 0, 0.08, 0, 36);
    k.cone(g, 0.56, 1.5, '#7c4be0', 0, 0.84, 0, 32);
    k.drum(g, 0.54, 0.575, 0.16, '#ffcf2e', 0, 0.2, 0, 32);
    for (const [x, y, z] of [
      [0.34, 0.62, 0.12],
      [0.2, 0.98, -0.12],
      [0.3, 0.5, -0.26],
    ])
      k.put(g, flat('star', k, starLine), k.paint('#ffe04a', true), x, y, z).scale.setScalar(0.13);
  },
  cup(k, g) {
    k.turned(
      g,
      'cup',
      '#ff6f91',
      [
        [0, 0.06],
        [0.42, 0.06],
        [0.52, 0.5],
        [0.54, 1.1],
        [0.47, 1.1],
        [0.42, 0.95],
        [0, 0.93],
      ],
      32,
    );
    k.drum(g, 0.45, 0.45, 0.03, '#6b3d22', 0, 0.96, 0, 28);
    const h = k.hoop(g, 0.25, 0.07, '#ff6f91', 0, 0.6, -0.6);
    h.rotation.y = Math.PI / 2;
    looks(k, g, 0.48, 0.72, { z: 0.17, r: 0.085, grin: 0.1, blush: false });
    for (const z of [-0.14, 0.14])
      k.hose(
        g,
        '#ffffff',
        [
          [0, 1.14, z],
          [0.07, 1.3, z],
          [-0.06, 1.46, z],
          [0.03, 1.62, z],
        ],
        [0.05, 0.05, 0.04, 0.02],
      );
  },
  box(k, g) {
    k.box(g, 1.1, 0.86, 1.1, '#ff5fae', 0, 0.45, 0, 0.05);
    k.box(g, 1.2, 0.2, 1.2, '#ff86c4', 0, 0.96, 0, 0.05);
    for (const turn of [0, Math.PI / 2]) k.box(g, 0.22, 1.1, 1.22, '#ffe04a', 0, 0.545, 0, 0.02).rotation.y = turn;
    for (const s of [-1, 1]) {
      const b = k.hoop(g, 0.2, 0.065, '#ffe04a', 0, 1.24, s * 0.2);
      b.rotation.set(0, Math.PI / 2, 0);
    }
  },
  egg(k, g) {
    k.egg(g, '#fff1d6', [0, 0.72, 0], [1.05, 1.42, 1.05]);
    for (let i = 0; i < 9; i += 1) {
      const a = i * 2.4,
        y = 0.3 + i * 0.1,
        r = Math.sqrt(Math.max(0, 1 - ((y - 0.72) / 0.71) ** 2)) * 0.5;
      k.ball(g, 0.1, ['#ff8fab', '#7ad7ff', '#ffcf2e'][i % 3], Math.cos(a) * r, y, Math.sin(a) * r).scale.setScalar(1);
    }
    looks(k, g, 0.47, 0.86, { z: 0.15, r: 0.075, blush: false, grin: 0.09 });
  },
  house(k, g) {
    k.box(g, 1.3, 0.96, 1.4, '#fff1d6', 0, 0.48, 0, 0.04);
    k.cone(g, 1.22, 0.72, '#ef4b4b', 0, 1.3, 0, 4).rotation.y = Math.PI / 4;
    k.box(g, 0.05, 0.56, 0.34, '#8a5a34', 0.65, 0.29, 0, 0.03);
    k.ball(g, 0.035, '#ffcf2e', 0.69, 0.28, 0.1);
    for (const s of [-1, 1]) {
      k.box(g, 0.05, 0.32, 0.32, '#ffffff', 0.65, 0.6, s * 0.44, 0.02);
      k.box(g, 0.05, 0.24, 0.24, glass, 0.67, 0.6, s * 0.44, 0.02);
    }
    k.box(g, 0.2, 0.5, 0.2, '#b8593c', -0.26, 1.46, 0.3, 0.02);
  },
  piano(k, g) {
    k.box(g, 0.62, 1.2, 1.6, '#3b2f7a', -0.2, 0.62, 0, 0.06);
    k.box(g, 0.56, 0.16, 1.6, '#4b3d96', 0.32, 0.62, 0, 0.04);
    for (let i = 0; i < 8; i += 1) {
      k.box(g, 0.4, 0.07, 0.17, '#ffffff', 0.36, 0.73, (i - 3.5) * 0.185, 0.015);
      if (![2, 6, 7].includes(i)) k.box(g, 0.22, 0.09, 0.09, INK, 0.27, 0.78, (i - 3) * 0.185, 0.01);
    }
    for (const s of [-1, 1]) k.limb(g, '#4b3d96', [0.5, 0.05, s * 0.7], [0.5, 0.55, s * 0.7], 0.06);
    k.box(g, 0.05, 0.36, 0.62, '#fff6dc', 0.14, 1.08, 0, 0.01);
  },
  guitar(k, g) {
    const t = new Group();
    t.position.set(0, 0.62, 0.18);
    t.rotation.x = 0.42;
    g.add(t);
    for (const [y, r] of [
      [0, 0.52],
      [0.52, 0.4],
    ]) {
      const d = k.drum(t, r, r, 0.24, '#ff9d3c', 0, y, 0, 34);
      d.rotation.z = Math.PI / 2;
      const f = k.drum(t, r * 0.92, r * 0.92, 0.26, '#ffc06a', 0, y, 0, 34);
      f.rotation.z = Math.PI / 2;
    }
    const hole = k.drum(t, 0.17, 0.17, 0.28, '#5b3218', 0, 0.3, 0, 24);
    hole.rotation.z = Math.PI / 2;
    k.box(t, 0.14, 1.05, 0.17, '#7d4a26', 0.08, 1.2, 0, 0.02);
    k.box(t, 0.14, 0.34, 0.28, '#5b3218', 0.08, 1.82, 0, 0.04);
    k.box(t, 0.08, 0.08, 0.42, '#5b3218', 0.14, -0.14, 0, 0.02);
    for (const z of [-0.05, 0, 0.05]) k.box(t, 0.012, 1.84, 0.014, '#ffffff', 0.175, 0.78, z, 0.003);
  },
  bells(k, g) {
    for (const s of [-1, 1]) {
      const rail = k.box(g, 0.14, 0.12, 1.84, '#a8703f', s * 0.3, 0.14, 0, 0.03);
      rail.rotation.y = s * 0.13;
    }
    ['#ff4b5c', '#ff8a2a', '#ffc91f', '#46c04d', '#2f8cff', '#8d5cf6'].forEach((c, i) =>
      k.box(g, 1.3 - i * 0.13, 0.12, 0.24, c, 0, 0.28, (2.5 - i) * 0.3, 0.05),
    );
    for (const s of [-1, 1]) {
      k.limb(g, '#fff1d6', [0.1, 0.45, s * 0.3], [0.5, 1.05, s * 0.75], 0.03);
      k.ball(g, 0.12, '#ff4b5c', 0.08, 0.42, s * 0.28);
    }
  },
  bee(k, g) {
    const b = k.part(g, [0, 0.8, 0], ['z', 0.1, 4, 0]);
    k.egg(b, '#ffd21f', [0, 0, 0], [1.2, 0.84, 0.86]);
    for (const x of [-0.3, 0.02]) {
      const h = k.hoop(b, x ? 0.375 : 0.42, 0.075, INK, x, 0, 0);
      if (x < -0.1) h.scale.setScalar(0.9);
      h.rotation.y = Math.PI / 2;
    }
    k.cone(b, 0.09, 0.24, INK, -0.68, 0, 0, 12).rotation.z = Math.PI / 2;
    k.eyes(b, 0.46, 0.1, 0.19, 0.1);
    k.smile(b, 0.1, 0.565, -0.08);
    for (const s of [-1, 1]) {
      k.limb(b, INK, [0.4, 0.34, s * 0.12], [0.52, 0.62, s * 0.2], 0.025);
      k.ball(b, 0.06, INK, 0.52, 0.62, s * 0.2);
      const w = k.part(b, [-0.02, 0.32, s * 0.16], ['x', 0.7, 40, s > 0 ? 0 : Math.PI]);
      w.userData.flap = true;
      k.egg(w, '#e4f7ff', [-0.05, 0.26, s * 0.2], [0.4, 0.66, 0.1]).rotation.x = s * 0.6;
    }
  },
});
export const GOODS = new Set([
  'apple',
  'banana',
  'ball',
  'drum',
  'robot',
  'cake',
  'planet',
  'saucer',
  'alien',
  'dinosaur',
  'teddy',
  'melon',
  'doughnut',
  'cupcake',
  'volcano',
  'leaf',
]);
const SIZE = {
  whale: 0.62,
  elephant: 0.62,
  giraffe: 0.5,
  lion: 0.8,
  zebra: 0.72,
  camel: 0.62,
  ostrich: 0.72,
  rocket: 1.15,
  clownfish: 1.1,
  squid: 1.1,
  sub: 0.9,
};
export function buildAny(k, id) {
  if (CRITTERS[id]) return buildCritter(k, id);
  const g = new Group();
  if (THINGS[id]) {
    THINGS[id](k, g);
    return g;
  }
  if (GOODS.has(id)) {
    const good = buildGood(k, id);
    good.rotation.y = Math.PI / 2;
    good.scale.setScalar(1.55);
    g.add(good);
    return g;
  }
  const one = buildThing(k, id);
  one.scale.setScalar(SIZE[id] ?? 1);
  g.add(one);
  // Sea things are made around their middle, so lift them onto the grass.
  g.updateMatrixWorld(true);
  one.position.y -= new Box3().setFromObject(g).min.y;
  g.userData.wheels = one.userData.wheels;
  one.userData.wheels = undefined;
  return g;
}
