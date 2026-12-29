import { Color, Group, Mesh, MeshStandardMaterial } from 'three';
import { TREES, flowers, many, sea, sheet, skyline, terrain } from '../landKit.js';
import { bake } from '../../little/games/train/trainModels.js';
import { ground, wild } from '../../shared/texture.js';
import { clamp, lerp, odd, smooth } from '../dinos/stage.js';
import { buildWhole } from '../town/townModels.js';
import { TAU } from '../worldquest/questKit.js';
import { BAY, HALF, LANE, LEGS, MIDDLE, NODES, STOPS, STREET_IDS, ZEBRAS, onStreet, pull, stopAt } from './streets.js';

// The land of Car Town: the ground with the sea and the pond, the streets with all their paint, houses and trees.
const SEA = -1.6;
export const POND = Object.freeze({ x: -52, z: 34, r: 9 });
const MID = [6, 1],
  HALVES = [190, 160];
const wave = (x, z) => Math.sin(x * 0.05 + 1.1) * Math.cos(z * 0.056) + 0.5 * Math.sin(x * 0.12 + z * 0.08);
// Every place on a street, in boxes, so that asking how near the next one is goes quickly.
const BOX = 14,
  near = new Map();
STREET_IDS.forEach((id) =>
  MIDDLE[id].list.forEach(([x, z], i) => {
    if (i % 3) return;
    const box = `${Math.floor(x / BOX)},${Math.floor(z / BOX)}`;
    if (!near.has(box)) near.set(box, []);
    near.get(box).push([x, z]);
  }),
);
const CORNERS = Object.values(NODES);
export function streetFar(x, z) {
  let far = 26;
  const bx = Math.floor(x / BOX),
    bz = Math.floor(z / BOX);
  for (let i = -2; i <= 2; i += 1)
    for (let j = -2; j <= 2; j += 1)
      for (const [a, b] of near.get(`${bx + i},${bz + j}`) ?? []) far = Math.min(far, Math.hypot(a - x, b - z));
  for (const one of CORNERS) far = Math.min(far, Math.hypot(one.x - x, one.z - z) - one.r + 4);
  return far;
}
// More than 0 is land. In the west the sea comes close: there is the beach.
const inland = (x, z) => {
  const a = Math.atan2(z - MID[1], x - MID[0]),
    c = Math.abs(Math.cos(a)) ** 3.6 + Math.abs(Math.sin(a)) ** 3.6,
    coast = 1 + 0.03 * Math.sin(3 * a + 1) + 0.02 * Math.sin(8 * a);
  return ((coast / c ** (1 / 3.6)) - Math.hypot((x - MID[0]) / (x < MID[0] ? 130 : 146), (z - MID[1]) / 118)) * 110; // prettier-ignore
};
export function heightAt(x, z) {
  const coast = inland(x, z),
    far = streetFar(x, z),
    hills = clamp((Math.max(Math.abs(x - 6) - 104, Math.abs(z) - 74) - 2) / 34, 0, 1);
  let h = (wave(x, z) + 1.1) * 0.55 * smooth(clamp((far - 14) / 12, 0, 1)) + smooth(hills) * (5 + wave(x * 1.4, z * 1.4) * 4) * (x < 0 ? 0.25 : 1); // prettier-ignore
  h = lerp(-4.4, h, smooth(clamp((coast + 5) / 13, 0, 1)));
  const pond = Math.hypot(x - POND.x, z - POND.z);
  return lerp(-3.2, h, smooth(clamp((pond - POND.r + 3) / 5, 0, 1)));
}
const TINT = { grass: ['#86cf62', '#6fbd55', '#9ad96f'], sand: '#f2dca4' };
const paint = (c, x, z, h) => {
  const coast = inland(x, z);
  if (coast < 9 || h < -0.7) return c.set(TINT.sand);
  const w = wave(x * 2, z * 2);
  c.set(TINT.grass[0]).lerp(new Color(TINT.grass[w > 0 ? 1 : 2]), Math.min(1, Math.abs(w) * 0.7));
  return coast < 13 ? c.lerp(new Color(TINT.sand), (13 - coast) / 4) : c;
};

