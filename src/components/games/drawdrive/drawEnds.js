import { Box3, Group, Vector3 } from 'three';
import { bake } from '../../little/games/train/trainModels.js';
import { buildAny } from '../critters/things.js';
import { TAU } from '../worldquest/questKit.js';

// What waits at the end of a road. Those which the other games do not have are made here.
const OWN = {
  flag(k, g) {
    k.drum(g, 0.05, 0.05, 2.1, '#ffffff', 0, 1.05, 0);
    k.ball(g, 0.12, '#ffd23c', 0, 2.15, 0);
    for (let x = 0; x < 4; x += 1)
      for (let y = 0; y < 3; y += 1)
        k.box(g, 0.3, 0.26, 0.05, (x + y) % 2 ? '#20243a' : '#ffffff', 0.2 + x * 0.3, 1.4 + y * 0.26, 0, 0);
  },
  kite(k, g) {
    for (const [x, y, c] of [
      [-0.27, 1.45, '#ff5d6c'],
      [0.27, 1.45, '#ffd23c'],
      [-0.27, 0.92, '#4fc3ff'],
      [0.27, 0.92, '#5fe07a'],
    ]) {
      const m = k.box(g, 0.5, 0.5, 0.07, c, x, y, 0, 0.02);
      m.rotation.z = Math.PI / 4;
    }
    k.hose(
      g,
      '#ffffff',
      [
        [0, 0.62, 0],
        [0.18, 0.4, 0],
        [-0.12, 0.2, 0],
        [0.1, 0, 0],
      ],
      [0.025, 0.02],
    );
    for (const [x, y] of [
      [0.16, 0.4],
      [-0.1, 0.2],
    ])
      k.box(g, 0.24, 0.1, 0.05, '#ff8fc0', x, y, 0, 0.02);
  },
  orange(k, g) {
    k.ball(g, 0.68, '#ff9320', 0, 0.68, 0);
    k.drum(g, 0.04, 0.05, 0.16, '#7a5230', 0, 1.4, 0);
    k.egg(g, '#4fb84a', [0.24, 1.42, 0], [0.5, 0.08, 0.24], 0.3);
  },
  umbrella(k, g) {
    const top = new Group();
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * TAU,
        m = k.egg(top, i % 2 ? '#ff5d6c' : '#ffffff', [Math.cos(a) * 0.4, 0, Math.sin(a) * 0.4], [0.95, 0.52, 0.52]);
      m.rotation.set(0, -a, -0.42);
    }
    top.position.y = 1.36;
    g.add(top);
    k.ball(g, 0.07, '#ffd23c', 0, 1.74, 0);
    k.drum(g, 0.035, 0.035, 1.4, '#7a5230', 0, 0.7, 0);
    k.hoop(g, 0.13, 0.035, '#7a5230', 0.13, 0.05, 0);
  },
  yoyo(k, g) {
    for (const x of [-0.13, 0.13]) {
      const m = k.drum(g, 0.5, 0.42, 0.2, '#ff5d6c', 0, 0.5, x);
      m.rotation.x = (Math.PI / 2) * Math.sign(x);
    }
    k.ball(g, 0.14, '#ffd23c', 0, 0.5, 0.25);
    k.drum(g, 0.02, 0.02, 1.2, '#ffffff', 0, 1.3, 0);
    k.hoop(g, 0.13, 0.025, '#ffffff', 0, 1.98, 0);
  },
  // A ladybird.
  insect(k, g) {
    k.egg(g, '#e8313a', [0, 0.46, 0], [1.4, 0.95, 1.2]);
    k.ball(g, 0.32, '#20243a', 0.72, 0.42, 0);
    k.box(g, 1.3, 0.03, 0.06, '#20243a', -0.03, 0.93, 0, 0.01);
    for (const [x, z] of [
      [0.28, 0.3],
      [0.28, -0.3],
      [-0.3, 0.32],
      [-0.3, -0.32],
    ])
      k.egg(g, '#20243a', [x, 0.82, z], [0.27, 0.14, 0.27]);
    for (const z of [-0.13, 0.13]) {
      k.ball(g, 0.1, '#ffffff', 0.95, 0.54, z);
      k.ball(g, 0.05, '#20243a', 1.03, 0.55, z);
    }
    for (const x of [-0.4, 0, 0.4]) for (const z of [-1, 1]) k.ball(g, 0.11, '#20243a', x, 0.08, z * 0.56);
  },
  gem(k, g) {
    const m = k.ball(g, 0.6, '#4fd3ff', 0, 0.9, 0);
    m.scale.set(1, 1.35, 1);
  },
  tent(k, g) {
    for (const [r, c] of [[0.95, '#ff9f3d']]) k.cone(g, r, 1.5, c, 0, 0.75, 0);
    k.cone(g, 0.42, 0.9, '#7a3f1d', 0.5, 0.45, 0);
    k.ball(g, 0.1, '#ffffff', 0, 1.55, 0);
  },
  gift(k, g) {
    k.box(g, 1.2, 1, 1.2, '#a066f0', 0, 0.5, 0, 0.06);
    k.box(g, 0.26, 1.02, 1.24, '#ffd23c', 0, 0.5, 0, 0.02);
    k.box(g, 1.24, 1.02, 0.26, '#ffd23c', 0, 0.5, 0, 0.02);
    for (const z of [-1, 1]) k.hoop(g, 0.22, 0.07, '#ffd23c', 0, 1.2, z * 0.2).rotation.y = Math.PI / 2;
  },
};
const LIKE = { circle: 'ball', square: 'gift', triangle: 'tent', cross: 'robot', diamond: 'gem' };
const turnOf = { moon: 0, kite: 0, yoyo: 0, flag: 0, umbrella: 0, tent: -Math.PI / 2, gift: 0.5 };

