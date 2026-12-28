import { CatmullRomCurve3, ExtrudeGeometry, Group, Shape, TubeGeometry, Vector3 } from 'three';
import { TAU } from '../worldquest/questKit.js';

// Every engine and carriage of the Big Railway. They stand on the rails (y = 0) and look along +x. A wheel or an arm
// that moves is a part of its own in `userData.wheels`; `long` is how much of the line it takes.
export const GOLD = '#f7b92e',
  DARK = '#2b3350',
  STEEL = '#c3cddf',
  GLASS = '#bfe9ff',
  GAUGE = 0.72; // from the middle to a rail
const lit = (k, colour = '#fff2b8') => k.paint(colour, true);

const move = (g, x, y, z, about) => {
  const part = new Group();
  part.position.set(x, y, z);
  Object.assign(part.userData, about);
  g.add(part);
  (g.userData.wheels ??= []).push(part);
  return part;
};
// A pair of wheels on one axle.
function axle(k, g, x, r, { rim = DARK, hub = STEEL, spokes = 0 } = {}) {
  const part = move(g, x, r, 0, { roll: r });
  for (const side of [-1, 1]) {
    const z = side * GAUGE;
    k.drum(part, r, r, 0.16, rim, 0, 0, z, 30).rotation.x = Math.PI / 2;
    k.drum(part, r * 1.1, r * 1.1, 0.05, STEEL, 0, 0, z - side * 0.1, 30).rotation.x = Math.PI / 2;
    if (!spokes) k.drum(part, r * 0.5, r * 0.5, 0.2, hub, 0, 0, z, 20).rotation.x = Math.PI / 2;
    else {
      k.hoop(part, r * 0.8, 0.05, hub, 0, 0, z + side * 0.08);
      k.drum(part, r * 0.24, r * 0.24, 0.24, hub, 0, 0, z, 16).rotation.x = Math.PI / 2;
      for (let i = 0; i < spokes; i += 1)
        k.box(part, r * 1.5, 0.07, 0.05, hub, 0, 0, z + side * 0.09, 0.02).rotation.z = (i / spokes) * Math.PI;
    }
  }
  k.drum(part, 0.07, 0.07, GAUGE * 2, STEEL, 0, 0, 0, 10).rotation.x = Math.PI / 2;
  return part;
}
// Two axles in a frame, as under a carriage.
function bogie(k, g, x, r = 0.34, wide = 0.95) {
  for (const side of [-1, 1]) {
    k.box(g, wide * 1.5, 0.2, 0.12, DARK, x, r + 0.06, side * (GAUGE + 0.16), 0.05);
    k.ball(g, 0.1, GOLD, x - wide / 2, r, side * (GAUGE + 0.22));
    k.ball(g, 0.1, GOLD, x + wide / 2, r, side * (GAUGE + 0.22));
  }
  axle(k, g, x - wide / 2, r);
  axle(k, g, x + wide / 2, r);
}
const buffers = (k, g, x, way) => {
  k.box(g, 0.16, 0.3, 1.9, '#d92f3a', x, 0.86, 0, 0.05);
  for (const side of [-1, 1]) {
    k.drum(g, 0.08, 0.08, 0.26, STEEL, x + way * 0.18, 0.86, side * 0.62, 12).rotation.z = Math.PI / 2;
    k.drum(g, 0.2, 0.2, 0.07, DARK, x + way * 0.33, 0.86, side * 0.62, 20).rotation.z = Math.PI / 2;
  }
};
const lamp = (k, g, x, y, z = 0, r = 0.18) => {
  k.drum(g, r * 1.25, r * 1.25, 0.16, GOLD, x, y, z, 22).rotation.z = Math.PI / 2;
  k.drum(g, r, r, 0.1, lit(k), x + 0.06, y, z, 22).rotation.z = Math.PI / 2;
};
const rivets = (k, g, from, to, many, y, z, colour = GOLD) => {
  for (let i = 0; i < many; i += 1) k.ball(g, 0.045, colour, from + ((to - from) * i) / (many - 1), y, z);
};
// A body with a rounded roof, like a loaf: `shape` seen from the front, pulled out along x.
function loaf(k, g, id, { long, wide, low: floor, high: top, round = 0.4, colour, x = 0, foot = 0.12 }) {
  // The soft edge comes on top of the shape.
  const w = wide / 2 - 0.06,
    low = floor + 0.06,
    high = top - 0.06,
    made = k.shape(`loaf-${id}`, () => {
      const s = new Shape();
      s.moveTo(-w + foot, low);
      s.lineTo(w - foot, low);
      s.quadraticCurveTo(w, low, w, low + foot);
      s.lineTo(w, high - round);
      s.quadraticCurveTo(w, high, w - round * 1.3, high);
      s.lineTo(-w + round * 1.3, high);
      s.quadraticCurveTo(-w, high, -w, high - round);
      s.lineTo(-w, low + foot);
      s.quadraticCurveTo(-w, low, -w + foot, low);
      const geo = new ExtrudeGeometry(s, { depth: long - 0.12, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 3, curveSegments: 10 }); // prettier-ignore
      geo.translate(0, 0, -(long - 0.12) / 2);
      geo.rotateY(Math.PI / 2);
      return geo;
    });
  return k.put(g, made, colour, x, 0, 0);
}
const windows = (k, g, xs, y, z, w, h, frame = GOLD) =>
  xs.forEach((x) => {
    for (const side of [-1, 1]) {
      if (frame) k.box(g, w + 0.12, h + 0.12, 0.05, frame, x, y, side * z, 0.05);
      k.box(g, w, h, 0.06, lit(k, GLASS), x, y, side * (z + 0.012), 0.04);
    }
  });
