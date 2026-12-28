import { CircleGeometry, Color, Group, Mesh, MeshStandardMaterial, PlaneGeometry, RingGeometry, TorusGeometry } from 'three';
import { bake, unbake } from '../../little/games/train/trainModels.js';
import { buildThing } from '../worldquest/questModels.js';
import { TAU } from '../worldquest/questKit.js';
import { CAR, LOOK, buildCar, skyMap } from './townModels.js';
import { ground as grain } from '../../shared/texture.js';

// The same "random" number every time for the same n.
export const odd = (n) => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};

// The land round the town: ground, ring road, garden, trees, hills, clouds and cars. It changes with every new town.
export function makeLand({ scene, air, low, solid, glow, light, make, own }) {
  let land = null,
    look = null;
  const inner = new Group(),
    cars = [];
  scene.add(inner);
  // Lets go of everything drawn for the old look.
  function clear() {
    if (!land) return;
    land.traverse((m) => {
      if (m.userData.own) {
        m.geometry.dispose();
        m.material.dispose();
      }
    });
    unbake(land);
    land.removeFromParent();
    inner.clear();
    scene.background?.dispose?.();
    land = null;
  }
  function dress(id) {
    if (look === id) return;
    look = id;
    const c = LOOK[id];
    clear();
    land = new Group();
    scene.background = skyMap(c.sky);
    scene.fog.color.set(c.sky[1]);
    air.groundColor.set(c.ring);
    const flat = (shape, colour, y, more) => {
      const m = new Mesh(shape, grain(own, new MeshStandardMaterial({ color: colour, roughness: 1, ...more })));
      m.rotation.x = -Math.PI / 2;
      m.position.y = y;
      m.receiveShadow = true;
      m.userData.own = true;
      land.add(m);
      return m;
    };
    flat(new CircleGeometry(300, 48), c.ground, -0.06);
    // Lighter and darker grass, so that the land is not one flat green.
    const shade = new Color();
    for (let i = 0; i < 46; i += 1) {
      const a = i * 2.39996,
        r = 15 + odd(i + 60) * 52,
        patch = flat(
          new CircleGeometry(1, 26),
          `#${shade
            .set(c.ground)
            .offsetHSL(0, 0, i % 2 ? 0.035 : -0.03)
            .getHexString()}`,
          -0.05 + i * 0.0006,
        );
      patch.position.x = Math.cos(a) * r;
      patch.position.z = Math.sin(a) * r;
      patch.scale.set(5 + odd(i + 3) * 8, 3.4 + odd(i + 5) * 5, 1);
    }
    flat(new RingGeometry(9.4, 13, 64), c.road, 0.03);
    flat(new RingGeometry(9.1, 9.4, 64), '#ffffff', 0.035);
    flat(new RingGeometry(13, 13.3, 64), '#ffffff', 0.035);
    flat(new CircleGeometry(9.1, 48), c.ring, 0.02);
    flat(new CircleGeometry(4.6, 40), c.middle, 0.05, { roughness: 0.2 });
    for (let i = 0; i < 16; i += 1) {
      const m = flat(new PlaneGeometry(1.5, 0.2), '#ffffff', 0.045),
        a = (i / 16) * TAU;
      m.position.set(Math.cos(a) * 11.2, 0.045, Math.sin(a) * 11.2);
      m.rotation.z = a + Math.PI / 2;
    }
    const wood = new Group(),
      made = new Map(),
      put = (id2, x, z, size, turn) => {
        if (!made.has(id2)) {
          const one = buildThing(low, id2);
          one.userData.wheels = undefined;
          made.set(id2, one);
        }
        const one = made.get(id2).clone();
        one.position.set(x, 0, z);
        one.scale.setScalar(size);
        one.rotation.y = turn;
        wood.add(one);
      };
    for (let i = 0; i < (light ? 60 : 100); i += 1) {
      const a = i * 2.39996,
        r = 30 + odd(i) * 62,
        z = Math.sin(a) * r;
      if (z > 26) continue;
      put(c.trees[i % 3], Math.cos(a) * r, z, 1.1 + odd(i + 9) * 0.9, a);
    }
    for (let i = 0; i < 24; i += 1) {
      const a = (i / 24) * TAU,
        hill = low.egg(wood, c.hill[i % 2], [Math.cos(a) * 182, -6, Math.sin(a) * 182], [70, 30 + odd(i) * 30, 70]);
      hill.castShadow = false;
    }
    for (let i = 0; i < 12; i += 1)
      for (let j = 0; j < 4; j += 1) {
        const a = (i / 12) * TAU,
          white = low.paint('#ffffff', true),
          x = j * 4 - 6;
        low.ball(
          wood,
          3.6,
          white,
          Math.cos(a) * 140 - Math.sin(a) * x,
          44 + odd(i) * 22 + Math.sin(j * 2),
          Math.sin(a) * 140 + Math.cos(a) * x,
        ).scale.y = 0.6;
      }
    land.add(bake(wood, solid, glow));
    scene.add(land);
    const garden = new Group(),
      spot = (id2, a, r, size) => {
        const one = buildThing(low, id2);
        one.userData.wheels = undefined;
        one.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
        one.scale.setScalar(size);
        garden.add(one);
      };
    for (let i = 0; i < 9; i += 1) spot(c.trees[i % 3], (i / 9) * TAU, 6.9, 0.7);
    // Kerbs on both sides of the road, and lamps along it.
    for (const r of [9.25, 13.15])
      low.put(garden, new TorusGeometry(r, 0.16, 6, 72), '#f4f6fb', 0, 0.06, 0).rotation.x = Math.PI / 2;
    for (let i = 0; i < 8; i += 1) {
      const a = ((i + 0.5) / 8) * TAU,
        [x, z] = [Math.cos(a), Math.sin(a)];
      low.drum(garden, 0.07, 0.1, 2.1, '#3b4a78', x * 8.6, 1.05, z * 8.6, 8);
      low.ball(garden, 0.24, low.paint('#fff0a8', true), x * 8.6, 2.2, z * 8.6);
      low.drum(garden, 0.2, 0.24, 0.1, '#3b4a78', x * 8.6, 2.42, z * 8.6, 10);
    }
    // Flowers round the water.
    for (let i = 0; i < 30; i += 1) {
      const a = (i / 30) * TAU;
      low.ball(
        garden,
        0.26,
        ['#ff6f91', '#ffd23c', '#ffffff', '#a77bff'][i % 4],
        Math.cos(a) * 5.05,
        0.16,
        Math.sin(a) * 5.05,
      ).scale.y = 0.75;
    }
    low.drum(garden, 1.1, 1.4, 0.5, '#ffffff', 0, 0.2, 0, 20);
    low.drum(garden, 0.3, 0.4, 1.6, '#ffffff', 0, 1, 0, 12);
    low.drum(garden, 0.8, 0.5, 0.24, '#ffffff', 0, 1.8, 0, 16);
    inner.add(bake(garden, solid, glow));
    cars.forEach(({ g }) => inner.add(g));
  }
  CAR.forEach((colour, i) => {
    const g = make((one) => buildCar(low, one, colour));
    cars.push({ g, a: i * 1.05, r: i % 2 ? 10.3 : 12.1, way: i % 2 ? 1 : -1, speed: 0.26 + odd(i) * 0.12 });
    inner.add(g);
  });
  // The cars go round the ring while he looks at the town: one more for every building.
  function drive(dt, shown, many, reduced) {
    inner.visible = shown;
    if (!shown) return;
    cars.forEach((car, i) => {
      car.g.visible = i <= many;
      if (!reduced) car.a += car.way * car.speed * dt;
      car.g.position.set(Math.cos(car.a) * car.r, 0.03, Math.sin(car.a) * car.r);
      car.g.rotation.y = -car.a - (car.way * Math.PI) / 2;
      car.g.scale.setScalar(1.2);
    });
  }
  return {
    dress,
    clear,
    drive,
    get look() {
      return look;
    },
  };
}

