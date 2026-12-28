import { Group, Vector3 } from 'three';
import { createJobStage } from '../../jobs/jobStage.js';
import { fitView } from '../../dinos/stage.js';
import { buildSaucer } from './alienModels.js';
import { makeCards } from '../../jobs/cards.js';
import { CAMP } from './campPlan.js';
import { dotsJob } from './dots.js';
import { lightJob } from './light.js';
import { makeJob } from './make.js';
import { whoJob } from './who.js';

const MAKERS = { make: makeJob, dots: dotsJob, light: lightJob, who: whoJob };
const FLOOR = 0.42,
  WIDE = 7.6;

// The landing place of the aliens with their space ship. One of their games is played on it.
export function makeCamp({ S, scene, camera, reduced, on, tools }) {
  const { k, solid, glow, burst, make } = tools,
    rig = new Group(),
    at = new Vector3(CAMP[0], FLOOR, CAMP[1]),
    p = new Vector3(),
    kept = new Map(),
    size = {
      get width() {
        return S.width;
      },
      get height() {
        return S.height;
      },
    };
  rig.position.copy(at);
  rig.visible = false;
  scene.add(rig);
  let pad = null,
    saucer = null;
  const own = (thing) => tools.own(thing),
    card = makeCards(own);
  const lend = {
    card,
    own(id, build) {
      if (!kept.has(id)) kept.set(id, own(build()));
      return kept.get(id);
    },
  };
  const project = (v) => {
    p.copy(v).add(at).project(camera);
    return { x: ((p.x + 1) / 2) * S.width, y: ((1 - p.y) / 2) * S.height };
  };
  const stage = createJobStage(
    {
      k,
      solid,
      glow,
      camera,
      reduced,
      own,
      project,
      burst: (v, n, opts) => burst(p.copy(v).add(at), n, opts),
      local: (line) => line.origin.sub(at),
    },
    { rig: () => rig, size, makers: MAKERS, on: (name, what) => on('camp', { name, what }) },
  );
  function build() {
    pad = make((g) => {
      k.drum(g, WIDE, WIDE + 0.5, 0.5, '#59659c', 0, -0.26, 0, 48);
      k.drum(g, WIDE - 0.5, WIDE - 0.5, 0.04, '#6f7cb8', 0, 0, 0, 48);
      for (let i = 0; i < 18; i += 1) {
        const a = (i / 18) * Math.PI * 2;
        k.ball(
          g,
          0.16,
          k.paint(i % 2 ? '#7dffb0' : '#ffe27a', true),
          Math.cos(a) * (WIDE - 0.2),
          0.05,
          Math.sin(a) * (WIDE - 0.2),
        );
      }
    });
    saucer = make((g) => buildSaucer(k, g));
    rig.add(pad, saucer);
  }
  // How high his feet are when he walks over it.
  S.floor = (x, z) => (rig.visible && Math.hypot(x - CAMP[0], z - CAMP[1]) < WIDE + 0.2 ? FLOOR : 0);
  let fitted = '',
    seen = null;
  return {
    // It stands there already when he lands.
    dress(yes) {
      stage.clear();
      if (yes && !pad) build();
      rig.visible = yes;
      fitted = '';
      saucer?.position.set(-5.2, 0, -4.6);
    },
    begin(plan) {
      fitted = '';
      return stage.begin(plan.kind, plan, lend);
    },
    clear() {
      stage.clear();
      rig.visible = false;
    },
    // Where the camera stands, so that all of it is on the screen.
    view() {
      const see = stage.look();
      if (!see) return null;
      const id = `${stage.key()}${S.width}x${S.height}`;
      if (id !== fitted) {
        fitted = id;
        const { x0, x1, y1, z, back, lean } = see,
          tall = S.width < S.height,
          shift = (x, y, deep) => new Vector3(x, y, deep).add(at);
        seen = fitView({
          points: [x0, x1].flatMap((x) => [shift(x, 0, z), shift(x, y1, back)]),
          mid: shift(0, y1 / 3, (z + back) / 2),
          way: 0,
          lean,
          fov: 42,
          aspect: S.width / S.height,
          free: { bottom: 0.03, top: tall ? 0.15 : 0.05, left: 0.02, right: 0.02 },
          from: 6,
        });
      }
      return seen;
    },
    tick(dt, clock) {
      if (!rig.visible) return;
      if (saucer && !reduced) {
        saucer.position.y = 0.25 + Math.sin(clock * 1.3) * 0.2;
        saucer.rotation.y += dt * 0.35;
      }
      stage.tick(dt, clock);
    },
    down: stage.down,
    up: stage.up,
    step: stage.step,
    ask: stage.ask,
    targets: stage.targets,
    state: stage.state,
  };
}
