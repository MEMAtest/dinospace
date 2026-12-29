import { V, row } from '../../carnival/acts/actTools.js';
import { touched } from '../../jobs/jobKit.js';
import { makeRounds } from '../../jobs/rounds.js';
import { TAU } from '../../worldquest/questKit.js';
import { GOLD, STEEL, hull } from '../carModels.js';
import { SIZES } from './jobPlan.js';
import { COUNT, JOB_SAY } from './jobWords.js';

// A flat tyre: the nuts come off in the order of their numbers, then the new wheel has to be just as big.
const HUB = 2.1; // how high the middle of the wheel is
const wheel =
  (r, flat = false) =>
  (k, g) => {
    const z = 0;
    k.hoop(g, r * 0.8, r * 0.24, '#2f3650', 0, 0, z).scale.set(1, flat ? 0.93 : 1, 1.3);
    if (flat) k.box(g, r * 1.3, r * 0.2, r * 0.6, '#2f3650', 0, -r * 0.9, z, 0.08);
    k.drum(g, r * 0.64, r * 0.64, 0.3, STEEL, 0, 0, z, 40).rotation.x = Math.PI / 2;
    k.drum(g, r * 0.54, r * 0.54, 0.34, '#eef2fb', 0, 0, z, 40).rotation.x = Math.PI / 2;
    for (let i = 0; i < 18; i += 1) {
      const a = (i / 18) * TAU;
      k.box(g, r * 0.05, r * 0.16, 0.06, '#59638a', Math.sin(a) * r * 0.9, Math.cos(a) * r * 0.9, z + r * 0.27, 0.01).rotation.z =
        -a;
    }
    k.drum(g, r * 0.12, r * 0.12, 0.44, GOLD, 0, 0, z, 20).rotation.x = Math.PI / 2;
  };
const nut = (k, g) => {
  k.drum(g, 0.34, 0.34, 0.2, GOLD, 0, 0, 0, 6).rotation.x = Math.PI / 2;
};
// The side of the car, with a round arch over the wheel.
const side = (k, g) => {
  const blue = '#2f86ff';
  hull(k, g, 'jackcar', [[-3.5, 1.5], [-3.7, 2.7], [-3.2, 3.6], [-1.2, 4.1], [2.6, 4.1], [5.4, 3.9], [5.7, 2.6], [5.4, 1.4], [1, 1.2]], 1.2, blue, { edge: 0.3, z: -1.5 }); // prettier-ignore
  hull(k, g, 'jackroof', [[-1.2, 3.9], [-0.2, 5.5], [0.8, 5.8], [3.2, 5.7], [4.6, 4.8], [4.9, 3.9]], 1, blue, { edge: 0.3, z: -1.5 }); // prettier-ignore
  for (const [x, w] of [[0.7, 1.7], [2.9, 1.8]]) k.box(g, w, 1, 0.1, k.paint('#c9f1ff', true), x, 4.72, -0.96, 0.05); // prettier-ignore
  k.box(g, 0.5, 0.12, 0.12, STEEL, 2.4, 3.5, -0.86, 0.05);
  k.box(g, 0.06, 2, 0.06, '#1f63c9', 2, 2.9, -0.88, 0.02);
  k.box(g, 0.2, 0.6, 0.4, k.paint('#fff2b8', true), -3.6, 2.9, -1.3, 0.09);
  const arc = (r) => Array.from({ length: 25 }, (_, i) => [Math.cos(-0.5 + (i / 24) * (Math.PI + 1)) * r, HUB + Math.sin(-0.5 + (i / 24) * (Math.PI + 1)) * r]); // prettier-ignore
  hull(k, g, 'archrim', arc(2), 0.3, STEEL, { sharp: true, edge: 0.05, z: -0.98 });
  hull(k, g, 'arch', arc(1.84), 0.3, '#28304d', { sharp: true, edge: 0.05, z: -0.9 });
  // The jack holds it up.
  k.box(g, 1.7, 0.24, 1, '#ef3b45', 3.4, 0.12, -1.2, 0.08);
  k.limb(g, '#ef3b45', [2.8, 0.2, -1.2], [4, 1.4, -1.2], 0.12);
  k.limb(g, '#ef3b45', [4, 0.2, -1.2], [2.8, 1.4, -1.2], 0.12);
  k.drum(g, 0.3, 0.3, 0.6, STEEL, 0, HUB, -0.7, 24).rotation.x = Math.PI / 2;
};
const outline = (r) => (k, g) => {
  for (let i = 0; i < 20; i += 1) {
    const a = (i / 20) * TAU;
    k.ball(g, 0.075, k.paint('#ffe066', true), Math.cos(a) * r, Math.sin(a) * r, 0);
  }
};

