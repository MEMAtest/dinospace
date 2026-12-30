import {
  BoxGeometry, BufferAttribute, BufferGeometry, CapsuleGeometry, Color, ConeGeometry, CylinderGeometry, Group, IcosahedronGeometry,
  Mesh, MeshBasicMaterial, MeshStandardMaterial, SphereGeometry, TorusGeometry,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { BODIES, COLOURS, TOPS, WHEELS } from './trainStore.js';

// `low` makes the same toys from far fewer triangles, for a board full of them. 'soft' is in between: still round to look at.
export function makeKit({ low = false } = {}) {
  const soft = low === 'soft', made = [], colours = new Map(), shapes = new Map();
  const keep = (thing) => { made.push(thing); return thing; };
  const paint = (colour, glow = false) => {
    const id = `${colour}${glow}`;
    if (!colours.has(id)) colours.set(id, keep(glow ? new MeshBasicMaterial({ color: colour }) : new MeshStandardMaterial({ color: colour, roughness: 0.42, metalness: 0.06 })));
    return colours.get(id);
  };
  const shape = (id, make) => { if (!shapes.has(id)) shapes.set(id, keep(make())); return shapes.get(id); };
  // Sculpted toys have their colours in their skin.
  const clay = () => { if (!colours.has('clay')) colours.set('clay', keep(new MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.04 }))); return colours.get('clay'); };
  const put = (parent, geometry, colour, x, y, z, glow) => {
    const mesh = new Mesh(geometry, typeof colour === 'object' && colour.isMaterial ? colour : geometry.userData.painted ? clay() : paint(colour, glow));
    mesh.position.set(x, y, z);
    mesh.castShadow = !glow;
    mesh.receiveShadow = !glow;
    parent.add(mesh);
    return mesh;
  };
  const box = (parent, w, h, d, colour, x, y, z, r = 0.06) => put(parent, shape(`b${w},${h},${d},${r}`, () => (low ? new BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1)))), colour, x, y, z);
  // Windows and other flat things: twelve triangles instead of hundreds.
  const pane = (parent, w, h, d, colour, x, y, z) => put(parent, shape(`q${w},${h},${d}`, () => new BoxGeometry(w, h, d)), colour, x, y, z);
  const ball = (parent, r, colour, x, y, z, glow) => put(parent, shape(`s${r}`, () => new SphereGeometry(r, soft ? (r < 0.15 ? 6 : 12) : low ? (r < 0.15 ? 5 : 8) : 16, soft ? (r < 0.15 ? 5 : 8) : low ? (r < 0.15 ? 4 : 6) : 11)), colour, x, y, z, glow);
  const drum = (parent, top, bottom, h, colour, x, y, z, sides = 22) => put(parent, shape(`c${top},${bottom},${h},${sides}`, () => new CylinderGeometry(top, bottom, h, soft ? Math.min(sides, Math.max(top, bottom) > 1.5 ? 48 : 14) : low ? Math.min(sides, 10) : sides)), colour, x, y, z);
  const cone = (parent, r, h, colour, x, y, z, sides = 18) => put(parent, shape(`k${r},${h},${sides}`, () => new ConeGeometry(r, h, soft ? Math.min(sides, 14) : low ? Math.min(sides, 8) : sides)), colour, x, y, z);
  const hoop = (parent, r, t, colour, x, y, z) => put(parent, shape(`t${r},${t}`, () => new TorusGeometry(r, t, soft ? 6 : low ? 4 : 8, low && !(soft && r > 0.9) ? (soft ? 22 : 12) : r > 0.9 ? 72 : r > 0.4 ? 40 : 26)), colour, x, y, z);
  const pill = (parent, r, h, colour, x, y, z) => put(parent, shape(`p${r},${h}`, () => new CapsuleGeometry(r, h, soft ? 4 : low ? 2 : 6, soft ? 12 : low ? 8 : 18)), colour, x, y, z);
  const rock = (parent, r, colour, x, y, z) => put(parent, shape(`i${r}`, () => new IcosahedronGeometry(r, 1)), colour, x, y, z);
  return { box, pane, ball, drum, cone, hoop, pill, rock, put, paint, shape, keep, dispose: () => made.forEach((thing) => thing.dispose()) };
}

