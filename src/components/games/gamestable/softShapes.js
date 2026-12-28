// Smooth, rounded shapes for the board games: turned wood, thick slabs with soft edges, and stars.
import { CatmullRomCurve3, ExtrudeGeometry, LatheGeometry, Shape, Vector2, Vector3 } from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

// Something turned on a lathe. `points` are [how wide, how high], from the bottom to the top.
export function turnedShape(points, sides = 36, steps = 40) {
  const line = new CatmullRomCurve3(
    points.map(([r, y]) => new Vector3(r, y, 0)),
    false,
    'centripetal',
  );
  return new LatheGeometry(
    line.getPoints(steps).map(({ x, y }) => new Vector2(Math.max(0, x), y)),
    sides,
  );
}
// A flat outline made thick, with a round edge all the way along it. It keeps the size of the outline.
export function thick(shape, deep, round, { bends = 5, along = 8 } = {}) {
  const made = new ExtrudeGeometry(shape, {
    depth: Math.max(0.001, deep - round * 2),
    bevelEnabled: true,
    bevelThickness: round,
    bevelSize: round,
    bevelOffset: -round,
    bevelSegments: bends,
    curveSegments: along,
  });
  made.translate(0, 0, round - deep / 2);
  ['uv', 'normal'].forEach((name) => made.deleteAttribute(name));
  const whole = mergeVertices(made, 1e-4);
  made.dispose();
  whole.computeVertexNormals();
  return whole;
}
export function roundRect(w, h, r) {
  const x = w / 2,
    y = h / 2,
    s = new Shape();
  s.moveTo(-x + r, -y);
  s.lineTo(x - r, -y);
  s.absarc(x - r, -y + r, r, -Math.PI / 2, 0);
  s.lineTo(x, y - r);
  s.absarc(x - r, y - r, r, 0, Math.PI / 2);
  s.lineTo(-x + r, y);
  s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI);
  s.lineTo(-x, -y + r);
  s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
  return s;
}
// A slab lying flat, with its top at `y`.
export function slab(k, g, w, h, colour, x, y, z, { corner = 0.12, edge = 0.05 } = {}) {
  const r = Math.min(edge, h / 2.2),
    one = k.put(
      g,
      k.shape(`slab${[w, h, corner, r].map((n) => n.toFixed(3))}`, () =>
        thick(roundRect(w, w, corner), h, r).rotateX(-Math.PI / 2),
      ),
      colour,
      x,
      y - h / 2,
      z,
    );
  return one;
}
export function starShape(big = 0.5, small = 0.25) {
  const s = new Shape(),
    at = (i) => {
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2,
        r = i % 2 ? small : big;
      return [Math.cos(a) * r, Math.sin(a) * r];
    },
    half = (i) => at(i).map((v, n) => (v + at((i + 1) % 10)[n]) / 2);
  // Round points: from the middle of one side to the middle of the next.
  s.moveTo(...half(9));
  for (let i = 0; i < 10; i += 1) s.quadraticCurveTo(...at(i), ...half(i));
  return s;
}
