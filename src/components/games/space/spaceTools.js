import {
  Color,
  Group,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Quaternion,
  SphereGeometry,
  Vector3,
} from 'three';
import { bake, starShape } from '../../little/games/train/trainModels.js';
import { TAU, questKit } from '../worldquest/questKit.js';
import { buildProp } from './spaceModels.js';

// Small sums used all over the space world.
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, low, high) => Math.min(high, Math.max(low, v));
export const smooth = (t) => t * t * (3 - 2 * t);
// The same "random" number every time for the same n.
export const odd = (n) => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};
export const turnTo = (a, b, t) => {
  let d = (b - a) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return a + d * t;
};

const PARTY = ['#ffd23c', '#ff7ab0', '#6de0ff', '#8dff9e', '#ffffff'];

// Shapes, colours and sparkles shared by every part of the world.
export function makeTools(scene, reduced) {
  const k = questKit(),
    low = questKit({ low: true }),
    owned = [],
    baked = [],
    store = new Map();
  const own = (thing) => {
    owned.push(thing);
    return thing;
  };
  const solid = own(new MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.03 })),
    glow = own(new MeshBasicMaterial({ vertexColors: true }));
  const make = (build) => {
    const shape = new Group(),
      one = bake(build(shape) ?? shape, solid, glow);
    baked.push(one);
    return one;
  };
  const prop = (id) => {
    if (!store.has(id))
      store.set(
        id,
        make(() => buildProp(k, id)),
      );
    return store.get(id).clone();
  };
  const star = own(starShape()),
    gold = own(new MeshBasicMaterial({ color: '#ffd23c' })),
    ringMat = own(new MeshBasicMaterial({ color: '#ffe27a', transparent: true, opacity: 0.9, fog: false }));
  star.computeBoundingSphere();
  // Scratch values, so nothing new is made on every frame.
  const m4 = new Matrix4(),
    q0 = new Quaternion(),
    v3 = new Vector3(),
    v4 = new Vector3(),
    tint = new Color();

  // ---- sparkles and dust -------------------------------------------------------------------
  const N = 200,
    bits = new InstancedMesh(own(new SphereGeometry(0.13, 7, 5)), own(new MeshBasicMaterial()), N),
    spark = Array.from({ length: N }, () => ({ t: 9, life: 1, p: new Vector3(), v: new Vector3(), size: 1, fall: 4 }));
  bits.frustumCulled = false;
  scene.add(bits);
  let nextSpark = 0;
  function burst(p, n, { speed = 5, colours = PARTY, life = 0.9, size = 1, fall = 5, up = 1.3 } = {}) {
    for (let i = 0; i < (reduced ? Math.min(4, n) : n); i += 1) {
      const b = spark[nextSpark],
        a = Math.random() * TAU;
      b.t = 0;
      b.life = life * (0.7 + Math.random() * 0.5);
      b.p.copy(p);
      b.fall = fall;
      b.size = size * (0.6 + Math.random() * 0.8);
      b.v.set(Math.cos(a) * speed * Math.random(), speed * up * (0.3 + Math.random() * 0.7), Math.sin(a) * speed * Math.random());
      bits.setColorAt(nextSpark, tint.set(colours[i % colours.length]));
      nextSpark = (nextSpark + 1) % N;
    }
    if (bits.instanceColor) bits.instanceColor.needsUpdate = true;
  }
  function sparks(dt) {
    spark.forEach((b, i) => {
      b.t += dt;
      const left = 1 - b.t / b.life;
      if (left > 0) {
        b.v.y -= b.fall * dt;
        b.p.addScaledVector(b.v, dt);
      }
      bits.setMatrixAt(i, m4.compose(b.p, q0, v3.setScalar(left > 0 ? b.size * Math.min(1, left * 2) : 0.0001)));
    });
    bits.instanceMatrix.needsUpdate = true;
  }

  return { k, low, own, owned, baked, solid, glow, make, prop, star, gold, ringMat, m4, q0, v3, v4, tint, burst, sparks, bits };
}