// ---- the streets: flat sheets one over the other ---------------------------------------------------------------------------
const WALK = 0.05, // how high: the pavement, the street, and the paint on it
  TAR = 0.1,
  LINE = 0.14;
const PIECE = 40;
// A band along a street. `edge(s)`: from and to, to the right of its middle.
function strip(id, from, to, edge, y, step = 1) {
  const n = Math.max(1, Math.ceil((to - from) / step)),
    at = [],
    index = [];
  for (let i = 0; i <= n; i += 1) {
    const s = from + ((to - from) * i) / n,
      [a, b] = edge(s);
    for (const side of [a, b]) {
      const p = onStreet(id, s, side);
      // Before its first and behind its last place it goes straight on, right to the middle of the corner.
      const over = s < 0 ? s : Math.max(0, s - MIDDLE[id].long);
      at.push(p.x + p.dx * over, y, p.z + p.dz * over);
    }
  }
  for (let i = 0; i < n; i += 1) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  return sheet(at, index);
}
const dot = (x, z, r, y, r0 = 0) => {
  const at = [],
    index = [],
    n = 56;
  for (let i = 0; i <= n; i += 1) {
    const a = (i / n) * TAU;
    at.push(x + Math.cos(a) * r0, y, z + Math.sin(a) * r0, x + Math.cos(a) * r, y, z + Math.sin(a) * r);
    if (i < n) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  return sheet(at, index);
};
export const WAIT = 5.6; // how far the kerb of the pavement is
function streets(stage) {
  const colours = { walk: '#ddd3c4', tar: '#69718f', line: '#ffffff', gold: '#ffd23c', bay: '#7d86a6' },
    made = Object.fromEntries(
      Object.entries(colours).map(([name, colour]) => {
        const paper = stage.own(new MeshStandardMaterial({ color: colour, roughness: 0.95, side: 2 }));
        return [name, name === 'line' || name === 'gold' ? paper : ground(stage.own, paper)];
      }),
    ),
    lay = (geometry, name) => {
      const m = new Mesh(stage.own(geometry), made[name]);
      m.receiveShadow = true;
      stage.scene.add(m);
    };
  Object.values(NODES).forEach(({ x, z, r, kind }) => {
    const ring = kind === 'ring';
    lay(dot(x, z, ring ? r + 1.2 : 8.4, WALK), 'walk');
    lay(dot(x, z, ring ? r - 0.8 : 6.3, TAR), 'tar');
  });
  STREET_IDS.forEach((id) => {
    const { long, a, b } = MIDDLE[id],
      [from, to] = [-(NODES[a].r - (NODES[a].kind === 'ring' ? 6 : 0)), long + NODES[b].r - (NODES[b].kind === 'ring' ? 6 : 0)],
      n = Math.ceil((to - from) / PIECE);
    for (let i = 0; i < n; i += 1) {
      const [s, e] = [from + ((to - from) * i) / n, from + ((to - from) * (i + 1)) / n];
      lay(
        strip(id, s, e, () => [-WAIT, WAIT], WALK),
        'walk',
      );
      lay(
        strip(id, s, e, () => [-HALF, HALF], TAR),
        'tar',
      );
    }
    const zebra = ZEBRAS.find((one) => one.street === id),
      at = zebra ? zebra.part * long : -99;
    for (let s = 3; s < long - 3; s += 3.4) if (Math.abs(s + 0.9 - at) > 4.6) lay(strip(id, s, s + 1.8, () => [-0.11, 0.11], LINE), 'line'); // prettier-ignore
    if (zebra) for (let side = -3.5; side < 3.6; side += 1.4) lay(strip(id, at - 1.7, at + 1.7, () => [side - 0.38, side + 0.38], LINE), 'line'); // prettier-ignore
    // Where a car waits before the corner: on the left of the street, as he comes.
    for (const [s, side] of [[long - 0.4, -1], [0.1, 1]]) lay(strip(id, s, s + 0.35, () => [side < 0 ? -HALF + 0.3 : 0.3, side < 0 ? -0.3 : HALF - 0.3], LINE), 'line'); // prettier-ignore
  });
  // The bays where he can stop.
  STOPS.forEach((stop) => {
    const { street, side } = stop,
      s = stopAt(stop, `${street}+`),
      open = (q) => clamp((pull(stop, `${street}+`, q) * side) / (BAY + LANE * side), 0, 1);
    lay(
      strip(street, s - 15, s + 15, (q) => [side * HALF, side * lerp(HALF, BAY + 3.6, open(q))], WALK + 0.012, 0.7),
      'walk',
    );
    lay(strip(street, s - 15, s + 15, (q) => [side * (HALF - 0.1), side * lerp(HALF - 0.1, BAY + 2.3, open(q))], TAR - 0.008, 0.7), 'bay'); // prettier-ignore
    for (const at of [-3.4, 3.2])
      lay(
        strip(street, s + at, s + at + 0.2, () => [side * (BAY - 1.7), side * (BAY + 2)], LINE),
        'gold',
      );
    lay(
      strip(street, s - 3.4, s + 3.4, () => [side * (BAY + 1.8), side * (BAY + 2)], LINE),
      'gold',
    );
  });
}
// The islands of the roundabouts.
function rings(stage) {
  const { low, k } = stage;
  Object.entries(NODES)
    .filter(([, { kind }]) => kind === 'ring')
    .forEach(([id, { x, z }], n) => {
      const g = new Group();
      low.drum(g, 4.7, 4.8, 0.3, '#ffffff', 0, 0.15, 0, 44);
      low.drum(g, 4.4, 4.4, 0.36, '#7ecb5c', 0, 0.2, 0, 44);
      for (let i = 0; i < 12; i += 1)
        flowers(low, g, Math.cos((i / 12) * TAU) * 3.6, 0.36, Math.sin((i / 12) * TAU) * 3.6, i + n);
      if (id === 'fountain') {
        k.drum(g, 2.3, 2.5, 0.8, '#eef2fb', 0, 0.7, 0, 34);
        k.drum(g, 2, 2, 0.1, k.paint('#7fd8ff', true), 0, 1.1, 0, 34);
        k.drum(g, 0.3, 0.5, 2.2, '#eef2fb', 0, 1.8, 0, 18);
        k.drum(g, 1, 0.3, 0.34, '#eef2fb', 0, 2.9, 0, 26);
        for (let i = 0; i < 9; i += 1) {
          const [c, s] = [Math.cos(i * 0.7), Math.sin(i * 0.7)];
          low.hose(g, low.paint('#c9f1ff', true), [[0, 3, 0], [c, 3.7, s], [c * 1.7, 1.2, s * 1.7]], [0.08, 0.13, 0.08], 6, 8); // prettier-ignore
        }
      } else {
        // A golden car on a stone, because this is Car Town.
        k.drum(g, 1.5, 1.8, 1.5, '#eef2fb', 0, 1, 0, 30);
        k.box(g, 2.5, 0.66, 1.2, '#f7b92e', 0, 2.3, 0, 0.26);
        k.box(g, 1.4, 0.66, 1.06, '#f7b92e', -0.1, 2.85, 0, 0.26);
        for (const a of [-0.76, 0.76]) for (const b of [-0.56, 0.56]) k.drum(g, 0.34, 0.34, 0.2, '#ffdf7e', a, 2, b, 20).rotation.x = Math.PI / 2; // prettier-ignore
      }
      bake(g, stage.solid, stage.glow);
      g.position.set(x, 0, z);
      stage.scene.add(g);
    });
}

// ---- traffic lights: one for each way into the corner. Only the lamp that is on shines. --------------------------------------
const LAMPS = { red: ['#ff3b3b', 4.6], yellow: ['#ffc91f', 3.9], green: ['#2fe06a', 3.2] };
function lights(stage) {
  const { k, solid, glow, scene } = stage,
    all = [];
  Object.values(LEGS)
    .filter(({ kind, to }) => kind === 'street' && NODES[to].kind === 'lights')
    .forEach(({ id, street, dir, long }) => {
      const s = dir > 0 ? long + 0.2 : -0.2,
        p = onStreet(street, s, dir * -4.9),
        g = new Group(),
        lamps = {};
      k.drum(g, 0.12, 0.18, 3, '#39425f', 0, 1.5, 0, 14);
      k.box(g, 1, 2.6, 0.62, '#2b3350', 0, 3.9, 0, 0.2);
      k.box(g, 1.14, 2.74, 0.3, '#ffffff', 0, 3.9, -0.24, 0.24);
      Object.values(LAMPS).forEach(([, y]) => {
        k.drum(g, 0.34, 0.34, 0.12, '#4a5270', 0, y, 0.3, 24).rotation.x = Math.PI / 2;
        k.box(g, 0.76, 0.1, 0.4, '#2b3350', 0, y + 0.36, 0.42, 0.04);
      });
      bake(g, solid, glow);
      Object.entries(LAMPS).forEach(([name, [colour, y]]) => {
        const lamp = new Group();
        k.drum(lamp, 0.33, 0.33, 0.16, k.paint(colour, true), 0, y, 0.34, 24).rotation.x = Math.PI / 2;
        bake(lamp, solid, glow);
        g.add(lamp);
        lamps[name] = lamp;
      });
      g.position.set(p.x, 0, p.z);
      // It looks at those who come.
      g.rotation.y = Math.atan2(-p.dx * dir, -p.dz * dir);
      scene.add(g);
      all.push({ id, lamps });
    });
  return (light) =>
    all.forEach(({ id, lamps }) => {
      const now = light(id);
      Object.keys(lamps).forEach((name) => (lamps[name].visible = name === now));
    });
}

// ---- houses and trees ------------------------------------------------------------------------------------------------------
const KIND = ['bakery', 'toys', 'school', 'music', 'library', 'clinic', 'hotel', 'flats'],
  ROOF = ['point', 'dome', 'garden', 'star', 'castle'];
function houses(stage, taken) {
  let n = 0;
  STREET_IDS.forEach((id) => {
    const { long } = MIDDLE[id],
      row = new Group();
    for (const side of [-1, 1])
      for (let s = 7; s < long - 6; s += 1) {
        const p = onStreet(id, s, side * 11.2);
        if (streetFar(p.x, p.z) < 10.4 || heightAt(p.x, p.z) < -0.3) continue;
        if (taken.some(([a, b, r]) => Math.hypot(a - p.x, b - p.z) < r + 3.6)) continue;
        // Now and then a gap with trees, and none on the way along the sea.
        if (odd(n * 7 + Math.round(s)) < 0.16 || (id === 'beach' && side < 0) || inland(p.x, p.z) < 16) {
          s += 6;
          continue;
        }
        const g = new Group();
        g.add(buildWhole(stage.low, { k: KIND[(n * 3 + (side > 0 ? 1 : 0)) % KIND.length], n: 1 + (n % 3 === 1 ? 1 : 0) + (odd(n) > 0.8 ? 1 : 0), r: ROOF[(n * 2) % ROOF.length] })); // prettier-ignore
        g.position.set(p.x, heightAt(p.x, p.z) - 0.05, p.z);
        g.rotation.y = Math.atan2(p.dz * side, -p.dx * side);
        g.scale.setScalar(1.16);
        row.add(g);
        taken.push([p.x, p.z, 3.8]);
        n += 1;
        s += 7;
      }
    if (!row.children.length) return;
    bake(row, stage.solid, stage.glow);
    stage.scene.add(row);
  });
}
function lamps(stage, taken) {
  const g = new Group(),
    places = [];
  stage.low.drum(g, 0.09, 0.14, 3.8, '#39425f', 0, 1.9, 0, 10);
  stage.low.pane(g, 0.1, 0.1, 1, '#39425f', 0, 3.8, 0.4);
  stage.low.ball(g, 0.34, '#fff0b8', 0, 3.7, 0.9);
  STREET_IDS.forEach((id) => {
    for (let s = 6, i = 0; s < MIDDLE[id].long - 4; s += 13, i += 1) {
      const side = i % 2 ? 1 : -1,
        p = onStreet(id, s, side * 5),
        stop = STOPS.find(({ street }) => street === id);
      if (stop && Math.abs(stopAt(stop, `${id}+`) - s) < 17) continue;
      if (taken.some(([a, b, r]) => Math.hypot(a - p.x, b - p.z) < Math.min(r, 6) + 0.6)) continue;
      // Its arm hangs over the street.
      places.push({ x: p.x, y: 0, z: p.z, dx: p.dx * side, dz: p.dz * side });
    }
  });
  bake(g, stage.solid, stage.glow);
  many(stage, stage.own(g.children[0].geometry), stage.solid, places, true);
}
function woods(stage, taken) {
  const leaves = (stage.wild ??= wild(stage.own)),
    beds = new Map();
  for (let i = 0; i < (stage.light ? 520 : 860); i += 1) {
    const x = MID[0] + (odd(i) - 0.5) * 290,
      z = MID[1] + (odd(i + 4000) - 0.5) * 230,
      y = heightAt(x, z),
      far = streetFar(x, z),
      roll = odd(i + 900);
    if (y < -0.35 || far < 7.4 || taken.some(([a, b, r]) => Math.hypot(a - x, b - z) < r + 1.2)) continue;
    const shore = inland(x, z) < 12,
      wish = shore ? 'palm' : roll < 0.36 ? 'round' : roll < 0.5 ? 'poplar' : roll < 0.62 ? 'pine' : roll < 0.8 ? 'bush' : roll < 0.96 ? 'bed' : 'stone', // prettier-ignore
      kind = far > 9.5 || ['bush', 'bed', 'stone'].includes(wish) ? wish : roll < 0.4 ? 'bush' : 'bed',
      where = `${kind}|${Math.floor((x + 200) / 75)},${Math.floor((z + 200) / 75)}`;
    if (shore && roll > 0.5) continue;
    if (!beds.has(where)) beds.set(where, []);
    beds.get(where).push({ x, y: y - 0.1, z, dx: Math.cos(i), dz: Math.sin(i), big: 0.8 + odd(i + 77) * 0.6 });
  }
  const shapes = {},
    make = { ...TREES, palm };
  beds.forEach((places, where) => {
    const kind = where.split('|')[0];
    if (!shapes[kind]) {
      const g = new Group();
      make[kind](stage.low, g);
      bake(g, stage.solid, stage.glow);
      shapes[kind] = stage.own(g.children[0].geometry);
    }
    many(stage, shapes[kind], kind === 'bed' ? stage.solid : leaves, places, kind !== 'bed');
  });
}
function palm(k, g) {
  k.hose(g, '#b98a5a', [[0, 0, 0], [0.2, 2, 0], [0.7, 4.2, 0]], [0.34, 0.26, 0.2], 6, 8); // prettier-ignore
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * TAU,
      [c, s] = [Math.cos(a), Math.sin(a)];
    k.hose(g, i % 2 ? '#3fae58' : '#57c25f', [[0.7, 4.2, 0], [0.7 + c * 1.1, 4.7, s * 1.1], [0.7 + c * 2.2, 3.7, s * 2.2]], [0.1, 0.3, 0.04], 6, 6); // prettier-ignore
  }
  for (let i = 0; i < 3; i += 1) k.ball(g, 0.2, '#8a5a34', 0.7 + Math.cos(i * 2.1) * 0.26, 4, Math.sin(i * 2.1) * 0.26);
}
// `taken`: [x, z, r], where something else stands already.
export function buildLand(stage, taken) {
  terrain(stage, { cell: 2.2, half: HALVES, middle: MID, heightAt, paint, sea: SEA, grass: TINT.grass[0] });
  sea(stage, SEA);
  taken.push([POND.x, POND.z, POND.r]);
  // Across from every stop the view stays open: from there he sees his car.
  STOPS.forEach((stop) => {
    const p = onStreet(stop.street, stopAt(stop, `${stop.street}+`), stop.side * -11);
    taken.push([p.x, p.z, 9]);
  });
  streets(stage);
  rings(stage);
  houses(stage, taken);
  lamps(stage, taken);
  woods(stage, taken);
  const clouds = skyline(stage),
    show = lights(stage);
  return (dt, light) => {
    clouds(dt);
    show(light);
  };
}