const wheelColours = { black: ['#37405c', '#cfd8ea'], gold: ['#f6b51e', '#fff2b8'], red: ['#d92f3a', '#ffe0a3'] };
// Every vehicle faces +x and turns its own wheels.
function wheels(k, group, spots, style, r = 0.17) {
  const [rim, hub] = wheelColours[style];
  group.userData.wheels ??= [];
  for (const [x, size = r] of spots) for (const side of [-1, 1]) {
    const axle = new Group();
    axle.position.set(x, size, side * 0.31);
    axle.userData.size = size;
    group.add(axle);
    group.userData.wheels.push(axle);
    const tyre = k.drum(axle, size, size, 0.1, rim, 0, 0, 0); tyre.rotation.x = Math.PI / 2;
    const cap = k.drum(axle, size * 0.55, size * 0.55, 0.13, hub, 0, 0, 0); cap.rotation.x = Math.PI / 2;
    for (let i = 0; i < 2; i += 1) { const spoke = k.box(axle, size * 1.7, size * 0.2, 0.125, hub, 0, 0, 0, 0.01); spoke.rotation.z = i * Math.PI / 2; }
  }
}
function eyes(k, group, x, y, gap = 0.15, size = 0.1) {
  for (const side of [-1, 1]) {
    const white = k.ball(group, size, '#ffffff', x, y, side * gap); white.scale.x = 0.55;
    const pupil = k.ball(group, size * 0.55, '#24305c', x + size * 0.42, y - size * 0.05, side * gap * 0.92); pupil.scale.x = 0.5;
    k.ball(group, size * 0.2, '#ffffff', x + size * 0.68, y + size * 0.22, side * gap * 0.92 + size * 0.2, true);
  }
}
const smile = (k, group, x, y, colour = '#24305c') => { const mouth = k.put(group, k.shape('smile', () => new TorusGeometry(0.11, 0.022, 8, 18, Math.PI)), colour, x, y, 0); mouth.rotation.set(0, Math.PI / 2, Math.PI, 'YXZ'); };
const lamp = (k, group, x, y) => { const glass = k.ball(group, 0.085, '#fff3b0', x, y, 0, true); glass.scale.x = 0.6; };

// Windows are lit from inside, which shows once it is dark.
const shine = (k, group, w, h, x, y, z) => { const pane = k.box(group, w, h, 0.03, k.paint('#fff0b0', true), x, y, z, 0.01); pane.castShadow = false; return pane; };

