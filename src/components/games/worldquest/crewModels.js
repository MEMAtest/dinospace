import { Group, MeshStandardMaterial, SphereGeometry, TorusGeometry } from 'three';
import { INK, TAU } from './questKit.js';

export const wheel = (k, g, x, z, r, tyre = '#37405c', hub = '#ffcf2e') => {
  const w = k.part(g, [x, r, z], null);
  w.userData.roll = r;
  const t = k.drum(w, r, r, 0.26, tyre, 0, 0, 0, 20);
  t.rotation.x = Math.PI / 2;
  const h = k.drum(w, r * 0.55, r * 0.55, 0.3, hub, 0, 0, 0, 16);
  h.rotation.x = Math.PI / 2;
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * TAU,
      b = k.box(w, r * 0.34, r * 0.24, 0.27, tyre, Math.cos(a) * r, Math.sin(a) * r, 0, 0.02);
    b.rotation.z = a;
  }
  return w;
};
// Clear bubble windows are drawn on their own, after everything else.
const glass = (k, g, [x, y, z], [w, h, d]) => {
  const m = k.put(
    g,
    k.shape('glass', () => new SphereGeometry(0.5, 26, 18)),
    (k.glass ??= k.keep(
      new MeshStandardMaterial({
        color: '#c8f4ff',
        transparent: true,
        opacity: 0.26,
        roughness: 0.08,
        metalness: 0.1,
        depthWrite: false,
      }),
    )),
    x,
    y,
    z,
  );
  m.scale.set(w, h, d);
  m.castShadow = false;
  m.receiveShadow = false;
  m.userData.blink = true;
  m.renderOrder = 5;
  return m;
};