// The arm on the roof that touches the wire. It folds down when it is not needed.
function arm(k, g, x, y) {
  k.box(g, 0.8, 0.08, 0.9, DARK, x, y + 0.04, 0, 0.03);
  for (const z of [-0.3, 0.3]) k.drum(g, 0.07, 0.07, 0.2, '#e8745a', x, y + 0.12, z, 10);
  const up = move(g, x - 0.3, y + 0.12, 0, { arm: true });
  k.limb(up, STEEL, [0, 0, 0], [0.85, 0.62, 0], 0.05);
  k.limb(up, STEEL, [0.85, 0.62, 0], [0.25, 1.2, -0.3], 0.035);
  k.limb(up, STEEL, [0.85, 0.62, 0], [0.25, 1.2, 0.3], 0.035);
  k.box(up, 0.16, 0.07, 1.5, DARK, 0.25, 1.22, 0, 0.03);
}

// ---- engines ------------------------------------------------------------------------------------------------------------
const steam = (k, g, colour) => {
  k.box(g, 5.1, 0.22, 1.5, DARK, 0, 0.92, 0, 0.06);
  k.box(g, 5.2, 0.1, 1.94, '#d92f3a', 0, 1.06, 0, 0.04);
  // The boiler, with golden bands and the dark smoke box in front.
  k.drum(g, 0.86, 0.86, 2.7, colour, 0.42, 1.98, 0, 40).rotation.z = Math.PI / 2;
  for (const x of [-0.7, 0.1, 0.9, 1.68]) k.hoop(g, 0.87, 0.045, GOLD, x, 1.98, 0).rotation.y = Math.PI / 2;
  k.drum(g, 0.89, 0.89, 0.62, DARK, 2.06, 1.98, 0, 40).rotation.z = Math.PI / 2;
  k.drum(g, 0.72, 0.84, 0.14, '#3a4468', 2.43, 1.98, 0, 40).rotation.z = -Math.PI / 2;
  k.hoop(g, 0.62, 0.05, GOLD, 2.5, 1.98, 0).rotation.y = Math.PI / 2;
  k.ball(g, 0.12, GOLD, 2.54, 1.98, 0);
  for (let i = 0; i < 10; i += 1)
    k.ball(g, 0.05, GOLD, 2.5, 1.98 + Math.cos((i / 10) * TAU) * 0.76, Math.sin((i / 10) * TAU) * 0.76);
  // Chimney, domes, whistle and lamp.
  k.drum(g, 0.24, 0.3, 0.66, DARK, 2.06, 3.08, 0, 26);
  k.drum(g, 0.42, 0.25, 0.32, DARK, 2.06, 3.5, 0, 26);
  k.hoop(g, 0.41, 0.05, GOLD, 2.06, 3.66, 0).rotation.x = Math.PI / 2;
  k.drum(g, 0.34, 0.42, 0.3, GOLD, 0.5, 2.92, 0, 26);
  k.ball(g, 0.34, GOLD, 0.5, 3.06, 0).scale.y = 0.8;
  k.drum(g, 0.22, 0.28, 0.36, colour, 1.3, 2.92, 0, 22);
  k.ball(g, 0.22, GOLD, 1.3, 3.1, 0).scale.y = 0.7;
  k.drum(g, 0.05, 0.05, 0.34, GOLD, -0.42, 2.96, 0.2, 10);
  k.ball(g, 0.09, GOLD, -0.42, 3.16, 0.2);
  lamp(k, g, 2.42, 2.98, 0, 0.22);
  // The cab.
  k.box(g, 1.5, 1.86, 1.86, colour, -1.62, 2.02, 0, 0.12);
  k.box(g, 1.52, 0.12, 1.9, GOLD, -1.62, 1.42, 0, 0.04);
  k.box(g, 1.96, 0.16, 2.2, DARK, -1.66, 3.02, 0, 0.07);
  k.box(g, 1.8, 0.1, 1.9, '#d92f3a', -1.66, 3.13, 0, 0.05);
  windows(k, g, [-1.55], 2.36, 0.93, 0.76, 0.66);
  for (const z of [-0.66, 0.66]) k.box(g, 0.05, 0.56, 0.36, lit(k, GLASS), -0.85, 2.5, z, 0.03);
  // Cylinders in front, rods, and three big wheels.
  const rods = { hub: '#e8404a', spokes: 5 };
  for (const x of [-1.3, -0.05, 1.2]) axle(k, g, x, 0.62, rods);
  axle(k, g, 2.24, 0.32, { hub: '#e8404a' });
  for (const side of [-1, 1]) {
    k.drum(g, 0.3, 0.3, 0.8, colour, 2.2, 0.94, side * 1.02, 22).rotation.z = Math.PI / 2;
    for (const x of [1.82, 2.58]) k.hoop(g, 0.3, 0.045, GOLD, x, 0.94, side * 1.02).rotation.y = Math.PI / 2;
    const rod = move(g, -0.05, 0.62, side * 0.92, { rod: side });
    k.box(rod, 2.72, 0.13, 0.08, STEEL, 0, 0, 0, 0.04);
    for (const x of [-1.25, 0, 1.25]) k.drum(rod, 0.12, 0.12, 0.12, GOLD, x, 0, 0, 14).rotation.x = Math.PI / 2;
    k.box(g, 1.1, 0.07, 0.07, STEEL, 1.5, 0.94, side * 1.02, 0.03);
    k.limb(g, GOLD, [-0.8, 2.36, side * 0.93], [2.3, 2.36, side * 0.93], 0.035);
    rivets(k, g, -2.2, -1.06, 6, 1.24, side * 0.95);
  }
  buffers(k, g, 2.62, 1);
  // The guard that pushes things off the line.
  for (let i = 0; i < 7; i += 1) k.limb(g, '#d92f3a', [2.72, 0.74, (i - 3) * 0.24], [3.1, 0.18, (i - 3) * 0.3], 0.05);
  k.box(g, 0.1, 0.1, 2.1, GOLD, 3.1, 0.18, 0, 0.04);
  g.userData.puff = [2.06, 3.8, 0];
};
const tender = (k, g, colour) => {
  k.box(g, 2.9, 0.2, 1.6, DARK, 0, 0.86, 0, 0.05);
  k.box(g, 2.8, 1.26, 1.86, colour, 0, 1.62, 0, 0.12);
  k.box(g, 2.84, 0.1, 1.9, GOLD, 0, 2.24, 0, 0.04);
  k.box(g, 2.82, 0.08, 1.89, GOLD, 0, 1.16, 0, 0.03);
  for (let i = 0; i < 26; i += 1)
    k.rock(
      g,
      0.26 + (i % 3) * 0.05,
      i % 4 ? '#262a3a' : '#3b4158',
      -1.05 + (i % 7) * 0.35,
      2.3 + (i % 3) * 0.12,
      -0.6 + (i % 5) * 0.3,
    );
  for (const x of [-0.92, 0, 0.92]) axle(k, g, x, 0.36, { hub: '#e8404a' });
};
const diesel = (k, g, colour) => {
  loaf(k, g, 'diesel', { long: 4.9, wide: 2, low: 0.82, high: 3, colour, x: -0.2 });
  loaf(k, g, 'diesel-nose', { long: 0.9, wide: 1.86, low: 0.82, high: 2.05, round: 0.3, colour, x: 2.55 });
  k.box(g, 5.7, 0.26, 2.06, '#ffffff', 0, 1.36, 0, 0.06);
  k.box(g, 5.72, 0.09, 2.08, GOLD, 0, 1.55, 0, 0.03);
  k.box(g, 5.72, 0.09, 2.08, GOLD, 0, 1.18, 0, 0.03);
  k.box(g, 5.3, 0.3, 1.5, DARK, 0, 0.78, 0, 0.08);
  // The big front windows, over the nose.
  for (const z of [-0.45, 0.45]) {
    k.box(g, 0.1, 0.72, 0.8, DARK, 2.24, 2.42, z, 0.06);
    k.box(g, 0.1, 0.6, 0.68, lit(k, GLASS), 2.28, 2.42, z, 0.06);
  }
  windows(k, g, [1.72], 2.36, 1.02, 0.6, 0.62);
  for (const side of [-1, 1]) {
    // Where the engine breathes.
    for (const x of [-1.9, -0.95, 0, 0.8]) {
      k.box(g, 0.74, 0.74, 0.06, DARK, x, 2.24, side * 1.02, 0.06);
      for (let i = 0; i < 4; i += 1) k.box(g, 0.64, 0.07, 0.08, STEEL, x, 2.01 + i * 0.155, side * 1.04, 0.02);
    }
    k.box(g, 0.12, 0.9, 0.05, GOLD, 1.28, 1.9, side * 1.03, 0.02);
    lamp(k, g, 2.99, 1.72, side * 0.56, 0.13);
  }
  k.drum(g, 0.54, 0.54, 0.12, DARK, -1.5, 3.06, 0, 30);
  k.hoop(g, 0.52, 0.05, STEEL, -1.5, 3.12, 0).rotation.x = Math.PI / 2;
  const fan = move(g, -1.5, 3.14, 0, { fan: true });
  for (let i = 0; i < 3; i += 1) k.box(fan, 0.92, 0.05, 0.16, STEEL, 0, 0, 0, 0.02).rotation.y = (i / 3) * Math.PI;
  k.box(g, 0.5, 0.34, 0.34, DARK, 0.1, 3.14, 0, 0.06);
  k.box(g, 0.32, 0.06, 0.2, '#11152a', 0.1, 3.32, 0, 0.02);
  for (const z of [-0.2, 0.2]) k.drum(g, 0.08, 0.12, 0.4, GOLD, 1.55, 3.14, z, 14).rotation.z = Math.PI / 2;
  bogie(k, g, -1.7, 0.4, 1.05);
  bogie(k, g, 1.7, 0.4, 1.05);
  buffers(k, g, 2.98, 1);
  g.userData.puff = [0.1, 3.5, 0];
};
const electric = (k, g, colour) => {
  loaf(k, g, 'electric', { long: 4.7, wide: 2, low: 0.82, high: 2.95, colour, x: -0.2 });
  // A slanting front with one wide window.
  const front = k.shape('electric-front', () => {
    const s = new Shape();
    s.moveTo(0, 0.82);
    s.lineTo(0.95, 0.82);
    s.quadraticCurveTo(1.12, 0.84, 1.1, 1.05);
    s.lineTo(1, 1.62);
    s.lineTo(0.4, 2.76);
    s.quadraticCurveTo(0.32, 2.95, 0.1, 2.95);
    s.lineTo(0, 2.95);
    const geo = new ExtrudeGeometry(s, { depth: 1.84, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 3, curveSegments: 8 }); // prettier-ignore
    geo.translate(0, 0, -0.92);
    return geo;
  });
  k.put(g, front, '#ffffff', 2.06, 0, 0);
  const pane = k.box(g, 0.1, 1.02, 1.6, DARK, 2.83, 2.22, 0, 0.1);
  pane.rotation.z = 0.48;
  const glass = k.box(g, 0.1, 0.88, 1.46, lit(k, GLASS), 2.86, 2.23, 0, 0.1);
  glass.rotation.z = 0.48;
  k.box(g, 5.5, 0.26, 1.5, DARK, 0.1, 0.76, 0, 0.08);
  k.box(g, 4.5, 0.3, 2.05, '#ffffff', -0.2, 1.3, 0, 0.06);
  k.box(g, 4.52, 0.08, 2.07, GOLD, -0.2, 1.5, 0, 0.03);
  windows(k, g, [-1.6, -0.55, 0.5], 2.2, 1.02, 0.66, 0.56);
  windows(k, g, [1.62], 2.2, 1.02, 0.6, 0.6, DARK);
  for (const side of [-1, 1]) {
    // A flash: this one drinks electricity.
    const bolt = k.shape('bolt', () => {
      const s = new Shape();
      [[0.1, 0.62], [-0.26, -0.06], [-0.02, -0.06], [-0.12, -0.62], [0.28, 0.12], [0.04, 0.12]].forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x, y)); // prettier-ignore
      const geo = new ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: false });
      geo.translate(0, 0, -0.02);
      return geo;
    });
    k.put(g, bolt, lit(k, '#ffe03c'), 1.08, 1.95, side * 1.09).scale.setScalar(0.92);
    lamp(k, g, 3.12, 1.3, side * 0.64, 0.14);
  }
  arm(k, g, -1.3, 3);
  arm(k, g, 0.9, 3);
  bogie(k, g, -1.6, 0.4, 1.05);
  bogie(k, g, 1.6, 0.4, 1.05);
  buffers(k, g, 3.1, 1);
};
// The nose of a fast train: thin rings that grow and make one smooth shape.
const dart = (k, g, id, colour, { long, wide, low, high, x, tip = 0.25 }) =>
  k.put(
    g,
    k.shape(`dart-${id}`, () => {
      const geo = new ExtrudeGeometry(
        (() => {
          const s = new Shape(),
            w = wide / 2;
          s.moveTo(-w, 0);
          s.lineTo(w, 0);
          s.lineTo(w, 0.6);
          s.quadraticCurveTo(w, 1, w * 0.45, 1);
          s.lineTo(-w * 0.45, 1);
          s.quadraticCurveTo(-w, 1, -w, 0.6);
          return s;
        })(),
        { depth: 1, steps: 22, bevelEnabled: false, curveSegments: 12 },
      );
      const at = geo.attributes.position;
      for (let i = 0; i < at.count; i += 1) {
        const t = at.getZ(i),
          slim = Math.sqrt(Math.max(0, 1 - t ** 2.2)),
          tall = tip + (1 - tip) * (1 - t) ** 0.72 * (1 + t * 0.4);
        at.setXYZ(
          i,
          t * long,
          low + at.getY(i) * (high - low) * Math.min(1, tall) * (0.35 + slim * 0.65),
          -at.getX(i) * (0.28 + 0.72 * slim),
        );
      }
      geo.computeVertexNormals();
      return geo;
    }),
    colour,
    x,
    0,
    0,
  );
