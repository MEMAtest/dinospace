import { CatmullRomCurve3, CylinderGeometry, Group, LatheGeometry, SphereGeometry, SplineCurve, TorusGeometry, TubeGeometry, Vector2, Vector3 } from 'three';
import { starShape } from '../train/trainModels.js';

// Everything the shops sell. Each stands on y = 0, faces the child and is a
// little under one unit wide, so any of them fits any place on a shelf.
const INK = '#24305c';
const TAU = Math.PI * 2;

const eyes = (k, g, x, y, z, r, look = 0) => { for (const side of [-1, 1]) { k.ball(g, r, '#ffffff', side * x, y, z).scale.z = 0.6; k.ball(g, r * 0.58, INK, side * x + look, y, z + r * 0.36).scale.z = 0.6; k.ball(g, r * 0.22, '#ffffff', side * x + r * 0.2 + look, y + r * 0.25, z + r * 0.68, true); } };
const smile = (k, g, r, x, y, z, colour = INK) => { const m = k.put(g, k.shape(`smile${r}`, () => new TorusGeometry(r, r * 0.22, 6, 14, Math.PI)), colour, x, y, z); m.rotation.z = Math.PI; return m; };
const turned = (k, id, points, sides = 24) => k.shape(`lathe-${id}`, () => new LatheGeometry(new SplineCurve(points.map(([x, y]) => new Vector2(x, y))).getPoints(18).map((p) => p.setX(Math.max(0, p.x))), sides));
const tube = (k, id, points, r, closed = false, steps = 60) => k.shape(`tube-${id}`, () => new TubeGeometry(new CatmullRomCurve3(points.map((p) => new Vector3(...p)), closed), steps, r, 10, closed));
const leaf = (k, g, w, colour, x, y, z, turn = 0.5) => { const m = k.ball(g, w, colour, x, y, z); m.scale.set(1.25, 0.28, 0.62); m.rotation.z = turn; return m; };
// A flat round thing that stands up and faces the child.
const disc = (k, g, r, thick, colour, x, y, z, sides = 30) => { const m = k.drum(g, r, r, thick, colour, x, y, z, sides); m.rotation.x = Math.PI / 2; return m; };

