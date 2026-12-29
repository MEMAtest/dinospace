import { BufferAttribute, BufferGeometry, Color, DoubleSide, Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, PlaneGeometry, Quaternion, Vector3 } from 'three'; // prettier-ignore
import { bake } from '../../little/games/train/trainModels.js';
import { ground } from '../../shared/texture.js';
import { clamp, lerp, odd, smooth } from '../dinos/stage.js';
import { TAU } from '../worldquest/questKit.js';
import { BRIDGES, LAKE, LINE_IDS, MAP, PEAK, RIVER, SEA, STOPS, TUNNEL, bridgeAt, inTunnel, spot, stopAt } from './railMap.js';
import { ROAD } from './roads.js';
import { GAUGE, GOLD, STEEL } from './trainModels.js';

// The island of the Big Railway: hills, sea, lake and river, and the line itself with its bridges and its tunnel.
export const GROUND = -0.34; // where the grass is beside the rails, whose top is y = 0
const CELL = 2.4,
  HALF = [196, 172], // how far the land is drawn to each side
  MIDDLE = [-10, 6];

const ripple = (x, z) => Math.sin(x * 0.043 + 1.3) * Math.cos(z * 0.051) + 0.5 * Math.sin(x * 0.11 + z * 0.07);
// How far a place is from the coast. More than 0 is land.
function inland(x, z) {
  const a = Math.atan2(z - MIDDLE[1], x - MIDDLE[0]),
    far = Math.hypot((x - MIDDLE[0]) / 162, (z - MIDDLE[1]) / 143),
    wave = 1 + 0.035 * Math.sin(3 * a + 0.6) + 0.022 * Math.sin(7 * a + 2);
  // A square with very round corners.
  const c = Math.cos(a),
    s = Math.sin(a),
    square = 1 / Math.pow(Math.abs(c) ** 3.4 + Math.abs(s) ** 3.4, 1 / 3.4);
  return (Math.min(1.1, square) * wave - far) * 140;
}
const toLine = (x, z, [ax, az], [bx, bz]) => {
  const dx = bx - ax,
    dz = bz - az,
    t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1);
  return { far: Math.hypot(x - ax - dx * t, z - az - dz * t), t };
};
// The bay that the hanging bridge goes over, and the harbour, cut into the coast.
const BAY = [[182, 24], [118, 16]]; // prettier-ignore
const PORT = [[-215, 20], [-178, 20]]; // prettier-ignore
const cut = (h, far, wide, deep, soft = 7) =>
  Math.min(h, lerp(deep, Math.max(h, deep), smooth(clamp((far - wide) / soft, 0, 1))));
// The land before the line was laid.
export function wildHeight(x, z) {
  const coast = inland(x, z);
  let h = GROUND + 0.02 + Math.max(0, ripple(x, z)) * 0.5 * smooth(clamp((coast - 12) / 30, 0, 1));
  h = lerp(-7, h, smooth(clamp((coast + 14) / 17, 0, 1)));
  const far = Math.hypot(x - PEAK.x, z - PEAK.z),
    up = clamp(1 - far / (PEAK.r * (1 + 0.1 * Math.sin(Math.atan2(z - PEAK.z, x - PEAK.x) * 5))), 0, 1);
  h += PEAK.high * up ** 1.45 + up * ripple(x * 3.4, z * 3.4) * 3;
  h = cut(h, Math.hypot(x - LAKE.x, (z - LAKE.z) * 1.15), LAKE.r - 5, -4.5);
  for (let i = 0; i < RIVER.length - 1; i += 1) h = cut(h, toLine(x, z, RIVER[i], RIVER[i + 1]).far, 2.6, -3, 4.5);
  h = cut(h, toLine(x, z, ...BAY).far, 14, -6, 9);
  return cut(h, toLine(x, z, ...PORT).far, 17, -6, 6);
}
// Which bit of line is near? Kept in boxes, so that asking for a hundred thousand places is quick.
const BOX = 12,
  near = new Map(),
  boxOf = (x, z) => `${Math.floor(x / BOX)},${Math.floor(z / BOX)}`;