const fastBody = (k, g, colour, { x = 0, long = 5.2, low = 0.5, id = 'fast' }) => {
  loaf(k, g, id, { long, wide: 2, low, high: 2.8, round: 0.62, colour: '#ffffff', x });
  k.box(g, long, 0.36, 2.05, colour, x, 1.12, 0, 0.06);
  k.box(g, long, 0.09, 2.06, GOLD, x, 1.36, 0, 0.03);
  k.box(g, long, 0.2, 1.5, colour, x, 2.84, 0, 0.09);
  for (const side of [-1, 1]) k.box(g, long * 0.9, 0.54, 0.06, DARK, x, 1.98, side * 1.03, 0.05);
};
const bullet = (k, g, colour) => {
  fastBody(k, g, colour, { x: -1, long: 3.4, id: 'bullet' });
  dart(k, g, 'bullet', '#ffffff', { long: 3.1, wide: 2.04, low: 0.5, high: 2.84, x: 0.66 });
  dart(k, g, 'bullet-low', colour, { long: 3.18, wide: 2.1, low: 0.44, high: 1.32, x: 0.66, tip: 0.55 });
  // The driver's window lies in the slope.
  const glass = k.egg(g, k.paint('#253057'), [1.62, 2.13, 0], [1.5, 0.72, 1.3]);
  glass.rotation.z = -0.38;
  const shine = k.egg(g, lit(k, GLASS), [1.72, 2.19, 0], [1.24, 0.66, 1.06]);
  shine.rotation.z = -0.38;
  windows(k, g, [-2.2, -1.5, -0.8, -0.1], 1.98, 1.06, 0.44, 0.36, null);
  for (const side of [-1, 1]) {
    const eye = k.egg(g, lit(k), [3.1, 1.24, side * 0.55], [0.42, 0.16, 0.3]);
    eye.rotation.y = side * 0.7;
  }
  arm(k, g, -1.6, 2.9);
  bogie(k, g, -1.8, 0.34);
  bogie(k, g, 1, 0.34);
};
const bulletCar = (k, g, colour) => {
  fastBody(k, g, colour, { long: 5.1 });
  windows(k, g, [-1.9, -1.15, -0.4, 0.4, 1.15, 1.9], 1.98, 1.06, 0.46, 0.36, null);
  bogie(k, g, -1.6, 0.34);
  bogie(k, g, 1.6, 0.34);
};
const doors = (k, g, xs, colour) =>
  xs.forEach((x) => {
    for (const side of [-1, 1]) {
      k.box(g, 0.98, 1.62, 0.06, colour, x, 1.72, side * 1.02, 0.05);
      k.box(g, 0.04, 1.6, 0.08, DARK, x, 1.72, side * 1.02, 0.01);
      for (const dx of [-0.24, 0.24]) k.box(g, 0.34, 0.7, 0.08, lit(k, GLASS), x + dx, 1.98, side * 1.025, 0.05);
    }
  });
