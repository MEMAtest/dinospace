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
