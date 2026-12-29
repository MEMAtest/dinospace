import { V, row } from '../../carnival/acts/actTools.js';
import { clamp, odd } from '../../dinos/stage.js';
import { cheer, touched } from '../../jobs/jobKit.js';
import { makeRounds } from '../../jobs/rounds.js';
import { STEEL } from '../carModels.js';
import { SIZE } from '../cars.js';
import { WASH_ORDER } from './jobPlan.js';
import { JOB_SAY } from './jobWords.js';

// A muddy car: water, soap, the brush, and dry again. With the brush he rubs every spot himself.
const TOOL = {
  water(k, g) {
    k.hoop(g, 0.46, 0.13, '#2f86ff', 0, 0.5, 0);
    k.hoop(g, 0.46, 0.13, '#5cc8ff', 0, 0.5, 0.2);
    k.hose(g, '#2f86ff', [[0.4, 0.2, 0.2], [0.8, 0.4, 0.3], [0.8, 0.9, 0.2]], [0.11, 0.11, 0.11]); // prettier-ignore
    k.drum(g, 0.12, 0.18, 0.44, '#ffb51e', 0.8, 1.1, 0.2, 18);
    for (const [x, y] of [[0.62, 1.5], [0.8, 1.62], [0.98, 1.5]]) k.ball(g, 0.08, k.paint('#a8e6ff', true), x, y, 0.2); // prettier-ignore
  },
  soap(k, g) {
    k.box(g, 0.86, 1, 0.56, '#ff5fa8', 0, 0.5, 0, 0.2);
    k.box(g, 0.6, 0.44, 0.06, '#ffffff', 0, 0.5, 0.28, 0.06);
    k.drum(g, 0.17, 0.17, 0.24, '#ffffff', 0, 1.1, 0, 18);
    k.box(g, 0.44, 0.14, 0.2, '#ffffff', 0.1, 1.28, 0, 0.05);
    for (const [x, y, r] of [[-0.5, 1.2, 0.18], [-0.32, 1.54, 0.13], [0.56, 1.5, 0.16]]) k.ball(g, r, k.paint('#e2f7ff', true), x, y, 0.1); // prettier-ignore
  },
  brush(k, g) {
    k.box(g, 1.3, 0.24, 0.6, '#22b573', 0, 0.62, 0, 0.1);
    for (let i = 0; i < 6; i += 1) for (const z of [-0.16, 0.16]) k.drum(g, 0.08, 0.1, 0.44, i % 2 ? '#ffffff' : '#d6f5e2', -0.5 + i * 0.2, 0.3, z, 10); // prettier-ignore
    k.hose(g, '#22b573', [[-0.44, 0.7, 0], [0, 1.2, 0], [0.44, 0.7, 0]], [0.1, 0.12, 0.1]); // prettier-ignore
  },
  dry(k, g) {
    k.drum(g, 0.44, 0.44, 0.7, '#8b5cf6', 0, 0.86, 0, 26).rotation.z = Math.PI / 2;
    k.drum(g, 0.3, 0.4, 0.4, '#ffffff', 0.5, 0.86, 0, 24).rotation.z = -Math.PI / 2;
    k.box(g, 0.24, 0.8, 0.3, '#8b5cf6', -0.1, 0.34, 0, 0.08).rotation.z = -0.2;
    for (const y of [0.6, 0.86, 1.12]) k.box(g, 0.5, 0.07, 0.07, k.paint('#c9f1ff', true), 1.06, y, 0, 0.03);
  },
};
const mud = (i) => (k, g) => {
  for (let j = 0; j < 4; j += 1) k.ball(g, 0.3 - j * 0.04, j % 2 ? '#7a5230' : '#8d6240', Math.cos(j * 2 + i) * 0.26, Math.sin(j * 2 + i) * 0.2, 0).scale.set(1.25, 0.9, 0.25); // prettier-ignore
};
const foam = (i) => (k, g) => {
  for (let j = 0; j < 6; j += 1) k.ball(g, 0.2 + odd(i + j) * 0.12, j % 3 ? '#ffffff' : '#e2f7ff', Math.cos(j * 1.1 + i) * 0.36, Math.sin(j * 1.1 + i) * 0.28, 0.12); // prettier-ignore
};
const mat = (k, g) => {
  k.box(g, 8.4, 0.1, 4, '#bfe6ff', 0, 0.05, 0, 0.05);
  for (let i = -5; i <= 5; i += 1) k.box(g, 0.1, 0.06, 3.7, '#8fc9ee', i * 0.76, 0.1, 0, 0.02);
  for (const x of [-4.1, 4.1]) k.drum(g, 0.16, 0.16, 5, STEEL, x, 2.5, -1.7, 14);
  k.box(g, 8.6, 0.4, 0.5, '#2f86ff', 0, 5, -1.7, 0.16);
  for (let i = 0; i < 6; i += 1) k.drum(g, 0.1, 0.2, 0.3, '#ffffff', -3.3 + i * 1.32, 4.7, -1.6, 14);
};