const metroBody = (k, g, colour, id, long, x = 0) => {
  loaf(k, g, id, { long, wide: 2, low: 0.62, high: 2.86, round: 0.72, colour: '#f3f6ff', x });
  k.box(g, long, 0.3, 2.05, colour, x, 0.82, 0, 0.06);
  k.box(g, long, 0.12, 2.04, '#2660c9', x, 2.42, 0, 0.03);
  for (const dx of [-long * 0.3, long * 0.3]) k.box(g, 1, 0.16, 0.8, STEEL, x + dx, 2.9, 0, 0.06);
};
const metro = (k, g, colour) => {
  metroBody(k, g, colour, 'metro', 5);
  k.box(g, 0.16, 1.86, 1.72, colour, 2.5, 1.7, 0, 0.3);
  for (const z of [-0.5, 0.5]) k.box(g, 0.08, 0.76, 0.6, lit(k, GLASS), 2.57, 2.02, z, 0.08);
  k.box(g, 0.1, 1.5, 0.3, DARK, 2.56, 1.68, 0, 0.05);
  for (const z of [-0.6, 0.6]) lamp(k, g, 2.56, 1.18, z, 0.13);
  k.box(g, 0.08, 0.2, 1, lit(k, '#ffcf3a'), 2.6, 2.56, 0, 0.04);
  doors(k, g, [-1.35, 0.75], colour);
  windows(k, g, [-0.3, 1.7], 1.98, 1.02, 0.6, 0.66, DARK);
  bogie(k, g, -1.6, 0.32);
  bogie(k, g, 1.6, 0.32);
};
const metroCar = (k, g, colour) => {
  metroBody(k, g, colour, 'metro', 5);
  doors(k, g, [-1.3, 1.3], colour);
  windows(k, g, [-2.15, 0, 2.15], 1.98, 1.02, 0.5, 0.66, DARK);
  bogie(k, g, -1.6, 0.32);
  bogie(k, g, 1.6, 0.32);
};
const cog = (k, g, colour) => {
  k.box(g, 3.9, 0.24, 1.6, DARK, 0, 0.8, 0, 0.06);
  k.box(g, 3.7, 1.02, 1.9, colour, 0, 1.44, 0, 0.12);
  k.box(g, 3.74, 0.1, 1.94, GOLD, 0, 1.94, 0, 0.04);
  k.box(g, 3.74, 0.1, 1.94, GOLD, 0, 1.02, 0, 0.04);
  for (const x of [-1.72, -0.6, 0.6, 1.72]) for (const z of [-0.88, 0.88]) k.box(g, 0.13, 1.1, 0.13, '#8a5a34', x, 2.46, z, 0.03);
  k.box(g, 4.3, 0.16, 2.24, '#ffffff', 0, 3.04, 0, 0.08);
  k.box(g, 4.1, 0.16, 1.9, colour, 0, 3.16, 0, 0.08);
  k.box(g, 0.08, 0.86, 1.6, lit(k, GLASS), 1.76, 2.46, 0, 0.04);
  for (const z of [-0.55, 0.55]) lamp(k, g, 1.92, 1.5, z, 0.18);
  for (const side of [-1, 1]) {
    k.box(g, 0.9, 0.62, 0.05, '#ffffff', 0, 1.46, side * 0.97, 0.05);
    toothed(k, g, 0, 1.46, side * 1.01, 0.26, 10, GOLD, 0.06);
  }
  axle(k, g, -1.15, 0.4, { hub: GOLD });
  axle(k, g, 1.15, 0.4, { hub: GOLD });
  // The wheel with teeth in the middle: it climbs like on a ladder.
  const wheel = move(g, 0, 0.42, 0, { roll: 0.36 });
  toothed(k, wheel, 0, 0, 0, 0.36, 12, GOLD, 0.26);
  buffers(k, g, 1.94, 1);
};
// A wheel with teeth. It lies in the picture plane (it turns round z).
export function toothed(k, g, x, y, z, r, teeth, colour, deep = 0.3) {
  const geo = k.shape(`cog${r},${teeth},${deep}`, () => {
    const s = new Shape(),
      step = TAU / teeth,
      high = Math.min(0.32 * r + 0.06, (TAU * r) / teeth / 2.1);
    for (let i = 0; i < teeth; i += 1) {
      const a = i * step;
      [
        [-0.27, r - high / 2],
        [-0.14, r + high / 2],
        [0.14, r + high / 2],
        [0.27, r - high / 2],
      ].forEach(([q, far], j) => {
        // prettier-ignore
        s[i || j ? 'lineTo' : 'moveTo'](Math.cos(a + q * step) * far, Math.sin(a + q * step) * far);
      });
    }
    s.closePath();
    const made = new ExtrudeGeometry(s, { depth: deep * 0.8, bevelEnabled: true, bevelSize: deep * 0.08, bevelThickness: deep * 0.1, bevelSegments: 2, curveSegments: 4 }); // prettier-ignore
    made.translate(0, 0, -deep * 0.4);
    return made;
  });
  return k.put(g, geo, colour, x, y, z);
}
// It has no wheels: it flies a little above its rail and holds it from both sides.
const skirt = (k, g, colour, long, x = 0) => {
  for (const side of [-1, 1]) {
    k.box(g, long, 0.62, 0.34, colour, x, 0.32, side * 1.02, 0.14);
    k.box(g, long * 0.94, 0.08, 0.36, lit(k, '#5ff2ff'), x, 0.06, side * 1.02, 0.03);
  }
};
const maglev = (k, g, colour) => {
  fastBody(k, g, colour, { x: -1, long: 3.4, low: 0.46, id: 'maglev' });
  dart(k, g, 'maglev', '#ffffff', { long: 3, wide: 2.04, low: 0.46, high: 2.84, x: 0.66, tip: 0.3 });
  skirt(k, g, colour, 4.2, -0.7);
  const glass = k.egg(g, k.paint('#253057'), [1.7, 2.14, 0], [1.7, 0.72, 1.36]);
  glass.rotation.z = -0.4;
  const shine = k.egg(g, lit(k, '#9af4ff'), [1.8, 2.2, 0], [1.42, 0.66, 1.12]);
  shine.rotation.z = -0.4;
  windows(k, g, [-2.2, -1.4, -0.6], 1.98, 1.06, 0.56, 0.36, null);
  k.box(g, 0.1, 0.1, 1.2, lit(k, '#5ff2ff'), 3.4, 0.98, 0, 0.04);
};
const maglevCar = (k, g, colour) => {
  fastBody(k, g, colour, { long: 5.1, low: 0.46, id: 'maglevcar' });
  skirt(k, g, colour, 4.9);
  windows(k, g, [-1.9, -1.15, -0.4, 0.4, 1.15, 1.9], 1.98, 1.06, 0.52, 0.36, null);
};

