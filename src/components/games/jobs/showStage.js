import { Group, Vector3 } from 'three';
import { createStage, fitView } from '../dinos/stage.js';
import { createJobStage } from './jobStage.js';

// A little stage of its own for one job at a time. `dress(stage)` builds what stands around it and gives back
// { lend, fit(see) }: what the jobs may use, and what has to move when the picture gets another width.
export function createShowStage(canvas, { reduced = false, onLost, on, makers, dress, free = {} }) {
  const stage = createStage(canvas, { reduced, onLost, tick, reach: 14 }),
    { scene, size } = stage,
    rig = new Group(),
    { lend, fit } = dress(stage);
  scene.add(rig);
  const act = createJobStage(stage, { rig: () => rig, size, makers, on }),
    eye = new Vector3(),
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
            free: { bottom: 0.03, top: tall ? 0.14 : 0.05, left: 0.02, right: 0.02, ...free },
            from: 6,
          });
        eye.copy(p);
        to.copy(l);
        fit?.(see);
      }
      stage.look(id, eye, to, dt, { seconds: 0.01, lift: 0 });
    }
    stage.shine(middle);
  }
  return {
    begin: (kind, plan) => act.begin(kind, plan, lend),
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
