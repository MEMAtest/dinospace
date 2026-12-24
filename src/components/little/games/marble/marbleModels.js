import { BufferAttribute, DoubleSide, ExtrudeGeometry, Group, LatheGeometry, Matrix4, Mesh, MeshStandardMaterial, Shape, SphereGeometry, TorusGeometry, Vector2 } from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { bake, starShape } from '../train/trainModels.js';
import { FRONT, FUNNEL_FRONT, RADIUS, RING, SLOPE } from './motion.js';

// Every part keeps one colour everywhere: on the wall, in the tray and in the
// help, so a child who cannot read knows it by its colour and its shape.
export const PAINT = Object.freeze({ ramp: '#ff7a1f', loop: '#2f86ff', music: '#ffffff', bell: '#ffc31f', funnel: '#ff5fa8', bouncer: '#8b5cf6', wheel: '#22b573', splitter: '#ef4456' });
export const BARS = Object.freeze(['#ff4d5e', '#ffb020', '#3ccf6e', '#2fa8ff', '#a066ff', '#ff6fb5']);
export const CUPS = Object.freeze({ blue: '#2f8dff', red: '#f0414f', yellow: '#ffc21f' });
const INK = '#2a3157', LIP = '#ffe08a';

// A long shape pushed along x, from a drawing of its end.
function pushed(points, from, to) {
  const shape = new Shape(points.map(([z, y]) => new Vector2(-z, y))), raw = new ExtrudeGeometry(shape, { depth: to - from, bevelEnabled: false });
  raw.rotateY(Math.PI / 2); raw.translate(from, 0, 0);
  const smooth = toCreasedNormals(raw, 0.75);
  if (smooth !== raw) raw.dispose();
  return smooth;
}
// An open gutter: high at the back, low in front, so the marble can be seen.
const gutter = (() => {
  const inner = RADIUS + 0.022, outer = inner + 0.07, cy = RADIUS, back = -1.65, front = 0.92, steps = 9, out = [];
  const spot = (r, a) => [FRONT + r * Math.sin(a), cy - r * Math.cos(a)];
  for (let i = 0; i <= steps; i += 1) out.push(spot(outer, back + (front - back) * i / steps));
  for (let i = steps; i >= 0; i -= 1) out.push(spot(inner, back + (front - back) * i / steps));
  return out;
})();
const lipAt = (() => { const a = 0.92, r = RADIUS + 0.057; return [FRONT + r * Math.sin(a), RADIUS - r * Math.cos(a)]; })();

export function eyes(k, group, x, y, z, gap, size, spin = null) {
  for (const side of [-1, 1]) {
    const white = k.ball(group, size, '#ffffff', x + side * gap, y, z); white.scale.z = 0.55;
    const pupil = k.ball(spin?.[side < 0 ? 0 : 1] ?? group, size * 0.56, INK, spin ? 0 : x + side * gap, spin ? 0 : y, spin ? 0 : z + size * 0.4); pupil.scale.z = 0.5;
  }
}
const smile = (k, group, x, y, z, size = 0.1) => { const mouth = k.put(group, k.shape(`smile${size}`, () => new TorusGeometry(size, size * 0.2, 7, 16, Math.PI)), INK, x, y, z); mouth.rotation.z = Math.PI; return mouth; };
const arm = (k, group, x, y, to, colour = '#d7deef', r = 0.045) => { const peg = k.drum(group, r, r, to, colour, x, y, to / 2, 12); peg.rotation.x = Math.PI / 2; const foot = k.drum(group, r * 1.9, r * 1.9, 0.05, colour, x, y, 0.025, 14); foot.rotation.x = Math.PI / 2; };
const lathe = (k, id, points, sides = 28) => k.shape(id, () => new LatheGeometry(points.map(([x, y]) => new Vector2(x, y)), sides));

export function makePaints(kit) {
  const toy = kit.keep(new MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.02 }));
  const metal = kit.keep(new MeshStandardMaterial({ vertexColors: true, roughness: 0.22, metalness: 0.42 }));
  const glass = kit.keep(new MeshStandardMaterial({ color: PAINT.funnel, transparent: true, opacity: 0.42, roughness: 0.12, metalness: 0, side: DoubleSide, depthWrite: false }));
  return { toy, metal, glass };
}

