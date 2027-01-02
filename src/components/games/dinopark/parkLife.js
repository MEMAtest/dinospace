import { CircleGeometry, Group, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { bake } from '../../little/games/train/trainModels.js';
import { createDino } from '../dinos/dinoActor.js';
import { clamp, odd } from '../dinos/stage.js';
import { TAU } from '../worldquest/questKit.js';
import { TREASURES } from './treasureList.js';
import { WONDERS } from './wonderList.js';

const WINGS = ['#ff8fc4', '#ffd23c', '#6fc8ff', '#b58cff', '#ff9f5a'],
  LEAVES = ['#ff9f3d', '#ffc93c', '#e8743b', '#d9572e'],
  // Where the little ones play: between the wonders, away from the jobs.
  RUN = [
    [-24, 8],
    [-44, 24],
    [-40, -34],
    [-10, 34],
    [80, 18],
    [72, 40],
    [76, -36],
    [10, 30],
  ];

// Small things that live in the park: they do nothing but make it fun to ride about.
export function makeLife(stage, edge) {
  const { k, solid, glow, scene, own, burst, light, reduced } = stage,
    span = [edge[1] - edge[0], edge[3] - edge[2]],
    luck = Math.floor(Math.random() * 400), // butterflies and leaves are somewhere else every time
    bit = (parent, build) => {
      const g = new Group();
      build(g);
      bake(g, solid, glow);
      parent.add(g);
      return g;
    };
  // Butterflies sit in twos and threes, and fly up when he comes.
  const flutter = Array.from({ length: light ? 12 : 26 }, (_, i) => {
    const body = new Group(),
      spot = Math.floor(i / 2.4),
      home = [edge[0] + odd(spot + 11 + luck) * span[0], edge[2] + odd(spot + 77 + luck) * span[1]],
      wings = [-1, 1].map((s) => ({
        s,
        w: bit(body, (g) => {
          k.egg(g, WINGS[i % 5], [0.14, 0, s * 0.36], [0.56, 0.05, 0.66]);
          k.egg(g, '#ffffff', [-0.2, 0, s * 0.26], [0.36, 0.05, 0.44]);
        }),
      }));
    bit(body, (g) => k.egg(g, '#3a2f55', [0, 0, 0], [0.72, 0.13, 0.13]));
    body.scale.setScalar(1.15);
    scene.add(body);
    return { body, wings, i, home, up: 0, a: i * 1.7 };
  });
  // Heaps of leaves to ride through.
  const heaps = Array.from({ length: light ? 10 : 18 }, (_, i) => {
    const g = bit(scene, (one) => {
      for (let j = 0; j < 9; j += 1)
        k.egg(
          one,
          LEAVES[(i + j) % 4],
          [Math.cos(j * 2.4) * j * 0.13, 0.62 - j * 0.045, Math.sin(j * 2.4) * j * 0.13],
          [1, 0.4, 0.8],
          odd(j) - 0.5,
        );
    });
    let x = 0,
      z = 0;
    for (let n = 0; n < 12; n += 1) {
      x = edge[0] + 4 + odd(i * 13 + n + 5 + luck) * (span[0] - 8);
      z = edge[2] + 4 + odd(i * 7 + n + 200 + luck) * (span[1] - 8);
      const clear =
        Math.hypot(x, z) > 18 && [...WONDERS, ...TREASURES].every(({ at, near }) => Math.hypot(at[0] - x, at[1] - z) > near + 1);
      if (clear && !(x > 0 && x < 72 && z > -60 && z < 26)) break;
    }
    g.position.set(x, 0, z);
    return { g, x, z, gone: 0 };
  });
  // Little ones that run away for fun, and come back.
  const runners = RUN.slice(0, light ? 4 : 8).map(([x, z], i) => {
    const one = createDino(stage, ['raptor', 'babyrex', 'pachy'][i % 3], { size: 0.52, seed: i * 3 });
    Object.assign(one, { x, z, turn: i });
    scene.add(one.body);
    return { one, x, z, i, squeak: 0 };
  });
  // Big wings overhead, with their shadows on the grass.
  const shade = own(new MeshBasicMaterial({ color: '#17331a', transparent: true, opacity: 0.2, depthWrite: false })),
    round = own(new CircleGeometry(1, 20)),
    flyers = [0, 1].map((i) => {
      const one = createDino(stage, 'ptero', { size: 1.15, seed: i * 5 }),
        dark = new Mesh(round, shade);
      dark.rotation.x = -Math.PI / 2;
      dark.scale.set(2.6, 1, 1);
      one.wait = 999;
      scene.add(one.body, dark);
      return { one, dark, i };
    });
  return {
    tick(dt, clock, rider, riding) {
      const still = reduced ? 0 : 1;
      for (const it of flutter) {
        const far = Math.hypot(it.home[0] - rider.x, it.home[1] - rider.z);
        it.body.visible = riding && far < 40;
        if (!it.body.visible) continue;
        it.up += ((far < 6.5 ? 1 : 0) - it.up) * Math.min(1, dt * (far < 6.5 ? 3 : 0.5));
        const a = clock * 0.6 * still + it.a,
          r = 1 + (it.i % 3) * 0.7 + it.up * 3.4;
        it.body.position.set(
          it.home[0] + Math.cos(a) * r,
          0.9 + Math.sin(clock * 2 * still + it.i) * 0.3 + it.up * (2.6 + (it.i % 4) * 0.6),
          it.home[1] + Math.sin(a) * r,
        );
        it.body.rotation.y = -a - Math.PI / 2;
        it.wings.forEach(({ w, s }) => {
          w.rotation.x = -s * (0.5 + Math.sin(clock * (13 + it.up * 10) * still + it.i) * 0.65);
        });
      }
      for (const it of heaps) {
        it.gone = Math.max(0, it.gone - dt);
        it.g.visible = !it.gone;
        if (!riding || it.gone || Math.hypot(it.x - rider.x, it.z - rider.z) > 2.3) continue;
        it.gone = 14;
        burst(new Vector3(it.x, 0.7, it.z), 26, { colours: LEAVES, speed: 6, fall: 5, life: 1.6, size: 2 });
      }
      for (const it of runners) {
        const { one } = it,
          far = Math.hypot(one.x - rider.x, one.z - rider.z);
        one.body.visible = riding && far < 60;
        if (!one.body.visible) continue;
        it.squeak = Math.max(0, it.squeak - dt);
        if (far < 7 && !it.squeak) {
          // Away from him, and round to the side.
          const a = Math.atan2(one.x - rider.x, one.z - rider.z) + (it.i % 2 ? 0.6 : -0.6);
          one.to = [clamp(one.x + Math.sin(a) * 9, edge[0], edge[1]), clamp(one.z + Math.cos(a) * 9, edge[2], edge[3])];
          one.speed = 7.5;
          one.joy = 0.7;
          it.squeak = 1.3;
        } else if (!one.to && one.wait <= 0) {
          const a = Math.random() * TAU;
          one.to = [it.x + Math.sin(a) * 5, it.z + Math.cos(a) * 5];
          one.speed = 2;
        }
        one.tick(dt, clock);
      }
      for (const { one, dark, i } of flyers) {
        // Round and round over the land in front of him, and never between him and the one who looks.
        const a = clock * 0.16 * still + i * Math.PI,
          x = rider.x + Math.cos(a) * (40 + i * 10),
          z = rider.z - 34 + Math.sin(a) * (15 + i * 4);
        one.body.visible = dark.visible = riding;
        if (!riding) continue;
        Object.assign(one, { x, z, y: 7.6, turn: -a - Math.PI / 2, face: null });
        one.tick(dt, clock);
        dark.position.set(x, 0.09, z);
        dark.rotation.z = one.turn + Math.PI / 2;
      }
    },
    dispose: () => [...runners, ...flyers].forEach(({ one }) => one.leave()),
  };
}
// One that has just hatched, and now runs after him wherever he goes.
export function babyPal(stage, seed) {
  const one = createDino(stage, ['raptor', 'babyrex', 'pachy', 'trike', 'stego', 'para'][seed % 6], { size: 0.5, seed });
  stage.scene.add(one.body);
  one.joy = 1.5;
  one.follow = (dt, clock, x, z) => {
    const far = Math.hypot(x - one.x, z - one.z);
    one.to = far > 0.8 ? [x, z] : null;
    one.speed = Math.min(15, far * 2.2);
    one.tick(dt, clock);
  };
  return one;
}
