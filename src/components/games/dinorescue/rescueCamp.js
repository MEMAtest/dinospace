import { Group, Vector3 } from 'three';
import { bake } from '../../little/games/train/trainModels.js';
import { TAU } from '../worldquest/questKit.js';
import { DINO_SIZE, createDino } from '../dinos/dinoActor.js';
import { odd } from '../dinos/stage.js';

export const WIDE = 13,
  DEEP = 8;
// Where everyone stands: tall ones at the back, babies in front. [across, to the front]
const PLACES = Object.freeze({
  trike: [-3.2, 1.6],
  babyrex: [2.4, 3.6],
  stego: [4.4, -1.6],
  para: [-7.6, -2.6],
  ankylo: [-0.4, -2.6],
  raptor: [-7.8, 1.8],
  brachio: [-4, -6.8],
  pachy: [8.2, 0.2],
  spino: [2.6, -6.4],
  ptero: [0.8, 0.6],
  trex: [8.6, -5.4],
});
const eggSpot = (i) => [-7.6 + (i % 6) * 2.3 + (i > 5 ? 1.1 : 0), 4.6 + (i > 5 ? 2.1 : 0)];

// The clearing where the rescued dinosaurs live.
export function makeCamp(stage, at, turn, { fence = true } = {}) {
  const { k, solid, glow, scene } = stage,
    group = new Group();
  group.position.copy(at);
  group.rotation.y = turn; // its front looks at the road
  scene.add(group);
  const dress = new Group();
  for (const [x, z, colour] of [
    [-13.6, -5.4, '#ff7a45'],
    [13.8, -5.2, '#3f8efc'],
  ]) {
    const tent = new Group();
    const cone = k.cone(tent, 2.7, 3.7, colour, 0, 1.85, 0, 6);
    cone.rotation.y = 0.2;
    k.cone(tent, 1.3, 2.3, '#fff3d6', 0, 1.1, 1.55, 3).rotation.y = Math.PI / 3;
    k.drum(tent, 0.07, 0.07, 1.2, '#8a5a34', 0, 4.1, 0, 7);
    k.box(tent, 0.7, 0.42, 0.05, '#ffd23c', 0.38, 4.4, 0, 0.02);
    tent.position.set(x, 0, z);
    dress.add(tent);
  }
  for (let i = 0; fence && i < 15; i += 1) {
    const x = -14.5 + i * 2.07;
    k.drum(dress, 0.15, 0.18, 1.5, '#a06a3e', x, 0.75, -9.4 - Math.sin((i / 14) * Math.PI) * 1.4, 8);
  }
  // A pond to drink from, a pile of leaves to eat, and logs round the fire.
  k.egg(dress, '#d9b878', [9.6, -0.02, 4.6], [6.6, 0.16, 4.6]);
  k.egg(dress, '#46bdea', [9.6, 0.03, 4.6], [5.7, 0.16, 3.8]);
  for (const [x, z, s] of [
    [6.9, 3.2, 0.9],
    [12.6, 5.6, 1.1],
    [12.3, 3, 0.7],
  ])
    k.egg(dress, '#9aa79c', [x, 0.2, z], [s, s * 0.7, s]);
  for (let i = 0; i < 12; i += 1)
    k.egg(
      dress,
      ['#4fae4a', '#7cc95b', '#3c9a49'][i % 3],
      [-11.4 + odd(i) * 2.4, 0.15 + odd(i + 9) * 0.55, 4.4 + odd(i + 4) * 1.8],
      [1.3, 0.34, 0.8],
    );
  if (fence)
    k.hose(
      dress,
      '#c9a26a',
      [
        [-14.5, 1.15, -9.4],
        [0, 1.15, -10.8],
        [14.5, 1.15, -9.4],
      ],
      [0.1, 0.1],
      6,
      20,
    );
  bake(dress, solid, glow);
  group.add(dress);
  group.updateMatrixWorld(true);
  let herd = [];
  const place = (one, [x, z]) => {
    one.x = x;
    one.z = z;
    one.home = [x, z];
  };
  function add(id, egg, i) {
    const baby = egg && id !== 'babyrex',
      one = createDino(stage, id, { size: egg ? (baby ? 0.46 : 0.66) : 0.95, seed: i * 3 + (egg ? 50 : 0) });
    one.key = `${egg ? 'egg-' : ''}${id}`;
    place(one, egg ? eggSpot(i) : PLACES[id]);
    one.turn = -0.5 - odd(i) * 1.2;
    group.add(one.body);
    herd.push(one);
    return one;
  }
  return {
    group,
    herd: () => herd,
    wide: (x, y, z) => group.localToWorld(new Vector3(x, y, z)),
    fill(saved, eggs) {
      const want = new Set([...saved, ...eggs.map((id) => `egg-${id}`)]);
      herd.filter((one) => !want.has(one.key)).forEach((one) => one.leave());
      herd = herd.filter((one) => want.has(one.key));
      saved.forEach((id, i) => herd.some((one) => one.key === id) || add(id, false, i));
      eggs.forEach((id, i) => herd.some((one) => one.key === `egg-${id}`) || add(id, true, i));
    },
    find: (key) => herd.find((one) => one.key === key),
    // Somebody new comes in from the road, straight to a place of their own.
    welcome(key) {
      const one = herd.find((each) => each.key === key);
      if (!one) return;
      [one.x, one.z] = [one.home[0] * 0.4, 13];
      one.turn = Math.PI / 2;
      one.to = [...one.home];
      one.speed = 4.4;
      one.onArrive = () => {
        one.onArrive = null;
        one.joy = 3;
        one.roar = 1.2;
        one.face = -1.1;
      };
    },
    tick(dt, clock, near) {
      herd.forEach((one) => {
        one.body.visible = near;
        if (!near) return;
        if (!one.to && one.wait <= 0 && !stage.reduced) {
          const r = (DINO_SIZE[one.id] ?? 1) > 1.4 ? 0.5 : 1.2,
            a = Math.random() * TAU,
            next = [one.home[0] + Math.cos(a) * r, one.home[1] + Math.sin(a) * r * 0.7];
          one.face = null;
          one.wait = 3 + Math.random() * 5;
          if (Math.random() < 0.55) one.to = next;
          else one.eat = 1.6;
        }
        one.tick(dt, clock);
      });
    },
    cheer(t = 2) {
      herd.forEach((one) => {
        one.joy = t;
      });
    },
  };
}
