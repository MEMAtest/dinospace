import {
  BufferAttribute,
  BufferGeometry,
  CircleGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  Vector3,
} from 'three';
import { bake } from '../../little/games/train/trainModels.js';
import { TAU } from '../worldquest/questKit.js';
import { buildThing } from '../worldquest/questModels.js';
import { ground, wild } from '../../shared/texture.js';
import { odd } from './stage.js';

// A track that goes round and comes back to where it began. `s` is how far along it is.
// `rise(s)` is how high the ground is there.
export function makeLoop({ a, b, wobble = 4, start = Math.PI / 2, rise = () => 0 }) {
  const N = 900,
    list = [];
  let long = 0;
  const at = (i) => {
    const t = start + (i / N) * TAU,
      r = 1 + (wobble / a) * Math.sin(3 * t) + (wobble / a) * 0.5 * Math.sin(5 * t + 1);
    return [Math.cos(t) * a * r, Math.sin(t) * b * r];
  };
  for (let i = 0; i <= N; i += 1) {
    const [x, z] = at(i);
    if (i) long += Math.hypot(x - list[i - 1].x, z - list[i - 1].z);
    list.push({ x, z, s: long });
  }
  const spot = (s, side = 0, up = 0, out = new Vector3()) => {
    const d = ((s % long) + long) % long;
    let lo = 0,
      hi = N;
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (list[m].s <= d) lo = m;
      else hi = m;
    }
    const p = list[lo],
      q = list[hi],
      f = (d - p.s) / (q.s - p.s || 1),
      dx = (q.x - p.x) / (q.s - p.s || 1),
      dz = (q.z - p.z) / (q.s - p.s || 1);
    // `side` is to the right of somebody going along the track.
    out.set(p.x + (q.x - p.x) * f - dz * side, rise(d) + up, p.z + (q.z - p.z) * f + dx * side);
    out.dx = dx;
    out.dz = dz;
    return out;
  };
  return { long, spot };
}
// Turns a model that looks along +x the way the track goes.
export const along = (p) => Math.atan2(-p.dz, p.dx);

// Ground along the track between two places. `across` is its shape from left to right:
// a list of [how far to the side, how high], where the height may change along the way.
export function ribbon(stage, track, { from, to, across, colour, step = 0.9 }) {
  const n = Math.max(2, Math.round((to - from) / step)),
    wide = across.length,
    at = [],
    index = [];
  for (let i = 0; i <= n; i += 1) {
    const s = from + ((to - from) * i) / n;
    for (const [side, high] of across) {
      const p = track.spot(s, side);
      at.push(p.x, typeof high === 'function' ? high(s) : high, p.z);
    }
  }
  for (let i = 0; i < n; i += 1)
    for (let j = 0; j < wide - 1; j += 1) {
      const a = i * wide + j;
      index.push(a, a + 1, a + wide, a + 1, a + wide + 1, a + wide);
    }
  const g = stage.own(new BufferGeometry());
  g.setAttribute('position', new BufferAttribute(new Float32Array(at), 3));
  g.setIndex(index);
  g.computeVertexNormals();
  const m = new Mesh(g, ground(stage.own, stage.own(new MeshStandardMaterial({ color: colour, roughness: 1, side: 2 }))));
  m.receiveShadow = true;
  stage.scene.add(m);
  return m;
}
export function disc(stage, colour, x, y, z, w, d = w, more = {}) {
  const m = new Mesh(
    stage.own(new CircleGeometry(1, 48)),
    ground(stage.own, stage.own(new MeshStandardMaterial({ color: colour, roughness: 1, ...more }))),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, y, z);
  m.scale.set(w, d, 1);
  m.receiveShadow = true;
  stage.scene.add(m);
  return m;
}
export const water = (stage) => stage.own(new MeshStandardMaterial({ color: '#3fb8e8', roughness: 0.2, metalness: 0.05 }));
export function sheet(stage, material, w, d) {
  const m = new Mesh(stage.own(new PlaneGeometry(w, d)), material);
  m.rotation.x = -Math.PI / 2;
  m.receiveShadow = true;
  return m;
}