// One part, facing right. Turned parts are the same shape in a mirror, so a
// wall full of parts still shares a handful of shapes. For slopes, `tilt` is
// how steeply it falls across this square and `lift` its height in the middle.
export function buildPart(k, paints, kind, { first = true, last = true, tilt = -0.557, lift = -0.17 } = {}) {
  const group = new Group(), spin = new Group();
  spin.name = 'spin';
  const colour = PAINT[kind];
  if (kind === 'ramp' || kind === 'loop' || kind === 'music') {
    const from = first ? SLOPE.start : -0.5, to = last ? SLOPE.end : 0.5, flat = new Group();
    if (kind === 'music') {
      for (const z of [FRONT - 0.115, FRONT + 0.115]) k.put(flat, k.shape(`rail${from}${to}`, () => pushed([[-0.03, -0.085], [0.03, -0.085], [0.03, -0.035], [-0.03, -0.035]], from, to)), '#8d6bd9', 0, 0, z);
      for (let i = 0; i < 3; i += 1) { const x = -0.33 + i * 0.33; if (x > to || x < from - 0.03) continue; const bar = k.box(flat, 0.25, 0.045, 0.42 - i * 0.035, BARS[i], Math.min(x, to - 0.1), -0.022, FRONT, 0.02); for (const z of [-0.13, 0.13]) k.ball(flat, 0.022, '#ffffff', bar.position.x, 0.002, FRONT + z); }
      k.box(flat, 0.05, 0.12, 0.05, '#8d6bd9', to - 0.02, -0.04, FRONT + 0.115, 0.02);
    } else {
      k.put(flat, k.shape(`gutter${from}${to}`, () => pushed(gutter, from, to)), colour, 0, 0, 0);
      k.put(flat, k.shape(`lip${from}${to}`, () => pushed(Array.from({ length: 8 }, (_, i) => [0.05 * Math.cos(i * Math.PI / 4), 0.05 * Math.sin(i * Math.PI / 4)]), from, to)), kind === 'ramp' ? LIP : '#bfe0ff', 0, lipAt[1], lipAt[0]);
    }
    if (kind === 'loop') for (let i = 0; i < 2; i += 1) arm(k, flat, i ? 0.3 : -0.3, -0.03, FRONT - 0.13, colour, 0.03); else arm(k, flat, Math.min(0, to - 0.12), -0.02, FRONT - 0.12, colour, 0.04);
    bake(flat, paints.toy);
    const [rail] = flat.children;
    rail.geometry.applyMatrix4(new Matrix4().set(1, 0, 0, 0, tilt, 1, 0, lift, 0, 0, 1, 0, 0, 0, 0, 1));
    const extra = new Group();
    if (kind === 'loop') {
      const y = lift + RING - 0.03;
      for (const z of [FRONT - 0.12, FRONT + 0.12]) k.put(extra, k.shape('ring', () => new TorusGeometry(RING, 0.032, 8, 34)), colour, 0, y, z);
      for (let i = 0; i < 12; i += 1) { const a = i * Math.PI / 6 + Math.PI / 12, tie = k.pane(extra, 0.045, 0.03, 0.24, i % 2 ? '#bfe0ff' : '#ffffff', Math.sin(a) * RING, y - Math.cos(a) * RING, FRONT); tie.rotation.z = a; }
      arm(k, extra, 0, y + RING, FRONT - 0.12, colour, 0.035);
    }
    if (last) { // the rubber bumper that turns the marble back
      const y = SLOPE.low + 0.07; k.pane(extra, 0.42, 0.075, 0.05, kind === 'music' ? '#8d6bd9' : colour, 0.29, y - 0.06, 0.09).rotation.z = 0.2; arm(k, extra, 0.465, y, FRONT + 0.1, '#ffffff', 0.036); const knob = k.drum(extra, 0.052, 0.052, 0.19, '#37c871', 0.465, y, FRONT, 16); knob.rotation.x = Math.PI / 2;
    }
    if (extra.children.length) { bake(extra, paints.toy); group.add(...extra.children); }
    group.add(rail);
    return group;
  }
  const solid = new Group();
  if (kind === 'bell') {
    arm(k, solid, 0, 0.19, FRONT - 0.02, '#8a5a34', 0.035);
    bake(solid, paints.toy);
    spin.position.set(0, 0.16, FRONT);
    const dome = new Group();
    k.put(dome, lathe(k, 'bell', [[0, 0], [0.06, -0.005], [0.12, -0.035], [0.155, -0.1], [0.175, -0.2], [0.2, -0.29], [0.255, -0.36], [0.27, -0.395], [0.235, -0.4], [0.18, -0.3], [0, -0.28]]), '#ffb800', 0, 0, 0);
    k.hoop(dome, 0.181, 0.012, '#fff0a0', 0, -0.23, 0).rotation.x = Math.PI / 2;
    k.ball(dome, 0.05, '#ffd34a', 0, 0.02, 0);
    bake(dome, paints.metal);
    const tongue = new Group(); k.ball(tongue, 0.07, '#b3541e', 0, -0.42, 0); bake(tongue, paints.toy);
    spin.add(...dome.children, ...tongue.children); group.add(...solid.children, spin);
    return group;
  }
  if (kind === 'funnel') {
    const bowl = new Mesh(k.shape('bowl', () => new LatheGeometry([[0.42, 0.3], [0.41, 0.22], [0.37, 0.12], [0.29, 0.02], [0.2, -0.07], [0.155, -0.13], [0.15, -0.36]].map(([x, y]) => new Vector2(x, y)), 34)), paints.glass);
    bowl.position.z = FUNNEL_FRONT; bowl.castShadow = true; bowl.renderOrder = 2;
    k.hoop(solid, 0.42, 0.034, colour, 0, 0.3, FUNNEL_FRONT).rotation.x = Math.PI / 2;
    k.hoop(solid, 0.155, 0.026, colour, 0, -0.13, FUNNEL_FRONT).rotation.x = Math.PI / 2;
    k.hoop(solid, 0.15, 0.03, colour, 0, -0.36, FUNNEL_FRONT).rotation.x = Math.PI / 2;
    arm(k, solid, 0, -0.13, FUNNEL_FRONT - 0.15, colour, 0.045);
    bake(solid, paints.toy); group.add(...solid.children, bowl);
    return group;
  }
  if (kind === 'bouncer') {
    arm(k, solid, 0, -0.3, FRONT - 0.05, '#5b34c9', 0.06);
    for (let i = 0; i < 3; i += 1) k.hoop(solid, 0.12 + (i % 2) * 0.02, 0.024, '#dfe5f5', 0, -0.33 + i * 0.05, FRONT).rotation.x = Math.PI / 2;
    // The arrow shows which way it throws.
    const sign = new Group(); k.pane(sign, 0.17, 0.055, 0.04, '#ffe04a', -0.03, 0, 0); for (const s of [-1, 1]) { const w = k.pane(sign, 0.15, 0.055, 0.04, '#ffe04a', 0.075, s * 0.042, 0); w.rotation.z = -s * 0.72; } sign.position.set(0, -0.35, FRONT + 0.2); solid.add(sign);
    bake(solid, paints.toy);
    spin.position.set(0, -0.195, FRONT);
    const pad = new Group();
    const rim = k.hoop(pad, 0.33, 0.052, colour, 0, 0, 0); rim.rotation.x = Math.PI / 2; rim.scale.set(1, 0.86, 1);
    const skin = k.drum(pad, 0.31, 0.31, 0.03, '#ff8fd0', 0, 0.005, 0, 28); skin.scale.z = 0.86;
    const star = k.put(pad, k.shape('padstar', starShape), '#ffe04a', 0, 0.015, 0); star.rotation.x = -Math.PI / 2; star.scale.setScalar(0.42);
    pad.rotation.z = -0.16; pad.updateMatrix();
    const tilted = new Group(); tilted.add(pad); bake(tilted, paints.toy);
    spin.add(...tilted.children); group.add(...solid.children, spin);
    return group;
  }
  if (kind === 'wheel') {
    arm(k, solid, 0, 0, FRONT + 0.12, '#d7deef', 0.04); bake(solid, paints.toy);
    spin.position.set(0, 0, FRONT);
    const turning = new Group();
    const face = k.drum(turning, 0.36, 0.36, 0.035, colour, 0, 0, -0.17, 34); face.rotation.x = Math.PI / 2;
    k.hoop(turning, 0.36, 0.03, '#127a4b', 0, 0, -0.15);
    for (let i = 0; i < 6; i += 1) { const a = i * Math.PI / 3, blade = k.pane(turning, 0.3, 0.035, 0.32, i % 2 ? '#ffe04a' : '#ff7a4f', Math.cos(a) * 0.23, Math.sin(a) * 0.23, 0); blade.rotation.z = a; }
    const hub = k.drum(turning, 0.1, 0.1, 0.34, '#ffffff', 0, 0, 0.005, 20); hub.rotation.x = Math.PI / 2;
    const knob = k.drum(turning, 0.055, 0.055, 0.38, colour, 0, 0, 0.005, 16); knob.rotation.x = Math.PI / 2;
    bake(turning, paints.toy); spin.add(...turning.children); group.add(...solid.children, spin);
    return group;
  }
  // The splitter: a little roof, and a pointer that shows whose turn is next.
  const slab = (z0, z1, points, paint) => { const mesh = k.put(solid, k.shape(`slab${z0}${points}`, () => { const shape = new Shape(points.map(([x, y]) => new Vector2(x, y))), g = new ExtrudeGeometry(shape, { depth: z1 - z0, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.018, bevelSegments: 2 }); return g; }), paint, 0, 0, z0); return mesh; };
  slab(0.03, FRONT + 0.15, [[0, 0.2], [0.34, -0.17], [0.34, -0.26], [-0.34, -0.26], [-0.34, -0.17]], colour);
  bake(solid, paints.toy);
  spin.position.set(0, -0.06, FRONT + 0.2);
  const flag = new Group();
  k.drum(flag, 0.12, 0.12, 0.035, '#ffffff', 0, 0, 0, 24).rotation.x = Math.PI / 2;
  k.pane(flag, 0.12, 0.05, 0.03, INK, -0.025, 0, 0.025); for (const s of [-1, 1]) { const w = k.pane(flag, 0.1, 0.045, 0.03, INK, 0.05, s * 0.028, 0.025); w.rotation.z = -s * 0.75; }
  bake(flag, paints.toy); spin.add(...flag.children);
  group.add(...solid.children, spin);
  return group;
}

