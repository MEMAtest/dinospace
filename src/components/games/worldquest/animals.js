import { BufferAttribute, BufferGeometry, MeshStandardMaterial, Quaternion, Skeleton, SkinnedMesh, SphereGeometry, Vector3 } from 'three';
import { unzlibSync } from 'three/examples/jsm/libs/fflate.module.js';
import { SHELF } from './animalShelf.js';

// The animals are sculpted ahead of time by `npm run animals` (scripts/animals). This opens them and gives them bones.
const read = (text) => { const raw = atob(text), out = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i += 1) out[i] = raw.charCodeAt(i); return unzlibSync(out); };
const LINEAR = Array.from({ length: 128 }, (_, i) => { const c = i / 127; return c < 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
function unpack({ about, data }) {
  const { v: n, t, low, high } = about, bytes = read(data); let at = 0;
  const wide = (count) => { const out = new Uint16Array(count); let last = 0; for (let i = 0; i < count; i += 1) { const z = bytes[at + i] | (bytes[at + count + i] << 8); last = (last + ((z >> 1) ^ -(z & 1))) & 65535; out[i] = last; } at += count * 2; return out; };
  const thin = () => { const out = new Uint8Array(n); let last = 0; for (let i = 0; i < n; i += 1) { last = (last + bytes[at + i]) & 255; out[i] = last; } at += n; return out; };
  const spot = new Float32Array(n * 3), way = new Int8Array(n * 3), colour = new Float32Array(n * 3), joint = new Uint8Array(n * 4), hold = new Float32Array(n * 4);
  for (let a = 0; a < 3; a += 1) wide(n).forEach((v, i) => { spot[i * 3 + a] = low[a] + v / 4095 * (high[a] - low[a]); });
  for (let a = 0; a < 3; a += 1) thin().forEach((v, i) => { way[i * 3 + a] = (v << 24 >> 24) * 3; });
  for (let a = 0; a < 3; a += 1) thin().forEach((v, i) => { colour[i * 3 + a] = LINEAR[v]; });
  for (let a = 0; a < 2; a += 1) thin().forEach((v, i) => { joint[i * 4 + a] = v; }); thin().forEach((v, i) => { hold[i * 4] = v / 255; hold[i * 4 + 1] = 1 - v / 255; });
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(spot, 3)); g.setAttribute('normal', new BufferAttribute(way, 3, true)); g.setAttribute('color', new BufferAttribute(colour, 3)); g.setAttribute('skinIndex', new BufferAttribute(joint, 4)); g.setAttribute('skinWeight', new BufferAttribute(hold, 4)); g.setIndex(new BufferAttribute(wide(t), 1));
  return g;
}

// Fur, feathers and hide: fine grain that is drawn on the skin, and soft light round the edge.
const COATS = { fur: [34, 0.3, 0.9, 0.34], short: [46, 0.16, 0.8, 0.22], hide: [16, 0.2, 0.86, 0.1], feather: [26, 0.2, 0.8, 0.22], wet: [14, 0.08, 0.3, 0.16], shell: [12, 0.12, 0.42, 0.08], scales: [16, 0.16, 0.56, 0.12] };
// The dinosaurs have scales: round plates with dark lines between them, bigger patches of light and dark, and a little shine.
const SCALES = `vec3 plate = vRest * 11.0, home = floor(plate); float one = 9.0, two = 9.0, tone = 0.0;
for (int i = 0; i < 8; i++) { vec3 o = home + vec3(float(i & 1), float((i >> 1) & 1), float((i >> 2) & 1)) + step(0.5, fract(plate)) - 1.0;
  vec3 h = fract(sin(vec3(dot(o, vec3(127.1, 311.7, 74.7)), dot(o, vec3(269.5, 183.3, 246.1)), dot(o, vec3(113.5, 271.9, 124.6)))) * 43758.5453);
  float d = length(o + 0.2 + h * 0.6 - plate); if (d < one) { two = one; one = d; tone = h.x; } else if (d < two) two = d; }
float closeBy = 1.0 - smoothstep(22.0, 48.0, vViewPosition.z), gap = smoothstep(0.0, 0.2, two - one), bump = gap * closeBy;
diffuseColor.rgb *= mix(1.0, mix(0.76, 0.96 + tone * 0.11, gap), closeBy) * (0.88 + 0.24 * grainAt(vRest * 2.6));`;
function coat(k, kind) {
  k.coats ??= new Map(); if (k.coats.has(kind)) return k.coats.get(kind);
  const [fine, deep, rough, rim] = COATS[kind], paint = k.keep(new MeshStandardMaterial({ vertexColors: true, roughness: rough, metalness: 0 }));
  paint.onBeforeCompile = (made) => {
    made.vertexShader = made.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = position;');
    made.fragmentShader = made.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vRest;
float grainAt(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec4 a = vec4(0.0, 57.0, 113.0, 170.0) + dot(i, vec3(1.0, 57.0, 113.0)); vec4 x = fract(sin(a) * 43758.5453), y = fract(sin(a + 1.0) * 43758.5453); vec4 m = mix(x, y, f.x); return mix(mix(m.x, m.y, f.y), mix(m.z, m.w, f.y), f.z); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
float grain = grainAt(vRest * vec3(${(fine * 0.45).toFixed(1)}, ${fine.toFixed(1)}, ${fine.toFixed(1)}));
diffuseColor.rgb *= 1.0 + (grain - 0.5) * ${deep.toFixed(2)};${kind === 'scales' ? SCALES : ''}`)
      .replace('#include <normal_fragment_maps>', kind === 'scales' ? `#include <normal_fragment_maps>
vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float turnBy = dot(sx, r1);
normal = normalize(abs(turnBy) * normal - 0.02 * sign(turnBy) * (dFdx(bump) * r1 + dFdy(bump) * r2));` : '#include <normal_fragment_maps>')
      .replace('#include <opaque_fragment>', `outgoingLight += diffuseColor.rgb * pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 3.0) * ${rim.toFixed(2)};\n#include <opaque_fragment>`);
  };
  paint.customProgramCacheKey = () => `coat-${kind}`; k.coats.set(kind, paint); return paint;
}

const FRONT = new Vector3(1, 0, 0), to = new Vector3(), q = new Quaternion(), up = new Vector3();
// A round, shiny eye with a lid over it.
function eye(k, parent, e, home) {
  const { r, at } = e, [x, y, z] = at.map((v, i) => v - home[i]); to.set(...e.to); q.setFromUnitVectors(FRONT, to);
  const ball = (size, colour, out, squash = 1, glow = false) => { const m = k.put(parent, k.shape(`eye${size < 0.4 ? 's' : ''}`, () => new SphereGeometry(1, size < 0.4 ? 8 : 14, size < 0.4 ? 6 : 10)), colour, x + to.x * out, y + to.y * out, z + to.z * out, glow); m.scale.set(r * size * squash, r * size, r * size); m.quaternion.copy(q); return m; };
  ball(e.big, e.rim, -r * 0.14, 0.9); ball(1, e.iris, 0); ball(e.pupil, '#0d0b0c', r * (1.05 - e.pupil * 0.94), 0.94);
  if (e.lid) { const m = k.put(parent, k.shape('eyelid', () => new SphereGeometry(1, 14, 5, 0, Math.PI * 2, 0, Math.PI * 0.25)), e.lid, x, y, z); m.scale.setScalar(r * 1.24); up.set(to.x * 0.16, 1, to.z * 0.16).normalize(); m.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), up); }
  up.set(0, 1, 0).addScaledVector(to, -to.y).normalize(); const glint = ball(0.2, '#ffffff', r * 0.9, 1, true); glint.position.addScaledVector(up, r * 0.4); glint.position.x += r * 0.12;
}