const lay = (x, z, y, wide) => {
  const id = boxOf(x, z);
  if (!near.has(id)) near.set(id, []);
  near.get(id).push([x, z, y, wide]);
};
LINE_IDS.filter((id) => id !== 'sky').forEach((id) => {
  for (let s = 0; s <= MAP[id].long; s += 1.5) {
    if (bridgeAt(id, s) || inTunnel(id, s, -3)) continue;
    const p = spot(id, s);
    lay(p.x, p.z, p.y + GROUND, 5.2);
  }
});
ROAD.list.forEach(([x, z], i) => {
  if (!(i % 2)) lay(x, z, GROUND, 4.4);
});
// The land with the line in it: flat beside the rails, and a slope from there.
export function heightAt(x, z) {
  let h = wildHeight(x, z),
    best = null;
  const bx = Math.floor(x / BOX),
    bz = Math.floor(z / BOX);
  for (let i = -1; i <= 1; i += 1)
    for (let j = -1; j <= 1; j += 1)
      for (const one of near.get(`${bx + i},${bz + j}`) ?? []) {
        const far = Math.max(0, Math.hypot(x - one[0], z - one[1]) - one[3]);
        // Where two lines come together the lower one counts, so that no grass lies over its rails.
        if (!best || far < best[0] || (far === best[0] && one[2] < best[1])) best = [far, one[2]];
      }
  if (best) h = lerp(best[1], h, smooth(clamp(best[0] / 6.5, 0, 1)));
  return h;
}
// How far it is to the nearest rail or road. Trees and houses ask this.
export function clearOf(x, z) {
  let far = 12;
  const bx = Math.floor(x / BOX),
    bz = Math.floor(z / BOX);
  for (let i = -1; i <= 1; i += 1)
    for (let j = -1; j <= 1; j += 1)
      for (const one of near.get(`${bx + i},${bz + j}`) ?? []) far = Math.min(far, Math.hypot(x - one[0], z - one[1]));
  return far;
}