// A cup with a face, and room for five marbles.
export function buildCup(k, paints, colour) {
  const group = new Group(), hue = CUPS[colour];
  k.put(group, lathe(k, 'cup', [[0, -0.27], [0.25, -0.27], [0.28, -0.25], [0.345, 0.1], [0.375, 0.13], [0.375, 0.17], [0.34, 0.18], [0.315, 0.15], [0.25, -0.2], [0, -0.2]], 32), hue, 0, 0, 0);
  k.hoop(group, 0.356, 0.032, '#ffffff', 0, 0.155, 0).rotation.x = Math.PI / 2;
  const turn = new Group(); group.add(turn);
  eyes(k, turn, 0, -0.02, 0.31, 0.1, 0.066); smile(k, turn, 0, -0.105, 0.29, 0.055);
  for (const s of [-1, 1]) { const cheek = k.ball(turn, 0.035, '#ff9db0', s * 0.19, -0.1, 0.25); cheek.scale.z = 0.4; }
  for (const s of [-1, 1]) { const ear = k.hoop(group, 0.09, 0.028, hue, s * 0.36, -0.03, 0); ear.scale.y = 1.15; }
  return bake(group, paints.toy);
}

// The friendly machine on top that holds the marble and watches it go.
export function buildStarter(k, paints) {
  const group = new Group();
  const back = k.box(group, 0.94, 0.62, 0.2, '#ff5b6e', 0, 0.2, 0.06, 0.1); back.castShadow = true;
  k.box(group, 1.02, 0.1, 0.26, '#ffd23c', 0, 0.52, 0.07, 0.045);
  for (const s of [-1, 1]) { k.ball(group, 0.07, s < 0 ? '#4fc3ff' : '#7ee081', s * 0.4, 0.62, 0.07); k.drum(group, 0.022, 0.022, 0.12, '#ffffff', s * 0.4, 0.56, 0.07, 8); }
  k.hoop(group, 0.19, 0.045, '#ffd23c', 0, -0.02, FRONT).rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) { const side = k.box(group, 0.05, 0.05, 0.28, '#ffd23c', s * 0.19, -0.02, 0.2, 0.02); side.castShadow = false; }
  const spots = [-1, 1].map((s) => { const one = new Group(); one.name = 'eye'; one.position.set(s * 0.17, 0.34, 0.235); return one; });
  eyes(k, group, 0, 0.34, 0.17, 0.17, 0.115);
  const face = new Group();
  bake(group, paints.toy); face.add(...group.children);
  spots.forEach((one) => { const pupil = k.ball(one, 0.062, INK, 0, 0, 0); pupil.scale.z = 0.4; k.ball(one, 0.02, '#ffffff', 0.02, 0.024, 0.026, true); });
  spots.forEach((one) => { const g = new Group(); g.add(...one.children); bake(g, paints.toy); one.add(...g.children); face.add(one); });
  return face;
}