export function buildEngine(k, engine) {
  const group = new Group(), colour = COLOURS[engine.colour], body = BODIES[engine.body], top = TOPS[engine.top], wheel = WHEELS[engine.wheels];
  let roof = { x: 0.36, y: 0.93 };
  k.box(group, 1.16, 0.12, 0.6, '#39425f', 0, 0.3, 0, 0.04);
  if (body === 'steam' || body === 'dino') {
    const skin = body === 'dino' ? '#5cbf4a' : colour;
    const boiler = k.drum(group, 0.27, 0.27, 0.74, skin, 0.19, 0.62, 0); boiler.rotation.z = Math.PI / 2;
    for (const x of [-0.1, 0.18, 0.46]) { const band = k.hoop(group, 0.272, 0.02, body === 'dino' ? '#a6e07d' : '#ffd54a', x, 0.62, 0); band.rotation.y = Math.PI / 2; }
    k.box(group, 0.42, 0.62, 0.64, colour, -0.37, 0.67, 0, 0.07);
    k.box(group, 0.56, 0.09, 0.78, body === 'dino' ? '#3b8f35' : '#ffd54a', -0.37, 1.02, 0, 0.045);
    for (const side of [-1, 1]) shine(k, group, 0.22, 0.2, -0.37, 0.79, side * 0.325);
    if (body === 'dino') {
      const snout = k.ball(group, 0.25, skin, 0.6, 0.6, 0); snout.scale.set(0.85, 0.85, 1.05);
      eyes(k, group, 0.62, 0.86, 0.15, 0.115);
      for (const side of [-1, 1]) { k.ball(group, 0.028, '#24305c', 0.79, 0.67, side * 0.075); k.cone(group, 0.035, 0.09, '#ffffff', 0.7, 0.44, side * 0.12, 8).rotation.x = Math.PI; }
      for (const [x, s] of [[-0.05, 0.2], [0.14, 0.17]]) k.cone(group, s * 0.7, s * 1.3, '#ff9f3d', x, 0.98, 0, 4);
      roof = { x: 0.34, y: 0.86 };
    } else {
      const nose = k.drum(group, 0.23, 0.27, 0.07, '#39425f', 0.59, 0.62, 0); nose.rotation.z = -Math.PI / 2;
      eyes(k, group, 0.63, 0.7, 0.115, 0.095);
      smile(k, group, 0.64, 0.56, '#ffd54a');
      k.ball(group, 0.11, '#ffd54a', 0.1, 0.9, 0);
      k.drum(group, 0.1, 0.1, 0.1, '#ffd54a', 0.6, 0.93, 0).rotation.z = Math.PI / 2; lamp(k, group, 0.64, 0.93);
      roof = { x: 0.4, y: 0.86 };
    }
    const guard = k.cone(group, 0.3, 0.26, '#d92f3a', 0.66, 0.2, 0, 4); guard.rotation.set(0, Math.PI / 4, -Math.PI / 2, 'ZYX'); guard.scale.set(0.55, 0.62, 1.05);
    wheels(k, group, [[-0.36, 0.22], [0.08], [0.42]], wheel);
  } else if (body === 'diesel') {
    k.box(group, 1.14, 0.56, 0.66, colour, -0.02, 0.65, 0, 0.12);
    k.box(group, 1.16, 0.12, 0.675, '#ffffff', -0.02, 0.56, 0, 0.05);
    k.box(group, 0.62, 0.2, 0.56, colour, -0.14, 0.98, 0, 0.09);
    const glass = k.box(group, 0.08, 0.2, 0.5, '#bfeaff', 0.52, 0.8, 0, 0.03); glass.rotation.z = 0.12;
    for (const side of [-1, 1]) for (const x of [-0.36, -0.08, 0.2]) shine(k, group, 0.18, 0.17, x, 0.78, side * 0.33);
    eyes(k, group, 0.555, 0.82, 0.12, 0.085);
    smile(k, group, 0.56, 0.6, '#24305c'); lamp(k, group, 0.56, 0.44);
    wheels(k, group, [[-0.4], [-0.12], [0.18], [0.44]], wheel, 0.16);
    roof = { x: 0.02, y: 1.06 };
  } else {
    const hull = k.pill(group, 0.33, 0.62, colour, -0.06, 0.62, 0); hull.rotation.z = Math.PI / 2; hull.scale.set(0.95, 1, 1);
    const nose = k.ball(group, 0.32, '#ffffff', 0.32, 0.56, 0); nose.scale.set(1.32, 0.76, 0.98);
    const glass = k.ball(group, 0.25, '#3c4d86', 0.33, 0.76, 0); glass.scale.set(1.05, 0.62, 0.98);
    for (const side of [-1, 1]) { shine(k, group, 0.78, 0.13, -0.24, 0.72, side * 0.315); k.box(group, 0.95, 0.05, 0.03, '#ffd54a', -0.18, 0.53, side * 0.325, 0.01); }
    eyes(k, group, 0.58, 0.77, 0.12, 0.085);
    smile(k, group, 0.735, 0.57);
    const fin = k.cone(group, 0.15, 0.3, '#ffd54a', -0.48, 1, 0, 4); fin.scale.z = 0.35; fin.rotation.z = 0.35;
    wheels(k, group, [[-0.42], [-0.14], [0.22]], wheel, 0.155);
    roof = { x: -0.06, y: 0.93 };
  }
  const { x, y } = roof;
  if (top === 'funnel') { k.drum(group, 0.1, 0.085, 0.24, '#39425f', x, y + 0.09, 0); k.drum(group, 0.15, 0.1, 0.13, '#39425f', x, y + 0.25, 0); k.drum(group, 0.152, 0.152, 0.04, '#ffd54a', x, y + 0.3, 0); }
  if (top === 'star') { k.drum(group, 0.03, 0.03, 0.18, '#ffffff', x, y + 0.05, 0); const star = k.put(group, k.shape('star', starShape), '#ffd23c', x, y + 0.29, 0); star.scale.setScalar(0.62); star.rotation.y = Math.PI / 2; }
  if (top === 'light') { k.drum(group, 0.13, 0.15, 0.07, '#39425f', x, y + 0.01, 0); const dome = k.ball(group, 0.125, '#4fc3ff', x, y + 0.07, 0, true); dome.userData.blink = true; group.userData.blink = dome; }
  if (top === 'crown') { k.drum(group, 0.17, 0.15, 0.1, '#ffc928', x, y + 0.05, 0); for (let i = 0; i < 5; i += 1) { const a = i / 5 * Math.PI * 2; k.cone(group, 0.055, 0.15, '#ffc928', x + Math.cos(a) * 0.125, y + 0.16, Math.sin(a) * 0.125, 8); k.ball(group, 0.03, i % 2 ? '#ff5d7a' : '#4fc3ff', x + Math.cos(a) * 0.125, y + 0.245, Math.sin(a) * 0.125); } }
  group.userData.chimney = { x, y: y + 0.36 };
  return group;
}