const TINT = { grass: ['#86cf62', '#6fbd55', '#9ad96f'], sand: '#f0d79a', rock: '#a99a8c', high: '#8d8a92', snow: '#ffffff', bed: '#d9c48c' }; // prettier-ignore
const pick = (c, x, z, h, steep) => {
  if (h < SEA + 0.35) return c.set(TINT.bed);
  if (h < -0.75) return c.set(TINT.sand);
  if (h > 24 + ripple(x * 4, z * 4) * 2) return c.set(TINT.snow);
  if (steep > 0.95 || h > 19) return c.set(h > 13 ? TINT.high : TINT.rock);
  return c
    .set(TINT.grass[0])
    .lerp(new Color(TINT.grass[ripple(x * 2, z * 2) > 0 ? 1 : 2]), Math.min(1, Math.abs(ripple(x * 2, z * 2)) * 0.7));
};
function island(stage) {
  const nx = Math.ceil((HALF[0] * 2) / CELL),
    nz = Math.ceil((HALF[1] * 2) / CELL),
    at = new Float32Array((nx + 1) * (nz + 1) * 3),
    colour = new Float32Array(at.length),
    index = [],
    c = new Color();
  let n = 0;
  for (let j = 0; j <= nz; j += 1)
    for (let i = 0; i <= nx; i += 1) {
      const x = MIDDLE[0] - HALF[0] + i * CELL,
        z = MIDDLE[1] - HALF[1] + j * CELL;
      at.set([x, heightAt(x, z), z], n);
      n += 3;
    }
  const high = (i, j) => at[(Math.min(nz, Math.max(0, j)) * (nx + 1) + Math.min(nx, Math.max(0, i))) * 3 + 1];
  n = 0;
  for (let j = 0; j <= nz; j += 1)
    for (let i = 0; i <= nx; i += 1) {
      const steep = Math.hypot(high(i + 1, j) - high(i - 1, j), high(i, j + 1) - high(i, j - 1)) / (2 * CELL);
      pick(c, at[n], at[n + 2], at[n + 1], steep).toArray(colour, n);
      n += 3;
    }
  for (let j = 0; j < nz; j += 1)
    for (let i = 0; i < nx; i += 1) {
      const a = j * (nx + 1) + i,
        b = a + 1,
        d = a + nx + 1;
      // What lies deep under the sea is never seen.
      if (Math.max(at[a * 3 + 1], at[b * 3 + 1], at[d * 3 + 1], at[(d + 1) * 3 + 1]) < SEA - 3) continue;
      index.push(a, d, b, b, d, d + 1);
    }
  const g = stage.own(new BufferGeometry());
  g.setAttribute('position', new BufferAttribute(at, 3));
  g.setAttribute('color', new BufferAttribute(colour, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  const m = new Mesh(g, ground(stage.own, stage.own(new MeshStandardMaterial({ vertexColors: true, roughness: 1 })), new Color('#86cf62'))); // prettier-ignore
  m.receiveShadow = true;
  stage.scene.add(m);
  return m;
}
function sea(stage) {
  const deep = stage.own(new MeshStandardMaterial({ color: '#35b4ea', roughness: 0.16, metalness: 0.05, transparent: true, opacity: 0.86 })), // prettier-ignore
    m = new Mesh(stage.own(new PlaneGeometry(1400, 1400)), deep);
  m.rotation.x = -Math.PI / 2;
  m.position.y = SEA;
  stage.scene.add(m);
  return m;
}

// ---- the line -----------------------------------------------------------------------------------------------------------
// A band along a line: `shape` is [side, up] from left to right.
export function band(line, from, to, shape, step = 1.1) {
  const n = Math.max(1, Math.ceil((to - from) / step)),
    wide = shape.length,
    at = [],
    index = [];
  for (let i = 0; i <= n; i += 1) {
    const s = from + ((to - from) * i) / n;
    for (const [side, up] of shape) {
      const p = spot(line, s, side, up);
      at.push(p.x, p.y, p.z);
    }
  }
  for (let i = 0; i < n; i += 1)
    for (let j = 0; j < wide - 1; j += 1) {
      const a = i * wide + j;
      index.push(a, a + 1, a + wide, a + 1, a + wide + 1, a + wide);
    }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(at), 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
export const bandMesh = (stage, geometry, colour, more = {}) => {
  const m = new Mesh(stage.own(geometry), stage.own(new MeshStandardMaterial({ color: colour, roughness: 0.9, side: DoubleSide, ...more }))); // prettier-ignore
  m.receiveShadow = true;
  stage.scene.add(m);
  return m;
};
const PIECE = 70; // so that what is behind the camera is not drawn
const pieces = (long) => {
  const n = Math.ceil(long / PIECE);
  return Array.from({ length: n }, (_, i) => [(i * long) / n, ((i + 1) * long) / n]);
};
// Many of the same thing along the line, drawn at once.
export function many(stage, geometry, material, places, shadow = false) {
  const m = new InstancedMesh(geometry, material, places.length),
    m4 = new Matrix4(),
    turn = new Quaternion(),
    up = new Vector3(0, 1, 0),
    size = new Vector3(1, 1, 1),
    at = new Vector3();
  places.forEach(({ x, y, z, dx, dz, climb = 0, big = 1 }, i) => {
    turn.setFromAxisAngle(up, Math.atan2(-dz, dx));
    if (climb) turn.multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), climb));
    m.setMatrixAt(i, m4.compose(at.set(x, y, z), turn, size.setScalar(big)));
  });
  m.computeBoundingSphere();
  m.castShadow = shadow;
  m.receiveShadow = true;
  stage.scene.add(m);
  return m;
}
const lump = (stage, build) => {
  const g = new Group();
  build(stage.low, g);
  bake(g, stage.solid, stage.glow);
  return g;
};
function rails(stage) {
  const { low, solid } = stage,
    wood = low.shape('sleeper', () => {
      const g = lump(stage, (k, q) => k.pane(q, 0.42, 0.12, 2.2, '#8b6242', 0, -0.17, 0)).children[0].geometry;
      return g;
    }),
    steel = stage.own(new MeshStandardMaterial({ color: STEEL, roughness: 0.28, metalness: 0.5, side: DoubleSide })),
    stones = '#c9c2b4',
    r = GAUGE,
    t = 0.07;
  LINE_IDS.filter((id) => id !== 'sky').forEach((id) => {
    pieces(MAP[id].long).forEach(([from, to]) => {
      const bed = band(id, from, to, [[-2.2, GROUND - 0.05], [-1.5, -0.2], [1.5, -0.2], [2.2, GROUND - 0.05]]); // prettier-ignore
      ground(stage.own, bandMesh(stage, bed, stones, { roughness: 1 }).material);
      for (const side of [-r, r]) {
        const rail = new Mesh(stage.own(band(id, from, to, [[side - t, -0.14], [side - t, 0], [side + t, 0], [side + t, -0.14]], 0.9)), steel); // prettier-ignore
        rail.receiveShadow = true;
        stage.scene.add(rail);
      }
      const list = [];
      for (let s = from + 0.5; s < to; s += 1) list.push(spot(id, s));
      many(stage, wood, solid, list);
    });
  });
  // The ladder between the rails, where it goes up the mountain.
  const { long } = MAP.peak,
    teeth = [],
    tooth = low.shape('tooth', () => lump(stage, (k, q) => k.pane(q, 0.2, 0.16, 0.3, GOLD, 0, -0.03, 0)).children[0].geometry);
  for (let s = 6; s < long - 14; s += 0.42) teeth.push(spot('peak', s));
  many(stage, tooth, solid, teeth);
}
// Posts with a wire, for the trains that run on electricity.
export const WIRE = 4.35;
function wires(stage) {
  const { low, solid } = stage,
    post = low.shape(
      'wire-post',
      () =>
        lump(stage, (k, g) => {
          k.drum(g, 0.09, 0.13, 5.2, '#7f8db0', 0, 2.2, 2.7, 8);
          k.pane(g, 0.09, 0.09, 2.9, '#7f8db0', 0, WIRE + 0.42, 1.35);
          k.pane(g, 0.07, 0.4, 0.07, '#e8745a', 0, WIRE + 0.2, 0);
          k.ball(g, 0.14, GOLD, 0, 4.86, 2.7);
        }).children[0].geometry,
    ),
    line = stage.own(new MeshStandardMaterial({ color: '#4a5678', roughness: 0.6, side: DoubleSide }));
  LINE_IDS.filter((id) => id !== 'sky').forEach((id) => {
    const { long } = MAP[id],
      n = Math.round(long / 15),
      posts = [];
    for (let i = 0; i < n; i += 1) {
      const s = ((i + 0.5) * long) / n;
      const at = spot(id, s),
        foot = spot(id, s, 2.7);
      // Nor beside the front of a train that is looked at from this side.
      if (STOPS.some((one) => one.line === id && one.side < 0 && s > stopAt(one) - 7 && s < stopAt(one) + 9)) continue;
      if (inTunnel(id, s, 1) || EYES.some(({ x, z }) => Math.hypot(foot.x - x, foot.z - z) < 7)) continue;
      posts.push(at);
    }
    many(stage, post, solid, posts);
    pieces(long).forEach(([from, to]) => {
      for (const shape of [[[-0.025, WIRE], [0.025, WIRE]], [[0, WIRE - 0.025], [0, WIRE + 0.025]]]) stage.scene.add(new Mesh(stage.own(band(id, from, to, shape, 2)), line)); // prettier-ignore
    });
  });
}