// ---- plants and stones, made from few triangles ---------------------------------------------
const GREENS = ['#2f9d4b', '#3fb257', '#57c25f', '#259067'];
export const PLANTS = Object.freeze({
  palm(k, g, seed) {
    const lean = (odd(seed) - 0.5) * 1.6,
      tall = 5 + odd(seed + 1) * 2.4;
    k.hose(
      g,
      '#a87848',
      [
        [0, 0, 0],
        [lean * 0.3, tall * 0.5, 0],
        [lean, tall, 0],
      ],
      [0.34, 0.24, 0.2],
      6,
      9,
    );
    for (let i = 0; i < 8; i += 1) {
      const t = (i / 8) * TAU,
        x = Math.cos(t),
        z = Math.sin(t);
      k.hose(
        g,
        GREENS[i % 3],
        [
          [lean, tall, 0],
          [lean + x * 1.3, tall + 0.7, z * 1.3],
          [lean + x * 2.7, tall - 0.55, z * 2.7],
        ],
        [0.16, 0.34, 0.03],
        5,
        9,
      );
    }
    for (let i = 0; i < 3; i += 1)
      k.ball(g, 0.24, '#8a5a34', lean + Math.cos(i * 2.1) * 0.32, tall - 0.22, Math.sin(i * 2.1) * 0.32);
  },
  giant(k, g, seed) {
    const tall = 7 + odd(seed) * 3;
    k.drum(g, 0.55, 0.95, tall, '#7d5a3c', 0, tall / 2, 0, 9);
    for (let i = 0; i < 5; i += 1)
      k.limb(g, '#7d5a3c', [0, 0.5, 0], [Math.cos(i * 1.26) * 1.7, 0, Math.sin(i * 1.26) * 1.7], 0.28);
    for (let i = 0; i < 7; i += 1) {
      const t = (i / 6) * TAU,
        r = i === 6 ? 0 : 2.1;
      k.egg(g, GREENS[i % 4], [Math.cos(t) * r, tall + (i === 6 ? 1.6 : 0.3 + (i % 2) * 0.5), Math.sin(t) * r], [4.1, 2.5, 4.1]);
    }
  },
  fern(k, g, seed) {
    for (let i = 0; i < 7; i += 1) {
      const t = (i / 7) * TAU + seed,
        r = 0.9 + odd(seed + i) * 0.4;
      k.hose(
        g,
        GREENS[i % 4],
        [
          [0, 0, 0],
          [Math.cos(t) * r * 0.55, 0.85, Math.sin(t) * r * 0.55],
          [Math.cos(t) * r * 1.25, 0.28, Math.sin(t) * r * 1.25],
        ],
        [0.06, 0.2, 0.02],
        4,
        6,
      );
    }
  },
  leaves(k, g, seed) {
    for (let i = 0; i < 5; i += 1) {
      const t = (i / 5) * TAU + seed;
      const leaf = k.egg(g, GREENS[(i + 1) % 4], [Math.cos(t) * 0.55, 0.62, Math.sin(t) * 0.55], [1.25, 0.1, 0.62], 0);
      leaf.rotation.set(0, -t, 0.55, 'YXZ');
    }
  },
  bloom(k, g, seed) {
    const colour = ['#ff5d8f', '#ffb02e', '#a76bff', '#ff7043'][Math.floor(odd(seed) * 4)];
    PLANTS.leaves(k, g, seed);
    for (let i = 0; i < 3; i += 1) {
      const x = Math.cos(i * 2.1 + seed) * 0.5,
        z = Math.sin(i * 2.1 + seed) * 0.5,
        y = 0.85 + i * 0.14;
      for (let j = 0; j < 5; j += 1) k.ball(g, 0.16, colour, x + Math.cos(j * 1.26) * 0.18, y, z + Math.sin(j * 1.26) * 0.18);
      k.ball(g, 0.13, '#fff3b0', x, y + 0.06, z);
    }
  },
  rock(k, g, seed) {
    k.rock(g, 0.8 + odd(seed) * 0.5, ['#9aa39a', '#8b9a8c', '#a8a498'][Math.floor(odd(seed + 2) * 3)], 0, 0.35, 0);
    k.rock(g, 0.5, '#8f9b90', 0.8, 0.2, 0.3);
    k.egg(g, '#6fb457', [0, 1.02 + odd(seed) * 0.3, 0], [1, 0.3, 0.9]);
  },
  mushroom(k, g, seed) {
    for (let i = 0; i < 3; i += 1) {
      const x = Math.cos(i * 2.1 + seed) * 0.5,
        z = Math.sin(i * 2.1 + seed) * 0.5,
        h = 0.5 + i * 0.24;
      k.drum(g, 0.1, 0.13, h, '#fff1d8', x, h / 2, z, 7);
      k.egg(g, i % 2 ? '#ff7a59' : '#e64a5e', [x, h + 0.02, z], [0.7, 0.42, 0.7]);
    }
  },
});
// Hills all round, and a volcano that smokes. Returns where the smoke comes from.
export function landOf(stage, { far = 190, hill = 60, volcano = [-70, -150], size = 1 } = {}) {
  const { low, solid, glow, scene } = stage,
    g = new Group();
  for (let i = 0; i < 30; i += 1) {
    const a = (i / 30) * TAU + 0.1;
    low.egg(
      g,
      ['#4fa858', '#3f9a5a', '#63b85a'][i % 3],
      [Math.cos(a) * far, -7, Math.sin(a) * far],
      [hill * 1.1, 30 + odd(i) * 30, hill * 1.1],
    ).castShadow = false;
  }
  const [x, z] = volcano;
  low
    .turned(
      g,
      'volcano',
      '#7a5b52',
      [
        [40, -4],
        [27, 14],
        [15, 34],
        [9, 47],
        [7.5, 48.5],
        [5, 45],
      ],
      18,
    )
    .position.set(x, 0, z);
  low
    .turned(
      g,
      'lava',
      low.paint('#ff7b2e', true),
      [
        [8, 46.6],
        [4, 46.9],
        [0, 47],
      ],
      12,
    )
    .position.set(x, 0, z);
  for (let i = 0; i < 4; i += 1) {
    const t = i * 1.7 + 0.6,
      run = 10 + (i % 3) * 7;
    low.hose(
      g,
      low.paint('#ff8a35', true),
      [
        [x + Math.cos(t) * 7.6, 48, z + Math.sin(t) * 7.6],
        [x + Math.cos(t) * 11, 42, z + Math.sin(t) * 11],
        [x + Math.cos(t) * (13 + run * 0.35), 42 - run, z + Math.sin(t) * (13 + run * 0.35)],
      ],
      [0.9, 1.2, 0.4],
      5,
      6,
    );
  }
  bake(g, solid, glow);
  g.children.forEach((m) => {
    m.castShadow = m.receiveShadow = false;
  });
  scene.add(g);
  for (let i = 0; i < 10; i += 1) {
    const cloud = new Group(),
      white = low.paint('#ffffff', true);
    for (let j = 0; j < 4; j += 1) low.ball(cloud, 2.4, white, j * 2.7 - 4, Math.sin(j * 2) * 0.8, 0).scale.y = 0.6;
    bake(cloud, solid, glow);
    const a = (i / 10) * TAU + 0.4;
    cloud.position.set(Math.cos(a) * 140, 48 + odd(i) * 18, Math.sin(a) * 140);
    cloud.rotation.y = -a + Math.PI / 2;
    cloud.scale.setScalar(1.7);
    scene.add(cloud);
  }
  return new Vector3(x, 49 * size, z);
}
// Plants a wood. `list` is [plant, x, z, size, seed]. It becomes a few big pieces, so it is quick to draw
// and what is behind the camera is not drawn at all.
// `more`: plants of its own that a world brings with it.
export function plant(stage, list, tile = 46, more = {}) {
  const { low, glow, scene } = stage,
    made = new Map(),
    beds = new Map(),
    solid = (stage.wild ??= wild(stage.own));
  list.forEach(([id, x, z, size, seed]) => {
    const kind = `${id}${Math.floor(odd(seed) * 3)}`;
    if (!made.has(kind)) {
      const g = new Group();
      const grow = more[id] ?? PLANTS[id];
      if (grow) grow(low, g, seed);
      else g.add(buildThing(low, id));
      made.set(kind, g);
    }
    const one = made.get(kind).clone(),
      where = `${Math.floor(x / tile)},${Math.floor(z / tile)}`;
    one.position.set(x, 0, z);
    one.scale.setScalar(size);
    one.rotation.y = seed * 2.4;
    if (!beds.has(where)) beds.set(where, new Group());
    beds.get(where).add(one);
  });
  return [...beds.values()].map((bed) => {
    bake(bed, solid, glow);
    scene.add(bed);
    return bed;
  });
}