// A building site: smooth earth inside a kerb, a heap of sand, planks, bricks, two cones and a little sign.
export function buildSite(low, g, i) {
  low.drum(g, 4, 4.1, 0.2, '#e9edf5', 0, 0.04, 0, 32);
  low.drum(g, 3.72, 3.72, 0.06, '#d2a873', 0, 0.13, 0, 32);
  low.drum(g, 2.5, 2.5, 0.05, '#dfbb89', 0.2, 0.15, -0.2, 28);
  const s = i % 2 ? 1 : -1;
  low.egg(g, '#f0d08c', [s * 1.7, 0.18, -1.5], [2, 1.7, 1.7]);
  low.egg(g, '#f7dda0', [s * 0.8, 0.15, -1.9], [1.3, 0.9, 1.1]);
  for (let j = 0; j < 5; j += 1)
    low.box(
      g,
      1.9,
      0.14,
      0.3,
      j % 2 ? '#d99a52' : '#c98440',
      s * -1.7,
      0.24 + Math.floor(j / 2) * 0.15,
      -1.5 + (j % 2) * 0.36,
      0.03,
    );
  for (let j = 0; j < 6; j += 1)
    low.box(
      g,
      0.5,
      0.26,
      0.32,
      j % 2 ? '#e2574c' : '#f0695d',
      s * -1.9 + (j % 3) * 0.54,
      0.29 + Math.floor(j / 3) * 0.28,
      0.3,
      0.04,
    );
  for (const x of [-1.5, 1.5]) {
    low.box(g, 0.62, 0.08, 0.62, '#ff7a1f', x, 0.2, 2.2, 0.03);
    low.drum(g, 0.05, 0.25, 0.8, '#ff7a1f', x, 0.62, 2.2, 14);
    low.drum(g, 0.13, 0.175, 0.2, '#ffffff', x, 0.66, 2.2, 14);
  }
  return g;
}