// ---- bridges, the tunnel and the line in the sky ----------------------------------------------------------------------------
function bridges(stage) {
  const { low, solid, glow, scene } = stage;
  BRIDGES.forEach(({ line, from, to, kind }) => {
    const g = new Group(),
      at = (s, side = 0, up = 0) => {
        const p = spot(line, s, side, up);
        return [p.x, p.y, p.z];
      },
      long = to - from,
      red = '#e0453f',
      deck = { hanging: red, arch: '#7f8db0', viaduct: '#c98a62' }[kind];
    // The floor, and a rail to hold on to.
    const floor = band(line, from - 1, to + 1, [[-2.5, -0.22], [-2.5, -0.95], [2.5, -0.95], [2.5, -0.22], [-2.5, -0.22]], 1.4); // prettier-ignore
    bandMesh(stage, floor, deck);
    for (let s = from; s <= to; s += 3) for (const side of [-2.4, 2.4]) low.limb(g, kind === 'viaduct' ? '#e8b48c' : '#ffffff', at(s, side, -0.2), at(s, side, 0.75), 0.07); // prettier-ignore
    for (const side of [-2.4, 2.4])
      for (let s = from; s < to - 0.1; s += 3) low.limb(g, kind === 'viaduct' ? '#e8b48c' : '#ffffff', at(s, side, 0.75), at(Math.min(to, s + 3), side, 0.75), 0.06); // prettier-ignore
    if (kind === 'hanging') {
      const towers = [from + long * 0.2, to - long * 0.2],
        high = 15;
      towers.forEach((s) => {
        for (const side of [-3.1, 3.1]) {
          low.limb(g, red, at(s, side, -9), at(s, side, high), 0.5);
          low.ball(g, 0.66, GOLD, ...at(s, side, high + 0.5));
        }
        for (const up of [6.6, 11, 14.4]) low.limb(g, red, at(s, -3.1, up), at(s, 3.1, up), 0.34);
      });
      // The cables: from the ground over both towers, and thin ones down to the floor.
      const curve = (s) => {
        const [a, b] = towers;
        if (s < a) return lerp(0, high, smooth((s - from) / (a - from)) * 0.5 + ((s - from) / (a - from)) * 0.5);
        if (s > b) return lerp(0, high, smooth((to - s) / (to - b)) * 0.5 + ((to - s) / (to - b)) * 0.5);
        const t = (s - a) / (b - a);
        return high - (high - 2.2) * 4 * t * (1 - t);
      };
      for (const side of [-3.1, 3.1])
        for (let s = from; s < to - 0.2; s += 1.6) {
          low.limb(g, '#fff1cf', at(s, side, curve(s)), at(Math.min(to, s + 1.6), side, curve(Math.min(to, s + 1.6))), 0.13);
          if (curve(s) > 1.2) low.limb(g, '#fff1cf', at(s, side, curve(s)), at(s, side * 0.82, -0.3), 0.045);
        }
    }
    if (kind === 'arch')
      for (const side of [-2.7, 2.7]) {
        const n = 16,
          up = (i) => -3.4 + Math.sin((i / n) * Math.PI) * 11.5;
        for (let i = 0; i < n; i += 1) {
          low.limb(g, '#5f7fd8', at(from + (long * i) / n, side, up(i)), at(from + (long * (i + 1)) / n, side, up(i + 1)), 0.3);
          if (i && up(i) > 0.4) low.limb(g, '#dfe7ff', at(from + (long * i) / n, side, up(i)), at(from + (long * i) / n, side, -0.3), 0.08); // prettier-ignore
        }
      }
    // Legs that stand on the ground, with round arches between them.
    if (kind === 'viaduct')
      for (let s = from + 3; s < to; s += 6) {
        const [x, y, z] = at(s),
          foot = Math.max(-5, wildHeight(x, z)) - 1,
          tall = y - 0.9 - foot;
        if (tall < 0.6) continue;
        const { dx, dz } = spot(line, s),
          leg = low.pane(g, 1.3, tall, 3.8, '#d79a72', x, foot + tall / 2, z);
        leg.rotation.y = Math.atan2(-dz, dx);
        const top = low.pane(g, 2.6, 0.8, 4.4, '#e8b48c', x, y - 1.2, z);
        top.rotation.y = leg.rotation.y;
      }
    bake(g, solid, glow);
    scene.add(g);
  });
}
function tunnel(stage) {
  const { low, solid, glow, scene } = stage,
    { line, from, to } = TUNNEL,
    ring = Array.from({ length: 13 }, (_, i) => {
      const a = Math.PI * (1.12 - (i / 12) * 1.24);
      return [Math.cos(a) * 3.7, Math.max(-0.4, 1.3 + Math.sin(a) * 4.1)];
    }),
    walls = bandMesh(stage, band(line, from, to, ring, 1.6), '#8d7f86', { emissive: '#3a3040' });
  walls.receiveShadow = false;
  // Its own floor, so that no water or grass comes in.
  bandMesh(stage, band(line, from - 2, to + 2, [[-3.9, -0.36], [3.9, -0.36]], 1.6), '#8f8580', { emissive: '#2c2430' }); // prettier-ignore
  const g = new Group();
  for (let s = from + 5; s < to - 2; s += 7)
    for (const side of [-3.2, 3.2]) {
      const p = spot(line, s, side, 3.3);
      low.ball(g, 0.26, low.paint('#ffe48a', true), p.x, p.y, p.z);
    }
  // A stone gate at each end.
  for (const s of [from, to]) {
    const gate = new Group(),
      p = spot(line, s);
    for (let i = 0; i < 13; i += 1) {
      const a = Math.PI * (1.06 - (i / 12) * 1.12),
        stone = low.box(gate, 1.5, 1.35, 1.08, i % 2 ? '#d8cbbb' : '#c3b3a1', 0, 1.3 + Math.sin(a) * 4.5, Math.cos(a) * 4.1, 0.1);
      stone.rotation.x = -(a - Math.PI / 2);
    }
    low.box(gate, 1.7, 1.3, 1.1, GOLD, 0, 6, 0, 0.12);
    for (const side of [-1, 1]) low.box(gate, 1.3, 6.4, 3.4, '#a7988c', 0, 1.8, side * 6.4, 0.3);
    low.box(gate, 1.3, 2, 9.6, '#a7988c', 0, 7, 0, 0.3);
    gate.position.set(p.x, 0, p.z);
    gate.rotation.y = Math.atan2(-p.dz, p.dx);
    g.add(gate);
  }
  bake(g, solid, glow);
  scene.add(g);
}
// Is this between a stop and the one who looks at it?
const EYES = STOPS.flatMap((stop) => [10.5, 14.5].map((far) => spot(stop.line, stopAt(stop) + 8.5, stop.side * -far)));
const inTheWay = ({ x, z }) =>
  STOPS.some((stop) => {
    const s = stopAt(stop),
      a = spot(stop.line, s - 9),
      b = spot(stop.line, s + 8.5, stop.side * -15),
      t = Math.max(0, Math.min(1, ((x - a.x) * (b.x - a.x) + (z - a.z) * (b.z - a.z)) / ((b.x - a.x) ** 2 + (b.z - a.z) ** 2)));
    return Math.hypot(x - a.x - (b.x - a.x) * t, z - a.z - (b.z - a.z) * t) < 7;
  });
