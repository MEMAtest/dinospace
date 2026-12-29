import { Group } from 'three';
import { bake } from '../../little/games/train/trainModels.js';
import { CAR, buildCar } from '../town/townModels.js';
import { GROUND } from './railLand.js';
import { SEA } from './railMap.js';
import { roadHeight } from './railPlaces.js';
import { CROSSING, ROAD, driveCars, roadSpot } from './roads.js';
import { container } from './trainModels.js';

const lit = (k, c) => k.paint(c, true);
const bus = (k, g) => {
  k.box(g, 3.3, 1.75, 1.3, '#ef3b45', 0, 1.35, 0, 0.16);
  k.box(g, 3.34, 0.14, 1.34, '#ffffff', 0, 1.32, 0, 0.03);
  for (const y of [0.98, 1.76]) for (const x of [-1.1, -0.35, 0.4, 1.12]) for (const s of [-1, 1]) k.box(g, 0.56, 0.44, 0.05, lit(k, '#c8efff'), x, y, s * 0.66, 0.03); // prettier-ignore
  for (const y of [0.98, 1.76]) k.box(g, 0.05, 0.5, 1.04, lit(k, '#c8efff'), 1.66, y, 0, 0.03);
  for (const x of [-1, 1])
    for (const z of [-0.6, 0.6]) k.drum(g, 0.32, 0.32, 0.2, '#2f3654', x, 0.34, z, 16).rotation.x = Math.PI / 2;
};
const sail = (colour) => (k, g) => {
  k.egg(g, '#ffffff', [0, 0.3, 0], [4.4, 1.5, 1.6]);
  k.egg(g, colour, [0, 0.12, 0], [4.3, 1.2, 1.64]);
  k.limb(g, '#8a5a34', [0.2, 0.6, 0], [0.2, 5.6, 0], 0.09);
  for (const [w, x, c] of [
    [1.9, -0.85, '#ffffff'],
    [1.2, 0.85, colour],
  ]) {
    // prettier-ignore
    const one = k.cone(g, w, 4, c, x + 0.2, 3.1, 0, 4);
    one.scale.set(0.62, 1, 0.05);
  }
};
const ship = (k, g) => {
  k.box(g, 22, 2.6, 6, '#2f5fc0', 0, 0.6, 0, 0.9);
  k.box(g, 22.2, 0.5, 6.1, '#ef3b45', 0, -0.4, 0, 0.2);
  k.box(g, 21, 0.4, 5.4, '#dfe6fb', 0, 1.9, 0, 0.1);
  k.box(g, 3.4, 5, 4.6, '#ffffff', -8.2, 4.2, 0, 0.2);
  k.box(g, 0.2, 0.9, 4, lit(k, '#bfe9ff'), -6.45, 5.6, 0, 0.08);
  k.drum(g, 0.6, 0.7, 2, '#ef3b45', -9, 7.4, 0, 18);
  ['#ef3b45', '#ffb51e', '#22b573', '#8b5cf6', '#2f86ff', '#ef3b45', '#22b573', '#ffb51e'].forEach((c, i) => container(k, g, c, 3, -3.6 + (i % 4) * 3.3, 2.1 + Math.floor(i / 4) * 1.56)); // prettier-ignore
};
const balloon = (k, g) => {
  for (let i = 0; i < 10; i += 1) {
    const part = k.egg(g, ['#ff5a6e', '#ffd23c', '#4fb4f2'][i % 3], [0, 5, 0], [6.2, 7.2, 1.9]);
    part.rotation.y = (i / 10) * Math.PI;
  }
  k.box(g, 1.3, 1, 1.3, '#c98645', 0, 0, 0, 0.12);
  for (const x of [-0.55, 0.55]) for (const z of [-0.55, 0.55]) k.limb(g, '#8a5a34', [x, 0.5, z], [x * 1.6, 2.2, z * 1.6], 0.04);
};