// ---- carriages and wagons -----------------------------------------------------------------------------------------------
const flat = (k, g, colour = '#8a5a34', long = 4.4) => {
  k.box(g, long, 0.22, 1.6, DARK, 0, 0.82, 0, 0.05);
  k.box(g, long + 0.1, 0.16, 1.96, colour, 0, 0.99, 0, 0.05);
  bogie(k, g, -long * 0.32, 0.34, 0.85);
  bogie(k, g, long * 0.32, 0.34, 0.85);
};
const coach = (k, g, colour) => {
  flat(k, g, GOLD, 4.7);
  k.box(g, 4.7, 0.92, 1.92, colour, 0, 1.5, 0, 0.1);
  k.box(g, 4.7, 1.02, 1.84, '#fff4dc', 0, 2.34, 0, 0.08);
  loaf(k, g, 'coach-roof', { long: 4.95, wide: 2.14, low: 2.76, high: 3.2, round: 0.32, colour: DARK, foot: 0.05 });
  k.box(g, 4.74, 0.08, 1.96, GOLD, 0, 1.96, 0, 0.03);
  windows(k, g, [-1.65, -0.55, 0.55, 1.65], 2.36, 0.93, 0.76, 0.6);
  for (const side of [-1, 1]) rivets(k, g, -2.2, 2.2, 12, 1.16, side * 0.97);
};
const logs = (k, g) => {
  flat(k, g);
  for (const [y, z] of [
    [1.36, -0.6],
    [1.36, 0],
    [1.36, 0.6],
    [1.86, -0.3],
    [1.86, 0.3],
    [2.36, 0],
  ]) {
    // prettier-ignore
    k.drum(g, 0.29, 0.29, 4.1, '#9a6233', 0, y, z, 20).rotation.z = Math.PI / 2;
    k.drum(g, 0.24, 0.24, 4.13, '#e9c48b', 0, y, z, 20).rotation.z = Math.PI / 2;
    k.drum(g, 0.12, 0.12, 4.15, '#c9965a', 0, y, z, 14).rotation.z = Math.PI / 2;
  }
  for (const x of [-1.5, 1.5]) for (const side of [-1, 1]) k.box(g, 0.14, 1.2, 0.12, DARK, x, 1.6, side * 0.96, 0.03);
};
const tanker = (k, g) => {
  flat(k, g, DARK);
  k.pill(g, 0.84, 2.5, '#f4f7ff', 0, 1.94, 0).rotation.z = Math.PI / 2;
  for (const x of [-1.2, 0, 1.2]) k.hoop(g, 0.85, 0.05, '#2f86ff', x, 1.94, 0).rotation.y = Math.PI / 2;
  k.drum(g, 0.34, 0.34, 0.24, '#2f86ff', 0, 2.82, 0, 24);
  k.drum(g, 0.4, 0.4, 0.08, GOLD, 0, 2.95, 0, 24);
  for (const side of [-1, 1]) {
    const drop = k.egg(g, '#2f86ff', [0.62, 1.9, side * 0.83], [0.4, 0.5, 0.08]);
    drop.rotation.x = -side * 0.05;
    k.cone(g, 0.16, 0.34, '#2f86ff', 0.62, 2.22, side * 0.8, 16);
  }
};
export const BOX_PAINT = Object.freeze(['#ef3b45', '#2f86ff', '#ffb51e', '#22b573', '#8b5cf6']);
// A big metal box, as they go on ships, lorries and trains.
export const container = (k, g, colour, long = 2, x = 0, y = 0) => {
  k.box(g, long, 1.5, 1.8, colour, x, y + 0.77, 0, 0.05);
  const ribs = Math.round(long / 0.27);
  for (let i = 0; i <= ribs; i += 1)
    for (const side of [-1, 1])
      k.box(g, 0.1, 1.24, 0.06, colour, x - long / 2 + 0.1 + (i * (long - 0.2)) / ribs, y + 0.77, side * 0.92, 0.02);
  for (const dy of [0.06, 1.48])
    for (const side of [-1, 1]) k.box(g, long + 0.04, 0.12, 0.1, '#ffffff', x, y + dy, side * 0.9, 0.03);
};
const boxes = (k, g) => {
  flat(k, g, DARK);
  container(k, g, BOX_PAINT[0], 2.05, -1.1, 1.08);
  container(k, g, BOX_PAINT[1], 2.05, 1.1, 1.08);
};
const animals = (k, g) => {
  flat(k, g, '#c98645');
  for (const side of [-1, 1]) {
    for (const y of [1.3, 1.66, 2.02]) k.box(g, 4.3, 0.16, 0.1, '#e2a25c', 0, y, side * 0.93, 0.03);
    for (const x of [-2.1, -0.7, 0.7, 2.1]) k.box(g, 0.14, 1.8, 0.14, '#a86a35', x, 1.94, side * 0.93, 0.03);
  }
  for (const x of [-2.12, 2.12]) for (const y of [1.3, 1.66, 2.02]) k.box(g, 0.1, 0.16, 1.8, '#e2a25c', x, y, 0, 0.03);
  k.box(g, 4.7, 0.14, 2.24, '#22b573', 0, 2.92, 0, 0.06);
  k.box(g, 4.6, 0.12, 1.5, '#35cf8a', 0, 3.02, 0, 0.06);
  // Two cows look out.
  for (const x of [-1, 1]) {
    k.egg(g, '#fffaf0', [x, 1.72, 0], [1.3, 0.86, 0.86]);
    k.egg(g, '#5a3b2a', [x - 0.2, 1.86, 0.2], [0.5, 0.5, 0.6]);
    k.egg(g, '#fffaf0', [x + 0.5, 2.18, 0.5], [0.56, 0.56, 0.5]);
    k.egg(g, '#ffb9a8', [x + 0.62, 2.04, 0.68], [0.34, 0.3, 0.3]);
    for (const dx of [-0.28, 0.28]) k.egg(g, '#5a3b2a', [x + 0.5 + dx, 2.36, 0.46], [0.26, 0.14, 0.12]);
    for (const dx of [-0.1, 0.12]) k.ball(g, 0.05, '#1c2340', x + 0.52 + dx, 2.26, 0.74);
  }
};
const post = (k, g) => {
  flat(k, g, '#7a1420');
  k.box(g, 4.4, 1.9, 1.9, '#d8202f', 0, 2, 0, 0.1);
  loaf(k, g, 'post-roof', { long: 4.7, wide: 2.14, low: 2.92, high: 3.3, round: 0.3, colour: '#7a1420', foot: 0.05 });
  for (const side of [-1, 1]) {
    k.box(g, 1.4, 1.46, 0.07, '#a01522', -1.2, 1.88, side * 0.96, 0.05);
    // A letter.
    k.box(g, 1.3, 0.86, 0.07, '#fff8e6', 0.9, 2.02, side * 0.97, 0.05);
    for (const w of [-1, 1])
      k.box(g, 0.76, 0.06, 0.03, '#d8b97e', 0.9 + w * 0.32, 2.2, side * 1.015, 0.01).rotation.z = w * side * 0.5;
    k.ball(g, 0.1, '#d8202f', 0.9, 2.04, side * 1);
    k.box(g, 4.44, 0.08, 0.05, GOLD, 0, 1.16, side * 0.96, 0.02);
  }
};
const dining = (k, g) => {
  flat(k, g, '#ff8fb8', 4.7);
  k.box(g, 4.7, 0.9, 1.92, '#ff9fc4', 0, 1.5, 0, 0.1);
  k.box(g, 4.7, 1, 1.84, '#fff6e4', 0, 2.34, 0, 0.08);
  loaf(k, g, 'dining-roof', { long: 4.95, wide: 2.14, low: 2.76, high: 3.12, round: 0.3, colour: '#7b4a2b', foot: 0.05 });
  windows(k, g, [-1.4, 0, 1.4], 2.3, 0.93, 1, 0.66, '#7b4a2b');
  // Ice cream on the roof, so that everybody knows.
  k.cone(g, 0.36, 0.9, '#e9b46a', 0, 3.42, 0, 20).rotation.z = Math.PI;
  [['#ff7fae', -0.2, 3.98], ['#fff3d6', 0.22, 3.98], ['#8b5a3a', 0, 4.3]].forEach(([c, x, y]) => k.ball(g, 0.34, c, x, y, 0)); // prettier-ignore
  k.ball(g, 0.11, '#e8202f', 0, 4.66, 0);
  for (const side of [-1, 1])
    for (let i = 0; i < 9; i += 1)
      k.box(g, 0.5, 0.2, 0.3, i % 2 ? '#ffffff' : '#ff5d8f', -2.08 + i * 0.52, 2.84, side * 1.04, 0.05);
};

