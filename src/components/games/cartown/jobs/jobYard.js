import { CanvasTexture, DoubleSide, Group, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from 'three';
import { bake } from '../../../little/games/train/trainModels.js';
import { ground, wild } from '../../../shared/texture.js';
import { odd } from '../../dinos/stage.js';
import { makeCards } from '../../jobs/cards.js';
import { createShowStage } from '../../jobs/showStage.js';
import { buildWhole } from '../../town/townModels.js';
import { buildTownCar } from '../carModels.js';
import { SIZE } from '../cars.js';
import { signCanvas } from '../signArt.js';
import { busJob } from './bus.js';
import { diggerJob } from './digger.js';
import { energyJob } from './energy.js';
import { engineJob } from './engine.js';
import { parkingJob } from './parking.js';
import { rampJob } from './ramp.js';
import { signsJob } from './signs.js';
import { tyresJob } from './tyres.js';
import { washJob } from './wash.js';

const MAKERS = { engine: engineJob, energy: energyJob, wash: washJob, tyres: tyresJob, signs: signsJob, digger: diggerJob, bus: busJob, ramp: rampJob, parking: parkingJob }; // prettier-ignore
const DAY = { top: '#3f9ff0', low: '#d9f3ff', fog: '#cdeee6', air: ['#ffffff', '#a8cf8d', 1.8], sun: ['#fff1cf', 2.4] },
  PAINT = ['#ef3b45', '#2f86ff', '#22b573', '#ffb51e'];

// The yard beside the street, where the jobs stand. `own`: his car, `driver`: who he is.
const yard =
  (own, driver) =>
  ({ scene, k, low, solid, glow, sky, own: keep }) => {
    sky('car-yard', DAY);
    scene.fog.near = 34;
    scene.fog.far = 84;
    const grass = new Group(),
      tar = new Group(),
      far = new Group(),
      leaves = new Group();
    low.box(grass, 150, 1, 100, '#8fd766', 0, -0.56, -10, 0.05);
    scene.add(bake(grass, ground(keep, solid.clone()), glow));
    low.box(tar, 40, 0.5, 22, '#efdfc0', 0, -0.255, 1, 0.1);
    // Paving stones, warm and light.
    for (let i = -6; i <= 6; i += 1) low.box(tar, 0.07, 0.02, 22, '#dcc8a2', i * 3, 0.005, 1, 0.005);
    for (let i = -3; i <= 3; i += 1) low.box(tar, 40, 0.02, 0.07, '#dcc8a2', 0, 0.005, 1 + i * 3, 0.005);
    low.box(tar, 120, 0.1, 5.4, '#69718f', 0, -0.02, -13, 0.02);
    scene.add(bake(tar, solid, glow));
    for (let i = -16; i < 17; i += 1) low.box(far, 1.7, 0.04, 0.16, '#ffffff', i * 3.6, 0.05, -13, 0.01);
    for (const z of [-10, -16]) low.box(far, 120, 0.12, 0.5, '#e6dccd', 0, 0, z, 0.04);
    ['bakery', 'toys', 'music', 'hotel', 'library', 'clinic', 'flats', 'school'].forEach((kind, i) => {
      const g = new Group();
      g.add(buildWhole(low, { k: kind, n: 1 + (i % 2), r: ['point', 'dome', 'garden', 'castle'][i % 4] }));
      g.position.set(-29 + i * 8.3, 0, -20.4);
      g.scale.setScalar(1.15);
      far.add(g);
    });
    for (let i = 0; i < 20; i += 1) {
      const x = (i % 2 ? 1 : -1) * (9 + odd(i) * 34),
        z = i % 5 ? -26 - odd(i + 30) * 8 : -8.4,
        s = i % 5 ? 1.7 + odd(i + 9) : 0.8;
      if (i % 5 === 0 && Math.abs(x) < 19) continue;
      low.drum(leaves, 0.22 * s, 0.32 * s, 1.6 * s, '#7a5237', x, 0.8 * s, z, 8);
      for (const [dx, dy, r] of [[0, 2.7, 1.15], [0.7, 2.2, 0.8], [-0.7, 2.2, 0.85]]) low.ball(leaves, r * s, i % 2 ? '#3fae62' : '#57bd6f', x + dx * s, dy * s, z); // prettier-ignore
    }
    for (let i = 0; i < 7; i += 1) low.egg(far, '#a5dcae', [-48 + i * 16, -1, -46], [24 + odd(i) * 8, 14 + odd(i + 3) * 12, 10]);
    scene.add(bake(far, solid, glow));
    scene.add(bake(leaves, wild(keep), glow));
    const square = keep(new PlaneGeometry(1, 1)),
      signs = new Map();
    const lend = {
      driver,
      // A number on a card.
      card: makeCards(keep),
      // A road sign, `big` wide.
      sign(id, big) {
        if (!signs.has(id)) {
          const map = keep(new CanvasTexture(signCanvas(id)));
          map.colorSpace = SRGBColorSpace;
          signs.set(id, keep(new MeshBasicMaterial({ map, transparent: true, side: DoubleSide })));
        }
        const m = new Mesh(square, signs.get(id));
        m.scale.setScalar(big);
        return m;
      },
      // `kind`: null for his own car. `n`: which paint. It stands in `into`, with its wheels apart so that they can turn.
      car(kind, n = 0, into = null, who = null) {
        const one = buildTownCar(k, kind ?? own.kind, kind ? PAINT[n % PAINT.length] : own.colour, who),
          g = bake(one, solid, glow);
        g.userData.long = SIZE[kind ?? own.kind].long;
        into?.add(g);
        return g;
      },
      roll: (g, by) =>
        g.userData.wheels?.forEach(({ rotation, userData }) => {
          if (userData.roll) rotation.z -= by / userData.roll;
        }),
    };
    return { lend };
  };
export const createJobWorld = (canvas, { car, driver, ...options }) =>
  createShowStage(canvas, { ...options, makers: MAKERS, dress: yard(car, driver) });
