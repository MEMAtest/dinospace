import { Group, Vector3 } from 'three';
import { bake } from '../../../little/games/train/trainModels.js';
import { curtain } from '../../carnival/carnivalModels.js';
import { createStage, fitView, odd } from '../../dinos/stage.js';
import { createJobStage } from '../../jobs/jobStage.js';
import { cupsTrick } from './cups.js';
import { doorsTrick } from './doors.js';
import { goneTrick } from './gone.js';
import { songTrick } from './song.js';

const MAKERS = { cups: cupsTrick, gone: goneTrick, song: songTrick, doors: doorsTrick };
const HALL = {
  top: '#1b1f5e',
  low: '#3b2f86',
  fog: '#3b2f86',
  air: ['#fff4e2', '#8a6bb0', 2.1],
  sun: ['#fff0d0', 2.3],
};

// A little theatre with one trick on its stage.
export function createShowWorld(canvas, { reduced = false, onLost, on } = {}) {
  const stage = createStage(canvas, { reduced, onLost, tick, reach: 14 }),
    { scene, size, k, solid, glow } = stage,
    rig = new Group(),
    drapes = [-1, 1].map((side) => {
      const g = bake(cloth(8, 13), solid, glow);
      g.position.set(side * 9, 0, -2.6);
      scene.add(g);
      return { g, side };
    });
  stage.sky('hall', HALL);
  scene.fog.near = 60;
  const night = bake(sky(), solid, glow);
  night.traverse((m) => (m.receiveShadow = false)); // the curtains throw no shadow on the stars
  scene.add(rig, bake(hall(), solid, glow), night);
  function cloth(wide, high, a = '#d8344a', b = '#b3243c') {
    const g = new Group();
    curtain(a, b, wide, high)(k, g);
    return g;
  }
  // The floor, and the back wall with its stars.
  function hall() {
    const g = new Group();
    k.box(g, 70, 1, 34, '#d99a5b', 0, -0.5, 11, 0.05);
    for (let i = -17; i <= 17; i += 1) k.box(g, 0.05, 0.02, 34, '#b97a3e', i * 2, 0.005, 11, 0.004);
    return g;
  }
  function sky() {
    const g = new Group();
    k.box(g, 90, 44, 0.6, '#2c2f7d', 0, 18, -6.4, 0.05);
    for (let i = 0; i < 70; i += 1)
      k.ball(
        g,
        0.08 + odd(i) * 0.12,
        k.paint(i % 3 ? '#ffe28a' : '#bfe6ff', true),
        (odd(i + 9) - 0.5) * 60,
        1 + odd(i + 33) * 34,
        -6,
      );
    return g;
  }
  const act = createJobStage(stage, { rig: () => rig, size, makers: MAKERS, on });
  const eye = new Vector3(),
    to = new Vector3(),
    middle = new Vector3(0, 1, 0);
  let fitted = '';
  function tick(dt, clock) {
    act.tick(dt, clock);
    const see = act.look();
    if (see) {
      const tall = size.width < size.height,
        id = `${act.key()}${size.width}x${size.height}`;
      if (id !== fitted) {
        fitted = id;
        const { x0, x1, y1, z, back = 0, lean = tall ? 0.42 : 0.3 } = see,
          { p, l } = fitView({
            points: [x0, x1].flatMap((x) => [new Vector3(x, 0, z), new Vector3(x, y1, back)]),
            mid: new Vector3((x0 + x1) / 2, y1 / 3, (z + back) / 2),
            way: 0,
            lean,
            aspect: size.width / size.height,
            free: { bottom: 0.03, top: tall ? 0.14 : 0.05, left: 0.02, right: 0.02 },
            from: 6,
          });
        eye.copy(p);
        to.copy(l);
        drapes.forEach(({ g, side }) => (g.position.x = side * (Math.max(-x0, x1) + 4.7)));
      }
      stage.look(id, eye, to, dt, { seconds: 0.01, lift: 0 });
    }
    stage.shine(middle);
  }
  return {
    begin: (kind, plan) => act.begin(kind, plan, { cloth: (wide, high) => bake(cloth(wide, high), solid, glow) }),
    down: act.down,
    up: act.up,
    step: act.step,
    ask: act.ask,
    targets: act.targets,
    state: act.state,
    party() {
      for (let i = 0; i < 5; i += 1)
        stage.burst(new Vector3((i - 2) * 2, 5.5, 1), 16, { speed: 6, life: 1.8, size: 1.5, fall: 5 });
    },
    ratio: stage.ratio,
    dispose: stage.dispose,
  };
}
