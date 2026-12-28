import { Group } from 'three';
import { bake } from '../../../little/games/train/trainModels.js';
import { odd } from '../../dinos/stage.js';
import { createShowStage } from '../../jobs/showStage.js';
import { buildCar } from '../carModels.js';
import { buildFriend } from '../friendModels.js';
import { meaning } from '../garageWords.js';
import { balloonsJob } from './balloons.js';
import { callJob } from './call.js';
import { driveJob } from './drive.js';
import { de } from './jobWords.js';
import { loadJob } from './load.js';
import { town } from './townModels.js';

const MAKERS = { load: loadJob, drive: driveJob, balloons: balloonsJob, call: callJob };
const MORNING = {
  top: '#5bb8ff',
  low: '#d5f0ff',
  fog: '#d9f1e4',
  air: ['#ffffff', '#a8cf8d', 1.8],
  sun: ['#fff1cf', 2.4],
};

// The yard behind the garage. `car`: his own. `met(word)`: does he know it? `heard(word, ok)`: what he heard, and whether he got it.
const yard =
  ({ car, driver, met, heard }) =>
  ({ scene, k, low, solid, glow, sky }) => {
    sky('morning', MORNING);
    scene.fog.near = 36;
    scene.fog.far = 78;
    const ground = new Group(),
      build = (one) => {
        const g = new Group();
        g.add(one);
        g.userData.wheels = one.userData.wheels;
        return bake(g, solid, glow);
      };
    low.box(ground, 130, 1, 90, '#8ed67f', 0, -0.54, -10, 0.05);
    low.box(ground, 60, 0.1, 16, '#8b95ad', 0, -0.06, 1, 0.05);
    low.box(ground, 60, 0.04, 0.3, '#ffffff', 0, 0, 8.4, 0.02);
    // The garage: a long hall with doors of every colour.
    low.box(ground, 24, 4.6, 3, '#ffe2b0', 0, 2.3, -9, 0.1);
    low.box(ground, 25, 0.5, 3.8, '#3d7bd9', 0, 4.8, -9, 0.1);
    ['#ef3b45', '#ffcf2e', '#22b573', '#2f86ff', '#9b4dff'].forEach((colour, i) => {
      const x = (i - 2) * 4.6;
      low.box(ground, 3.4, 3.2, 0.2, colour, x, 1.6, -7.5, 0.05);
      for (const y of [0.8, 1.6, 2.4]) low.box(ground, 3.3, 0.08, 0.24, '#ffffff', x, y, -7.48, 0.02);
    });
    for (let i = 0; i < 20; i += 1) {
      const side = i % 2 ? 1 : -1,
        x = side * (14 + odd(i) * 20),
        z = -6 - odd(i + 30) * 16,
        s = 1.4 + odd(i + 9);
      low.drum(ground, 0.22 * s, 0.3 * s, 1.5 * s, '#7a5237', x, 0.75 * s, z, 8);
      low.ball(ground, 1.1 * s, ['#3fae62', '#57bd6f'][i % 2], x, 2.2 * s, z);
    }
    const yards = bake(ground, solid, glow);
    scene.add(yards);
    const lend = {
      met,
      heard,
      de,
      // After a slip he hears it again, and what it means.
      again: (word) => [de(word), meaning(word), de(word)],
      friend(word) {
        const g = new Group(),
          one = build(buildFriend(k, word));
        one.rotation.y = -Math.PI / 2;
        // The fish in his bowl is the smallest of them all.
        one.scale.setScalar(word === 'Fisch' ? 2.2 : 1.45);
        g.add(one);
        return g;
      },
      build: (spec) => build(buildCar(k, spec)),
      car: () => build(buildCar(k, { ...car, wheels: 4, driver })),
      // Over the streets of the town there is no yard.
      town(n) {
        const g = new Group();
        town(n)(low, g);
        return bake(g, solid, glow);
      },
      roll: (g, by) =>
        g.userData.wheels?.forEach((hub) => {
          if (hub.userData.roll) hub.rotation.z -= by;
        }),
    };
    return { lend, fit: ({ town: streets }) => (yards.visible = !streets) };
  };
export const createJobWorld = (canvas, { house, ...options }) =>
  createShowStage(canvas, { ...options, makers: MAKERS, dress: yard(house) });
