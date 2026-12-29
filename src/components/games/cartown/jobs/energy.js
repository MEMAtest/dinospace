import { starShape } from '../../../little/games/train/trainModels.js';
import { V, row } from '../../carnival/acts/actTools.js';
import { touched } from '../../jobs/jobKit.js';
import { makeRounds } from '../../jobs/rounds.js';
import { DARK, STEEL } from '../carModels.js';
import { COUNT, JOB_SAY } from './jobWords.js';

// What makes a car go? First the right pump for it, and then it gets full up to the star.
const TINT = { petrol: '#22b573', diesel: '#ffb51e', plug: '#2f86ff' };
// The picture on the pump and beside the car: a drop, a barrel, or a flash.
const PIC = {
  petrol(k, g) {
    k.ball(g, 0.36, k.paint('#ffffff', true), 0, -0.1, 0).scale.z = 0.3;
    k.cone(g, 0.33, 0.6, k.paint('#ffffff', true), 0, 0.26, 0, 22).scale.z = 0.3;
  },
  diesel(k, g) {
    k.drum(g, 0.34, 0.34, 0.8, k.paint('#ffffff', true), 0, 0, 0, 24).scale.z = 0.3;
    for (const y of [-0.2, 0.2]) k.box(g, 0.74, 0.08, 0.26, DARK, 0, y, 0, 0.03);
  },
  plug(k, g) {
    const p = [[0.18, 0.46], [-0.2, 0.02], [0.18, 0.02], [-0.16, -0.46]]; // prettier-ignore
    for (let i = 0; i < 3; i += 1) k.limb(g, k.paint('#ffffff', true), [...p[i], 0], [...p[i + 1], 0], 0.085);
  },
};
const picture = (id) => (k, g) => {
  k.drum(g, 0.78, 0.78, 0.16, '#ffffff', 0, 0, -0.1, 36).rotation.x = Math.PI / 2;
  k.drum(g, 0.68, 0.68, 0.2, TINT[id], 0, 0, -0.08, 36).rotation.x = Math.PI / 2;
  PIC[id](k, g);
};
const pump = (id) => (k, g) => {
  if (id === 'plug') {
    k.box(g, 1.15, 2.7, 0.8, '#ffffff', 0, 1.35, 0, 0.4);
    k.box(g, 0.9, 0.12, 0.84, k.paint('#5ff2ff', true), 0, 2.4, 0, 0.04);
    k.hose(g, '#2f86ff', [[0.5, 1.4, 0.2], [0.95, 1.2, 0.4], [0.9, 0.4, 0.4], [0.62, 0.9, 0.4]], [0.07, 0.07, 0.07, 0.11]); // prettier-ignore
  } else {
    k.box(g, 1.4, 2.6, 0.9, TINT[id], 0, 1.3, 0, 0.22);
    k.box(g, 1.6, 0.3, 1.1, '#ffffff', 0, 2.7, 0, 0.12);
    k.hose(g, DARK, [[0.66, 1.9, 0], [1.1, 1.7, 0.3], [1.05, 0.5, 0.3], [0.74, 1.1, 0.3]], [0.08, 0.08, 0.08, 0.13]); // prettier-ignore
  }
  k.box(g, 1.7, 0.16, 1.3, '#dfe6f6', 0, 0.06, 0, 0.05);
};
const HIGH = 3.1;
const meter = (full) => (k, g) => {
  k.box(g, 1.3, HIGH + 0.5, 0.3, '#ffffff', 0, HIGH / 2 + 0.45, -0.14, 0.18);
  k.box(g, 1.06, HIGH + 0.24, 0.32, DARK, 0, HIGH / 2 + 0.45, -0.1, 0.14);
  for (let i = 0; i < full; i += 1)
    k.box(g, 0.86, (HIGH / full) * 0.78, 0.1, '#4c5779', 0, 0.45 + ((i + 0.5) * HIGH) / full, 0.06, 0.05);
};
const star = (k, g) => {
  k.put(g, k.shape('fillstar', starShape), k.paint('#ffd21f', true), 0, 0, 0).scale.setScalar(1.2);
};