// What moves on the island by itself: cars and buses, the barriers, boats and a balloon.
export function makeLife(stage) {
  const { k, low, solid, glow, scene, reduced } = stage,
    add = (build, kit = low) => {
      const g = new Group();
      build(kit, g);
      bake(g, solid, glow);
      scene.add(g);
      return g;
    },
    many = 9,
    cars = Array.from({ length: many }, (_, i) => ({ s: (i / many) * ROAD.long, speed: 0, top: 5.6 + (i % 3) * 0.7 })),
    bodies = cars.map((_, i) => {
      const g = add(i % 4 === 1 ? bus : (kit, q) => buildCar(kit, q, CAR[i % CAR.length]), k);
      g.scale.setScalar(i % 4 === 1 ? 1.12 : 1.42);
      return g;
    }),
    // The barriers: an arm on each side of the line, and two red lights that blink.
    arms = [-1, 1].map((s) => {
      const post = add((kit, g) => {
          kit.box(g, 0.5, 1.3, 0.5, '#ffffff', 0, 0.65, 0, 0.08);
          kit.box(g, 1.3, 0.7, 0.24, '#24305c', 0, 2.2, 0, 0.14);
          kit.drum(g, 0.08, 0.08, 1.4, '#ffffff', 0, 1.6, 0, 10);
        }),
        arm = add((kit, g) => {
          for (let i = 0; i < 7; i += 1) kit.box(g, 1.02, 0.2, 0.16, i % 2 ? '#ffffff' : '#ef3b45', 0.5 + i, 0, 0, 0.04);
        }),
        lamps = [-0.32, 0.32].map((x) => {
          const lamp = add((kit, g) => kit.ball(g, 0.22, lit(kit, '#ff3030'), 0, 0, 0));
          lamp.position.set(CROSSING.x + s * 4.4 + x, GROUND + 2.2, CROSSING.z + s * 5 + s * 0.16);
          return lamp;
        });
      post.position.set(CROSSING.x + s * 4.4, GROUND, CROSSING.z + s * 5);
      arm.position.set(CROSSING.x + s * 4.4, GROUND + 1.1, CROSSING.z + s * 5);
      arm.rotation.y = s > 0 ? Math.PI : 0;
      return { arm, lamps };
    }),
    boats = [0, 1, 2].map((i) => ({ g: add(sail(['#ef3b45', '#ffb51e', '#22b573'][i])), a: i * 2.1 + 0.5 })),
    big = add(ship),
    air = add(balloon);
  big.position.set(-181, SEA + 0.4, 20);
  big.rotation.y = Math.PI / 2;
  let now = cars,
    shut = 0;
  return {
    // `coming`: a train is near the crossing.
    tick(dt, clock, coming) {
      now = driveCars(now, dt, coming);
      now.forEach(({ s }, i) => {
        const p = roadSpot(s),
          q = roadSpot(s + 1.2),
          g = bodies[i];
        g.position.set(p.x, roadHeight(p.x, p.z) + 0.05, p.z);
        g.rotation.y = Math.atan2(-(q.z - p.z), q.x - p.x);
      });
      shut += ((coming ? 1 : 0) - shut) * Math.min(1, dt * 2.6);
      arms.forEach(({ arm, lamps }) => {
        arm.rotation.z = (1 - shut) * 1.42;
        lamps.forEach((lamp, i) => (lamp.visible = coming && (reduced || Math.floor(clock * 2.4) % 2 === i)));
      });
      boats.forEach(({ g, a }) => {
        const t = a + clock * 0.012;
        g.position.set(-10 + Math.cos(t) * 196, SEA + Math.sin(clock * 1.1 + a) * 0.12, 6 + Math.sin(t) * 176);
        g.rotation.set(Math.sin(clock * 0.9 + a) * 0.05, -t - Math.PI / 2, 0, 'YXZ');
      });
      air.position.set(Math.cos(clock * 0.02) * 70 + 10, 30 + Math.sin(clock * 0.3) * 1.5, Math.sin(clock * 0.02) * 60 + 10);
      air.scale.setScalar(1.3);
    },
    cars: () => now,
  };
}
