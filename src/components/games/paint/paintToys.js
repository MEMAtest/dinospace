import { Box3, Color, Group, Matrix4, Ray, Vector3 } from 'three';
import { bake } from '../../little/games/train/trainModels.js';
import { buildTownCar } from '../cartown/carModels.js';
import { buildAny } from '../critters/things.js';
import { buildDino } from '../dinos/dinos.js';

// The toys that come to be painted. Each starts white, with its eyes, wheels and windows already there.
// A car is built in one strange pink, so that its panels are easy to find again.
const MARK = '#ff00c8',
  WHITE = new Color('#f1f3f9'),
  // Scales of every green, blue and purple; the orange plates and the pale tummies stay.
  dino = { build: buildDino, coat: ({ h, s, l }) => s > 0.2 && l > 0.008 && h > 0.15 && h < 0.97 },
  warm = { build: buildDino, coat: ({ h, s, l }) => s > 0.3 && l > 0.008 && (h < 0.1 || h > 0.97) },
  car = { build: (k, id) => buildTownCar(k, id, MARK), mark: MARK },
  friend = { build: buildAny };
const TOYS = {
  trex: dino,
  trike: warm,
  stego: dino,
  brachio: dino,
  para: dino,
  ankylo: dino,
  raptor: dino,
  ptero: warm,
  mini: car,
  sports: car,
  jeep: car,
  bus: car,
  tipper: car,
  tractor: car,
  icecream: car,
  // The whole rocket is white already; its fins and its nose take paint as well.
  rocket: { build: buildAny, coat: ({ h, s, l }) => (s < 0.2 && l > 0.6) || (s > 0.3 && (h < 0.02 || h > 0.9)) },
  cat: friend,
  frog: friend,
  fox: friend,
  pig: friend,
};
const WIDE = 3.7, // how big every toy is, whatever it is
  HIGH = 3.1;

const hsl = {},
  c = new Color(),
  hueOf = (r, g, b) => c.setRGB(r, g, b).getHSL(hsl),
  apart = (a, b) => Math.min(Math.abs(a - b), 1 - Math.abs(a - b)),
  bright = (r, g, b) => r * 0.3 + g * 0.59 + b * 0.11;

// The colour most of it has: that is its coat.
function mainHue(coats) {
  const many = new Float32Array(24);
  for (const shade of coats)
    for (let i = 0; i < shade.length; i += 3) {
      hueOf(shade[i], shade[i + 1], shade[i + 2]);
      if (hsl.s > 0.3 && hsl.l > 0.04 && hsl.l < 0.95) many[Math.floor(hsl.h * 24) % 24] += 1;
    }
  return (many.indexOf(Math.max(...many)) + 0.5) / 24;
}