export function energyJob(ctx, plan, lend, kept) {
  const { tall } = ctx,
    carAt = tall ? [-0.9, 0, -0.6] : [-2.3, 0, -0.4],
    meterAt = tall ? [2.1, 0, 0] : [1.2, 0, 0],
    pumpZ = tall ? 3.3 : 1.6;
  let round = null,
    pumps = [],
    bars = [],
    cards = [],
    car = null,
    phase = 'pump',
    at = 0,
    tube = null;
  const wantOf = () => (phase === 'pump' ? [rounds.n() ? JOB_SAY.energyMore : JOB_SAY.energy] : phase === 'more' ? [JOB_SAY.energyHow] : [JOB_SAY.energyFill]); // prettier-ignore
  const rounds = makeRounds(ctx, plan, {
    kept,
    done: JOB_SAY.energyDone,
    line: () => [JOB_SAY.energyMore],
    begin(one, _, had) {
      round = one;
      phase = 'pump';
      at = one.had;
      cards = [];
      tube = null;
      const big = tall ? 0.96 : 1.24;
      car = rounds.own(ctx.put(() => {}, ...carAt));
      car.userData.car = lend.car(one.car, rounds.n() + 1, car);
      car.scale.setScalar(big);
      car.rotation.y = -0.16;
      rounds.own(ctx.put(picture(one.wants), carAt[0], tall ? 4 : 4.5, -0.4, null, 1.05));
      rounds.own(ctx.put(meter(one.full), ...meterAt));
      rounds.own(ctx.put(star, meterAt[0], HIGH + 1.05, 0.2));
      bars = Array.from({ length: one.full }, (_unused, i) => {
        const g = rounds.own(ctx.put((k, q) => k.box(q, 0.86, (HIGH / one.full) * 0.78, 0.16, k.paint('#5dffa0', true), 0, 0, 0, 0.05), meterAt[0], 0.45 + ((i + 0.5) * HIGH) / one.full, meterAt[2] + 0.1)); // prettier-ignore
        g.visible = i < at;
        return g;
      });
      const xs = tall ? row(one.pumps.length, 2.1) : [3.2, 5, 6.8].slice(0, one.pumps.length).map((x) => x - (one.pumps.length < 3 ? -0.8 : 0)); // prettier-ignore
      pumps = one.pumps.map((id, i) => {
        const g = rounds.own(ctx.put(pump(id), xs[i], 0, pumpZ, null, tall ? 0.8 : 0.94)),
          sign = rounds.own(
            ctx.put(picture(id), xs[i], tall ? 1.35 : 1.6, pumpZ + (tall ? 0.42 : 0.56), null, tall ? 0.62 : 0.7),
          );
        return { id, g, sign, at: V(xs[i], 1.4, pumpZ + 0.4) };
      });
      if (had?.phase && had.phase !== 'pump') {
        at = Math.max(one.had, had.at);
        bars.forEach((g, i) => (g.visible = i < at));
        join(had.phase);
      }
    },
  });
  const mine = () => pumps.find(({ id }) => id === round.wants);
  // The hose goes to the car.
  function join(next) {
    const from = mine().at,
      to = V(carAt[0] + (tall ? 1 : 1.5), 0.95, carAt[2] + 1);
    tube = rounds.own(
      ctx.put((k, g) => {
        k.hose(g, round.wants === 'plug' ? '#2f86ff' : DARK, [[from.x, 1.1, from.z], [(from.x + to.x) / 2, 0.2, from.z + 0.3], [to.x + 0.4, 0.5, to.z + 0.3], [to.x, to.y, to.z]], [0.09, 0.09, 0.09, 0.13]); // prettier-ignore
        k.drum(g, 0.15, 0.15, 0.4, STEEL, to.x, to.y, to.z, 14).rotation.x = Math.PI / 2;
      }),
    );
    phase = next;
    if (phase === 'more') {
      // Which number fits? One card is right, one too small, one too big.
      const n = round.full - at,
        z = tall ? 5.1 : 3.9;
      const list = [...new Set([n, Math.max(1, n - 1), n + 1, n + 2])].slice(0, 3).sort((a, b) => a - b);
      cards = list.map((value, i) => {
        const x = row(list.length, tall ? 1.7 : 2.1)[i] + (tall ? 0 : -1),
          g = rounds.own(ctx.put(() => {}, x, 0.7, z));
        g.add(lend.card(String(value), [0, 0, 0], tall ? 1.6 : 1.9));
        return { value, g, at: V(x, 0.7, z) };
      });
    }
  }
  function choose(one) {
    if (one.id !== round.wants) {
      ctx.sfx('boing');
      ctx.hop(one.g, 0.25);
      ctx.missed([JOB_SAY.energyNo]);
      return;
    }
    ctx.sfx('clank');
    const next = plan.little ? 'fill' : 'more';
    join(next);
    ctx.say(JOB_SAY[one.id === 'plug' ? 'electric' : one.id], next === 'fill' ? JOB_SAY.energyFill : JOB_SAY.energyHow);
  }
  function add() {
    bars[at].visible = true;
    ctx.burst(bars[at].position.clone().setZ(0.6), 6, { speed: 2, life: 0.5, colours: ['#5dffa0', '#ffffff'] });
    ctx.chime(at);
    at += 1;
  }
  function full() {
    rounds.wait();
    ctx.later(0.5, () => {
      ctx.sfx('success');
      ctx.burst(V(meterAt[0], HIGH + 1, 0.5), 24, { speed: 5 });
      tube.visible = false;
      ctx.go(car, [carAt[0] - (tall ? 9 : 13), 0, carAt[2]], 1.5);
      car.rotation.y = Math.PI;
      ctx.sfx('whirr');
      rounds.won(1.9);
    });
  }
  function fill() {
    ctx.sfx(round.wants === 'plug' ? 'swirl' : 'splash');
    ctx.hop(mine().g, 0.12);
    ctx.tell(COUNT[at]);
    add();
    if (at === round.full) full();
  }
  function count(one) {
    const n = round.full - at;
    if (one.value !== n) {
      ctx.sfx('boing');
      ctx.hop(one.g, 0.3);
      ctx.missed([one.value < n ? JOB_SAY.energyLess : JOB_SAY.energyLots]);
      return;
    }
    rounds.wait();
    ctx.sfx('success');
    ctx.hop(one.g, 0.5);
    for (let i = 0; i < n; i += 1) ctx.later(0.4 + i * 0.34, () => (ctx.sfx('plop'), add()));
    ctx.later(0.6 + n * 0.34, full);
  }
  rounds.put();
  const goal = () => (phase === 'more' ? cards.find(({ value }) => value === round.full - at) : mine());
  return {
    look: tall ? { x0: -3.2, x1: 3.2, y1: 4.9, z: 5.6, back: 0, lean: 0.36 } : { x0: -4.6, x1: 7.9, y1: 5.2, z: 4.4, back: 0, lean: 0.28 }, // prettier-ignore
    ask: wantOf,
    down(px, py) {
      if (!rounds.open()) return false;
      const hit = touched(ctx, px, py, phase === 'more' ? cards : phase === 'pump' ? pumps : [mine()], 0.12);
      if (hit) (phase === 'pump' ? choose : phase === 'more' ? count : fill)(hit);
      return Boolean(hit);
    },
    step: () => rounds.open() && (phase === 'pump' ? choose : phase === 'more' ? count : fill)(goal()),
    targets: () => (rounds.open() ? [ctx.project(goal().at)] : []),
    keep: () => rounds.keep({ phase, at }),
    state: () => ({ ...rounds.state(phase === 'pump' ? 0 : phase === 'more' ? 100 : 200 + at), phase }),
    tick(dt, clock) {
      if (car.position.x < carAt[0] - 0.1) lend.roll(car.userData.car, dt * 7);
      pumps.forEach(({ sign, id }) => sign.scale.setScalar((tall ? 0.62 : 0.7) * (phase === 'fill' && id === round.wants && !ctx.reduced ? 1 + Math.sin(clock * 5) * 0.08 : 1))); // prettier-ignore
    },
  };
}
