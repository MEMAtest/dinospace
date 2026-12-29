import { Box3, Group } from 'three';
import { bake, unbake } from '../../little/games/train/trainModels.js';
import { TOW_LONG, buildTownCar } from './carModels.js';
import { KINDS, PAINTS, SIZE } from './cars.js';
import { behind } from './streets.js';

const spinWheels = (g, turned, steer = 0) =>
  g.userData.wheels?.forEach((part) => {
    const { roll, steer: front } = part.userData;
    if (!roll) return;
    part.rotation.order = 'YXZ';
    part.rotation.z = -turned / roll;
    part.rotation.y = front ? steer : 0;
  });
const a = {},
  b = {};
// Puts a car on the street: its front axle and its back axle both follow the way.
function stand(g, way, mid, long, stop, side = 0) {
  behind(way, mid - long * 0.3, stop, side, a);
  behind(way, mid + long * 0.3, stop, side, b);
  g.position.set((a.x + b.x) / 2, 0.1, (a.z + b.z) / 2);
  g.rotation.y = Math.atan2(b.z - a.z, a.x - b.x);
  return a;
}

// The cars that drive about in the town by themselves.
export function makeOthers(stage, many) {
  const { low, solid, glow, scene } = stage,
    kinds = ['mini', 'electric', 'icecream', 'jeep', 'sports', 'bus', 'mini', 'tractor', 'electric'];
  const cars = Array.from({ length: many }, (_, i) => {
    const kind = kinds[i % kinds.length],
      g = bake(buildTownCar(low, kind, PAINTS[(i * 3 + 1) % 6]), solid, glow);
    scene.add(g);
    return { g, long: SIZE[kind].long, turned: 0, moves: 0, small: 0 };
  });
  // `eye`: where he looks from. A car that drives right through his view is not drawn.
  // Who makes room for him gets small, and turns up somewhere else.
  const move = (car, one, dt) => {
    if (car.moves !== one.moves) {
      car.moves = one.moves;
      car.small = 1;
      car.from = car.g.position.clone();
    }
    car.small = Math.max(0, car.small - dt * 1.6);
    if (car.small > 0.5) car.g.position.copy(car.from);
    car.g.scale.setScalar(Math.max(0.001, Math.abs(car.small - 0.5) * 2));
  };
  return (dt, list, eye) =>
    cars.forEach((car, i) => {
      const one = list[i];
      car.turned += one.speed * dt;
      stand(car.g, one, car.long / 2, car.long, null);
      move(car, one, dt);
      spinWheels(car.g, car.turned);
      car.g.visible =
        Math.hypot(car.g.position.x - eye.x, car.g.position.z - eye.z) >
        (eye.y < 8 ? car.long / 2 + 4 : eye.y < 12 ? car.long / 2 + 6.5 : 0);
    });
}

// His own car, with what it pulls, and with the lights that show where he wants to turn.
export function makeOwn(stage, driver) {
  const { k, solid, glow, scene, reduced } = stage,
    root = new Group(),
    box = new Box3();
  let units = [],
    blink = [],
    long = 3,
    turned = 0,
    lean = 0,
    was = 0,
    roof = [0, 2];
  scene.add(root);
  const drop = () => {
    units.forEach(({ g }) => {
      unbake(g);
      g.removeFromParent();
    });
    units = [];
  };
  return {
    set({ kind, colour, tow }) {
      drop();
      const g = buildTownCar(k, kind, colour, driver),
        { friend } = g.userData;
      roof = friend;
      box.setFromObject(g);
      bake(g, solid, glow);
      ({ long } = SIZE[kind]);
      // An orange light at each corner.
      blink = [-1, 1].map((side) => {
        const lights = new Group();
        for (const x of [-1, 1]) k.ball(lights, 0.17, k.paint('#ff9d1f', true), x * long * 0.44, 0.86, side * (box.max.z - 0.02));
        bake(lights, solid, glow);
        lights.visible = false;
        g.add(lights);
        return lights;
      });
      root.add(g);
      units.push({ g, mid: long / 2, long });
      if (tow) {
        const back = bake(buildTownCar(k, tow, PAINTS[1]), solid, glow);
        root.add(back);
        units.push({ g: back, mid: long + TOW_LONG * 0.52, long: TOW_LONG });
      }
    },
    front: () => units[0].g,
    long: () => long + (units.length > 1 ? TOW_LONG : 0),
    carLong: () => long,
    // Where a friend sits: up on the roof, where everybody sees him.
    seat: (out) => out.set(roof[0], roof[1], 0).applyEuler(units[0].g.rotation).add(units[0].g.position),
    // `side`: -1 when he wants to go left, 1 for right.
    tick(dt, clock, way, speed, stop, side) {
      turned += speed * dt;
      const push = dt > 0 ? (speed - was) / dt : 0;
      was = speed;
      lean += (Math.max(-1, Math.min(1, push / 10)) * 0.05 - lean) * Math.min(1, dt * 6);
      units.forEach(({ g, mid, long: size }, i) => {
        const before = g.rotation.y;
        let back = mid;
        // What it pulls stays on its hook, in the curve into a bay as well.
        if (i) {
          const [{ g: car }] = units,
            x = car.position.x - Math.cos(car.rotation.y) * long * 0.5,
            z = car.position.z + Math.sin(car.rotation.y) * long * 0.5;
          for (let n = 0; n < 5; n += 1) {
            behind(way, back, stop, 0, a);
            back += (size * 0.52 - Math.hypot(a.x - x, a.z - z)) * 0.7;
          }
        }
        stand(g, way, back, size, stop);
        let bend = g.rotation.y - before;
        if (bend > Math.PI) bend -= Math.PI * 2;
        if (bend < -Math.PI) bend += Math.PI * 2;
        const steer = speed > 0.5 ? Math.max(-0.5, Math.min(0.5, (bend / Math.max(0.001, speed * dt)) * size * 0.8)) : 0;
        g.userData.steer = (g.userData.steer ?? 0) + (steer - (g.userData.steer ?? 0)) * Math.min(1, dt * 8);
        spinWheels(g, turned, g.userData.steer);
        // It nods a little when it brakes, and hums when it stands.
        if (!i && !reduced) {
          g.rotation.z = lean;
          g.position.y += speed < 0.05 ? Math.sin(clock * 26) * 0.006 : 0;
        }
      });
      blink.forEach((one, i) => (one.visible = side === (i ? 1 : -1) && (reduced || (clock * 2.6) % 1 < 0.55)));
    },
    dispose: drop,
  };
}
export const isKind = (id) => KINDS.includes(id);