// `long`: how much of the line it takes, with the gap behind it.
export const ENGINES = Object.freeze({
  steam: { make: steam, long: 5.7, tail: 'tender' },
  diesel: { make: diesel, long: 6.1 },
  electric: { make: electric, long: 6.1 },
  bullet: { make: bullet, long: 5.9, own: 'bulletCar' },
  metro: { make: metro, long: 5.5, own: 'metroCar' },
  cog: { make: cog, long: 4.5 },
  maglev: { make: maglev, long: 5.9, own: 'maglevCar' },
});
export const WAGONS = Object.freeze({
  tender: { make: tender, long: 3.3 },
  coach: { make: coach, long: 5.3 },
  dining: { make: dining, long: 5.3 },
  post: { make: post, long: 5 },
  animals: { make: animals, long: 5 },
  logs: { make: logs, long: 5 },
  tanker: { make: tanker, long: 5 },
  boxes: { make: boxes, long: 5 },
  bulletCar: { make: bulletCar, long: 5.5 },
  metroCar: { make: metroCar, long: 5.4 },
  maglevCar: { make: maglevCar, long: 5.5 },
});
// The middle of the thing is this far behind its front end.
export function buildVehicle(k, id, colour) {
  const g = new Group();
  (ENGINES[id] ?? WAGONS[id]).make(k, g, colour);
  return g;
}
// A pipe or a wire through some places.
export const tube = (k, g, id, colour, points, r = 0.06, steps = 24) =>
  k.put(g, k.shape(`tube-${id}`, () => new TubeGeometry(new CatmullRomCurve3(points.map((p) => new Vector3(...p))), steps, r, 8)), colour, 0, 0, 0); // prettier-ignore