export function tyresJob(ctx, plan, lend, kept) {
  const { tall } = ctx;
  let round = null,
    nuts = [],
    order = [],
    wheels = [],
    old = null,
    ghost = null,
    at = 0,
    phase = 'nuts';
  const r = () => SIZES[round.size];
  const shelf = (big) => {
    // The new wheels stand in front.
    const list = round.sizes,
      gap = tall ? 2 : 3.1;
    wheels = list.map((size, i) => {
      const x = tall && list.length > 3 ? row(2, 2.9)[i % 2] : row(list.length, gap)[i],
        z = tall ? (list.length > 3 ? (i < 2 ? 3.4 : 6) : 4) : 3.2,
        scale = tall ? 0.72 : 0.84,
        y = SIZES[size] * scale,
        g = rounds.own(ctx.put(wheel(SIZES[size]), x, y, z, null, scale));
      if (big) ctx.hop(g, 0.4);
      return { size, g, home: [x, y, z], at: V(x, y, z + 0.4) };
    });
  };
  const rounds = makeRounds(ctx, plan, {
    kept,
    done: JOB_SAY.tyresDone,
    line: () => [JOB_SAY.tyresMore],
    begin(one, _, had) {
      round = one;
      phase = had?.phase ?? 'nuts';
      at = had?.at ?? 0;
      wheels = [];
      order = [...one.nuts].sort((a, b) => a - b);
      rounds.own(ctx.put(side, 0, 0, 0));
      old = rounds.own(ctx.put(wheel(r(), true), 0, HUB, -0.4));
      old.visible = phase === 'nuts';
      ghost = rounds.own(ctx.put(outline(r()), 0, HUB, -0.7));
      ghost.visible = phase !== 'nuts';
      const ring = tall ? 1.36 : 1.42;
      nuts = one.nuts.map((n, i) => {
        // In a ring that is wider than the wheel's own, so that small fingers hit the right one.
        const a = (i / one.nuts.length) * TAU + Math.PI / 2,
          x = Math.cos(a) * ring,
          y = HUB + Math.sin(a) * ring,
          g = rounds.own(ctx.put(nut, x, y, 0.5, null, tall ? 1.7 : 1.6));
        g.add(lend.card(String(n), [0, 0, 0.16], 0.72));
        g.visible = order.indexOf(n) >= at && phase === 'nuts';
        return { n, g, home: [x, y, 0.5], at: V(x, y, 0.7) };
      });
      if (phase === 'wheel') shelf(false);
    },
  });
  const bare = (g) => g.children.filter(({ userData }) => !userData.baked).forEach((card) => (card.visible = false));
  function undo(one) {
    if (one.n !== order[at]) {
      ctx.sfx('boing');
      ctx.hop(one.g, 0.2);
      ctx.missed([JOB_SAY.tyresNo]);
      return;
    }
    ctx.sfx('clack');
    ctx.chime(at);
    if (one.n <= 20) ctx.tell(COUNT[one.n - 1]);
    const i = at;
    at += 1;
    // On the ground it is only a nut: its number has been used.
    bare(one.g);
    ctx.go(one.g, [row(order.length, 0.6)[i] + (tall ? 0 : -5.2), 0.3, tall ? 1.4 : 1.6], 0.5, { arc: 0.9, big: 0.8 });
    if (at < order.length) return;
    rounds.wait();
    ctx.later(0.8, () => {
      ctx.sfx('plop');
      ctx.go(old, [tall ? -8 : -12, r(), 0.6], 1.1);
      ctx.later(0.7, () => {
        phase = 'wheel';
        ghost.visible = true;
        shelf(true);
        ctx.say(JOB_SAY.tyresWheel);
        ctx.later(0.6, () => rounds.wait(false));
      });
    });
  }
  function put(one) {
    rounds.wait();
    ctx.sfx('jump');
    ctx.go(one.g, [0, HUB, 0], 0.6, {
      arc: 0.7,
      big: 1,
      then() {
        if (one.size === round.size) {
          ghost.visible = false;
          ctx.sfx('success');
          ctx.say(JOB_SAY.tyresFit);
          order.forEach((n, i) =>
            ctx.later(0.5 + i * 0.3, () => {
              const { g, home } = nuts.find((other) => other.n === n);
              g.visible = true;
              ctx.sfx('clack');
              ctx.go(g, [home[0] * 0.36, HUB + (home[1] - HUB) * 0.36, 0.3], 0.3, { arc: 0.4, big: 0.62 });
            }),
          );
          ctx.later(0.8 + order.length * 0.3, () => {
            ctx.burst(V(0, HUB, 1), 30, { speed: 5 });
            rounds.won(1.4);
          });
          return;
        }
        ctx.sfx('boing');
        ctx.missed([one.size > round.size ? JOB_SAY.tyresBig : JOB_SAY.tyresSmall]);
        ctx.later(0.9, () => ctx.go(one.g, one.home, 0.5, { arc: 0.7, big: tall ? 0.72 : 0.84, then: () => rounds.wait(false) }));
      },
    });
  }
  rounds.put();
  const goal = () => (phase === 'nuts' ? nuts.find(({ n }) => n === order[at]) : wheels.find(({ size }) => size === round.size));
  return {
    look: tall ? { x0: -3.1, x1: 3.1, y1: 5.4, z: 6.8, back: -1, lean: 0.34 } : { x0: -6.6, x1: 6.6, y1: 5.6, z: 4, back: -1, lean: 0.24 }, // prettier-ignore
    ask: () => [phase === 'wheel' ? JOB_SAY.tyresWheel : rounds.n() ? JOB_SAY.tyresMore : JOB_SAY.tyres],
    down(px, py) {
      if (!rounds.open()) return false;
      const hit = phase === 'nuts' ? ctx.pick(px, py, nuts.filter(({ g, n }) => g.visible && order.indexOf(n) >= at), 0.09) : touched(ctx, px, py, wheels, 0.1); // prettier-ignore
      if (hit) (phase === 'nuts' ? undo : put)(hit);
      return Boolean(hit);
    },
    step: () => rounds.open() && (phase === 'nuts' ? undo : put)(goal()),
    targets: () => (rounds.open() ? [ctx.project(goal().at)] : []),
    keep: () => rounds.keep({ phase, at: phase === 'wheel' ? order.length : at }),
    state: () => ({ ...rounds.state(phase === 'nuts' ? at : 50), phase }),
    tick(dt, clock) {
      if (ghost.visible && !ctx.reduced) ghost.rotation.z = clock * 0.3;
      if (phase === 'nuts' && old.position.x < -0.2) old.rotation.z += dt * 5;
    },
  };
}