// One toy and its paint. `brush` paints where the finger is, `dip` chooses the colour, `done` says how much has paint.
export function createToy(stage, id) {
  const { build, mark, coat } = TOYS[id],
    body = bake(build(stage.k, id), stage.solid, stage.glow),
    g = new Group().add(body),
    meshes = [];
  g.updateMatrixWorld(true);
  const box = new Box3().setFromObject(g),
    wide = box.getSize(new Vector3()),
    mid = box.getCenter(new Vector3()),
    big = Math.min(WIDE / Math.max(wide.x, wide.z), HIGH / wide.y);
  body.position.set(-mid.x, -box.min.y, -mid.z);
  g.scale.setScalar(big);
  g.updateMatrixWorld(true);
  const home = new Matrix4().copy(g.matrixWorld).invert();
  g.traverse((m) => {
    if (!m.isMesh || m.material === stage.glow) return;
    if (m.isSkinnedMesh) {
      // Dinosaurs of one kind share their shape, so this one gets its own.
      m.frustumCulled = false;
      m.geometry = m.geometry.clone();
      m.userData.baked = true;
    } else if (m.geometry.index) {
      // Every corner for itself: then the big sides count for more than the many points of a small round eye.
      const whole = m.geometry;
      m.geometry = whole.toNonIndexed();
      whole.dispose();
    }
    meshes.push(m);
  });
  const hue = mark ? c.set(mark).getHSL({}).h : coat ? 0 : mainHue(meshes.map((m) => m.geometry.attributes.color.array)),
    takes = coat ?? (({ h, s, l }) => s > 0.22 && l > 0.012 && apart(h, hue) < (mark ? 0.03 : 0.06)),
    parts = meshes.map((m) => {
      const at = m.geometry.attributes.position,
        shade = m.geometry.attributes.color,
        spots = [],
        place = [],
        light = [],
        p = new Vector3(),
        way = new Matrix4().multiplyMatrices(home, m.matrixWorld);
      for (let i = 0; i < at.count; i += 1) {
        const [r, gr, b] = [shade.array[i * 3], shade.array[i * 3 + 1], shade.array[i * 3 + 2]];
        hueOf(r, gr, b);
        if (!takes(hsl)) continue;
        spots.push(i);
        p.fromBufferAttribute(at, i).applyMatrix4(way);
        place.push(p.x, p.y, p.z);
        light.push(bright(r, gr, b));
      }
      return { m, shade, spots, place: Float32Array.from(place), light: Float32Array.from(light) };
    }),
    all = parts.flatMap(({ light }) => [...light]).sort((a, b) => a - b),
    full = all[Math.floor(all.length * 0.8)] || 1,
    total = all.length;
  parts.forEach((part) => {
    part.light = part.light.map((v) => Math.min(1.12, Math.max(0.3, (v / full) ** 0.75)));
    part.goal = new Uint8Array(part.spots.length);
    part.much = new Float32Array(part.spots.length);
    part.fresh = true;
  });
  const colour = new Color('#ffffff'),
    ray = new Ray(),
    inv = new Matrix4(),
    q = new Vector3();
  let painted = 0;
  const show = (part) => {
    const { shade, spots, light, much } = part,
      to = shade.array;
    for (let n = 0; n < spots.length; n += 1) {
      const i = spots[n] * 3,
        t = much[n],
        l = light[n];
      to[i] = (WHITE.r + (colour.r - WHITE.r) * t) * l;
      to[i + 1] = (WHITE.g + (colour.g - WHITE.g) * t) * l;
      to[i + 2] = (WHITE.b + (colour.b - WHITE.b) * t) * l;
    }
    shade.needsUpdate = true;
  };
  const one = {
    id,
    g,
    parts: body.userData.wheels ?? [],
    high: wide.y * big,
    dip(hex) {
      colour.set(hex);
      parts.forEach((part) => (part.fresh = true));
    },
    // The finger paints through the toy, so the far side never stays white.
    brush(line, radius) {
      inv.copy(g.matrixWorld).invert();
      ray.copy(line).applyMatrix4(inv);
      const r2 = (radius / big) ** 2;
      let more = 0;
      parts.forEach(({ goal, place }) => {
        for (let n = 0; n < goal.length; n += 1) {
          if (goal[n]) continue;
          if (ray.distanceSqToPoint(q.set(place[n * 3], place[n * 3 + 1], place[n * 3 + 2])) > r2) continue;
          goal[n] = 1;
          more += 1;
        }
      });
      painted += more;
      return more;
    },
    // A place that has no paint yet, for the hand to point at.
    bare(out) {
      for (const { goal, place } of parts)
        for (let n = 0, i = Math.floor(goal.length / 3); n < goal.length; n += 1, i = (i + 1) % goal.length)
          if (!goal[i]) return g.localToWorld(out.set(place[i * 3], place[i * 3 + 1], place[i * 3 + 2]));
      return null;
    },
    fill() {
      parts.forEach(({ goal }) => goal.fill(1));
      painted = total;
    },
    done: () => (total ? painted / total : 1),
    // At once, for a toy that was finished before.
    whole(hex) {
      one.dip(hex);
      one.fill();
      parts.forEach(({ much }) => much.fill(1));
    },
    tick(dt) {
      parts.forEach((part) => {
        const { goal, much } = part;
        let moved = part.fresh;
        for (let n = 0; n < goal.length; n += 1)
          if (goal[n] && much[n] < 1) {
            much[n] = Math.min(1, much[n] + dt * 5);
            moved = true;
          }
        part.fresh = false;
        if (moved) show(part);
      });
    },
    total,
  };
  one.tick(0);
  return one;
}