export function starShape() {
  const points = [], depth = 0.09;
  for (let i = 0; i < 10; i += 1) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.17 : 0.37; points.push([Math.cos(a) * r, Math.sin(a) * r]); }
  const position = [];
  points.forEach((p, i) => {
    const q = points[(i + 1) % 10];
    for (const s of [1, -1]) { const tri = [[0, 0, s * depth * 1.9], [...p, 0], [...q, 0]]; (s > 0 ? tri : [tri[0], tri[2], tri[1]]).forEach((v) => position.push(...v)); }
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  geometry.computeVertexNormals();
  return geometry;
}

export function buildCar(k, id, index = 0) {
  const group = new Group();
  const tint = ['#1e88e5', '#fb8c00', '#43a047', '#e53935', '#8e44ad'][index % 5];
  k.box(group, 1.12, 0.11, 0.58, '#39425f', 0, 0.3, 0, 0.04);
  for (const side of [-1, 1]) k.drum(group, 0.035, 0.035, 0.24, '#8d99bb', side * 0.64, 0.3, 0).rotation.z = Math.PI / 2;
  let seat = 0.44;
  if (id === 'coach') {
    k.box(group, 1.06, 0.3, 0.66, tint, 0, 0.5, 0, 0.07);
    for (const x of [-0.46, 0, 0.46]) for (const side of [-1, 1]) k.box(group, 0.08, 0.34, 0.06, '#ffffff', x, 0.8, side * 0.29, 0.02);
    k.box(group, 1.18, 0.1, 0.78, '#ffffff', 0, 1.02, 0, 0.05); k.box(group, 0.7, 0.04, 0.2, k.paint('#ffe58a', true), 0, 0.955, 0, 0.01); k.box(group, 0.9, 0.08, 0.5, tint, 0, 1.09, 0, 0.04);
    seat = 0.62;
  } else if (id === 'logs') {
    k.box(group, 1.06, 0.1, 0.64, '#a86a36', 0, 0.4, 0, 0.03);
    for (const [y, z] of [[0.55, -0.17], [0.55, 0.17], [0.8, 0]]) { const log = k.drum(group, 0.15, 0.15, 0.98, '#b9793f', 0, y, z); log.rotation.z = Math.PI / 2; for (const x of [-0.49, 0.49]) { const end = k.drum(group, 0.12, 0.12, 0.02, '#f2cf98', x, y, z); end.rotation.z = Math.PI / 2; } }
    for (const x of [-0.42, 0.42]) for (const side of [-1, 1]) k.box(group, 0.07, 0.42, 0.06, '#7b4a22', x, 0.6, side * 0.34, 0.02);
    seat = 0.94;
  } else if (id === 'icecream') {
    k.box(group, 1.06, 0.34, 0.66, '#ffb7d5', 0, 0.52, 0, 0.09);
    k.box(group, 1.08, 0.08, 0.675, '#ffffff', 0, 0.6, 0, 0.03);
    for (const [x, colour] of [[-0.31, '#ff8fb8'], [0.31, '#8ee0c4']]) { k.cone(group, 0.17, 0.3, '#e9b266', x, 0.75, 0).rotation.x = Math.PI; k.ball(group, 0.2, colour, x, 0.98, 0); k.ball(group, 0.05, '#e53935', x, 1.18, 0); }
    seat = 0.72;
  } else if (id === 'treasure') {
    k.box(group, 1.06, 0.36, 0.66, '#8a5426', 0, 0.52, 0, 0.05);
    for (const x of [-0.36, 0.36]) k.box(group, 0.1, 0.38, 0.69, '#ffc928', x, 0.52, 0, 0.02);
    const gems = ['#ffd23c', '#4fc3ff', '#ff5d7a', '#ffd23c', '#7ee081', '#c07bff'];
    for (let i = 0; i < 14; i += 1) (i % 3 ? k.ball(group, 0.1, gems[i % 6], -0.4 + (i % 7) * 0.135, 0.72 + (i % 2) * 0.05, i < 7 ? -0.14 : 0.14) : k.rock(group, 0.12, gems[i % 6], -0.4 + (i % 7) * 0.135, 0.76, i < 7 ? -0.12 : 0.14));
    seat = 0.86;
  } else if (id === 'tanker') {
    const tank = k.pill(group, 0.3, 0.48, tint, 0, 0.66, 0); tank.rotation.z = Math.PI / 2;
    for (const x of [-0.24, 0.24]) { const band = k.hoop(group, 0.303, 0.026, '#ffffff', x, 0.66, 0); band.rotation.y = Math.PI / 2; }
    for (const side of [-1, 1]) { const drop = k.ball(group, 0.1, '#ffffff', 0, 0.66, side * 0.29); drop.scale.z = 0.25; }
    k.drum(group, 0.13, 0.15, 0.1, '#ffd54a', 0, 0.99, 0);
    seat = 1.02;
  } else {
    k.box(group, 1.06, 0.3, 0.66, '#7cc55a', 0, 0.5, 0, 0.06); k.box(group, 0.96, 0.06, 0.56, '#6b4424', 0, 0.65, 0, 0.02);
    const petals = ['#ff6f9f', '#ffd23c', '#b57bff', '#ff8a3d'];
    [[-0.36, -0.14], [0.36, -0.15], [-0.18, 0.16], [0.2, 0.15], [-0.4, 0.12], [0.42, 0.12]].forEach(([x, z], i) => {
      k.drum(group, 0.018, 0.018, 0.24, '#3b8f35', x, 0.78, z);
      for (let p = 0; p < 5; p += 1) k.ball(group, 0.05, petals[i % 4], x + Math.cos(p * 1.257) * 0.068, 0.93, z + Math.sin(p * 1.257) * 0.068);
      k.ball(group, 0.045, '#fff3b0', x, 0.95, z);
    });
    seat = 0.68;
  }
  wheels(k, group, [[-0.36], [0.36]], 'black', 0.155);
  group.userData.seat = seat;
  return group;
}

// Collects coloured triangles so one square of railway is one draw call.
export class Painter {
  constructor() { this.position = []; this.colour = []; this.tint = new Color(); }
  quad(a, b, c, d) { for (const v of [a, b, c, a, c, d]) { this.position.push(v[0], v[1], v[2]); this.colour.push(this.tint.r, this.tint.g, this.tint.b); } }
  // Pulls a closed outline (sideways, up) along the points of the line.
  sweep(points, outline, colour, { from = 0, to = points.length - 1, lift = null, caps = true } = {}) {
    this.tint.set(colour);
    const rows = [];
    for (let i = from; i <= to; i += 1) {
      const p = points[i], size = Math.hypot(p.dx, p.dz), nx = p.dz / size, nz = -p.dx / size;
      const y = lift ? lift(p, (i - from) / Math.max(1, to - from)) : p.y;
      rows.push(outline.map(([side, up]) => [p.x + nx * side, y + up, p.z + nz * side]));
    }
    for (let i = 1; i < rows.length; i += 1) for (let j = 0; j < outline.length; j += 1) {
      const n = (j + 1) % outline.length;
      this.quad(rows[i - 1][j], rows[i][j], rows[i][n], rows[i - 1][n]);
    }
    if (caps && outline.length === 4) { const a = rows[0], b = rows[rows.length - 1]; this.quad(a[0], a[1], a[2], a[3]); this.quad(b[3], b[2], b[1], b[0]); }
    return rows;
  }
  mesh(material) {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(this.position), 3));
    geometry.setAttribute('color', new BufferAttribute(new Float32Array(this.colour), 3));
    geometry.computeVertexNormals();
    const mesh = new Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }
}
const slab = (left, right, low, high) => [[left, low], [left, high], [right, high], [right, low]];
export const RAIL_TOP = 0.17;