// A glass marble with a ribbon of colour inside.
export const MARBLE_PAINTS = Object.freeze([['#ff3d63', '#ffd84a'], ['#1f8dff', '#a5f3ff'], ['#22b45c', '#eaff7a'], ['#9b4dff', '#ffb3f0'], ['#ff8a1f', '#fff3b0']]);
export function marbleShape() {
  const g = new SphereGeometry(RADIUS, 30, 22), at = g.attributes.position, colour = new Float32Array(at.count * 3);
  for (let i = 0; i < at.count; i += 1) { const x = at.getX(i), y = at.getY(i), z = at.getZ(i), a = Math.atan2(z, x) + y * 9, band = Math.max(0, Math.sin(a * 2)) ** 1.6; colour.set([band, band, band], i * 3); }
  g.setAttribute('band', new BufferAttribute(colour, 3));
  return g;
}
export function marblePaint(shape, [deep, light], Colour) {
  const g = shape.clone(), band = g.attributes.band, a = new Colour(deep), b = new Colour(light), tint = new Colour(), out = new Float32Array(band.count * 3);
  for (let i = 0; i < band.count; i += 1) tint.copy(a).lerp(b, band.getX(i)).toArray(out, i * 3);
  g.deleteAttribute('band'); g.setAttribute('color', new BufferAttribute(out, 3));
  return g;
}

