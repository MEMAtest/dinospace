import { ExtrudeGeometry, Group, Path, Shape, ShapeGeometry } from 'three';
import { starShape } from '../train/trainModels.js';
import { buildGood } from './shopGoods.js';
import { LOOKS, PITCH, shade } from './shopModels.js';

// What makes each shop a place of its own: a window with a view, a cupboard under the shelf, and a glass counter.
// `shape` of the window, the light inside the counter, and what hangs beside the window.
const PLACE = {
  fruit: { shape: 'square', lit: '#fff3cf', drape: '#3ea85a' },
  toys: { shape: 'arch', lit: '#fff7d9', drape: '#4a90f0' },
  bakery: { shape: 'arch', lit: '#ffe9cf', drape: '#ff8fbb' },
  space: { shape: 'round', lit: '#c9d6ff' },
  dino: { shape: 'round', lit: '#ffeccb' },
  ices: { shape: 'arch', lit: '#e6faff', drape: '#ff8fc4' },
  garden: { shape: 'square', lit: '#f0ffdc' },
};

// ---- the window ------------------------------------------------------------------
function outline(Kind, shape, w, h) {
  const p = new Kind(),
    x = w / 2,
    y = h / 2;
  if (shape === 'round') p.absellipse(0, 0, x, y, 0, Math.PI * 2, false, 0);
  else if (shape === 'arch') {
    const bend = Math.min(x, h * 0.55);
    p.moveTo(-x, -y);
    p.lineTo(x, -y);
    p.lineTo(x, y - bend);
    p.absellipse(0, y - bend, x, bend, 0, Math.PI, false, 0);
    p.lineTo(-x, -y);
  } else {
    const r = 0.1;
    p.moveTo(-x + r, -y);
    p.lineTo(x - r, -y);
    p.quadraticCurveTo(x, -y, x, -y + r);
    p.lineTo(x, y - r);
    p.quadraticCurveTo(x, y, x - r, y);
    p.lineTo(-x + r, y);
    p.quadraticCurveTo(-x, y, -x, y - r);
    p.lineTo(-x, -y + r);
    p.quadraticCurveTo(-x, -y, -x + r, -y);
  }
  return p;
}
// The picture behind the glass keeps its shape: what does not fit is cut off, not squeezed.
export function viewShape(shop, w, h) {
  const g = new ShapeGeometry(outline(Shape, PLACE[shop].shape, w, h), 36),
    { position: at, uv } = g.attributes,
    across = Math.min(1, w / h),
    up = Math.min(1, h / w);
  for (let i = 0; i < at.count; i += 1) uv.setXY(i, 0.5 + (at.getX(i) / w) * across, 0.5 + (at.getY(i) / h) * up);
  return g;
}
export function buildWindow(k, shop, w, h) {
  const g = new Group(),
    { shape, drape } = PLACE[shop],
    { post, edge } = LOOKS[shop],
    outer = outline(Shape, shape, w + 0.3, h + 0.3),
    deep = 0.2;
  outer.holes.push(outline(Path, shape, w, h));
  const frame = k.shape(
    `frame${shape}${w}${h}`,
    () =>
      new ExtrudeGeometry(outer, {
        depth: deep,
        bevelEnabled: true,
        bevelSize: 0.03,
        bevelThickness: 0.03,
        bevelSegments: 2,
        curveSegments: 28,
      }),
  );
  k.put(g, frame, post, 0, 0, 0);
  if (shape === 'round') {
    // Bolts for the rocket, stones for the cave.
    const n = 12;
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * Math.PI * 2,
        x = Math.cos(a) * (w / 2 + 0.075),
        y = Math.sin(a) * (h / 2 + 0.075);
      if (shop === 'space') k.ball(g, 0.055, edge[i % 2], x, y, deep + 0.02);
      else k.ball(g, 0.17, i % 2 ? '#c9ad84' : '#b2946b', x, y, deep * 0.6).scale.set(1.05, 0.9, 0.7);
    }
  } else {
    const thin = 0.055;
    k.box(g, thin, h, 0.06, post, 0, 0, 0.07, 0.02);
    k.box(g, w, thin, 0.06, post, 0, shape === 'arch' ? -h * 0.06 : 0, 0.07, 0.02);
    if (shop === 'garden') for (const s of [-1, 1]) k.box(g, thin, h, 0.06, post, s * w * 0.25, 0, 0.07, 0.02);
    k.box(g, w + 0.62, 0.12, 0.46, post, 0, -h / 2 - 0.13, 0.2, 0.04);
  }
  if (drape)
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i += 1) {
        const fold = k.pill(
          g,
          0.1,
          h * 0.78,
          i % 2 ? shade(drape, 0.28) : drape,
          s * (w / 2 + 0.06 - i * 0.13),
          0.04 - i * 0.02,
          0.27,
        );
        fold.rotation.z = s * i * 0.035;
        fold.scale.z = 0.7;
      }
  if (drape) k.box(g, w + 0.5, 0.1, 0.12, shade(drape, -0.15), 0, h / 2 + 0.06, 0.3, 0.04);
  if (shop === 'garden' || shop === 'dino') {
    // Leaves climb round it.
    for (let i = 0; i < 22; i += 1) {
      const a = Math.PI * (-0.06 + (i / 21) * 1.12),
        l = k.ball(
          g,
          0.15,
          i % 3 ? '#4fae4a' : '#74cc5c',
          Math.cos(a) * (w / 2 + 0.16),
          Math.sin(a) * (h / 2 + 0.14),
          deep + 0.08,
        );
      l.scale.set(1.15, 0.6, 0.35);
      l.rotation.z = a + (i % 2 ? 0.8 : -0.5);
      if (shop === 'garden' && i % 4 === 1)
        k.ball(g, 0.075, i % 8 === 1 ? '#ff7fb2' : '#ffffff', l.position.x, l.position.y + 0.04, deep + 0.17);
    }
  }
  return g;
}