export function buildRails(part, land, material) {
  const brush = new Painter(), { points } = part;
  if (part.water) {
    brush.sweep(points, slab(-0.62, 0.62, -0.02, 0.07), '#c98a4b');
    for (const side of [-1, 1]) {
      brush.sweep(points, slab(side * 0.62 - 0.05, side * 0.62 + 0.05, 0.0, 0.13), '#e5483f');
      if (part.straight) brush.sweep(points, slab(side * 0.62 - 0.045, side * 0.62 + 0.045, 0, 0.1), '#e5483f', { lift: (p, t) => 0.12 + Math.sin(t * Math.PI) * 0.95 });
      for (const i of [1, 3, 5, 7, 9]) { const p = points[i], size = Math.hypot(p.dx, p.dz), top = part.straight ? 0.14 + Math.sin(i / 10 * Math.PI) * 0.95 : p.y + 0.36; const post = [{ ...p, x: p.x - p.dx / size * 0.03, z: p.z - p.dz / size * 0.03 }, { ...p, x: p.x + p.dx / size * 0.03, z: p.z + p.dz / size * 0.03 }]; brush.sweep(post, [[side * 0.62 - 0.03, 0], [side * 0.62 - 0.03, Math.max(0.1, top - p.y)], [side * 0.62 + 0.03, Math.max(0.1, top - p.y)], [side * 0.62 + 0.03, 0]], '#ffffff'); }
      if (!part.straight) brush.sweep(points, slab(side * 0.62 - 0.045, side * 0.62 + 0.045, 0.33, 0.41), '#e5483f');
    }
    for (const i of [2, 8]) { const p = points[i], size = Math.hypot(p.dx, p.dz); brush.sweep([{ ...p, x: p.x - p.dx / size * 0.1, z: p.z - p.dz / size * 0.1 }, { ...p, x: p.x + p.dx / size * 0.1, z: p.z + p.dz / size * 0.1 }], [[-0.5, -p.y - 0.05], [-0.5, 0], [0.5, 0], [0.5, -p.y - 0.05]], '#b7b3c9'); }
  } else brush.sweep(points, [[-0.62, 0], [-0.46, 0.06], [0.46, 0.06], [0.62, 0]], { snow: '#aab6cf', beach: '#e2c48f', city: '#8f97a8', jungle: '#a5865c', moon: '#6f7090', candy: '#fff1d6' }[land.id] ?? '#b9a48a');
  // Sleepers, then two rails.
  const count = part.straight ? 6 : 5;
  for (let i = 0; i < count; i += 1) {
    const f = (i + 0.5) / count * 10, k = Math.min(9, Math.floor(f)), t = f - k, p = points[k], q = points[k + 1], size = Math.hypot(p.dx, p.dz);
    const mid = { x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t + 0.05, z: p.z + (q.z - p.z) * t, dx: p.dx, dz: p.dz };
    brush.sweep([-0.07, 0.07].map((s) => ({ ...mid, x: mid.x + p.dx / size * s, z: mid.z + p.dz / size * s })), slab(-0.47, 0.47, 0, 0.06), '#8a5a34');
  }
  for (const side of [-1, 1]) brush.sweep(points, slab(side * 0.29 - 0.032, side * 0.29 + 0.032, 0.1, RAIL_TOP), '#e8eefc');
  return brush.mesh(material);
}

