import { Box3, Vector3 } from 'three';
import { odd } from './parkModels.js';

// Places on an animal's side which can be seen, well apart from each other: for mud and for plasters.
export function spotsOn(skin, n, seed, { gap = null, belly = false } = {}) {
  const { position: at, normal: way } = skin.geometry.attributes,
    picks = [],
    box = new Box3().setFromBufferAttribute(at).getSize(new Vector3()),
    flat = box.y < box.x * 0.45 && !belly,
    size = Math.max(0.1, Math.min(0.24, box.y * 0.085, Math.max(box.x, box.z) * 0.13)),
    far = gap ?? size * 2.7;
  // Signs may not touch each other: try many times, and only then a little nearer.
  if (gap) {
    const can = [];
    for (let t = 0; t < 2500; t += 1) {
      const i = Math.floor(odd(t + seed) * at.count),
        p = new Vector3().fromBufferAttribute(at, i);
      if ((flat ? way.getY(i) > 0.55 && way.getZ(i) > -0.1 : way.getZ(i) > 0.6) && p.y > box.y * 0.14) can.push({ i, p });
    }
    for (let near = far; near > far * 0.3; near *= 0.93)
      for (let go = 0; go < 60; go += 1) {
        const some = [];
        for (let j = 0; j < can.length && some.length < n; j += 1) {
          const one = can[(j + go * 37) % can.length];
          if (some.every((q) => Math.hypot(q.p.x - one.p.x, q.p.y - one.p.y) >= near)) some.push(one);
        }
        if (some.length === n)
          return { picks: some.map((q) => ({ ...q, way: new Vector3().fromBufferAttribute(way, q.i).normalize() })), size };
      }
  }
  for (let t = 0; t < 6000 && picks.length < n; t += 1) {
    const i = Math.floor(odd(t + seed) * at.count),
      p = new Vector3().fromBufferAttribute(at, i);
    if (
      (flat ? way.getY(i) > 0.55 && way.getZ(i) > -0.1 : way.getZ(i) > 0.6) &&
      p.y > box.y * 0.14 &&
      !picks.some((q) => (gap ? Math.hypot(q.p.x - p.x, q.p.y - p.y) : q.p.distanceTo(p)) < far * (1 - t / 7000))
    )
      picks.push({ i, p, way: new Vector3().fromBufferAttribute(way, i).normalize() });
  }
  return { picks, size };
}

// Never hidden: drawn over everything that stands in front of it.
export function onTop(g, order) {
  g.traverse((m) => {
    if (!m.isMesh) return;
    m.material = m.material.clone();
    m.material.depthTest = false;
    m.material.transparent = true;
    m.renderOrder = order;
    m.castShadow = false;
  });
}
