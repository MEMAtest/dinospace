import { CatmullRomCurve3, BufferAttribute, BufferGeometry, Group, LatheGeometry, SplineCurve, TorusGeometry, Vector2, Vector3 } from 'three';
import { shopKit } from '../../little/games/shop/shopModels.js';
import { isLightDevice } from '../../shared/graphics.js';
import { makeKit } from '../../little/games/train/trainModels.js';

const weak = isLightDevice();
export const INK = '#24305c';
export const TAU = Math.PI * 2;
const UP = new Vector3(0, 1, 0);

// A tube that gets thinner: trunks, tails, necks and tentacles.
function taper(points, radii, around = 10, steps = 18) {
  const curve = new CatmullRomCurve3(points.map((p) => new Vector3(...p))), frames = curve.computeFrenetFrames(steps, false), at = [], index = [], p = new Vector3();
  const size = (t) => { const f = t * (radii.length - 1), i = Math.min(radii.length - 2, Math.floor(f)); return radii[i] + (radii[i + 1] - radii[i]) * (f - i); };
  for (let i = 0; i <= steps; i += 1) {
    curve.getPointAt(i / steps, p);
    for (let j = 0; j < around; j += 1) {
      const a = j / around * TAU, r = size(i / steps), n = frames.normals[i], b = frames.binormals[i];
      at.push(p.x + (Math.cos(a) * n.x + Math.sin(a) * b.x) * r, p.y + (Math.cos(a) * n.y + Math.sin(a) * b.y) * r, p.z + (Math.cos(a) * n.z + Math.sin(a) * b.z) * r);
    }
  }
  for (let i = 0; i < steps; i += 1) for (let j = 0; j < around; j += 1) { const a = i * around + j, b = i * around + (j + 1) % around, c = a + around, d = b + around; index.push(a, b, c, b, d, c); }
  // Close both ends.
  for (const [i, back] of [[0, true], [steps, false]]) { curve.getPointAt(i / steps, p); const mid = at.length / 3, first = i * around; at.push(p.x, p.y, p.z); for (let j = 0; j < around; j += 1) { const a = first + j, b = first + (j + 1) % around; index.push(mid, ...(back ? [b, a] : [a, b])); } }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(at), 3)); g.setIndex(index); g.computeVertexNormals();
  return g;
}

// The shop's shapes, and a few more for things that are alive.
// `low` is for scenery: there is a lot of it, and nobody looks closely.
export function questKit({ low = false } = {}) {
  const soft = low && !weak, k = low ? makeKit({ low: soft ? 'soft' : true }) : shopKit();
  const egg = (parent, colour, [x, y, z], [w, h, d], turn = 0) => { const m = k.ball(parent, 0.5, colour, x, y, z); m.scale.set(w, h, d); m.rotation.z = turn; return m; };
  const hose = (parent, colour, points, radii, around = 10, steps = 18) => k.put(parent, k.shape(`hose${JSON.stringify([points, radii, around])}`, () => (low ? taper(points, radii, Math.min(soft ? 8 : 5, around), Math.max(3, Math.round(steps / (soft ? 2 : 3)))) : taper(points, radii, around, steps))), colour, 0, 0, 0);
  const turned = (parent, id, colour, points, sides = 24) => k.put(parent, k.shape(`turn-${id}`, () => new LatheGeometry(new SplineCurve(points.map(([x, y]) => new Vector2(x, y))).getPoints(soft ? 12 : low ? 7 : 20).map((p) => p.setX(Math.max(0, p.x))), soft ? Math.min(sides, 18) : low ? 9 : sides)), colour, 0, 0, 0);
  // From one point to another: legs and arms.
  const limb = (parent, colour, a, b, r) => {
    const from = new Vector3(...a), to = new Vector3(...b), way = to.clone().sub(from), long = Math.round(way.length() * 1000) / 1000;
    const m = k.pill(parent, r, long, colour, 0, 0, 0); m.position.copy(from).addScaledVector(way, 0.5); m.quaternion.setFromUnitVectors(UP, way.normalize()); return m;
  };
  // A part that swings by itself. `swing` is [axis, how far, how fast, when].
  const part = (group, at, swing) => { const g = new Group(); g.position.set(...at); g.userData.swing = swing; (group.userData.wheels ??= []).push(g); group.add(g); return g; };
  // Two big friendly eyes, looking towards +x.
  const eyes = (parent, x, y, z, r, look = 0.42) => { for (const s of [-1, 1]) {
    egg(parent, '#ffffff', [x, y, s * z], [r * 1.35, r * 2, r * 2]); egg(parent, INK, [x + r * look, y, s * (z + r * 0.12)], [r * 0.9, r * 1.3, r * 1.25]);
    k.ball(parent, Math.max(0.018, Math.round(r * 25) / 100), '#ffffff', x + r * (look + 0.42), y + r * 0.32, s * (z + r * 0.3), true);
  } };
  const smile = (parent, r, x, y, colour = INK) => { const m = k.put(parent, k.shape(`grin${r}`, () => new TorusGeometry(r, r * 0.17, 6, 16, Math.PI * 0.9)), colour, x, y, 0); m.rotation.set(0, Math.PI / 2, Math.PI * 1.05, 'YXZ'); return m; };
  return { ...k, egg, hose, turned, limb, part, eyes, smile, simple: low };
}