function skyLine(stage) {
  const { low, solid, glow, scene } = stage,
    { long } = MAP.sky,
    g = new Group();
  pieces(long).forEach(([from, to]) => {
    bandMesh(stage, band('sky', from, to, [[-0.95, -0.12], [-0.95, -0.7], [-0.4, -1.2], [0.4, -1.2], [0.95, -0.7], [0.95, -0.12], [-0.95, -0.12]], 1.2), '#eef2ff', { roughness: 0.5 }); // prettier-ignore
    for (const side of [-0.98, 0.98]) bandMesh(stage, band('sky', from, to, [[side, -0.2], [side, -0.42]], 1.2), '#5ff2ff', { emissive: '#1fb4d8' }); // prettier-ignore
  });
  for (let s = 6; s < long; s += 14) {
    const p = spot('sky', s),
      foot = Math.max(SEA - 2, heightAt(p.x, p.z));
    // Never in the middle of a line or a road.
    if (clearOf(p.x, p.z) < 4.4 || inTheWay(p)) continue;
    low.drum(g, 0.42, 0.62, p.y - 1.1 - foot, '#dfe6fb', p.x, (p.y - 1.1 + foot) / 2, p.z, 14);
    low.drum(g, 1.1, 0.5, 0.8, '#c5d0f2', p.x, p.y - 1.5, p.z, 16);
  }
  bake(g, solid, glow);
  scene.add(g);
}
// The water that falls from the mountain. It moves in `tick`.
function falls(stage) {
  const { low, glow, solid, scene } = stage,
    [top] = RIVER,
    drops = [],
    way = new Vector3(top[0] - PEAK.x, 0, top[1] - PEAK.z).normalize();
  for (let i = 0; i < 26; i += 1) {
    const g = new Group();
    low.egg(g, low.paint(i % 3 ? '#d9f6ff' : '#8fdcff', true), [0, 0, 0], [1.5, 2.2, 1.5]);
    bake(g, solid, glow);
    g.userData.t = i / 26;
    g.userData.off = (odd(i) - 0.5) * 3.4;
    scene.add(g);
    drops.push(g);
  }
  const side = new Vector3(-way.z, 0, way.x);
  return (dt) =>
    drops.forEach((g) => {
      g.userData.t = (g.userData.t + dt * 0.42) % 1;
      const t = g.userData.t,
        back = (1 - t) * 13,
        x = top[0] - way.x * back + side.x * g.userData.off,
        z = top[1] - way.z * back + side.z * g.userData.off;
      g.position.set(x, Math.max(SEA, heightAt(x, z)) + 0.4, z);
      g.scale.setScalar(0.7 + 0.5 * Math.sin(t * Math.PI));
    });
}
// Clouds, and hills far away over the sea.
function far(stage) {
  const { low, solid, glow, scene } = stage,
    g = new Group();
  for (let i = 0; i < 18; i += 1) {
    const a = (i / 18) * TAU + odd(i) * 0.2,
      r = 330 + odd(i + 4) * 40;
    low.egg(g, ['#7fc6a4', '#8fd0b4', '#72b99a'][i % 3], [Math.cos(a) * r, -4, Math.sin(a) * r], [120 + odd(i + 8) * 50, 34 + odd(i + 2) * 40, 90]).castShadow = false; // prettier-ignore
  }
  bake(g, solid, glow);
  scene.add(g);
  const clouds = Array.from({ length: 12 }, (_, i) => {
    const cloud = new Group();
    for (let j = 0; j < 5; j += 1) low.ball(cloud, 2.4, low.paint('#ffffff', true), j * 2.5 - 5, Math.sin(j * 2 + i) * 0.8, odd(i + j) * 1.6).scale.y = 0.66; // prettier-ignore
    bake(cloud, solid, glow);
    cloud.position.set((odd(i) - 0.5) * 380, 46 + odd(i + 3) * 26, (odd(i + 7) - 0.5) * 340);
    cloud.scale.setScalar(1.3 + odd(i + 5));
    scene.add(cloud);
    return cloud;
  });
  return (dt) =>
    clouds.forEach((cloud) => {
      cloud.position.x += dt * 0.9;
      if (cloud.position.x > 210) cloud.position.x = -210;
    });
}

export function buildLand(stage) {
  island(stage);
  sea(stage);
  rails(stage);
  wires(stage);
  bridges(stage);
  tunnel(stage);
  skyLine(stage);
  const jobs = [falls(stage), far(stage)];
  return (dt) => jobs.forEach((run) => run(dt));
}