// ---- the six places ---------------------------------------------------
export const PLACES = Object.freeze({
  playroom: { sky: ['#ffe9b8', '#ffd08a'], floor: '#d99a5b', light: '#fdebcb', dark: '#f8dbab', frame: '#3aa7e8', edge: '#2583c4', peg: '#f3c988', soft: ['#ff8fa3', '#8fd3ff', '#ffd76b'] },
  garden: { sky: ['#69c4ff', '#e3f8ff'], floor: '#7cc957', light: '#e6f5cd', dark: '#d2eab0', frame: '#a9713f', edge: '#8a5730', peg: '#b9d48f', soft: ['#5fb84a', '#7ed063', '#5fb84a'] },
  ocean: { sky: ['#0a6fb0', '#4fd0e0'], floor: '#f0d49a', light: '#c6eef5', dark: '#a6e0ec', frame: '#ff8f6b', edge: '#e2704c', peg: '#8fd3df', soft: ['#ffe3ad', '#f9d28c', '#ffe3ad'] },
  space: { sky: ['#0b1040', '#4a3b96'], floor: '#8d8bb5', light: '#4d53a8', dark: '#434999', frame: '#c9cfe8', edge: '#8f98c4', peg: '#7f86d8', soft: ['#b7b4dc', '#cfcdf0', '#b7b4dc'], night: true },
  snow: { sky: ['#8cc8f5', '#f3fbff'], floor: '#eef6ff', light: '#e2effc', dark: '#c9e0f6', frame: '#e5414d', edge: '#bb2b37', peg: '#a9cbe8', soft: ['#ffffff', '#e8f3ff', '#ffffff'] },
  sweets: { sky: ['#ff9fd0', '#fff0f8'], floor: '#ffc2dd', light: '#ffe9e2', dark: '#ffd6d2', frame: '#8a5136', edge: '#6b3b25', peg: '#f0c0a8', soft: ['#ffffff', '#ffb3d6', '#fff0b8'] },
});

