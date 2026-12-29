import { Group } from 'three';
import { bake } from '../../../little/games/train/trainModels.js';
import { ground, wild } from '../../../shared/texture.js';
import { odd } from '../../dinos/stage.js';
import { createShowStage } from '../../jobs/showStage.js';
import { buildVehicle } from '../trainModels.js';
import { bridgeJob } from './bridge.js';
import { cargoJob } from './cargo.js';
import { cogsJob } from './cogs.js';
import { fuelJob } from './fuel.js';
import { magnetsJob } from './magnets.js';
import { powerJob } from './power.js';
import { signalsJob } from './signals.js';
import { steamJob } from './steam.js';
import { townJob } from './town.js';

const MAKERS = {
  steam: steamJob,
  fuel: fuelJob,
  power: powerJob,
  magnets: magnetsJob,
  bridge: bridgeJob,
  cogs: cogsJob,
  signals: signalsJob,
  cargo: cargoJob,
  town: townJob,
};
const DAY = { top: '#3f9ff0', low: '#d9f3ff', fog: '#cdeee6', air: ['#ffffff', '#a8cf8d', 1.8], sun: ['#fff1cf', 2.4] },
  PAINT = ['#ef3b45', '#2f86ff', '#ffa21f', '#22b573'];

// The yard beside the station, where the jobs stand. `colour`: of his own train.
const yard =
  (colour) =>
  ({ scene, k, low, solid, glow, sky, own }) => {
    sky('rail-yard', DAY);
    scene.fog.near = 34;
    scene.fog.far = 80;
    const grass = new Group(),
      far = new Group();
    low.box(grass, 150, 1, 100, '#8fd766', 0, -0.52, -10, 0.05);
    scene.add(bake(grass, ground(own, solid.clone()), glow));
    // A line with a platform, trees and hills behind it.
    low.box(far, 90, 0.12, 2.2, '#c9b696', 0, 0.02, -8, 0.02);
    for (let i = -34; i <= 34; i += 1) low.box(far, 0.4, 0.12, 1.9, '#8a5a34', i * 1.2, 0.12, -8, 0.02);
    for (const z of [-8.5, -7.5]) low.box(far, 90, 0.12, 0.12, '#aab6cc', 0, 0.24, z, 0.02);
    low.box(far, 26, 0.8, 2.6, '#d9cfc0', 0, 0.4, -11, 0.06);
    low.box(far, 26, 0.2, 2.8, '#2f86ff', 0, 4, -11.4, 0.05);
    for (let i = 0; i < 6; i += 1) low.drum(far, 0.12, 0.14, 3.2, '#ffffff', -11 + i * 4.4, 2.4, -11.4, 10);
    for (let i = 0; i < 26; i += 1) {
      const x = (i % 2 ? 1 : -1) * (7 + odd(i) * 34),
        z = -14 - odd(i + 30) * 18,
        s = 1.4 + odd(i + 9);
      low.drum(far, 0.22 * s, 0.32 * s, 1.6 * s, '#7a5237', x, 0.8 * s, z, 8);
      if (i % 3) for (const [dx, dy, r] of [[0, 2.7, 1.15], [0.7, 2.2, 0.8], [-0.7, 2.2, 0.85]]) low.ball(far, r * s, i % 2 ? '#3fae62' : '#57bd6f', x + dx * s, dy * s, z); // prettier-ignore
      else for (const [r, y] of [[1.3, 1.9], [1, 2.8], [0.66, 3.6]]) low.cone(far, r * s, 1.3 * s, '#2c8d57', x, y * s, z, 12); // prettier-ignore
    }
    for (let i = 0; i < 7; i += 1) low.egg(far, '#a5dcae', [-48 + i * 16, -1, -46], [24 + odd(i) * 8, 14 + odd(i + 3) * 12, 10]);
    scene.add(bake(far, wild(own), glow));
    const lend = {
      // His own colour first. `into`: where it stands.
      train(kind, n = 0, into = null) {
        const g = new Group(),
          one = buildVehicle(k, kind, n ? PAINT[n % PAINT.length] : colour);
        g.add(one);
        g.userData.wheels = one.userData.wheels;
        into?.add(g);
        return bake(g, solid, glow);
      },
      roll: (g, by) =>
        g.userData.wheels?.forEach(({ rotation, userData }) => {
          if (userData.roll) rotation.z -= by * (0.62 / userData.roll);
        }),
    };
    return { lend };
  };
export const createJobWorld = (canvas, { colour, ...options }) =>
  createShowStage(canvas, { ...options, makers: MAKERS, dress: yard(colour) });