// The explorers. Amari is taller, Askia is smaller, and Pip is their robot.
const KIDS = {
  amari: { skin: '#8d5738', hair: '#1d1620', suit: '#ff7a2e', trim: '#ffffff', size: 1 },
  askia: { skin: '#9a6242', hair: '#1d1620', suit: '#22b5a4', trim: '#ffffff', size: 0.84 },
};
function face(k, g, { skin, hair }, y) {
  k.egg(g, skin, [0, y, 0], [0.72, 0.74, 0.7]);
  k.egg(g, hair, [-0.07, y + 0.14, 0], [0.74, 0.62, 0.75]);
  for (let i = 0; i < 9; i += 1) {
    const a = -1.5 + i * 0.375;
    k.ball(g, 0.1, hair, 0.12, y + 0.29 - Math.abs(a) * 0.04, a * 0.2);
  }
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * TAU,
      r = 0.2 + (i % 2) * 0.09;
    k.ball(g, 0.1, hair, Math.cos(a) * r - 0.06, y + 0.42 - (i % 2) * 0.07, Math.sin(a) * r);
  }
  k.eyes(g, 0.31, y + 0.02, 0.135, 0.085);
  k.smile(g, 0.09, 0.345, y - 0.13, '#5b2b1c');
  for (const s of [-1, 1]) {
    k.egg(g, skin, [0, y - 0.02, s * 0.36], [0.16, 0.2, 0.1]);
    k.egg(g, '#c9705a', [0.27, y - 0.11, s * 0.22], [0.08, 0.08, 0.1]);
  }
  k.egg(g, skin, [0.36, y - 0.05, 0], [0.09, 0.08, 0.1]);
}
export function buildKid(k, who, sitting = false) {
  const g = new Group(),
    look = KIDS[who],
    { suit, trim, skin } = look;
  if (sitting) {
    k.egg(g, suit, [0, 0.2, 0], [0.52, 0.62, 0.62]);
    k.hoop(g, 0.2, 0.055, trim, 0, 0.46, 0).rotation.x = Math.PI / 2;
    face(k, g, look, 0.78);
    return g;
  }
  k.egg(g, suit, [0, 0.72, 0], [0.52, 0.72, 0.62]);
  k.box(g, 0.12, 0.16, 0.2, trim, 0.23, 0.78, 0, 0.04);
  k.egg(g, '#ffcf2e', [0.3, 0.8, 0], [0.06, 0.1, 0.1]);
  k.hoop(g, 0.2, 0.055, trim, 0, 1.03, 0).rotation.x = Math.PI / 2;
  k.hoop(g, 0.255, 0.045, trim, 0, 0.56, 0).rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) {
    const leg = k.part(g, [0, 0.48, s * 0.15], ['z', 0.4, 6, s > 0 ? 0 : Math.PI]);
    leg.userData.leg = true;
    k.limb(leg, suit, [0, 0, 0], [0, -0.28, 0], 0.115);
    k.egg(leg, trim, [0.05, -0.4, 0], [0.36, 0.2, 0.24]);
    const arm = k.part(g, [0, 0.94, s * 0.27], ['x', 0.5, 5, s > 0 ? 0 : 0.6]);
    arm.userData.arm = s;
    k.limb(arm, suit, [0, 0, 0], [0.05, -0.24, s * 0.17], 0.09);
    k.ball(arm, 0.1, skin, 0.07, -0.34, s * 0.23);
  }
  face(k, g, look, 1.35);
  return g;
}
export function buildPip(k) {
  const g = new Group();
  k.egg(g, '#f2f6ff', [0, 0.36, 0], [0.52, 0.56, 0.52]);
  k.egg(g, '#38cfe0', [0.21, 0.36, 0], [0.14, 0.24, 0.26]);
  k.egg(g, '#f2f6ff', [0, 0.88, 0], [0.72, 0.6, 0.76]);
  k.egg(g, '#1d2a55', [0.16, 0.88, 0], [0.5, 0.42, 0.6]);
  for (const s of [-1, 1]) {
    k.egg(g, k.paint('#6df3ff', true), [0.385, 0.92, s * 0.12], [0.07, 0.15, 0.11]);
    k.drum(g, 0.1, 0.1, 0.1, '#38cfe0', 0, 0.9, s * 0.39, 12).rotation.x = Math.PI / 2;
  }
  const grin = k.smile(g, 0.06, 0.405, 0.81);
  grin.material = k.paint('#6df3ff', true);
  k.limb(g, '#aab6d6', [0, 1.15, 0], [0, 1.32, 0], 0.025);
  k.ball(g, 0.07, '#ff5d8f', 0, 1.37, 0, true);
  for (const s of [-1, 1]) {
    const arm = k.part(g, [0, 0.5, s * 0.25], ['x', 0.5, 5, s]);
    arm.userData.arm = s;
    k.limb(arm, '#aab6d6', [0, 0, 0], [0.06, -0.1, s * 0.16], 0.05);
    k.ball(arm, 0.075, '#38cfe0', 0.08, -0.14, s * 0.22);
  }
  k.egg(g, k.paint('#8ff0ff', true), [0, 0.06, 0], [0.3, 0.08, 0.3]);
  return g;
}
// Sat on their seats, side by side, all looking ahead.
export function aboard(k, g, spots) {
  spots.forEach(([who, x, y, z, s]) => {
    const one = who === 'pip' ? buildPip(k) : buildKid(k, who, true);
    one.position.set(x, y, z);
    one.scale.setScalar(s);
    one.userData.wheels?.forEach((p) => {
      p.userData.swing = null;
    });
    g.add(one);
  });
}

