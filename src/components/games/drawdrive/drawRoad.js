import { BufferAttribute, BufferGeometry, CircleGeometry, Color, Group, Mesh, MeshStandardMaterial } from 'three';
import { isDot, sample } from './drawPath.js';

export const WIDE = 5; // the road from side to side
export const STEP = 0.6; // from one point of a line to the next
const RAINBOW = ['#ff5d6c', '#ff9f3d', '#ffe04a', '#5fe07a', '#4fc3ff', '#a77bff'];

// Flat strips laid along a line. Each strip is [from the left, to the right, how high, colour].
function strips(points, list) {
  const at = [],
    paint = [],
    index = [],
    tint = new Color(),
    n = points.length;
  points.forEach((p, i) => {
    const a = points[Math.max(0, i - 1)],
      b = points[Math.min(n - 1, i + 1)],
      d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
      dx = (b[0] - a[0]) / d,
      dz = (b[1] - a[1]) / d;
    for (const [l, r, y, colour] of list) {
      tint.set(colour);
      at.push(p[0] - dz * l, y, p[1] + dx * l, p[0] - dz * r, y, p[1] + dx * r);
      paint.push(tint.r, tint.g, tint.b, tint.r, tint.g, tint.b);
    }
  });
  const row = list.length * 2;
  for (let i = 0; i < n - 1; i += 1)
    for (let j = 0; j < list.length; j += 1) {
      const a = i * row + j * 2,
        c = a + row;
      index.push(a, a + 1, c, a + 1, c + 1, c);
    }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(at), 3));
  g.setAttribute('color', new BufferAttribute(new Float32Array(paint), 3));
  g.setAttribute(
    'normal',
    new BufferAttribute(
      new Float32Array(at.length).map((_, i) => (i % 3 === 1 ? 1 : 0)),
      3,
    ),
  );
  g.setIndex(index);
  g.userData = { each: list.length * 6 };
  return g;
}
// The places where a line turns sharply. They are filled in with a round piece.
const corners = (points) => {
  const out = [0];
  let last = 0;
  for (let i = 1; i < points.length - 1; i += 1) {
    const a = Math.atan2(points[i][1] - points[i - 1][1], points[i][0] - points[i - 1][0]),
      b = Math.atan2(points[i + 1][1] - points[i][1], points[i + 1][0] - points[i][0]);
    const turn = Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a)));
    // Close bends on a curve are filled in too, but not every few steps.
    if (turn > 0.35 || (turn > 0.12 && i - last > 2)) {
      out.push(i);
      last = i;
    }
  }
  out.push(points.length - 1);
  return out;
};

// Every line of a drawing: a pale track where the road will go, and the road itself, which
// grows as the finger moves.
export function makeRoads(stage, { rainbow = false, look }) {
  const { scene, own } = stage,
    group = new Group(),
    paint = own(new MeshStandardMaterial({ vertexColors: true, roughness: 0.92, side: 2 })),
    disc = own(new CircleGeometry(1, 28).rotateX(-Math.PI / 2)),
    plain = new Map(),
    plainOf = (colour) => {
      if (!plain.has(colour)) plain.set(colour, own(new MeshStandardMaterial({ color: colour, roughness: 0.92 })));
      return plain.get(colour);
    };
  scene.add(group);
  const half = WIDE / 2,
    EDGE = rainbow ? '#ffffff' : '#fff7e0',
    ROAD = rainbow ? '#ffe04a' : look.road,
    layers = {
      bed: [[-half - 0.55, half + 0.55, 0.05, rainbow ? '#ffffff' : '#fff2c9']],
      hollow: [[-half + 0.25, half - 0.25, 0.09, rainbow ? '#cfe6ff' : '#e9cf96']],
      edge: [[-half - 0.45, half + 0.45, 0.13, EDGE]],
      road: rainbow
        ? RAINBOW.map((c, i) => [-half + (i * WIDE) / 6, -half + ((i + 1) * WIDE) / 6, 0.18, c])
        : [[-half, half, 0.18, ROAD]],
    };
  let lines = [];
  const strip = (points, layer) => {
    const g = strips(points, layer),
      m = new Mesh(g, paint);
    m.receiveShadow = true;
    m.frustumCulled = false;
    group.add(m);
    return m;
  };
  const round = (p, r, y, colour) => {
    const m = new Mesh(disc, plainOf(colour));
    m.position.set(p[0], y, p[1]);
    m.scale.set(r, 1, r);
    m.receiveShadow = true;
    group.add(m);
    return m;
  };
  function add(points, { guide = true } = {}) {
    const dot = isDot(points),
      line = { points, dot, pieces: [], discs: [], dashes: [], guide: [], cursor: 0 },
      turns = dot ? [0] : corners(points),
      wide = dot ? 1.15 : 1;
    if (guide) {
      if (!dot) line.guide.push(strip(points, layers.bed), strip(points, layers.hollow));
      for (const i of turns)
        line.guide.push(
          round(points[i], (half + 0.55) * wide, 0.047, layers.bed[0][3]),
          round(points[i], (half - 0.25) * wide, 0.087, layers.hollow[0][3]),
        );
    }
    if (!dot) line.pieces.push(strip(points, layers.edge), strip(points, layers.road));
    for (const i of turns) {
      line.discs.push({ i, m: round(points[i], (half + 0.45) * wide, 0.127, EDGE) });
      // A rainbow keeps its stripes; only its ends and its corners are filled.
      if (!rainbow || dot) line.discs.push({ i, m: round(points[i], half * wide, 0.176, ROAD) });
      else line.discs.push({ i, m: round(points[i], half, 0.15, RAINBOW[2]) });
    }
    if (!rainbow && !dot)
      for (let i = 3; i < points.length - 3; i += 5) {
        const m = strip([points[i], points[i + 1], points[i + 2]], [[-0.16, 0.16, 0.22, '#ffe27a']]);
        line.dashes.push({ i: i + 2, m });
      }
    lines.push(line);
    show(lines.length - 1, 0);
    return lines.length - 1;
  }
  // The road is there up to this point of the line; -1 is not at all.
  function show(n, cursor) {
    const line = lines[n];
    line.cursor = cursor;
    line.pieces.forEach((m) => {
      m.visible = cursor > 0;
      m.geometry.setDrawRange(0, Math.max(0, cursor) * m.geometry.userData.each);
    });
    line.discs.forEach(({ i, m }) => {
      m.visible = line.dot ? cursor > 0 : cursor > 0 && i <= cursor;
    });
    line.dashes.forEach(({ i, m }) => {
      m.visible = i <= cursor;
    });
  }
  const drop = (m) => {
    m.removeFromParent();
    if (m.geometry !== disc) m.geometry.dispose();
  };
  const empty = (line) =>
    [...line.guide, ...line.pieces, ...line.discs.map(({ m }) => m), ...line.dashes.map(({ m }) => m)].forEach(drop);
  return {
    group,
    add,
    show,
    full: (n) => show(n, lines[n].dot ? 1 : lines[n].points.length - 1),
    // The pale track goes when the whole road is there.
    bare: () => lines.forEach((line) => line.guide.forEach((m) => (m.visible = false))),
    // Which line is next is brighter than the rest.
    only: (from, to) => lines.forEach((line, n) => line.guide.forEach((m) => (m.visible = n >= from && n < to))),
    pop: () => lines.length && empty(lines.pop()),
    clear() {
      lines.forEach(empty);
      lines = [];
    },
    remove() {
      this.clear();
      group.removeFromParent();
    },
  };
}
export const samples = (stroke) => (isDot(stroke) ? [stroke[0], stroke[0]] : sample(stroke, STEP));