export const ANIMAL_IDS = Object.freeze(Object.keys(SHELF));
// Each animal is fetched on its own. A game asks for the ones it shows before it opens (see data/animalNeeds.js).
const here = new Map();
export const needAnimals = (ids = ANIMAL_IDS) =>
  Promise.all(ids.filter((id) => !here.has(id)).map(async (id) => { here.set(id, (await SHELF[id]()).default); }));
// Fills `g` with the animal. It stands or swims as the old models did, facing +x.
// A sloth's hands rest in its lap, so it only waves them a little.
export const buildAnimal = (k, g, id) => {
  if (here.has(id)) return buildSculpted(k, g, id, here.get(id));
  // This should never happen. But a game must never stop for it: an egg stands there, and the animal is there next time.
  console.error(`The ${id} has not been fetched: add it to data/animalNeeds.js`);
  needAnimals([id]).catch(() => {});
  k.egg(g, '#fff3d6', [0, 0.5, 0], [0.8, 1, 0.8]);
  return g;
};
export function buildSculpted(k, g, id, one) {
  const { about } = one, shape = k.shape(`animal-${id}`, () => unpack(one)), parts = [];
  about.bones.forEach((b, i) => {
    if (!i) { parts.push(g); return; }
    const home = about.bones[b.up].at, part = k.part(g, b.at.map((v, a) => v - home[a]), b.swing ?? null); Object.assign(part.userData, { leg: b.leg, arm: id === 'sloth' && b.arm ? b.arm * 0.3 : b.arm, knee: b.knee }); if (b.up) parts[b.up].add(part); parts.push(part);
  });
  g.updateMatrixWorld(true);
  const mesh = new SkinnedMesh(shape, coat(k, id.startsWith('dino-') ? 'scales' : one.coat)); mesh.castShadow = mesh.receiveShadow = true; mesh.userData.blink = true; g.add(mesh); mesh.updateMatrixWorld(true); mesh.bind(new Skeleton(parts), mesh.matrixWorld);
  about.eyes.forEach((e) => eye(k, parts[e.b], e, about.bones[e.b].at));
  for (const [kind, b, ...rest] of about.bits) { const home = about.bones[b].at, near = (p) => p.map((v, a) => v - home[a]); if (kind === 'hose') k.hose(parts[b], rest[0], rest[1].map(near), rest[2], 7, 12); else if (kind === 'glow') k.ball(parts[b], rest[2], rest[0], ...near(rest[1]), true); else k.egg(parts[b], rest[0], near(rest[1]), rest[2], rest[3] ?? 0); }
  return g;
}