// ---- the cupboard under the shelf ----------------------------------------------------
export function buildCupboard(k, shop) {
  const g = new Group(),
    { board, post, till, edge } = LOOKS[shop],
    W = PITCH * 3 + 0.2;
  k.box(g, W, 1.5, 0.8, shade(board, -0.12), 0, 0.75, -0.4, 0.05);
  for (let i = 0; i < 3; i += 1)
    for (const y of [0.42, 1.12]) {
      const x = (i - 1) * PITCH;
      k.box(g, PITCH - 0.12, 0.6, 0.08, (i + (y > 1 ? 1 : 0)) % 2 ? board : shade(board, 0.22), x, y, 0.03, 0.05);
      k.ball(g, 0.07, shop === 'space' ? k.paint(edge[0], true) : till, x, y + 0.04, 0.11);
    }
  k.box(g, W + 0.12, 0.1, 0.92, post, 0, 1.52, -0.38, 0.03);
  return g;
}

// ---- the glass counter -----------------------------------------------------------------
// It goes from side to side under the counter top. `goods` stand in it on little plates.
export const CASE = Object.freeze({ top: 0.82, foot: -0.36, front: 2.2, back: 0.95, gap: 1.3, many: 11 });
export function buildCase(k, shop) {
  const g = new Group(),
    { top, foot, front, back } = CASE,
    { counter, edge } = LOOKS[shop],
    wood = shade(counter[0], -0.1),
    long = 18;
  k.pane(g, long, top - foot, 0.04, k.paint(PLACE[shop].lit, true), 0, (top + foot) / 2, back);
  k.box(g, long, 0.1, front - back + 0.06, '#ffffff', 0, foot - 0.02, (front + back) / 2, 0.02);
  k.box(g, long, 0.16, 0.14, edge[0], 0, foot - 0.08, front + 0.02, 0.05);
  k.box(g, long, 0.09, 0.1, wood, 0, top - 0.03, front, 0.03);
  // A strip of light along the top.
  k.pane(g, long, 0.04, 0.05, k.paint('#ffffff', true), 0, top - 0.06, back + 0.3);
  for (let i = -3; i <= 3; i += 1) k.box(g, 0.1, top - foot, 0.1, wood, (i * 2 + 0.5) * CASE.gap, (top + foot) / 2, front, 0.03);
  return g;
}
// Which of his `n` goods stands at place `i`: never the same one twice side by side.
export const caseGood = (i, n) => (CASE.many - 1 - i) % n;
export const caseSpot = (i) => [(i - (CASE.many - 1) / 2) * CASE.gap, CASE.foot + 0.03, 1.62];
export function buildPlate(k, shop, id) {
  const g = new Group(),
    { edge } = LOOKS[shop];
  k.drum(g, 0.46, 0.38, 0.07, '#ffffff', 0, 0.035, 0, 30);
  k.hoop(g, 0.45, 0.022, edge[0], 0, 0.07, 0).rotation.x = Math.PI / 2;
  const good = buildGood(k, id);
  good.scale.setScalar(0.84);
  good.position.y = 0.07;
  g.add(good);
  return g;
}

// ---- a place on the shelf that is still shut ----------------------------------------------
// It hangs from its top, so that it can roll up.
export function buildShutter(k, shop) {
  const g = new Group(),
    { door, till } = LOOKS[shop],
    high = PITCH - 0.13,
    slats = 6;
  for (let i = 0; i < slats; i += 1)
    k.box(
      g,
      PITCH - 0.08,
      high / slats - 0.012,
      0.09,
      i % 2 ? door : shade(door, 0.16),
      0,
      -((i + 0.5) * high) / slats,
      0,
      0.035,
    );
  const mark = k.drum(g, 0.3, 0.3, 0.05, '#fffdf4', 0, -high / 2, 0.07, 30);
  mark.rotation.x = Math.PI / 2;
  const star = k.put(g, k.shape('star', starShape), '#ffcf2e', 0, -high / 2 - 0.01, 0.12);
  star.scale.set(0.58, 0.58, 0.5);
  k.pill(g, 0.035, 0.2, till, 0, -high + 0.06, 0.08).rotation.z = Math.PI / 2;
  return g;
}
