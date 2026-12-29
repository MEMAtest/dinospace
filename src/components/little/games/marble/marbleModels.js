import { BufferAttribute, DoubleSide, ExtrudeGeometry, Group, LatheGeometry, Matrix4, Mesh, MeshStandardMaterial, Shape, SphereGeometry, TorusGeometry, Vector2 } from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { glossy } from '../../../shared/polish.js';
import { bake, starShape } from '../train/trainModels.js';
import { balloon, cannon, rocketTrack, tunnel } from './newParts.js';
import { carries } from './board.js';
import { FRONT, FUNNEL_FRONT, RADIUS, RING, SLOPE } from './motion.js';

// Every part keeps one colour everywhere: on the wall, in the tray and in the
// help, so a child who cannot read knows it by its colour and its shape.
export const PAINT = Object.freeze({ ramp: '#ff7a1f', loop: '#2f86ff', music: '#ffffff', bell: '#ffc31f', funnel: '#ff5fa8', bouncer: '#8b5cf6', wheel: '#22b573', splitter: '#ef4456', tunnel: '#14b8a6', boost: '#ff3b4e', balloon: '#ff4d6d', cannon: '#4453d6' });
export const BARS = Object.freeze(['#ff4d5e', '#ffb020', '#3ccf6e', '#2fa8ff', '#a066ff', '#ff6fb5']);
export const CUPS = Object.freeze({ blue: '#2f8dff', red: '#f0414f', yellow: '#ffc21f' });
export const INK = '#2a3157';
const LIP = '#ffe08a';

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
export const smile = (k, group, x, y, z, size = 0.1) => { const mouth = k.put(group, k.shape(`smile${size}`, () => new TorusGeometry(size, size * 0.2, 7, 16, Math.PI)), INK, x, y, z); mouth.rotation.z = Math.PI; return mouth; };
const arm = (k, group, x, y, to, colour = '#d7deef', r = 0.045) => { const peg = k.drum(group, r, r, to, colour, x, y, to / 2, 12); peg.rotation.x = Math.PI / 2; const foot = k.drum(group, r * 1.9, r * 1.9, 0.05, colour, x, y, 0.025, 14); foot.rotation.x = Math.PI / 2; };
const lathe = (k, id, points, sides = 28) => k.shape(id, () => new LatheGeometry(points.map(([x, y]) => new Vector2(x, y)), sides));

export function makePaints(kit) {
  const toy = kit.keep(glossy({ roughness: 0.4 }));
  const metal = kit.keep(glossy({ roughness: 0.2, metalness: 0.55 }));
  const glass = kit.keep(new MeshStandardMaterial({ color: PAINT.funnel, transparent: true, opacity: 0.42, roughness: 0.08, metalness: 0, envMapIntensity: 2.2, side: DoubleSide, depthWrite: false }));
  return { toy, metal, glass };
}

// One part, facing right. Turned parts are the same shape in a mirror, so a
// wall full of parts still shares a handful of shapes. For slopes, `tilt` is
// how steeply it falls across this square and `lift` its height in the middle.
export function buildPart(k, paints, kind, { first = true, last = true, tilt = -0.557, lift = -0.17 } = {}) {
  const group = new Group(), spin = new Group();
  spin.name = 'spin';
  const colour = PAINT[kind];
  if (kind === 'balloon') return balloon(k, paints, arm);
  if (kind === 'cannon') return cannon(k, paints, arm);
  if (carries({ kind })) {
    const from = first ? SLOPE.start : -0.5, to = last ? SLOPE.end : 0.5, flat = new Group();
    if (kind === 'music') {
      for (const z of [FRONT - 0.115, FRONT + 0.115]) k.put(flat, k.shape(`rail${from}${to}`, () => pushed([[-0.03, -0.085], [0.03, -0.085], [0.03, -0.035], [-0.03, -0.035]], from, to)), '#8d6bd9', 0, 0, z);
      for (let i = 0; i < 3; i += 1) { const x = -0.33 + i * 0.33; if (x > to || x < from - 0.03) continue; const bar = k.box(flat, 0.25, 0.045, 0.42 - i * 0.035, BARS[i], Math.min(x, to - 0.1), -0.022, FRONT, 0.02); for (const z of [-0.13, 0.13]) k.ball(flat, 0.022, '#ffffff', bar.position.x, 0.002, FRONT + z); }
      k.box(flat, 0.05, 0.12, 0.05, '#8d6bd9', to - 0.02, -0.04, FRONT + 0.115, 0.02);
    } else if (kind === 'tunnel') tunnel(k, flat, from, to, pushed);
    else {
      k.put(flat, k.shape(`gutter${from}${to}`, () => pushed(gutter, from, to)), colour, 0, 0, 0);
      k.put(flat, k.shape(`lip${from}${to}`, () => pushed(Array.from({ length: 8 }, (_, i) => [0.05 * Math.cos(i * Math.PI / 4), 0.05 * Math.sin(i * Math.PI / 4)]), from, to)), kind === 'ramp' ? LIP : kind === 'boost' ? '#ffd23c' : '#bfe0ff', 0, lipAt[1], lipAt[0]);
    }
    if (kind === 'boost') rocketTrack(k, flat, from, to);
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