export function buildProp(k, theme, i) {
  const group = new Group(), { box, ball, cone, drum, hoop, pill, rock, pane } = k, n = i % 4;
  if (theme === 'playroom') {
    if (n === 0) { [['#ff5b6e', 0, 0, 0.9], ['#4fb4ff', 0.12, 0.9, 0.78], ['#ffd23c', -0.05, 1.68, 0.64]].forEach(([c, x, y, s], j) => { const b = box(group, s, s, s, c, x, y + s / 2, 0, 0.09); b.rotation.y = 0.3 + j * 0.5; }); }
    else if (n === 1) { drum(group, 0.62, 0.68, 0.16, '#ffffff', 0, 0.08, 0); ['#8b5cf6', '#2f86ff', '#22b573', '#ffc31f', '#ff7a1f'].forEach((c, j) => { hoop(group, 0.46 - j * 0.07, 0.125, c, 0, 0.28 + j * 0.23, 0).rotation.x = Math.PI / 2; }); ball(group, 0.18, '#ff5b6e', 0, 1.5, 0); }
    else if (n === 2) { // a teddy bear
      const fur = '#b9783f', pale = '#f0cfa0'; ball(group, 0.52, fur, 0, 0.52, 0).scale.y = 1.05; ball(group, 0.32, pale, 0, 0.5, 0.28).scale.z = 0.7; ball(group, 0.42, fur, 0, 1.28, 0.03); for (const s of [-1, 1]) { ball(group, 0.15, fur, s * 0.32, 1.6, 0); ball(group, 0.09, pale, s * 0.32, 1.61, 0.09); ball(group, 0.2, fur, s * 0.52, 0.72, 0.16).scale.y = 1.4; ball(group, 0.22, fur, s * 0.34, 0.18, 0.4); ball(group, 0.05, INK, s * 0.15, 1.36, 0.42); } ball(group, 0.17, pale, 0, 1.2, 0.36); ball(group, 0.055, INK, 0, 1.26, 0.52); }
    else { const b = ball(group, 0.55, '#ff5b6e', 0, 0.55, 0); b.scale.setScalar(1); for (const r of [0, Math.PI / 3, -Math.PI / 3]) hoop(group, 0.545, 0.03, '#ffffff', 0, 0.55, 0).rotation.y = r; }
  } else if (theme === 'garden') {
    if (n === 0) { drum(group, 0.16, 0.24, 1.6, '#96633a', 0, 0.8, 0, 12); for (const [x, y, z, r] of [[0, 2.2, 0, 0.8], [0.55, 1.8, 0.2, 0.52], [-0.55, 1.85, 0.1, 0.55], [0.1, 1.75, 0.5, 0.5]]) ball(group, r, '#55b04a', x, y, z); for (let j = 0; j < 7; j += 1) ball(group, 0.1, '#ff4f55', Math.cos(j * 2.4) * 0.72, 1.75 + (j % 4) * 0.24, 0.45 + Math.sin(j) * 0.18); }
    else if (n === 1) { for (const [x, h, c] of [[-0.4, 1.3, '#ff5fa8'], [0.05, 1.75, '#ffb020'], [0.45, 1.1, '#8b5cf6']]) { drum(group, 0.04, 0.05, h, '#3f9b45', x, h / 2, 0, 8); for (let j = 0; j < 7; j += 1) ball(group, 0.13, c, x + Math.cos(j * 0.898) * 0.2, h + Math.sin(j * 0.898) * 0.2, 0.02).scale.z = 0.5; ball(group, 0.12, '#ffe04a', x, h, 0.06); const leaf = ball(group, 0.15, '#4aa84f', x + 0.13, h * 0.4, 0); leaf.scale.set(1.2, 0.4, 0.6); leaf.rotation.z = 0.5; } }
    else if (n === 2) { for (const [x, s] of [[0, 1], [0.6, 0.6]]) { drum(group, 0.17 * s, 0.22 * s, 0.6 * s, '#fff1dc', x, 0.3 * s, 0, 16); const cap = ball(group, 0.46 * s, '#f0414f', x, 0.58 * s, 0); cap.scale.y = 0.72; for (let j = 0; j < 5; j += 1) ball(group, 0.07 * s, '#ffffff', x + Math.cos(j * 1.5 + 0.4) * 0.3 * s, (0.72 + (j % 2) * 0.12) * s, 0.26 * s + Math.sin(j * 1.5) * 0.1 * s); } }
    else { ball(group, 0.34, '#ffb35c', 0, 0.42, 0).scale.z = 0.7; hoop(group, 0.2, 0.05, '#e07b2e', 0, 0.42, 0.2); pill(group, 0.12, 0.8, '#a5dd6e', 0.05, 0.13, 0).rotation.z = Math.PI / 2; for (const z of [-0.07, 0.07]) { drum(group, 0.022, 0.022, 0.32, '#a5dd6e', 0.52, 0.36, z, 6); ball(group, 0.055, INK, 0.52, 0.54, z); } }
  } else if (theme === 'ocean') {
    if (n === 0) { for (let j = 0; j < 5; j += 1) { const a = (j - 2) * 0.33, h = 1.5 - Math.abs(j - 2) * 0.28, tube = pill(group, 0.13, h, j % 2 ? '#ff6f91' : '#ff8f6b', Math.sin(a) * h * 0.55, Math.cos(a) * h * 0.55, 0); tube.rotation.z = -a; ball(group, 0.17, '#ffc0b0', Math.sin(a) * (h + 0.1), Math.cos(a) * (h + 0.1), 0); } }
    else if (n === 1) { for (let j = 0; j < 4; j += 1) for (let y = 0; y < 7; y += 1) { const leaf = ball(group, 0.17, y % 2 ? '#25a46b' : '#3cc584', -0.45 + j * 0.3 + Math.sin(y * 0.9 + j) * 0.09, 0.15 + y * 0.27, j % 2 * 0.15); leaf.scale.set(0.62, 1.2, 0.4); leaf.rotation.z = Math.cos(y * 0.9 + j) * 0.45; } }
    else if (n === 2) { // a round yellow fish, floating
      ball(group, 0.44, '#ffc928', 0, 1.7, 0).scale.set(1.2, 0.95, 0.6); cone(group, 0.34, 0.45, '#ff9a2e', -0.68, 1.7, 0, 4).rotation.z = -Math.PI / 2; for (const x of [-0.16, 0.14]) hoop(group, 0.36, 0.045, '#ffffff', x, 1.7, 0).rotation.y = Math.PI / 2; ball(group, 0.1, '#ffffff', 0.32, 1.8, 0.2); ball(group, 0.055, INK, 0.36, 1.8, 0.28); cone(group, 0.16, 0.3, '#ff9a2e', 0, 2.16, 0, 4).scale.z = 0.4; rock(group, 0.42, '#6fa8b8', 0, 0.25, 0); rock(group, 0.25, '#83bccb', 0.5, 0.15, 0.1); }
    else { for (let j = 0; j < 5; j += 1) { const a = j * Math.PI * 0.4 + 0.3, leg = ball(group, 0.22, '#ff7a59', Math.cos(a) * 0.3, 0.42 + Math.sin(a) * 0.3, 0); leg.scale.set(1.5, 0.75, 0.6); leg.rotation.z = a; } ball(group, 0.26, '#ff7a59', 0, 0.42, 0.03).scale.z = 0.7; for (const s of [-1, 1]) ball(group, 0.05, INK, s * 0.09, 0.48, 0.2); }
  } else if (theme === 'space') {
    if (n === 0) { drum(group, 0.38, 0.46, 1.5, '#ffffff', 0, 1.2, 0, 24); cone(group, 0.38, 0.8, '#ff4f6d', 0, 2.35, 0, 24); drum(group, 0.3, 0.42, 0.24, INK, 0, 0.36, 0, 20); drum(group, 0.17, 0.17, 0.1, '#4fc3ff', 0, 1.45, 0.38, 20).rotation.x = Math.PI / 2; const rim = hoop(group, 0.18, 0.04, '#ffd23c', 0, 1.45, 0.42); rim.scale.z = 0.6; for (let j = 0; j < 3; j += 1) { const a = j * 2.09 + 0.52, fin = cone(group, 0.3, 0.9, '#ff4f6d', Math.cos(a) * 0.45, 0.62, Math.sin(a) * 0.45, 4); fin.scale.z = 0.35; fin.rotation.y = -a; } }
    else if (n === 1) { ball(group, 0.62, '#ffb35c', 0, 2, 0); const ring = hoop(group, 0.92, 0.07, '#ffe9b0', 0, 2, 0); ring.rotation.x = 1.25; ring.scale.y = 1; for (const [y, r] of [[2.2, 0.585], [1.85, 0.605]]) hoop(group, r, 0.03, '#e88a3a', 0, y, 0).rotation.x = Math.PI / 2; rock(group, 0.38, '#7674a0', 0, 0.2, 0); }
    else if (n === 2) { // a small green visitor
      pill(group, 0.36, 0.35, '#6fdc7f', 0, 0.62, 0); for (const s of [-1, 1]) { ball(group, 0.17, '#ffffff', s * 0.17, 0.92, 0.27); ball(group, 0.09, INK, s * 0.17, 0.92, 0.39); drum(group, 0.025, 0.025, 0.35, '#6fdc7f', s * 0.17, 1.35, 0, 8); ball(group, 0.08, '#ffd23c', s * 0.17, 1.56, 0); ball(group, 0.12, '#6fdc7f', s * 0.42, 0.55, 0.1); ball(group, 0.13, '#4fb863', s * 0.17, 0.1, 0.1); } smile(k, group, 0, 0.66, 0.35, 0.1); }
    else { for (let j = 0; j < 5; j += 1) { const c = cone(group, 0.16, 1.2 - j * 0.16, ['#8ef0ff', '#c9a2ff', '#8effc7'][j % 3], Math.cos(j * 1.4) * 0.26, 0.5 - j * 0.05, Math.sin(j * 1.4) * 0.26, 6); c.rotation.set(Math.sin(j * 1.4) * 0.35, 0, -Math.cos(j * 1.4) * 0.35); } }
  } else if (theme === 'snow') {
    if (n === 0) { drum(group, 0.13, 0.17, 0.4, '#8a5a34', 0, 0.2, 0, 10); for (const [r, y] of [[0.78, 0.75], [0.62, 1.3], [0.42, 1.85]]) { cone(group, r, 0.85, '#3f9b77', 0, y, 0, 16); cone(group, r * 0.7, 0.55, '#ffffff', 0, y + 0.2, 0, 16); } const star = k.put(group, k.shape('propstar', starShape), '#ffd23c', 0, 2.45, 0); star.scale.setScalar(0.62); }
    else if (n === 1) { ball(group, 0.55, '#ffffff', 0, 0.5, 0); ball(group, 0.41, '#ffffff', 0, 1.25, 0); ball(group, 0.31, '#ffffff', 0, 1.84, 0); const nose = cone(group, 0.065, 0.36, '#ff8a3d', 0, 1.83, 0.42, 10); nose.rotation.x = Math.PI / 2; for (const s of [-1, 1]) ball(group, 0.05, INK, s * 0.12, 1.94, 0.27); for (let j = 0; j < 3; j += 1) ball(group, 0.05, INK, 0, 1.05 + j * 0.17, 0.38 + (j === 1 ? 0.04 : 0)); hoop(group, 0.29, 0.085, '#e5414d', 0, 1.58, 0).rotation.x = Math.PI / 2; const tail = box(group, 0.17, 0.5, 0.08, '#e5414d', 0.18, 1.3, 0.38, 0.03); tail.rotation.z = 0.15; drum(group, 0.23, 0.24, 0.34, '#39425f', 0, 2.24, 0); drum(group, 0.38, 0.38, 0.05, '#39425f', 0, 2.08, 0); }
    else if (n === 2) { const dome = ball(group, 0.85, '#dcefff', 0, 0.05, 0); dome.scale.y = 0.95; for (const y of [0.25, 0.5]) hoop(group, Math.sqrt(0.72 - y * y), 0.022, '#a9cdec', 0, y + 0.02, 0).rotation.x = Math.PI / 2; const door = drum(group, 0.32, 0.32, 0.5, '#c4e0f8', 0, 0.25, 0.75, 24); door.rotation.x = Math.PI / 2; drum(group, 0.23, 0.23, 0.52, INK, 0, 0.25, 0.75, 24).rotation.x = Math.PI / 2; }
    else { // a penguin
      ball(group, 0.42, '#2f3a63', 0, 0.55, 0).scale.y = 1.3; ball(group, 0.33, '#ffffff', 0, 0.5, 0.16).scale.y = 1.25; for (const s of [-1, 1]) { ball(group, 0.055, INK, s * 0.11, 0.9, 0.345); ball(group, 0.09, '#ffffff', s * 0.12, 0.89, 0.27); ball(group, 0.13, '#ff9a2e', s * 0.17, 0.06, 0.2).scale.y = 0.5; const wing = ball(group, 0.17, '#2f3a63', s * 0.43, 0.55, 0.02); wing.scale.set(0.45, 1.7, 0.8); wing.rotation.z = s * 0.3; } cone(group, 0.075, 0.2, '#ff9a2e', 0, 0.8, 0.45, 10).rotation.x = Math.PI / 2; }
  } else {
    if (n === 0) { for (const [x, h, c, r] of [[-0.25, 1.7, '#ff5d8f', 0.55], [0.5, 1.05, '#4fc3ff', 0.4]]) { drum(group, 0.05, 0.05, h, '#ffffff', x, h / 2, 0, 10); const disc = drum(group, r, r, 0.18, c, x, h + r * 0.6, 0, 30); disc.rotation.x = Math.PI / 2; for (const q of [0.72, 0.4]) hoop(group, r * q, 0.045, '#ffffff', x, h + r * 0.6, 0.09).scale.z = 0.6; } }
    else if (n === 1) { drum(group, 0.5, 0.36, 0.62, '#ff9fc6', 0, 0.31, 0, 26); for (let j = 0; j < 12; j += 1) { const a = j * Math.PI / 6; box(group, 0.05, 0.6, 0.05, '#ffffff', Math.cos(a) * 0.43, 0.31, Math.sin(a) * 0.43, 0.02); } for (const [r, y] of [[0.52, 0.72], [0.4, 0.98], [0.25, 1.2]]) ball(group, r, '#fff4e0', 0, y, 0).scale.y = 0.55; ball(group, 0.15, '#f0414f', 0, 1.44, 0); for (let j = 0; j < 9; j += 1) ball(group, 0.04, BARS[j % 6], Math.cos(j * 2.3) * 0.4, 0.85 + (j % 3) * 0.1, Math.sin(j * 2.3) * 0.4); }
    else if (n === 2) { for (const [x, z, r, c] of [[0, 0, 0.45, '#5fd08a'], [0.58, 0.2, 0.3, '#ffc928'], [-0.5, 0.25, 0.32, '#a066ff']]) { const drop = ball(group, r, c, x, r * 0.7, z); drop.scale.y = 1.2; } }
    else { cone(group, 0.36, 1.1, '#e9a65c', 0, 0.55, 0, 22).rotation.x = Math.PI; ball(group, 0.42, '#ff8fc0', 0, 1.25, 0); ball(group, 0.36, '#fff4e0', 0.05, 1.72, 0); ball(group, 0.3, '#8a5136', 0, 2.1, 0); ball(group, 0.1, '#f0414f', 0, 2.42, 0); pane(group, 0.8, 0.08, 0.8, '#ffffff', 0, 0.04, 0); }
  }
  return group;
}