function one(stage, id) {
  const { k, solid, glow } = stage,
    name = LIKE[id] ?? id;
  let g = new Group();
  if (OWN[name]) OWN[name](k, g);
  else g = buildAny(k, name);
  g = bake(g, solid, glow) ?? g;
  // The models look to the right; here they look at him.
  g.rotation.y += turnOf[name] ?? -Math.PI / 2 + 0.5;
  const whole = new Group();
  whole.add(g);
  const box = new Box3().setFromObject(whole),
    size = box.getSize(new Vector3()),
    f = 1 / Math.max(size.x, size.y, 0.01),
    mid = box.getCenter(new Vector3());
  g.position.sub(new Vector3(mid.x, box.min.y, mid.z));
  const out = new Group();
  whole.scale.setScalar(f);
  out.add(whole);
  return out;
}
// About `size` tall or wide, standing on the ground.
export function buildEnd(stage, item, size = 9) {
  const g = new Group();
  if (item.end !== 'count') {
    const m = one(stage, item.end);
    m.scale.setScalar(size);
    g.add(m);
    return { g, parts: [m] };
  }
  // A number has that many balloons. Nought has none, only an empty plate.
  const parts = [],
    n = item.count,
    across = n < 4 ? n : Math.ceil(n / 2);
  if (!n) {
    const plate = new Group();
    stage.k.drum(plate, 0.5, 0.36, 0.09, '#ffffff', 0, 0.05, 0);
    stage.k.drum(plate, 0.34, 0.34, 0.02, '#bfe0ff', 0, 0.1, 0);
    bake(plate, stage.solid, stage.glow);
    plate.scale.setScalar(size);
    g.add(plate);
    return { g, parts: [plate] };
  }
  for (let i = 0; i < n; i += 1) {
    const m = one(stage, 'apple'),
      row = Math.floor(i / across),
      in0 = row ? n - across : across;
    m.scale.setScalar(size * 0.44);
    m.position.set(((i % across) - (in0 - 1) / 2) * size * 0.5, 0, row * size * 0.52);
    g.add(m);
    parts.push(m);
  }
  return { g, parts };
}
