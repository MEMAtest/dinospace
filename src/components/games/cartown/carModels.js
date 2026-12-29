import { ExtrudeGeometry, Group, Shape, SplineCurve, Vector2 } from 'three';
import { TAU } from '../worldquest/questKit.js';
import { buildKid } from '../worldquest/crewModels.js';
import { SIZE } from './cars.js';

// Every car of Car Town. They stand on y = 0 and look along +x, with their middle at x = 0. Open at the sides, so that he can see himself drive.
// Wheels are parts of their own in `userData.wheels`: `roll` is the size, `steer` marks the front ones.
export const GOLD = '#f7b92e',
  DARK = '#2b3350',
  STEEL = '#c3cddf',
  SEATS = '#7a4a2c';
const lit = (k, colour = '#fff2b8') => k.paint(colour, true);

// A body with soft edges: `points` is what it looks like from the side, pulled out to `wide`.
export function hull(k, g, id, points, wide, colour, { edge = 0.12, sharp = false, z = 0 } = {}) {
  const made = k.shape(`hull-${id}`, () => {
    const s = new Shape();
    if (sharp) points.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
    else s.setFromPoints(new SplineCurve([...points, points[0]].map(([x, y]) => new Vector2(x, y))).getPoints(points.length * 5));
    const geo = new ExtrudeGeometry(s, { depth: wide - edge * 2, bevelEnabled: true, bevelSize: edge * 0.7, bevelThickness: edge, bevelSegments: 4, curveSegments: 8 }); // prettier-ignore
    geo.translate(0, 0, -(wide - edge * 2) / 2);
    return geo;
  });
  return k.put(g, made, colour, 0, 0, z);
}
export function tyre(k, g, x, z, r, { hub = STEEL, wide = 0.3, steer = false, spokes = 5, grip = 0 } = {}) {
  const w = k.part(g, [x, r, z], null),
    out = Math.sign(z) || 1;
  Object.assign(w.userData, { roll: r, steer });
  k.drum(w, r, r, wide, '#2f3650', 0, 0, 0, 30).rotation.x = Math.PI / 2;
  k.drum(w, r * 0.66, r * 0.66, wide + 0.04, hub, 0, 0, 0, 26).rotation.x = Math.PI / 2;
  k.drum(w, r * 0.52, r * 0.52, wide + 0.05, DARK, 0, 0, 0, 24).rotation.x = Math.PI / 2;
  for (let i = 0; i < spokes; i += 1) {
    const a = (i / spokes) * TAU;
    k.box(w, r * 0.62, r * 0.16, 0.05, hub, Math.cos(a) * r * 0.32, Math.sin(a) * r * 0.32, out * (wide / 2 + 0.02), 0.02).rotation.z = a; // prettier-ignore
  }
  k.drum(w, r * 0.2, r * 0.2, wide + 0.12, GOLD, 0, 0, 0, 16).rotation.x = Math.PI / 2;
  for (let i = 0; i < grip; i += 1) {
    const a = (i / grip) * TAU;
    k.box(w, r * 0.2, r * 0.22, wide + 0.03, '#2f3650', Math.cos(a) * r, Math.sin(a) * r, 0, 0.02).rotation.z = a;
  }
  return w;
}
const four = (k, g, front, back, z, r, more = {}) => {
  for (const s of [-1, 1]) {
    tyre(k, g, front, s * z, r, { ...more, steer: true });
    tyre(k, g, back, s * z, more.big ?? r, more);
  }
};
const lamps = (k, g, x, y, z, r = 0.17) => {
  for (const s of [-1, 1]) {
    k.drum(g, r * 1.25, r * 1.25, 0.12, STEEL, x, y, s * z, 24).rotation.z = Math.PI / 2;
    k.ball(g, r, lit(k), x + 0.05, y, s * z).scale.x = 0.55;
  }
};
const tails = (k, g, x, y, z) => {
  for (const s of [-1, 1]) k.egg(g, lit(k, '#ff4d4d'), [x, y, s * z], [0.1, 0.18, 0.3]);
};
const bumper = (k, g, x, y, wide) => {
  k.box(g, 0.16, 0.18, wide, STEEL, x, y, 0, 0.07);
};
const plate = (k, g, x, y) => k.box(g, 0.05, 0.18, 0.56, '#ffe066', x, y, 0, 0.03);
const wheelOf = (k, g, x, y, z = -0.3) => (k.hoop(g, 0.2, 0.04, DARK, x, y, z).rotation.y = Math.PI / 2);
const seat = (k, g, x, y, z = 0, wide = 1.1, colour = SEATS) => {
  k.box(g, 0.24, 0.6, wide, colour, x, y + 0.3, z, 0.1);
  k.box(g, 0.56, 0.18, wide, colour, x + 0.26, y, z, 0.08);
};
// The front window: a golden or steel frame with light in it.
const screen = (k, g, x, y, high, wide, lean = 0.3, frame = STEEL) => {
  for (const s of [-1, 1]) k.box(g, 0.08, high, 0.08, frame, x - (high * Math.tan(lean)) / 2, y + high / 2, (s * wide) / 2, 0.03).rotation.z = lean; // prettier-ignore
  k.box(g, 0.08, 0.08, wide, frame, x - high * Math.tan(lean), y + high, 0, 0.03);
  k.box(g, 0.02, high * 0.3, wide - 0.08, lit(k, '#c9f1ff'), x - high * 0.15 * Math.tan(lean), y + high * 0.16, 0, 0.01).rotation.z = lean; // prettier-ignore
};
// A roof on four posts.
const roof = (k, g, from, to, low, high, wide, colour, post = STEEL) => {
  for (const x of [from + 0.1, to - 0.1])
    for (const s of [-1, 1]) k.box(g, 0.1, high - low, 0.1, post, x, (low + high) / 2, s * (wide / 2 - 0.1), 0.04);
  k.box(g, to - from + 0.16, 0.16, wide + 0.06, colour, (from + to) / 2, high, 0, 0.08);
};