export function washJob(ctx, plan, lend, kept) {
  const { tall } = ctx,
    big = tall ? 1.5 : 1.9;
  let car = null,
    spots = [],
    tools = [],
    at = 0, // how many tools he has used
    left = 0;
  const now = () => WASH_ORDER[at],
    brushing = () => at === 3 && left > 0;
  const rounds = makeRounds(ctx, plan, {
    kept,
    done: JOB_SAY.washDone,
    line: () => [JOB_SAY.washMore],
    begin(one, n, had) {
      at = Math.min(3, had?.at ?? 0);
      rounds.own(ctx.put(mat, 0, 0, -0.6, null, tall ? 0.72 : 1));
      car = rounds.own(ctx.put(() => {}, 0, 0.1, -0.6));
      car.userData.car = lend.car(one.car, n + 1, car);
      car.scale.setScalar(big * (3.3 / SIZE[one.car].long));
      const wide = 3.3 * big;
      spots = Array.from({ length: one.spots }, (_, i) => {
        const x = ((i + 0.5) / one.spots - 0.5) * wide * 0.8,
          y = 0.1 + big * (0.62 + (i % 2) * 0.4),
          z = -0.6 + big * 0.9,
          g = rounds.own(ctx.put(mud(i), x, y, z, null, tall ? 0.94 : 1.15)),
          f = rounds.own(ctx.put(foam(i), x, y, z + 0.1, null, tall ? 0.94 : 1.15));
        g.visible = !(had?.gone ?? []).includes(i);
        f.visible = at > 1 && g.visible;
        return { i, g, f, at: V(x, y, z + 0.2), rub: 0 };
      });
      left = at === 3 ? spots.filter(({ g }) => g.visible).length : one.spots;
      const xs = row(4, tall ? 1.55 : 2.1),
        z = tall ? 3.6 : 3.2;
      tools = one.tools.map((id, i) => {
        const g = rounds.own(ctx.put((k, q) => TOOL[id](k, q), xs[i], 0, z, null, tall ? 0.84 : 1.1));
        rounds.own(
          ctx.put((k, q) => k.drum(q, 0.74, 0.8, 0.12, '#ffffff', 0, 0.02, 0, 34), xs[i], 0, z, null, tall ? 0.9 : 1.15),
        );
        return { id, g, at: V(xs[i], 0.6, z + 0.2) };
      });
    },
  });
  const rain = (colours, then) => {
    for (let i = 0; i < 9; i += 1)
      ctx.later(i * 0.13, () => ctx.burst(V(row(9, tall ? 0.6 : 0.9)[(i * 4) % 9], 3.4, 0.3), 9, { colours, speed: 2.4, life: 0.9, fall: 9 })); // prettier-ignore
    ctx.later(1.4, then);
  };
  function take(one) {
    if (one.id !== now()) {
      ctx.sfx('boing');
      ctx.hop(one.g, 0.3);
      ctx.missed([JOB_SAY.washNo]);
      return;
    }
    rounds.wait();
    ctx.hop(one.g, 1);
    ctx.tell(JOB_SAY[one.id]);
    if (one.id === 'water') {
      ctx.sfx('splash');
      rain(['#7fd8ff', '#c9f1ff', '#ffffff'], () => ((at = 1), rounds.wait(false)));
    } else if (one.id === 'soap') {
      ctx.sfx('swirl');
      spots.forEach(({ f }, i) =>
        ctx.later(0.2 + i * 0.16, () => {
          f.visible = true;
          ctx.sfx('plop');
        }),
      );
      ctx.later(0.5 + spots.length * 0.16, () => ((at = 2), rounds.wait(false)));
    } else if (one.id === 'brush') {
      at = 3;
      left = spots.length;
      ctx.later(0.4, () => rounds.wait(false));
    } else {
      ctx.sfx('whoosh');
      rain(['#ffffff', '#e8fbff'], () => {
        at = 4;
        ctx.sfx('success');
        ctx.say(JOB_SAY.washShine);
        ctx.burst(V(0, 2.4, 1), 40, { speed: 5, size: 1.3 });
        cheer(ctx, car, 2);
        rounds.won(2.2);
      });
    }
  }
  function rub(one) {
    if (!one.f.visible && !one.g.visible) return;
    ctx.sfx('swish');
    one.rub = 1;
    one.g.visible = one.f.visible = false;
    ctx.burst(one.at.clone(), 12, { colours: ['#ffffff', '#c9f1ff'], speed: 3 });
    ctx.chime(spots.length - left);
    left -= 1;
    if (left) return;
    ctx.later(0.5, () => ctx.say(plan.little ? JOB_SAY.dry : JOB_SAY.washShine));
  }
  rounds.put();
  const goal = () => (brushing() ? spots.find(({ g }) => g.visible) : tools.find(({ id }) => id === now()));
  return {
    look: tall ? { x0: -3.2, x1: 3.2, y1: 4.4, z: 4.6, back: -1, lean: 0.34 } : { x0: -5.2, x1: 5.2, y1: 5.9, z: 4.4, back: -1, lean: 0.28 }, // prettier-ignore
    ask: () => [brushing() ? JOB_SAY.brush : at === 3 ? JOB_SAY.dry : rounds.n() || at ? JOB_SAY.washMore : JOB_SAY.wash],
    again: () => [brushing() ? JOB_SAY.brush : at === 3 ? JOB_SAY.dry : at ? JOB_SAY.washNo : JOB_SAY.wash],
    down(px, py) {
      if (!rounds.open()) return false;
      if (brushing()) {
        const spot = touched(ctx, px, py, spots.filter(({ g }) => g.visible), 0.1); // prettier-ignore
        if (spot) rub(spot);
        return Boolean(spot);
      }
      const hit = touched(ctx, px, py, tools, 0.12);
      if (hit) take(hit);
      return Boolean(hit);
    },
    step: () => rounds.open() && (brushing() ? rub : take)(goal()),
    targets: () => (rounds.open() ? [ctx.project(goal().at)] : []),
    keep: () => rounds.keep({ at, gone: at === 3 ? spots.flatMap(({ g, i }) => (g.visible ? [] : [i])) : [] }),
    state: () => ({ ...rounds.state(at * 20 + (at === 3 ? spots.length - left : 0)), brushing: brushing() }),
    tick(dt, clock) {
      tools.forEach(({ id, g }) => {
        if (ctx.moving(g)) return;
        // For the little one the next tool nods.
        const nod = plan.rounds[0].show && rounds.open() && !brushing() && id === now() && !ctx.reduced;
        g.rotation.z = nod ? Math.sin(clock * 6) * 0.12 : 0;
      });
      spots.forEach((one) => {
        one.rub = clamp(one.rub - dt * 3, 0, 1);
        if (one.f.visible && !ctx.reduced) one.f.rotation.z = Math.sin(clock * 2 + one.i) * 0.08;
      });
    },
  };
}