export function buildTunnel(part, land, material) {
  const brush = new Painter(), N = 12;
  const arch = (r, h, lean = 0) => Array.from({ length: N + 1 }, (_, i) => { const a = Math.PI * i / N; return [-Math.cos(a) * (r + lean), Math.sin(a) * h]; });
  const hill = { snow: '#eef6ff', beach: '#d9a767', dino: '#8a9a4d', city: '#c9765a', jungle: '#4f9a4a', moon: '#a9a9c4', candy: '#ff9ac4' }[land.id] ?? '#6dbb57';
  const strip = (outline, colour, options) => { const first = brush.position.length; brush.sweep(part.points, outline, colour, { caps: false, ...options }); return first; };
  strip([...arch(0.98, 1.86), ...arch(0.62, 1.55).reverse()], hill);
  const stone = '#8d86a8', outer = arch(0.86, 1.76), inner = arch(0.58, 1.52);
  for (const [from, to] of [[0, 1], [9, 10]]) {
    const wide = part.points.slice(from, to + 1).map((p, i, list) => { const out = (from === 0 ? -1 : 1) * 0.06, size = Math.hypot(p.dx, p.dz); return (from === 0 ? i === 0 : i === list.length - 1) ? { ...p, x: p.x + p.dx / size * out, z: p.z + p.dz / size * out } : p; });
    const rows = brush.sweep(wide, [...outer, ...inner.slice().reverse()], stone, { caps: false });
    // The stone face between the hill and the opening.
    const face = from === 0 ? rows[0] : rows[rows.length - 1];
    for (let i = 0; i < N; i += 1) { const a = face[i], b = face[i + 1], c = face[2 * N - i], d = face[2 * N + 1 - i]; if (from === 0) brush.quad(a, d, c, b); else brush.quad(a, b, c, d); }
  }
  return brush.mesh(material);
}