export const CREW = {
  amari: (k, g) => g.copy(buildKid(k, 'amari')),
  askia: (k, g) => g.copy(buildKid(k, 'askia')),
  pip: (k, g) => g.copy(buildPip(k)),
  // The Bubble Sub.
  sub(k, g) {
    const c = '#ff7a2e',
      d = '#d95a16',
      t = '#22b5a4';
    k.egg(g, c, [-0.42, 0, 0], [2.3, 1.5, 1.45]);
    k.egg(g, '#fff3df', [-0.1, -0.3, 0], [2.4, 1.02, 1.36]);
    k.egg(g, d, [-0.45, 0.62, 0], [1, 0.56, 0.72]);
    k.box(g, 0.2, 0.42, 0.2, d, -0.5, 1, 0, 0.05);
    k.box(g, 0.34, 0.16, 0.2, d, -0.42, 1.24, 0, 0.05);
    k.egg(g, '#8fe9ff', [-0.24, 1.24, 0], [0.06, 0.12, 0.15]);
    aboard(k, g, [
      ['amari', 0.72, -0.2, 0.28, 0.8],
      ['askia', 0.74, -0.2, -0.3, 0.75],
      ['pip', 0.28, 0.02, 0, 0.56],
    ]);
    k.egg(g, '#274a78', [0.62, -0.34, 0], [0.96, 0.4, 1.02]);
    glass(k, g, [0.66, 0.16, 0], [1.44, 1.36, 1.42]);
    const rim = k.put(
      g,
      k.shape('rim', () => new TorusGeometry(0.66, 0.075, 8, 30)),
      t,
      0.18,
      0.12,
      0,
    );
    rim.rotation.y = Math.PI / 2;
    for (const s of [-1, 1]) {
      k.egg(g, t, [-0.5, -0.12, s * 0.68], [0.95, 0.22, 0.5]).rotation.y = s * 0.35;
      const port = k.drum(g, 0.2, 0.2, 0.1, t, -0.5, 0.16, s * 0.63, 20);
      port.rotation.x = Math.PI / 2;
      const pane = k.drum(g, 0.14, 0.14, 0.12, '#bff2ff', -0.5, 0.16, s * 0.64, 18);
      pane.rotation.x = Math.PI / 2;
      k.drum(g, 0.15, 0.11, 0.2, '#ffcf2e', 1.02, -0.58, s * 0.3, 14).rotation.z = Math.PI / 2;
      k.egg(g, k.paint('#fff7b8', true), [1.13, -0.58, s * 0.3], [0.1, 0.24, 0.24]);
    }
    k.egg(g, t, [-1.42, 0.36, 0], [0.62, 0.7, 0.14], 0.4);
    k.egg(g, t, [-1.42, -0.3, 0], [0.56, 0.5, 0.14], -0.4);
    const prop = k.part(g, [-1.58, 0, 0], null);
    prop.userData.spin = 9;
    k.egg(prop, '#ffcf2e', [0, 0, 0], [0.26, 0.22, 0.22]);
    for (let i = 0; i < 4; i += 1) {
      const a = (i / 4) * TAU,
        b = k.egg(prop, '#ffcf2e', [0, Math.cos(a) * 0.26, Math.sin(a) * 0.26], [0.09, 0.42, 0.2]);
      b.rotation.set(a, 0, 0);
    }
  },
  // The Rumbler: a safari truck.
  truck(k, g) {
    const c = '#22b5a4',
      d = '#158677';
    k.box(g, 2.5, 0.42, 1.3, c, 0, 0.72, 0, 0.14);
    k.box(g, 0.8, 0.36, 1.18, c, 0.86, 1.04, 0, 0.14);
    k.box(g, 2.62, 0.16, 1.38, '#39425f', 0, 0.5, 0, 0.05);
    k.box(g, 0.16, 0.26, 1.34, '#39425f', 1.32, 0.6, 0, 0.06);
    k.box(g, 0.05, 0.22, 0.6, '#ffffff', 1.27, 1, 0, 0.02);
    for (const s of [-1, 1]) {
      k.egg(g, k.paint('#fff7b8', true), [1.27, 1.02, s * 0.44], [0.12, 0.26, 0.26]);
      for (const x of [-1, 0.36]) k.limb(g, '#ffcf2e', [x, 0.95, s * 0.56], [x + (x > 0 ? -0.12 : 0), 2.12, s * 0.54], 0.045);
      for (const x of [-0.82, 0.86]) {
        k.egg(g, d, [x, 0.72, s * 0.6], [0.98, 0.62, 0.32]);
        wheel(k, g, x, s * 0.62, 0.36);
      }
    }
    k.box(g, 1.74, 0.1, 1.36, '#ffcf2e', -0.42, 2.16, 0, 0.05);
    k.box(g, 0.74, 0.22, 0.6, '#ff7a2e', -0.7, 2.32, 0, 0.06);
    for (const z of [-0.3, 0.3]) k.box(g, 0.5, 0.18, 0.16, '#fff3df', -0.02, 2.29, z, 0.07);
    k.box(g, 0.05, 0.5, 1.1, k.paint('#bff2ff'), 0.4, 1.32, 0, 0.02).rotation.z = 0.12;
    aboard(k, g, [
      ['amari', -0.02, 0.86, 0.29, 0.76],
      ['askia', -0.04, 0.88, -0.3, 0.72],
      ['pip', -0.74, 0.88, 0, 0.74],
    ]);
    for (const [x, y] of [[0.02, 0.7]]) k.egg(g, '#ffcf2e', [x, y, 0.66], [0.36, 0.36, 0.06]);
  },
  // The Sand Skipper: a desert buggy with a soft brush on its arm.
  buggy(k, g) {
    const c = '#ffb52e',
      d = '#e08a12';
    k.box(g, 2.3, 0.34, 1.1, c, 0, 0.72, 0, 0.14);
    k.egg(g, c, [0.95, 0.84, 0], [0.96, 0.58, 1.1]);
    k.egg(g, '#ff7a2e', [0.95, 1.08, 0], [0.6, 0.16, 0.36]);
    k.box(g, 2.3, 0.12, 1.2, '#39425f', 0, 0.53, 0, 0.04);
    for (const s of [-1, 1]) {
      k.egg(g, k.paint('#fff7b8', true), [1.32, 0.92, s * 0.3], [0.14, 0.24, 0.24]);
      wheel(k, g, 0.84, s * 0.66, 0.36, '#37405c', '#22b5a4');
      wheel(k, g, -0.82, s * 0.68, 0.46, '#37405c', '#22b5a4');
      k.hose(
        g,
        d,
        [
          [0.42, 0.86, s * 0.46],
          [0.05, 1.96, s * 0.42],
          [-0.6, 1.96, s * 0.42],
          [-1.06, 0.86, s * 0.46],
        ],
        [0.05, 0.05, 0.05, 0.05],
        8,
        22,
      );
    }
    for (const x of [0, -0.55]) k.limb(g, d, [x, 1.98, -0.42], [x, 1.98, 0.42], 0.05);
    k.egg(g, '#ffffff', [-0.28, 2.04, 0], [0.9, 0.08, 1]);
    aboard(k, g, [
      ['amari', 0.04, 0.78, 0.26, 0.74],
      ['askia', 0.02, 0.8, -0.27, 0.7],
      ['pip', -0.58, 0.8, 0, 0.7],
    ]);
    k.limb(g, '#8a94ad', [-0.95, 0.9, 0], [-1.3, 1.4, 0], 0.07);
    k.drum(g, 0.03, 0.03, 0.8, '#8a94ad', -1.12, 2.2, 0.3, 8);
    k.box(g, 0.34, 0.22, 0.03, '#ff5d6c', -1.29, 2.46, 0.3, 0.01);
  },
  // The Snow Cruiser: warm inside, with wide tracks that do not sink.
  cruiser(k, g) {
    const c = '#e8483f',
      d = '#b9302a';
    k.box(g, 2.3, 0.5, 1.12, c, 0, 0.86, 0, 0.16);
    k.egg(g, c, [0.98, 0.92, 0], [0.8, 0.6, 1.08]);
    k.box(g, 2.2, 0.1, 1.18, '#ffffff', 0, 1.06, 0, 0.04);
    k.box(g, 1.5, 0.12, 1.2, c, -0.36, 2.06, 0, 0.06);
    k.box(g, 0.5, 0.18, 0.7, '#ffcf2e', -0.62, 2.2, 0, 0.06);
    for (const s of [-1, 1]) {
      k.box(g, 2.3, 0.16, 0.36, '#39425f', 0, 0.08, s * 0.64, 0.07);
      k.box(g, 2.1, 0.14, 0.36, '#39425f', 0, 0.62, s * 0.64, 0.06);
      for (const x of [-0.92, -0.32, 0.3, 0.9]) wheel(k, g, x, s * 0.64, 0.29, '#525d80', '#ffcf2e');
      k.egg(g, k.paint('#fff7b8', true), [1.3, 1, s * 0.34], [0.14, 0.26, 0.26]);
      for (const x of [-1.02, 0.3]) k.limb(g, d, [x, 1.06, s * 0.52], [x, 2.04, s * 0.52], 0.05);
    }
    const blade = k.box(g, 0.1, 0.42, 1.5, '#ffcf2e', 1.5, 0.4, 0, 0.04);
    blade.rotation.z = -0.2;
    aboard(k, g, [
      ['amari', 0, 0.98, 0.27, 0.74],
      ['askia', -0.02, 1, -0.28, 0.7],
      ['pip', -0.66, 1, 0, 0.68],
    ]);
    k.limb(g, '#8a94ad', [-1.02, 2.1, 0.4], [-1.02, 2.7, 0.4], 0.025);
    k.box(g, 0.34, 0.2, 0.03, '#22b5a4', -1.2, 2.6, 0.4, 0.01);
  },
  // The Jungle Hopper: floats over mud and water on two big fans.
  hopper(k, g) {
    const c = '#5cbf4a',
      d = '#3c9337';
    k.egg(g, c, [0, 0.66, 0], [2.6, 0.8, 1.42]);
    k.egg(g, '#ffe9a8', [0.02, 0.5, 0], [2.4, 0.5, 1.3]);
    k.egg(g, d, [-1.06, 1.02, 0], [0.5, 0.8, 0.14], 0.5);
    k.hoop(g, 0.72, 0.09, '#39425f', 0, 0.24, 0).rotation.x = Math.PI / 2;
    k.egg(g, k.paint('#bff7ff', true), [0, 0.2, 0], [1.2, 0.1, 1]);
    for (const s of [-1, 1]) {
      k.egg(g, '#ffffff', [1, 0.94, s * 0.3], [0.32, 0.36, 0.34]);
      k.egg(g, INK, [1.12, 0.96, s * 0.31], [0.16, 0.22, 0.22]);
      k.ball(g, 0.035, '#ffffff', 1.2, 1.03, s * 0.33, true);
      k.limb(g, d, [-0.3, 0.68, s * 0.6], [-0.3, 0.72, s * 0.98], 0.07);
      k.hoop(g, 0.42, 0.075, '#ff7a2e', -0.3, 0.74, s * 1.2).rotation.x = Math.PI / 2;
      const fan = k.part(g, [-0.3, 0.74, s * 1.2], null);
      fan.userData.spin = 14;
      fan.rotation.order = 'ZYX';
      fan.rotation.z = Math.PI / 2;
      for (let i = 0; i < 3; i += 1) {
        const a = (i / 3) * TAU,
          b = k.egg(fan, '#fff3df', [0, Math.cos(a) * 0.19, Math.sin(a) * 0.19], [0.05, 0.4, 0.15]);
        b.rotation.set(a, 0, 0);
      }
      k.ball(fan, 0.09, '#ffcf2e', 0, 0, 0);
      k.egg(g, '#ffcf2e', [0.3, 0.72, s * 0.68], [0.26, 0.26, 0.08]);
    }
    aboard(k, g, [
      ['amari', 0.32, 0.86, 0.28, 0.76],
      ['askia', 0.3, 0.88, -0.29, 0.72],
      ['pip', -0.4, 0.9, 0, 0.72],
    ]);
    k.egg(g, '#24305c', [0.76, 0.98, 0], [0.4, 0.22, 0.8]);
  },
  // The Big Red Bus, with seats on top.
  bus(k, g) {
    const c = '#d8343f',
      d = '#a92730',
      w = '#fff3df';
    k.box(g, 2.7, 0.86, 1.2, c, 0, 0.78, 0, 0.12);
    k.box(g, 2.72, 0.1, 1.22, w, 0, 1.24, 0, 0.03);
    k.box(g, 2.66, 0.44, 1.18, c, 0, 1.44, 0, 0.1);
    k.box(g, 2.3, 0.1, 0.96, '#5d4640', -0.04, 1.62, 0, 0.03);
    k.box(g, 2.74, 0.12, 1.24, '#39425f', 0, 0.36, 0, 0.04);
    for (const s of [-1, 1]) {
      for (const x of [-0.92, -0.42, 0.08, 0.58]) k.box(g, 0.4, 0.34, 0.04, '#bfe6f7', x, 0.94, s * 0.6, 0.03);
      k.egg(g, k.paint('#fff7b8', true), [1.36, 0.6, s * 0.4], [0.1, 0.2, 0.2]);
      wheel(k, g, 0.84, s * 0.56, 0.31);
      wheel(k, g, -0.84, s * 0.56, 0.31);
      k.limb(g, w, [-1.26, 1.82, s * 0.54], [1.2, 1.82, s * 0.54], 0.035);
      for (const x of [-1.26, -0.4, 0.44, 1.2]) k.limb(g, w, [x, 1.6, s * 0.54], [x, 1.82, s * 0.54], 0.03);
    }
    k.box(g, 0.05, 0.4, 0.96, '#bfe6f7', 1.35, 0.98, 0, 0.03);
    k.box(g, 0.05, 0.16, 0.7, '#ffd23c', 1.35, 1.42, 0, 0.02);
    k.box(g, 0.05, 0.13, 0.62, d, 1.37, 0.6, 0, 0.02);
    k.box(g, 0.05, 0.3, 1, k.paint('#cdefff'), 1.16, 1.84, 0, 0.02);
    aboard(k, g, [
      ['amari', 0.56, 1.62, 0.27, 0.76],
      ['askia', 0.54, 1.64, -0.28, 0.72],
      ['pip', -0.4, 1.62, 0, 0.72],
    ]);
    k.limb(g, '#8a94ad', [-1.2, 1.6, 0], [-1.2, 2.6, 0], 0.03);
    const flag = k.part(g, [-1.2, 2.44, 0], ['y', 0.3, 5, 0]);
    k.box(flag, 0.46, 0.28, 0.03, '#ffcf2e', -0.25, 0, 0, 0.01);
  },
  // The Blossom Bullet: a little fast train that can go anywhere.
  bullet(k, g) {
    const c = '#ffffff',
      b = '#ee6fa3',
      d = '#c94a80';
    k.box(g, 1.9, 0.62, 1.12, c, -0.46, 0.66, 0, 0.2);
    k.hose(
      g,
      c,
      [
        [0.3, 0.66, 0],
        [0.8, 0.62, 0],
        [1.3, 0.5, 0],
        [1.66, 0.42, 0],
      ],
      [0.5, 0.48, 0.32, 0.08],
      18,
      16,
    );
    k.egg(g, c, [0.7, 0.42, 0], [1.9, 0.44, 0.98]);
    k.box(g, 2, 0.1, 1.16, '#39425f', -0.42, 0.36, 0, 0.04);
    for (const s of [-1, 1]) {
      k.box(g, 1.96, 0.14, 0.04, b, -0.42, 0.62, s * 0.57, 0.02);
      k.hose(
        g,
        b,
        [
          [0.5, 0.6, s * 0.5],
          [1, 0.52, s * 0.4],
          [1.5, 0.42, s * 0.16],
        ],
        [0.07, 0.065, 0.02],
        7,
        10,
      );
      k.egg(g, k.paint('#fff7b8', true), [1.22, 0.52, s * 0.3], [0.24, 0.12, 0.1]);
      for (const x of [-1, -0.3, 0.5]) wheel(k, g, x, s * 0.5, 0.25, '#37405c', '#ee6fa3');
      k.egg(g, d, [-1.38, 0.96, s * 0.42], [0.6, 0.5, 0.1], 0.5);
    }
    aboard(k, g, [
      ['amari', 0.16, 0.72, 0.27, 0.76],
      ['askia', 0.14, 0.74, -0.28, 0.72],
      ['pip', -0.6, 0.76, 0, 0.72],
    ]);
    k.box(g, 0.05, 0.32, 0.92, k.paint('#cdefff'), 0.62, 1.12, 0, 0.02).rotation.z = 0.5;
    for (const [x, y, z] of [
      [-1.1, 0.98, 0.3],
      [-1.24, 0.98, -0.24],
    ])
      for (let i = 0; i < 5; i += 1) {
        const a = (i / 5) * TAU;
        k.egg(g, '#ffc4dc', [x + Math.cos(a) * 0.1, y, z + Math.sin(a) * 0.1], [0.13, 0.05, 0.13]);
      }
  },
  rocket(k, g) {
    k.turned(
      g,
      'rocket',
      '#ffffff',
      [
        [0, -0.7],
        [0.3, -0.68],
        [0.42, -0.3],
        [0.44, 0.15],
        [0.34, 0.6],
        [0.16, 0.94],
        [0, 1.06],
      ],
      24,
    );
    k.turned(
      g,
      'nose',
      '#ff5d5d',
      [
        [0.325, 0.62],
        [0.17, 0.95],
        [0, 1.09],
      ],
      24,
    );
    k.egg(g, '#22b5a4', [0.36, 0.2, 0], [0.2, 0.44, 0.44]);
    k.egg(g, '#bff2ff', [0.4, 0.2, 0], [0.2, 0.32, 0.32]);
    for (let i = 0; i < 3; i += 1) {
      const a = (i / 3) * TAU + 0.5,
        f = k.egg(g, '#ff7a2e', [Math.cos(a) * 0.46, -0.52, Math.sin(a) * 0.46], [0.5, 0.66, 0.12]);
      f.rotation.y = -a;
    }
    k.drum(g, 0.2, 0.26, 0.16, '#8a94ad', 0, -0.76, 0, 16);
    const fire = k.part(g, [0, -0.84, 0], null);
    fire.userData.fire = true;
    const f = k.cone(fire, 0.2, 0.62, k.paint('#ffb52e', true), 0, -0.3, 0, 12);
    f.rotation.x = Math.PI;
    const i = k.cone(fire, 0.11, 0.4, k.paint('#fff7b8', true), 0, -0.2, 0, 12);
    i.rotation.x = Math.PI;
  },
};