const MAKE = {
  mini(k, g, c) {
    hull(k, g, 'mini', [[-1.4, 0.5], [-1.44, 0.86], [-1.1, 1.06], [0.1, 1.02], [0.9, 1], [1.36, 0.82], [1.44, 0.5], [0.9, 0.36], [-0.9, 0.36]], 1.56, c); // prettier-ignore
    k.box(g, 1.5, 0.1, 1.2, DARK, -0.35, 1.06, 0, 0.05);
    k.box(g, 1.2, 0.05, 0.3, '#ffffff', 0.86, 1.03, 0, 0.02).rotation.z = -0.12;
    for (const s of [-1, 1]) k.box(g, 2.3, 0.07, 0.05, GOLD, 0, 0.66, s * 0.79, 0.02);
    screen(k, g, 0.42, 1.04, 0.62, 1.24);
    roof(k, g, -1.12, 0.24, 1.05, 2.12, 1.34, '#ffffff', c);
    seat(k, g, -0.86, 1.02);
    wheelOf(k, g, 0.18, 1.3);
    lamps(k, g, 1.36, 0.78, 0.48);
    tails(k, g, -1.45, 0.82, 0.54);
    bumper(k, g, 1.48, 0.46, 1.4);
    bumper(k, g, -1.48, 0.46, 1.4);
    plate(k, g, 1.57, 0.5);
    four(k, g, 0.92, -0.92, 0.72, 0.38);
    return { kid: [-0.4, 0.9], friend: [-0.45, 2.2] };
  },
  electric(k, g, c) {
    hull(k, g, 'electric', [[-1.54, 0.44], [-1.58, 0.86], [-1.2, 1.14], [-0.2, 1.08], [0.8, 1], [1.46, 0.74], [1.62, 0.46], [1, 0.34], [-1, 0.34]], 1.62, c, { edge: 0.2 }); // prettier-ignore
    k.box(g, 1.5, 0.08, 1.16, '#e8f6ff', -0.4, 1.1, 0, 0.04);
    // A light runs all the way round it, and the flash says: electricity.
    for (const s of [-1, 1]) {
      k.box(g, 2.5, 0.07, 0.05, lit(k, '#5ff2ff'), 0, 0.56, s * 0.82, 0.02);
      for (const [x, y, w, turn] of [[0.62, 0.86, 0.3, 1.1], [0.62, 0.7, 0.3, 1.1], [0.64, 0.78, 0.2, 0]]) k.box(g, w, 0.07, 0.05, lit(k, '#ffe066'), x, y, s * 0.83, 0.01).rotation.z = turn; // prettier-ignore
    }
    k.box(g, 0.06, 0.07, 1.2, lit(k, '#5ff2ff'), 1.6, 0.62, 0, 0.02);
    screen(k, g, 0.46, 1.06, 0.66, 1.26, 0.55, '#ffffff');
    roof(k, g, -1.2, 0.02, 1.1, 2.1, 1.36, '#ffffff', '#ffffff');
    k.box(g, 1.06, 0.03, 1.1, '#24305c', -0.6, 2.2, 0, 0.01);
    for (let i = -1; i < 2; i += 1) k.box(g, 0.03, 0.04, 1.1, '#6f8fd6', -0.6 + i * 0.34, 2.21, 0, 0.01);
    seat(k, g, -0.92, 1.06, 0, 1.1, '#dbe7ff');
    wheelOf(k, g, 0.14, 1.32);
    lamps(k, g, 1.46, 0.72, 0.52, 0.13);
    tails(k, g, -1.58, 0.86, 0.5);
    four(k, g, 1, -1, 0.74, 0.39, { hub: '#ffffff', spokes: 8 });
    return { kid: [-0.46, 0.92], friend: [-0.6, 2.24] };
  },
  sports(k, g, c) {
    hull(k, g, 'sports', [[-1.66, 0.42], [-1.7, 0.84], [-1.2, 0.98], [-0.3, 0.86], [0.7, 0.8], [1.5, 0.56], [1.72, 0.34], [1, 0.26], [-1.1, 0.26]], 1.66, c, { edge: 0.18 }); // prettier-ignore
    for (const z of [-0.18, 0.18]) k.box(g, 1.5, 0.03, 0.16, '#ffffff', 0.92, 0.79, z, 0.01).rotation.z = -0.24;
    k.box(g, 1.1, 0.08, 1.14, DARK, -0.42, 0.88, 0, 0.04);
    for (const s of [-1, 1]) {
      k.box(g, 0.14, 0.4, 0.1, DARK, -1.42, 1.1, s * 0.56, 0.03);
      k.box(g, 0.6, 0.1, 0.05, DARK, -0.7, 0.56, s * 0.84, 0.02);
      k.drum(g, 0.1, 0.12, 0.24, STEEL, -1.72, 0.42, s * 0.36, 18).rotation.z = Math.PI / 2;
      k.box(g, 0.24, 0.12, 0.1, c, 0.3, 1, s * 0.86, 0.04);
    }
    k.box(g, 0.52, 0.1, 1.66, c, -1.46, 1.32, 0, 0.05);
    screen(k, g, 0.36, 0.86, 0.42, 1.24, 0.75, DARK);
    seat(k, g, -0.86, 0.88, 0, 1.06, '#d92f3a');
    wheelOf(k, g, 0.08, 1.06);
    lamps(k, g, 1.42, 0.58, 0.6, 0.12);
    tails(k, g, -1.71, 0.78, 0.5);
    four(k, g, 1.06, -1.04, 0.76, 0.37, { hub: GOLD, big: 0.42, wide: 0.34 });
    return { kid: [-0.44, 0.74], friend: [-1.44, 1.38] };
  },
  jeep(k, g, c) {
    hull(k, g, 'jeep', [[-1.5, 0.66], [-1.5, 1.3], [0.28, 1.3], [0.4, 1.24], [1.42, 1.18], [1.5, 0.7]], 1.5, c, { sharp: true, edge: 0.1 }); // prettier-ignore
    k.box(g, 1.5, 0.08, 1.2, DARK, -0.6, 1.36, 0, 0.03);
    k.box(g, 0.08, 0.44, 0.94, DARK, 1.52, 0.94, 0, 0.03);
    for (let i = -3; i <= 3; i += 1) k.box(g, 0.06, 0.38, 0.07, STEEL, 1.56, 0.94, i * 0.12, 0.02);
    for (const s of [-1, 1]) {
      k.box(g, 1.04, 0.14, 0.42, DARK, 0.98, 1.06, s * 0.84, 0.06);
      k.box(g, 1.04, 0.14, 0.42, DARK, -1, 1.1, s * 0.84, 0.06);
      k.box(g, 0.9, 0.1, 0.24, STEEL, 0, 0.58, s * 0.86, 0.04);
    }
    screen(k, g, 0.32, 1.32, 0.66, 1.3, 0.14, c);
    roof(k, g, -1.4, 0.2, 1.36, 2.62, 1.4, c, c);
    for (let i = 0; i < 3; i += 1) k.ball(g, 0.13, lit(k), 0.24, 2.76, -0.36 + i * 0.36);
    k.drum(g, 0.44, 0.44, 0.24, '#2f3650', -1.72, 1.16, 0, 26).rotation.z = Math.PI / 2;
    k.drum(g, 0.26, 0.26, 0.28, STEEL, -1.74, 1.16, 0, 20).rotation.z = Math.PI / 2;
    seat(k, g, -1, 1.34);
    wheelOf(k, g, 0.04, 1.6);
    lamps(k, g, 1.52, 0.98, 0.6, 0.14);
    bumper(k, g, 1.62, 0.6, 1.6);
    four(k, g, 0.98, -1, 0.84, 0.54, { wide: 0.38, grip: 14 });
    return { kid: [-0.52, 1.2], friend: [-0.6, 2.7] };
  },
  bus(k, g, c) {
    k.box(g, 5.1, 1.1, 1.8, c, 0, 0.94, 0, 0.22);
    k.box(g, 5.16, 0.14, 1.84, GOLD, 0, 1.32, 0, 0.05);
    // Big open windows with people in them.
    for (const x of [-2.4, -1.36, -0.32, 0.72, 1.76, 2.42]) for (const s of [-1, 1]) k.box(g, 0.13, 1.06, 0.12, '#ffffff', x, 1.96, s * 0.82, 0.04); // prettier-ignore
    k.box(g, 5.1, 0.26, 1.86, c, 0, 2.58, 0, 0.12);
    k.box(g, 4.5, 0.1, 1.5, '#ffffff', 0, 2.74, 0, 0.05);
    k.box(g, 0.1, 0.34, 1.5, lit(k, '#c9f1ff'), 2.52, 1.62, 0, 0.03);
    k.box(g, 0.1, 0.28, 1.1, DARK, 2.54, 2.6, 0, 0.04);
    k.box(g, 0.05, 0.12, 0.8, lit(k, '#ffd23c'), 2.6, 2.6, 0, 0.02);
    k.box(g, 0.7, 1.3, 0.06, lit(k, '#c9f1ff'), 1.94, 1.1, 0.92, 0.03);
    k.box(g, 0.05, 1.34, 0.08, GOLD, 1.94, 1.1, 0.93, 0.02);
    for (let i = 0; i < 4; i += 1) seat(k, g, -2.1 + i * 1, 1.42, 0, 1.3, '#2f86ff');
    wheelOf(k, g, 2.2, 1.7);
    lamps(k, g, 2.56, 0.8, 0.62);
    tails(k, g, -2.56, 0.8, 0.66);
    bumper(k, g, 2.58, 0.44, 1.7);
    four(k, g, 1.36, -1.5, 0.82, 0.44, { wide: 0.32 });
    return { kid: [1.66, 1.3], friend: [-0.6, 2.8] };
  },
  tipper(k, g, c) {
    k.box(g, 4.7, 0.26, 1.2, DARK, 0, 0.72, 0, 0.08);
    hull(k, g, 'cab', [[0.9, 0.7], [0.9, 1.5], [2.36, 1.5], [2.44, 0.7]], 1.74, c, { sharp: true, edge: 0.14 }); // prettier-ignore
    screen(k, g, 2.24, 1.5, 0.92, 1.44, 0.12, c);
    roof(k, g, 0.9, 2.14, 1.5, 2.76, 1.6, c, c);
    k.ball(g, 0.16, lit(k, '#ffa21f'), 1.5, 2.94, 0);
    k.box(g, 0.08, 0.4, 1.1, STEEL, 2.46, 1.02, 0, 0.03);
    seat(k, g, 1.16, 1.5);
    wheelOf(k, g, 2, 1.76);
    // The bed that tips, full of sand.
    hull(k, g, 'bed', [[-2.44, 1.04], [-2.62, 1.98], [0.66, 1.98], [0.56, 1.04]], 1.9, '#ffb51e', { sharp: true, edge: 0.1 }); // prettier-ignore
    k.box(g, 0.4, 0.12, 1.9, '#ffb51e', 0.82, 2.06, 0, 0.04);
    k.egg(g, '#d9a45a', [-0.95, 1.96, 0], [2.9, 0.7, 1.5]);
    for (const x of [-1.9, -1, -0.1]) for (const s of [-1, 1]) k.box(g, 0.12, 0.84, 0.08, '#e08f12', x, 1.5, s * 0.96, 0.03);
    lamps(k, g, 2.46, 0.86, 0.66);
    tails(k, g, -2.4, 0.84, 0.6);
    for (const s of [-1, 1]) {
      tyre(k, g, 1.62, s * 0.8, 0.5, { steer: true, wide: 0.36 });
      tyre(k, g, -0.8, s * 0.8, 0.5, { wide: 0.36 });
      tyre(k, g, -1.86, s * 0.8, 0.5, { wide: 0.36 });
    }
    return { kid: [1.5, 1.36], friend: [-0.9, 2.2] };
  },
  tractor(k, g, c) {
    hull(k, g, 'tractor', [[-0.1, 0.82], [-0.1, 1.42], [0.2, 1.5], [1.36, 1.42], [1.54, 1.2], [1.52, 0.74]], 0.96, c, { edge: 0.16 }); // prettier-ignore
    k.box(g, 0.06, 0.5, 0.6, DARK, 1.58, 1.1, 0, 0.03);
    k.box(g, 1.4, 0.24, 0.8, DARK, 0.5, 0.66, 0, 0.08);
    k.box(g, 1.1, 0.34, 1.1, c, -0.7, 0.92, 0, 0.12);
    for (const s of [-1, 1]) {
      k.box(g, 1.36, 0.12, 0.52, c, -0.78, 1.58, s * 0.86, 0.06);
      k.box(g, 0.9, 0.05, 0.05, GOLD, 0.8, 1.22, s * 0.52, 0.02);
    }
    k.drum(g, 0.07, 0.07, 0.9, DARK, 1.06, 1.9, 0.24, 14);
    k.drum(g, 0.1, 0.07, 0.14, STEEL, 1.06, 2.38, 0.24, 14);
    roof(k, g, -1.24, 0.02, 1.3, 2.7, 1.3, '#ffffff', DARK);
    seat(k, g, -1, 1.24, 0, 0.8);
    wheelOf(k, g, -0.14, 1.66, 0);
    lamps(k, g, 1.52, 1.28, 0.32, 0.12);
    for (const s of [-1, 1]) {
      tyre(k, g, 1.08, s * 0.62, 0.42, { hub: GOLD, steer: true, wide: 0.28, grip: 12 });
      tyre(k, g, -0.78, s * 0.86, 0.8, { hub: GOLD, wide: 0.44, grip: 16, spokes: 6 });
    }
    return { kid: [-0.66, 1.1], friend: [-0.6, 2.8], middle: true };
  },
  icecream(k, g, c) {
    k.box(g, 3.7, 0.8, 1.66, c, 0, 0.84, 0, 0.2);
    k.box(g, 2.3, 1.5, 1.64, '#fff6dd', -0.68, 1.78, 0, 0.16);
    for (const s of [-1, 1]) {
      k.box(g, 1.5, 0.78, 0.06, lit(k, '#c9f1ff'), -0.7, 1.86, s * 0.82, 0.04);
      for (let i = 0; i < 6; i += 1) k.box(g, 0.28, 0.08, 0.5, i % 2 ? '#ffffff' : '#ff5fa8', -1.4 + i * 0.28, 2.34, s * 1.02, 0.02).rotation.x = s * 0.45; // prettier-ignore
      k.box(g, 1.6, 0.08, 0.3, '#ffffff', -0.7, 1.42, s * 0.94, 0.03);
    }
    // The biggest ice cream in town.
    const cone = k.cone(g, 0.42, 1, '#e0a052', -0.9, 3, 0, 22);
    cone.rotation.x = Math.PI;
    for (const [x, y, z, r, colour] of [[-1.1, 3.56, 0.1, 0.36, '#ff9ccb'], [-0.68, 3.56, -0.1, 0.36, '#fff3c9'], [-0.9, 3.94, 0, 0.34, '#8a5a3a']]) k.ball(g, r, colour, x, y, z); // prettier-ignore
    k.ball(g, 0.13, '#ef3b45', -0.9, 4.32, 0);
    screen(k, g, 1.56, 1.24, 0.88, 1.36, 0.36, '#fff6dd');
    roof(k, g, 0.4, 1.3, 1.24, 2.5, 1.56, '#fff6dd', '#fff6dd');
    seat(k, g, 0.62, 1.2, 0, 1.2, '#ff5fa8');
    wheelOf(k, g, 1.42, 1.5);
    lamps(k, g, 1.86, 0.86, 0.54);
    tails(k, g, -1.86, 0.86, 0.6);
    bumper(k, g, 1.9, 0.46, 1.5);
    four(k, g, 1.12, -1.12, 0.76, 0.4, { hub: '#ffffff' });
    return { kid: [0.94, 1.08], friend: [0.7, 2.58] };
  },
  // ---- what he can pull --------------------------------------------------------------------------------------------------
  caravan(k, g) {
    k.box(g, 2.7, 1.5, 1.7, '#fffaf0', -0.2, 1.24, 0, 0.36);
    k.box(g, 2.74, 0.36, 1.74, '#22b5a4', -0.2, 0.86, 0, 0.12);
    for (const s of [-1, 1]) {
      k.box(g, 0.9, 0.56, 0.05, GOLD, -0.62, 1.52, s * 0.86, 0.06);
      k.box(g, 0.78, 0.44, 0.06, lit(k, '#c9f1ff'), -0.62, 1.52, s * 0.865, 0.04);
      k.box(g, 0.6, 1.16, 0.06, '#22b5a4', 0.52, 1.24, s * 0.86, 0.06);
      k.ball(g, 0.06, GOLD, 0.72, 1.2, s * 0.92);
      tyre(k, g, -0.2, s * 0.8, 0.38, { hub: '#ffffff' });
    }
    k.limb(g, STEEL, [1.1, 0.5, 0], [1.75, 0.5, 0], 0.06);
  },
  boat(k, g) {
    hull(k, g, 'boat', [[-1.3, 0.74], [-1.36, 1.26], [1.4, 1.36], [0.7, 0.76]], 1.3, '#ffffff', { edge: 0.24 }); // prettier-ignore
    k.box(g, 2.3, 0.12, 1.36, '#2f86ff', -0.1, 1.18, 0, 0.05);
    k.box(g, 1.7, 0.08, 0.9, '#c98645', -0.3, 1.36, 0, 0.03);
    k.limb(g, '#c98645', [0.1, 1.3, 0], [0.1, 3.5, 0], 0.06);
    const sail = k.cone(g, 1, 1.9, '#ffd23c', -0.36, 2.5, 0, 4);
    sail.scale.set(0.72, 1, 0.05);
    k.box(g, 2.2, 0.12, 1, STEEL, -0.2, 0.52, 0, 0.04);
    for (const s of [-1, 1]) tyre(k, g, -0.3, s * 0.72, 0.36);
    k.limb(g, STEEL, [0.9, 0.52, 0], [1.75, 0.52, 0], 0.06);
  },
  pony(k, g) {
    k.box(g, 2.6, 0.5, 1.6, '#8b5cf6', -0.2, 0.8, 0, 0.12);
    for (const x of [-1.4, -0.4, 0.6, 1]) for (const s of [-1, 1]) k.box(g, 0.1, 1.3, 0.1, '#ffffff', x, 1.6, s * 0.74, 0.03);
    for (const s of [-1, 1]) k.box(g, 2.5, 0.1, 0.08, '#ffffff', -0.2, 1.42, s * 0.76, 0.03);
    k.box(g, 2.7, 0.16, 1.7, '#8b5cf6', -0.2, 2.42, 0, 0.08);
    // Somebody looks out.
    k.egg(g, '#c98645', [-0.4, 1.34, 0], [1.5, 0.7, 0.62]);
    k.egg(g, '#c98645', [0.5, 1.78, 0], [0.5, 0.86, 0.44], -0.5);
    k.egg(g, '#e8c193', [0.86, 1.9, 0], [0.62, 0.36, 0.4]);
    k.eyes(g, 0.72, 2.04, 0.18, 0.07);
    for (const s of [-1, 1]) k.cone(g, 0.08, 0.22, '#c98645', 0.54, 2.24, s * 0.14, 10);
    for (let i = 0; i < 4; i += 1) k.ball(g, 0.14, '#5b3621', 0.32 - i * 0.12, 2.12 - i * 0.18, 0);
    for (const s of [-1, 1]) tyre(k, g, -0.2, s * 0.76, 0.38);
    k.limb(g, STEEL, [1.1, 0.5, 0], [1.75, 0.5, 0], 0.06);
  },
};
export const TOW_LONG = 3.5;
// `driver`: who sits at the wheel. `userData.friend`: where somebody can ride along.
export function buildTownCar(k, id, colour, driver = null) {
  const g = new Group(),
    seats = MAKE[id](k, g, colour);
  if (!seats) return g;
  g.userData.friend = seats.friend;
  if (driver) {
    const kid = buildKid(k, driver, true),
      [x, y] = seats.kid;
    kid.scale.setScalar(driver === 'askia' ? 0.86 : 0.78);
    kid.position.set(x, y + 0.12, seats.middle || id === 'sports' ? 0 : -0.3);
    kid.userData.wheels = [];
    g.add(kid);
  }
  return g;
}
// How far the middle of a car is behind its front.
export const middleOf = (id) => SIZE[id].long / 2;