// Melts a toy made of many shapes into one, so a long train stays quick to
// draw on an older tablet. Wheels keep turning as their own pieces.
export function bake(group, material, glow = null) {
  const wheels = group.userData.wheels ?? [];
  const join = (root, parts, paint, lit) => {
    if (!parts.length) return;
    const mesh = new Mesh(mergeGeometries(parts), paint);
    parts.forEach((part) => part.dispose());
    mesh.castShadow = !lit;
    mesh.receiveShadow = !lit;
    mesh.userData.baked = true;
    root.add(mesh);
  };
  const melt = (root, skip) => {
    root.updateMatrixWorld(true);
    const home = root.matrixWorld.clone().invert(), solid = [], bright = [], gone = [], tint = new Color();
    const visit = (node) => {
      if (skip.includes(node) || node.userData.blink === true) return;
      if (node.isMesh) {
        const geometry = node.geometry.index ? node.geometry.toNonIndexed() : node.geometry.clone();
        for (const name of Object.keys(geometry.attributes)) if (!['position', 'normal', ...(node.geometry.userData.painted ? ['color'] : [])].includes(name)) geometry.deleteAttribute(name);
        geometry.clearGroups();
        geometry.applyMatrix4(home.clone().multiply(node.matrixWorld));
        // A sculpted toy brings its own colours (shared/sculpt.js).
        if (!node.geometry.userData.painted) {
          const count = geometry.attributes.position.count, colour = new Float32Array(count * 3);
          tint.copy(node.material.color);
          for (let i = 0; i < count; i += 1) tint.toArray(colour, i * 3);
          geometry.setAttribute('color', new BufferAttribute(colour, 3));
        }
        (glow && node.material.isMeshBasicMaterial ? bright : solid).push(geometry);
        gone.push(node);
      }
      node.children.forEach(visit);
    };
    visit(root);
    gone.forEach((node) => node.removeFromParent());
    join(root, solid, material, false);
    join(root, bright, glow, true);
  };
  melt(group, wheels);
  wheels.forEach((axle) => melt(axle, wheels.filter((other) => other !== axle)));
  return group;
}
export const unbake = (group) => group.traverse((node) => { if (node.userData.baked) node.geometry.dispose(); node.skeleton?.dispose(); });

// The signal beside the points: a lamp for each way, and a post to hold them.
export function buildSignal(k) {
  const group = new Group();
  k.drum(group, 0.05, 0.07, 1.5, '#ffffff', 0, 0.75, 0, 12);
  k.box(group, 0.86, 0.36, 0.14, '#24305c', 0, 1.6, 0, 0.09);
  return group;
}
export function arrowShape() {
  const outline = [[-0.42, -0.13], [0.05, -0.13], [0.05, -0.34], [0.5, 0], [0.05, 0.34], [0.05, 0.13], [-0.42, 0.13]], position = [];
  const quad = (a, b, c) => position.push(...a, ...b, ...c);
  for (const y of [0.05, -0.05]) for (const [a, b, c] of [[0, 1, 6], [1, 5, 6], [2, 3, 4]]) { const tri = [a, b, c].map((i) => [outline[i][0], y, outline[i][1]]); if (y > 0) tri.reverse(); quad(...tri); }
  outline.forEach((p, i) => { const q = outline[(i + 1) % outline.length]; const a = [p[0], 0.05, p[1]], b = [q[0], 0.05, q[1]], c = [q[0], -0.05, q[1]], d = [p[0], -0.05, p[1]]; quad(a, b, c); quad(a, c, d); });
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  geometry.computeVertexNormals();
  return geometry;
}
