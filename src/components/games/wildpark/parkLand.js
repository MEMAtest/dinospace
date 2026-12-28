import { BufferAttribute, BufferGeometry, CircleGeometry, Group, Mesh, MeshStandardMaterial } from 'three';
import { bake } from '../../little/games/train/trainModels.js';
import { buildThing } from '../worldquest/questModels.js';
import { TAU } from '../worldquest/questKit.js';
import { LOOP, buildFlowers, buildGate, buildHut, odd } from './parkModels.js';
import { ground as grain } from '../../shared/texture.js';

const WIDE = 2.7; // the road
// Everything around the homes: the road, the lake, the woods, the hut and the gate.
export function buildLand({ scene, k, low, own, solid, glow, light, road }) {
  const gap = road.long / LOOP.homes;
  // ---- the land ------------------------------------------------------------------------------
  const paint = (colour, more) => grain(own, own(new MeshStandardMaterial({ color: colour, roughness: 1, ...more })));
  const flat = (shape, colour, x, y, z, more) => {
    const m = new Mesh(own(shape), paint(colour, more));
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    m.receiveShadow = true;
    scene.add(m);
    return m;
  };
  flat(new CircleGeometry(300, 48), '#86cb58', 0, -0.06, 0);
  function ribbon(from, to, y, colour) {
    const n = 360,
      at = [],
      index = [];
    for (let i = 0; i <= n; i += 1)
      for (const side of [from, to]) {
        const p = road.spot((i / n) * road.long, side);
        at.push(p.x, y, p.z);
      }
    for (let i = 0; i < n; i += 1) {
      const a = i * 2;
      index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    const g = own(new BufferGeometry());
    g.setAttribute('position', new BufferAttribute(new Float32Array(at), 3));
    g.setIndex(index);
    g.computeVertexNormals();
    const m = new Mesh(g, paint(colour, { side: 2 }));
    m.receiveShadow = true;
    scene.add(m);
  }
  ribbon(-WIDE - 0.5, WIDE + 0.5, 0.02, '#c79a63');
  ribbon(-WIDE, WIDE, 0.05, '#ecd2a0');
  const lake = flat(new CircleGeometry(1, 48), '#57bdf0', -13, 0.05, 2, { roughness: 0.25 });
  lake.scale.set(10.5, 8, 1);
  const shore = flat(new CircleGeometry(1, 48), '#f3dfa8', -13, 0.02, 2);
  shore.scale.set(11.6, 9.1, 1);
  const hutAt = [13, 0, 1],
    hut = bake(
      (() => {
        const g = new Group();
        buildHut(k, g);
        return g;
      })(),
      solid,
      glow,
    );
  hut.position.set(...hutAt);
  hut.scale.setScalar(1.9);
  scene.add(hut);
  const wood = new Group();
  {
    const made = new Map(),
      put = (id, x, z, size, turn) => {
        if (!made.has(id)) {
          const one = buildThing(low, id);
          one.userData.wheels = undefined;
          made.set(id, one);
        }
        const one = made.get(id).clone();
        one.position.set(x, 0, z);
        one.scale.setScalar(size);
        one.rotation.y = turn;
        wood.add(one);
      };
    for (let i = 0; i < (light ? 70 : 110); i += 1) {
      const a = i * 2.39996,
        r = 1.62 + odd(i) * 1.5;
      put(
        ['oak', 'pine', 'acacia', 'oak', 'bigtree', 'sakura'][i % 6],
        Math.cos(a) * LOOP.a * r,
        Math.sin(a) * (LOOP.b + 8) * r,
        1 + odd(i + 9) * 0.8,
        a,
      );
    }
    for (let i = 0; i < 40; i += 1) {
      const a = i * 2.39996,
        r = 0.28 + odd(i + 40) * 0.42,
        x = Math.cos(a) * LOOP.a * r,
        z = Math.sin(a) * LOOP.b * r;
      if (Math.hypot((x + 13) / 13, (z - 2) / 10.5) < 1 || Math.hypot(x - 13, z - 1) < 9) continue;
      put(['oak', 'fern', 'sakura', 'stone', 'pine'][i % 5], x, z, 0.8 + odd(i) * 0.5, a);
    }
    for (let i = 0; i < LOOP.homes; i += 1) {
      const p = road.spot((i + 0.5) * gap, 10 + odd(i) * 2);
      put(['oak', 'pine', 'sakura'][i % 3], p.x, p.z, 0.95, i);
      const q = road.spot((i + 0.5) * gap, 5);
      put('fern', q.x, q.z, 0.8, i);
    }
    for (let i = 0; i < 44; i += 1) {
      const p = road.spot((i / 44) * road.long, i % 2 ? -4.6 - odd(i) : 4.3);
      if (
        Array.from({ length: LOOP.homes }, (_, n) => road.spot(((n + 0.02) * road.long) / LOOP.homes, LOOP.out)).some(
          (at) => Math.hypot(at.x - p.x, at.z - p.z) < 10.5,
        )
      )
        continue;
      const bed = new Group();
      buildFlowers(low, bed, i);
      bed.position.set(p.x, 0, p.z);
      bed.rotation.y = i;
      wood.add(bed);
    }
    for (let i = 0; i < 26; i += 1) {
      const a = (i / 26) * TAU,
        hill = low.egg(
          wood,
          ['#79bd52', '#6fb34f', '#8acb62'][i % 3],
          [Math.cos(a) * 178, -6, Math.sin(a) * 168],
          [62, 34 + odd(i) * 26, 62],
        );
      hill.castShadow = false;
    }
    bake(wood, solid, glow);
    scene.add(wood);
    made.clear();
  }
  for (let i = 0; i < 12; i += 1) {
    const cloud = new Group(),
      white = low.paint('#ffffff', true);
    for (let j = 0; j < 4; j += 1) low.ball(cloud, 2.4, white, j * 2.7 - 4, Math.sin(j * 2) * 0.8, 0).scale.y = 0.6;
    bake(cloud, solid, glow);
    const a = (i / 12) * TAU;
    cloud.position.set(Math.cos(a) * 130, 40 + odd(i) * 16, Math.sin(a) * 130);
    cloud.rotation.y = -a + Math.PI / 2;
    cloud.scale.setScalar(1.7);
    scene.add(cloud);
  }
  const gate = bake(
    (() => {
      const g = new Group();
      buildGate(k, g);
      return g;
    })(),
    solid,
    glow,
  );
  {
    const p = road.spot(gap * 11.5 - 7);
    gate.position.set(p.x, 0, p.z);
    gate.rotation.y = Math.atan2(p.dx, p.dz);
    gate.scale.set(1.15, 1.5, 1);
    scene.add(gate);
  }

  return { hutAt, hut, wood, gate };
}