const MAKE = {
  apple(k, g) {
    k.put(g, turned(k, 'apple', [[0, 0.05], [0.13, 0.01], [0.29, 0.07], [0.41, 0.28], [0.44, 0.47], [0.37, 0.65], [0.22, 0.74], [0.08, 0.7], [0, 0.63]], 26), '#e8323c', 0, 0, 0);
    k.drum(g, 0.028, 0.035, 0.24, '#7a4b28', 0.02, 0.78, 0, 8).rotation.z = -0.2;
    leaf(k, g, 0.15, '#5cbf4a', 0.17, 0.85, 0, 0.45);
    k.ball(g, 0.07, '#ff8d8d', -0.24, 0.5, 0.33).scale.set(0.8, 1.35, 0.5);
  },
  banana(k, g) {
    const arc = k.shape('banana', () => new TorusGeometry(0.46, 0.115, 10, 22, Math.PI * 0.72));
    [[-0.2, -0.13], [0, 0], [0.2, 0.13]].forEach(([turn, z], i) => {
      const one = new Group(); g.add(one);
      k.put(one, arc, i === 1 ? '#ffd42e' : '#f7c51d', 0, 0, 0);
      const tip = k.cone(one, 0.112, 0.16, '#8a5a24', 0.46, -0.06, 0, 10); tip.rotation.z = Math.PI;
      const a = Math.PI * 0.72, end = k.cone(one, 0.113, 0.2, '#e8b616', Math.cos(a) * 0.46 - Math.sin(a) * 0.08, Math.sin(a) * 0.46 + Math.cos(a) * 0.08, 0, 10); end.rotation.z = a;
      one.position.set(-0.02, 0.62, z); one.rotation.set(0, turn, Math.PI + 0.52);
    });
    k.ball(g, 0.1, '#8a5a24', 0.5, 0.56, 0).scale.set(0.75, 1.3, 1.9);
  },
  strawberry(k, g) {
    k.put(g, turned(k, 'berry', [[0, 0.02], [0.1, 0.04], [0.24, 0.2], [0.38, 0.44], [0.4, 0.6], [0.31, 0.72], [0.12, 0.76], [0, 0.76]], 26), '#f0344a', 0, 0, 0);
    for (const [y, r, n] of [[0.26, 0.285, 7], [0.42, 0.375, 9], [0.58, 0.405, 9]]) for (let i = 0; i < n; i += 1) { const a = i / n * TAU + y * 5; k.ball(g, 0.026, '#ffe08a', Math.sin(a) * r, y, Math.cos(a) * r).scale.y = 1.5; }
    for (let i = 0; i < 6; i += 1) { const a = i / 6 * TAU, l = k.ball(g, 0.17, i % 2 ? '#4fb045' : '#67c655', Math.sin(a) * 0.17, 0.77, Math.cos(a) * 0.17); l.scale.set(0.5, 0.25, 1.2); l.rotation.set(0.35, a, 0, 'YXZ'); }
    k.drum(g, 0.03, 0.035, 0.16, '#67c655', 0, 0.86, 0, 8);
  },
  orange(k, g) {
    k.ball(g, 0.36, '#ff8f1c', 0.1, 0.36, -0.1); k.drum(g, 0.025, 0.05, 0.05, '#5cbf4a', 0.1, 0.72, -0.1, 7); leaf(k, g, 0.13, '#5cbf4a', 0.24, 0.76, -0.1, 0.3);
    const half = new Group(); g.add(half); half.position.set(-0.17, 0.27, 0.26); half.rotation.set(-0.12, 0.25, 0);
    disc(k, half, 0.27, 0.16, '#ff8f1c', 0, 0, -0.03); disc(k, half, 0.25, 0.02, '#fff0cf', 0, 0, 0.06); disc(k, half, 0.045, 0.02, '#fff0cf', 0, 0, 0.075);
    for (let i = 0; i < 8; i += 1) { const a = i / 8 * TAU, w = k.cone(half, 0.082, 0.17, '#ffa533', Math.sin(a) * 0.13, Math.cos(a) * 0.13, 0.066, 3); w.rotation.z = Math.PI - a; w.scale.z = 0.25; }
  },
  grapes(k, g) {
    [[0.66, 4, 0.24], [0.49, 4, 0.2], [0.33, 3, 0.14], [0.17, 1, 0]].forEach(([y, n, r], row) => { for (let i = 0; i < n; i += 1) { const a = i / n * TAU + row * 0.75; k.ball(g, 0.158, (i + row) % 2 ? '#8b45c9' : '#a05be0', Math.sin(a) * r * 1.05, y, Math.cos(a) * r); } });
    k.ball(g, 0.158, '#9a52d8', 0, 0.62, 0.1);
    k.drum(g, 0.028, 0.035, 0.2, '#7a4b28', 0, 0.88, 0, 8); leaf(k, g, 0.18, '#5cbf4a', 0.2, 0.86, 0.05, 0.1); leaf(k, g, 0.15, '#4fb045', -0.18, 0.86, 0.02, -0.25);
  },
  melon(k, g) {
    const half = (r, d, colour, z) => { const m = k.put(g, k.shape(`half${r},${d}`, () => new CylinderGeometry(r, r, d, 30, 1, false, 0, Math.PI)), colour, 0, 0.6, z); m.rotation.set(Math.PI / 2, 0, -Math.PI / 2, 'ZXY'); return m; };
    half(0.5, 0.3, '#2f9a48', 0); half(0.455, 0.32, '#dff5c9', 0); half(0.41, 0.34, '#ff4b5c', 0);
    k.box(g, 1, 0.03, 0.3, '#ff6b78', 0, 0.6, 0, 0.01).scale.x = 0.82;
    for (const [x, y] of [[-0.24, 0.48], [0, 0.46], [0.24, 0.48], [-0.13, 0.33], [0.13, 0.33]]) k.ball(g, 0.034, '#2b2333', x, y, 0.17).scale.set(0.75, 1.3, 0.4);
  },

  ball(k, g) {
    ['#ff4f5e', '#ffffff', '#2f9bff', '#ffd23c', '#ffffff', '#3ecb74'].forEach((colour, i) => { const m = k.put(g, k.shape('segment', () => new SphereGeometry(0.42, 6, 14, 0, Math.PI / 3)), colour, 0, 0.42, 0); m.rotation.set(0.5, i * Math.PI / 3 + 0.3, 0.25, 'ZXY'); });
    const cap = k.ball(g, 0.1, '#ffffff', 0, 0.42, 0); cap.position.set(Math.sin(-0.25) * 0.36, 0.42 + 0.33, 0.19); cap.scale.setScalar(0.9);
  },
  teddy(k, g) {
    const fur = '#c98a4f', pale = '#f0cfa0';
    k.ball(g, 0.27, fur, 0, 0.27, 0).scale.set(1.05, 1, 0.9); k.ball(g, 0.18, pale, 0, 0.27, 0.13).scale.z = 0.7;
    k.ball(g, 0.26, fur, 0, 0.64, 0.02).scale.set(1.1, 0.95, 0.95); k.ball(g, 0.12, pale, 0, 0.58, 0.23).scale.set(1.2, 0.85, 0.7);
    for (const x of [-1, 1]) { k.ball(g, 0.1, fur, x * 0.21, 0.83, 0); k.ball(g, 0.055, pale, x * 0.21, 0.83, 0.07); k.ball(g, 0.12, fur, x * 0.2, 0.1, 0.2); k.ball(g, 0.07, pale, x * 0.2, 0.1, 0.29).scale.z = 0.5; k.pill(g, 0.075, 0.14, fur, x * 0.31, 0.36, 0.08).rotation.z = x * 0.7; k.ball(g, 0.036, INK, x * 0.1, 0.69, 0.25); }
    k.ball(g, 0.045, INK, 0, 0.63, 0.31).scale.y = 0.75; smile(k, g, 0.04, 0, 0.56, 0.31);
    for (const x of [-1, 1]) k.ball(g, 0.08, '#ff4f6d', x * 0.09, 0.45, 0.23).scale.set(1.1, 0.75, 0.5); k.ball(g, 0.045, '#d92f4a', 0, 0.45, 0.27);
  },
  car(k, g) {
    k.box(g, 0.96, 0.26, 0.48, '#ff4f5e', 0, 0.28, 0, 0.1); k.box(g, 0.52, 0.27, 0.42, '#ff4f5e', -0.05, 0.5, 0, 0.1);
    k.box(g, 0.42, 0.17, 0.44, '#cdefff', -0.05, 0.51, 0, 0.05); k.box(g, 0.05, 0.19, 0.46, '#ff4f5e', -0.05, 0.5, 0, 0.02); k.box(g, 0.98, 0.05, 0.5, '#ffd23c', 0, 0.24, 0, 0.02);
    for (const x of [-0.28, 0.28]) { disc(k, g, 0.15, 0.56, '#37405c', x, 0.15, 0, 22); disc(k, g, 0.075, 0.59, '#ffffff', x, 0.15, 0, 18); }
    k.ball(g, 0.06, '#fff3b0', 0.46, 0.33, 0.14, true); k.ball(g, 0.06, '#fff3b0', 0.46, 0.33, -0.14, true);
  },
  duck(k, g) {
    k.ball(g, 0.34, '#ffd42e', -0.05, 0.3, 0).scale.set(1.2, 0.85, 0.95); k.cone(g, 0.16, 0.3, '#ffd42e', -0.42, 0.45, 0, 14).rotation.z = 0.9;
    k.ball(g, 0.24, '#ffd42e', 0.2, 0.66, 0.02); const beak = k.ball(g, 0.12, '#ff8f1c', 0.42, 0.62, 0.06); beak.scale.set(1.2, 0.45, 0.95);
    const wing = k.ball(g, 0.2, '#f5bd12', -0.1, 0.34, 0.27); wing.scale.set(1.15, 0.75, 0.4); wing.rotation.z = 0.25;
    k.ball(g, 0.05, INK, 0.3, 0.72, 0.19); k.ball(g, 0.017, '#ffffff', 0.32, 0.74, 0.235, true); k.cone(g, 0.05, 0.14, '#ffd42e', 0.16, 0.92, 0, 8).rotation.z = 0.4;
  },
  drum(k, g) {
    k.drum(g, 0.38, 0.38, 0.44, '#2f9bff', 0, 0.26, 0, 28);
    for (const y of [0.07, 0.47]) k.drum(g, 0.41, 0.41, 0.08, '#ffd23c', 0, y, 0, 28);
    k.drum(g, 0.37, 0.37, 0.03, '#fff8ea', 0, 0.51, 0, 28);
    for (let i = 0; i < 12; i += 1) { const a = i / 12 * TAU, s = k.box(g, 0.025, 0.38, 0.025, '#ffffff', Math.sin(a) * 0.385, 0.27, Math.cos(a) * 0.385, 0.01); s.rotation.set(0, a, i % 2 ? 0.45 : -0.45, 'YXZ'); }
    for (const x of [-1, 1]) { const stick = new Group(); g.add(stick); k.drum(stick, 0.024, 0.024, 0.5, '#d49a5b', 0, 0, 0, 8); k.ball(stick, 0.055, '#ff4f5e', 0, 0.27, 0); stick.position.set(x * 0.1, 0.62, 0.1); stick.rotation.set(0.5, 0, x * 1.05); }
  },
  robot(k, g) {
    k.box(g, 0.46, 0.38, 0.34, '#35c2b4', 0, 0.36, 0, 0.07); k.box(g, 0.27, 0.19, 0.03, '#fff8ea', 0, 0.38, 0.17, 0.02);
    ['#ff4f5e', '#ffd23c', '#3ecb74'].forEach((c, i) => k.ball(g, 0.034, c, -0.08 + i * 0.08, 0.38, 0.19, true));
    k.box(g, 0.4, 0.29, 0.32, '#5fdccf', 0, 0.73, 0, 0.08); eyes(k, g, 0.09, 0.76, 0.16, 0.072); smile(k, g, 0.05, 0, 0.67, 0.165);
    k.drum(g, 0.018, 0.018, 0.12, '#8d99bb', 0, 0.92, 0, 8); k.ball(g, 0.05, '#ffd23c', 0, 1, 0, true);
    for (const x of [-1, 1]) { k.box(g, 0.13, 0.16, 0.2, '#56628a', x * 0.12, 0.09, 0.02, 0.04); k.pill(g, 0.055, 0.17, '#8d99bb', x * 0.3, 0.37, 0).rotation.z = x * 0.3; k.ball(g, 0.075, '#ff8f1c', x * 0.345, 0.23, 0.02); k.drum(g, 0.05, 0.05, 0.05, '#ff8f1c', x * 0.215, 0.73, 0, 12).rotation.z = Math.PI / 2; }
  },

  cupcake(k, g) {
    k.drum(g, 0.34, 0.24, 0.36, '#5cc7e8', 0, 0.18, 0, 26);
    for (let i = 0; i < 16; i += 1) { const a = i / 16 * TAU, rib = k.box(g, 0.05, 0.37, 0.04, '#8fdcf2', Math.sin(a) * 0.29, 0.18, Math.cos(a) * 0.29, 0.015); rib.rotation.set(0.27, a, 0, 'YXZ'); }
    [[0.36, 0.4], [0.28, 0.54], [0.18, 0.67]].forEach(([r, y], i) => { const m = k.ball(g, r, i % 2 ? '#ff9fc6' : '#ffb4d4', 0, y, 0); m.scale.y = 0.44; });
    k.ball(g, 0.09, '#e8323c', 0, 0.8, 0); k.drum(g, 0.012, 0.012, 0.13, '#5cbf4a', 0.02, 0.9, 0, 6).rotation.z = -0.3;
    ['#ffd23c', '#ffffff', '#2f9bff', '#3ecb74'].forEach((c, i) => { for (const row of [0, 1]) { const a = i * 1.57 + row * 0.8 + 0.4, r = row ? 0.25 : 0.32; k.ball(g, 0.026, c, Math.sin(a) * r, row ? 0.61 : 0.48, Math.cos(a) * r); } });
  },
  loaf(k, g) {
    const crust = k.pill(g, 0.29, 0.42, '#dd9a4c', 0, 0.27, 0); crust.rotation.z = Math.PI / 2; crust.scale.set(0.95, 1, 0.95);
    const base = k.pill(g, 0.25, 0.42, '#c17f36', 0, 0.2, 0); base.rotation.z = Math.PI / 2; base.scale.set(0.8, 1.06, 1.12);
    for (const x of [-0.27, 0, 0.27]) { const cut = k.pill(g, 0.052, 0.3, '#fbe3b4', x, 0.47, 0.14); cut.rotation.set(-0.85, 0, -0.5, 'ZXY'); cut.scale.z = 0.6; }
  },
  doughnut(k, g) {
    const ring = new Group(); g.add(ring); ring.position.set(0, 0.44, 0); ring.rotation.x = -0.18;
    k.hoop(ring, 0.27, 0.17, '#d99a53', 0, 0, -0.02); const icing = k.hoop(ring, 0.27, 0.163, '#ff7fb2', 0, 0, 0.04); icing.scale.z = 0.92;
    const dots = ['#ffffff', '#ffd23c', '#5cc7e8', '#8effa0'];
    for (let i = 0; i < 14; i += 1) { const a = i * 2.4, r = 0.2 + (i % 3) * 0.075, s = k.pill(ring, 0.017, 0.045, dots[i % 4], Math.cos(a) * r, Math.sin(a) * r, 0.04 + 0.15 * Math.sqrt(1 - ((r - 0.27) / 0.17) ** 2)); s.rotation.z = i * 1.3; }
  },
  biscuit(k, g) {
    const one = new Group(); g.add(one); one.position.set(0, 0.42, 0); one.rotation.x = -0.18;
    k.put(one, k.shape('biscuit', () => new TorusGeometry(0.34, 0.075, 8, 26)), '#d39a56', 0, 0, 0); disc(k, one, 0.36, 0.13, '#dca866', 0, 0, 0);
    for (const [x, y, r] of [[0, 0.02, 0.06], [-0.17, 0.14, 0.055], [0.18, 0.16, 0.05], [0.22, -0.08, 0.055], [-0.2, -0.09, 0.05], [0.03, -0.23, 0.055], [0.01, 0.26, 0.045]]) k.ball(one, r, '#6b3d22', x, y, 0.065).scale.z = 0.6;
  },
  pretzel(k, g) {
    const path = [[-0.2, 0.2, 0.12], [-0.02, 0.44, 0.12], [0.2, 0.7, 0.06], [0.42, 0.62, 0], [0.4, 0.3, 0], [0.18, 0.1, 0], [0, 0.09, 0], [-0.18, 0.1, 0], [-0.4, 0.3, 0], [-0.42, 0.62, 0], [-0.2, 0.7, 0], [0.02, 0.44, 0], [0.2, 0.2, 0.05]];
    k.put(g, tube(k, 'pretzel', path, 0.085), '#b9682c', 0, 0.02, 0);
    for (const [x, y, z] of [path[0], path[12]]) k.ball(g, 0.088, '#b9682c', x, y + 0.02, z);
    path.forEach(([x, y, z], i) => { if (i % 2) for (const o of [-0.035, 0.035]) k.box(g, 0.035, 0.035, 0.02, '#ffffff', x + o, y + 0.02 + o * 0.6, z + 0.08, 0.005); });
  },
  cake(k, g) {
    k.drum(g, 0.48, 0.48, 0.05, '#ffffff', 0, 0.03, 0, 30); k.drum(g, 0.4, 0.4, 0.3, '#8a5a3a', 0, 0.2, 0, 30); k.drum(g, 0.405, 0.405, 0.05, '#fff3dd', 0, 0.2, 0, 30); k.drum(g, 0.42, 0.42, 0.1, '#ffb4d4', 0, 0.4, 0, 30);
    for (let i = 0; i < 12; i += 1) { const a = i / 12 * TAU; k.ball(g, 0.075, '#ffb4d4', Math.sin(a) * 0.39, 0.33, Math.cos(a) * 0.39).scale.y = i % 2 ? 1.5 : 1; if (i % 2) k.ball(g, 0.055, i % 4 === 1 ? '#e8323c' : '#ffd23c', Math.sin(a) * 0.31, 0.48, Math.cos(a) * 0.31); }
    ['#2f9bff', '#3ecb74', '#ff8f1c'].forEach((c, i) => { const x = (i - 1) * 0.14; k.drum(g, 0.028, 0.028, 0.24, c, x, 0.56, 0, 10); k.ball(g, 0.042, '#ffd76a', x, 0.72, 0, true).scale.y = 1.5; });
  },

  rocket(k, g) {
    k.put(g, turned(k, 'rocket', [[0.14, 0.12], [0.23, 0.22], [0.26, 0.42], [0.22, 0.62]], 22), '#f7f9ff', 0, 0, 0); k.put(g, turned(k, 'nose', [[0.222, 0.62], [0.16, 0.8], [0.06, 0.94], [0, 0.98]], 22), '#ff4f5e', 0, 0, 0);
    k.drum(g, 0.13, 0.17, 0.09, '#56628a', 0, 0.09, 0, 18); disc(k, g, 0.11, 0.05, '#ffd23c', 0, 0.47, 0.235, 20); disc(k, g, 0.078, 0.06, '#5cc7ff', 0, 0.47, 0.24, 20);
    for (let i = 0; i < 3; i += 1) { const a = i / 3 * TAU + Math.PI, fin = k.box(g, 0.05, 0.3, 0.24, '#ff4f5e', Math.sin(a) * 0.3, 0.17, Math.cos(a) * 0.3, 0.02); fin.rotation.set(0.35, a, 0, 'YXZ'); }
  },
  planet(k, g) {
    k.ball(g, 0.33, '#ff9f45', 0, 0.42, 0);
    for (const [y, r] of [[0.1, 0.314], [-0.1, 0.314]]) { const band = k.hoop(g, r, 0.03, '#ffc37a', 0, 0.42 + y, 0); band.rotation.x = Math.PI / 2; }
    const ring = new Group(); g.add(ring); ring.position.y = 0.42; ring.rotation.set(0.42, 0, 0.3);
    for (const [r, c] of [[0.49, '#ffe3a8'], [0.42, '#c07bff']]) { const m = k.hoop(ring, r, 0.037, c, 0, 0, 0); m.rotation.x = Math.PI / 2; m.scale.z = 0.6; }
  },
  star(k, g) { const m = k.put(g, k.shape('star', starShape), '#ffcf2e', 0, 0.43, 0); m.scale.set(1.22, 1.22, 1.35); eyes(k, g, 0.1, 0.49, 0.17, 0.066); smile(k, g, 0.06, 0, 0.41, 0.225); },
  saucer(k, g) {
    k.ball(g, 0.27, '#a8ecff', 0, 0.45, 0).scale.y = 0.95; k.ball(g, 0.11, '#7ed957', 0, 0.55, 0.14); k.ball(g, 0.03, INK, -0.04, 0.57, 0.245); k.ball(g, 0.03, INK, 0.04, 0.57, 0.245);
    k.ball(g, 0.48, '#8d99c9', 0, 0.35, 0).scale.y = 0.26; k.hoop(g, 0.43, 0.05, '#c3cdf0', 0, 0.35, 0).rotation.x = Math.PI / 2;
    for (let i = 0; i < 8; i += 1) { const a = i / 8 * TAU + 0.2; k.ball(g, 0.047, ['#ffd23c', '#ff4f9a', '#3ecb74'][i % 3], Math.sin(a) * 0.47, 0.35, Math.cos(a) * 0.47, true); }
    for (let i = 0; i < 3; i += 1) { const a = i / 3 * TAU + 0.5; k.drum(g, 0.02, 0.02, 0.24, '#56628a', Math.sin(a) * 0.24, 0.14, Math.cos(a) * 0.24, 8); k.ball(g, 0.045, '#56628a', Math.sin(a) * 0.24, 0.035, Math.cos(a) * 0.24); }
  },
  helmet(k, g) {
    k.drum(g, 0.27, 0.32, 0.12, '#ff8f1c', 0, 0.07, 0, 26); k.ball(g, 0.39, '#ffffff', 0, 0.48, 0);
    k.hoop(g, 0.29, 0.036, '#c3cdf0', 0, 0.485, 0.262).scale.y = 0.84; const glass = k.ball(g, 0.3, '#2b4a9e', 0, 0.49, 0.165); glass.scale.set(1, 0.82, 1);
    const shine = k.ball(g, 0.055, '#bfe6ff', -0.13, 0.59, 0.4); shine.scale.set(1.5, 0.7, 0.4); shine.rotation.z = 0.5;
    for (const x of [-1, 1]) k.drum(g, 0.1, 0.1, 0.09, '#ff8f1c', x * 0.4, 0.46, 0, 18).rotation.z = Math.PI / 2; k.drum(g, 0.016, 0.016, 0.18, '#8d99bb', 0.4, 0.62, 0, 8); k.ball(g, 0.042, '#ff4f5e', 0.4, 0.73, 0, true);
  },
  alien(k, g) {
    const skin = '#7ed957'; k.ball(g, 0.23, skin, 0, 0.23, 0).scale.y = 1.05; k.ball(g, 0.33, skin, 0, 0.58, 0).scale.set(1.12, 0.88, 0.95); k.ball(g, 0.13, '#c9f5a8', 0, 0.23, 0.16).scale.z = 0.65;
    eyes(k, g, 0.14, 0.62, 0.24, 0.105); smile(k, g, 0.07, 0, 0.47, 0.29);
    for (const x of [-1, 1]) { const s = k.drum(g, 0.018, 0.018, 0.2, skin, x * 0.17, 0.92, 0, 8); s.rotation.z = -x * 0.35; k.ball(g, 0.055, '#ff4f9a', x * 0.205, 1.02, 0, true); k.pill(g, 0.05, 0.12, skin, x * 0.26, 0.29, 0.03).rotation.z = x * 0.9; k.ball(g, 0.085, '#5fbf40', x * 0.12, 0.05, 0.08).scale.y = 0.6; }
  },

  egg(k, g) {
    k.put(g, turned(k, 'egg', [[0, 0.02], [0.16, 0.05], [0.31, 0.2], [0.35, 0.38], [0.29, 0.62], [0.17, 0.8], [0.06, 0.88], [0, 0.89]], 26), '#fff1cf', 0, 0, 0);
    for (const [a, y, r, s] of [[0, 0.5, 0.33, 0.1], [0.9, 0.3, 0.34, 0.085], [-0.95, 0.34, 0.345, 0.095], [0.7, 0.66, 0.26, 0.07], [-0.55, 0.7, 0.24, 0.075], [0.1, 0.2, 0.31, 0.06], [2.4, 0.5, 0.33, 0.1], [3.8, 0.4, 0.34, 0.1]]) { const spot = k.ball(g, s, '#8b6bd6', Math.sin(a) * r, y, Math.cos(a) * r); spot.scale.z = 0.35; spot.rotation.y = a; }
    for (let i = 0; i < 9; i += 1) { const a = i / 9 * TAU, s = k.pill(g, 0.045, 0.24, i % 2 ? '#e0b05a' : '#c9943c', Math.sin(a) * 0.32, 0.06, Math.cos(a) * 0.32); s.rotation.set(0, a, Math.PI / 2 + 0.2, 'YXZ'); }
  },
  bone(k, g) {
    const b = new Group(); g.add(b); b.position.set(0, 0.45, 0); b.rotation.z = 0.72;
    k.pill(b, 0.1, 0.5, '#fff6e2', 0, 0, 0).rotation.z = Math.PI / 2; for (const x of [-1, 1]) for (const y of [-1, 1]) k.ball(b, 0.15, '#fff6e2', x * 0.36, y * 0.115, 0);
  },
  dinosaur(k, g) {
    const skin = '#4fb866', dark = '#379a52';
    k.ball(g, 0.27, skin, -0.04, 0.36, 0).scale.set(1.25, 0.9, 0.9); for (let i = 0; i < 5; i += 1) k.ball(g, 0.115 - i * 0.004, skin, 0.24 + i * 0.045, 0.47 + i * 0.085, 0.02);
    k.ball(g, 0.15, skin, 0.47, 0.89, 0.03).scale.set(1.2, 0.85, 0.95); for (let i = 0; i < 6; i += 1) k.ball(g, 0.13 - i * 0.018, skin, -0.32 - i * 0.055, 0.33 - i * 0.03, 0);
    for (const x of [-0.2, 0.15]) for (const z of [-0.13, 0.15]) k.drum(g, 0.08, 0.09, 0.24, z > 0 ? skin : dark, x, 0.12, z, 14);
    for (let i = 0; i < 4; i += 1) k.cone(g, 0.06, 0.13, '#ffb13d', -0.27 + i * 0.13, 0.62 - Math.abs(i - 1.5) * 0.025, 0, 5);
    k.ball(g, 0.036, INK, 0.5, 0.94, 0.15); k.ball(g, 0.012, '#ffffff', 0.51, 0.95, 0.183, true); smile(k, g, 0.05, 0.56, 0.85, 0.14);
  },
  fossil(k, g) {
    const slab = k.ball(g, 0.45, '#b9a48a', 0, 0.44, -0.08); slab.scale.set(1, 0.97, 0.4);
    for (let i = 0; i < 24; i += 1) { const a = i * 0.46 + 0.6, r = 0.045 + i * 0.0115; k.ball(g, 0.035 + i * 0.0029, i % 2 ? '#f6e7c8' : '#e9cf9e', Math.cos(a) * r, 0.44 + Math.sin(a) * r, 0.1); }
  },
  leaf(k, g) {
    const f = new Group(); g.add(f); f.position.set(0, 0.02, 0); f.rotation.z = -0.12; k.drum(f, 0.018, 0.035, 0.9, '#3b8f35', 0, 0.45, 0, 8);
    for (let i = 0; i < 7; i += 1) for (const s of [-1, 1]) { const size = 0.27 - Math.abs(i - 1.5) * 0.035, l = k.ball(f, 0.5, i % 2 ? '#4fb045' : '#6ccf57', s * size * 0.62, 0.22 + i * 0.105, 0.02); l.scale.set(size * 1.25, 0.12, 0.09); l.rotation.z = s * 0.5; }
    const top = k.ball(f, 0.5, '#6ccf57', 0, 0.94, 0.02); top.scale.set(0.12, 0.24, 0.09);
  },
  volcano(k, g) {
    k.drum(g, 0.17, 0.48, 0.6, '#8a5a3c', 0, 0.3, 0, 12); k.drum(g, 0.19, 0.24, 0.1, '#6f4229', 0, 0.58, 0, 12); k.drum(g, 0.145, 0.145, 0.05, '#ff9a2e', 0, 0.63, 0, 14);
    for (const [a, h] of [[0.1, 0.36], [1.6, 0.25], [-1.2, 0.29], [2.9, 0.3], [4.3, 0.3]]) { const d = k.pill(g, 0.05, h, '#ff6a2b', Math.sin(a) * (0.2 + h * 0.27), 0.6 - h * 0.42, Math.cos(a) * (0.2 + h * 0.27)); d.rotation.set(-0.46, a, 0, 'YXZ'); }
    for (const [x, y, r] of [[0.02, 0.76, 0.1], [0.09, 0.88, 0.085], [-0.05, 0.92, 0.07]]) k.ball(g, r, '#fff3e6', x, y, 0);
  },
};

export const buildGood = (k, id) => { const group = new Group(); MAKE[id](k, group); return group; };
