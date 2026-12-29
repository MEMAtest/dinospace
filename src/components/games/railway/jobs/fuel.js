import { starShape } from '../../../little/games/train/trainModels.js';
import { V, row } from '../../carnival/acts/actTools.js';
import { touched } from '../../jobs/jobKit.js';
import { makeRounds } from '../../jobs/rounds.js';
import { DARK, GOLD, STEEL } from '../trainModels.js';
import { COUNT, JOB_SAY } from './jobWords.js';

// The diesel engine: first the tank up to the star, then its cylinders beat one after another, and he makes them beat the same way.
const TANK = { high: 3.4, r: 0.78 },
  TINT = ['#ef3b45', '#2f86ff', '#22b573', '#ffb51e'];
const tank = (many) => (k, g) => {
  k.drum(g, TANK.r + 0.24, TANK.r + 0.34, 0.4, DARK, 0, 0.2, 0, 30);
  k.drum(g, TANK.r + 0.2, TANK.r + 0.2, 0.3, DARK, 0, TANK.high + 0.55, 0, 30);
  k.box(g, 1.5, TANK.high, 0.2, '#dfe6f5', 0, TANK.high / 2 + 0.4, -0.7, 0.06);
  for (const x of [-0.92, 0.92]) k.drum(g, 0.1, 0.1, TANK.high + 0.2, STEEL, x, TANK.high / 2 + 0.4, 0.2, 14);
  for (let i = 1; i <= many; i += 1) k.box(g, 0.4, 0.06, 0.1, DARK, -0.62, 0.4 + (TANK.high * i) / many, 0.9, 0.01);
};
const star = (k, g) => {
  k.put(g, k.shape('fuelstar', starShape), k.paint('#ffd21f', true), 0, 0, 0).scale.setScalar(1.3);
  k.box(g, 1.9, 0.08, 0.07, k.paint('#ffd21f', true), -1.3, 0, 0, 0.02);
};
const pump = (k, g) => {
  k.box(g, 1.3, 2, 0.9, '#ef3b45', 0, 1, 0, 0.18);
  k.box(g, 1, 0.6, 0.1, k.paint('#e8fbff', true), 0, 1.5, 0.45, 0.06);
  k.drum(g, 0.4, 0.4, 0.16, '#22c55e', 0, 0.75, 0.5, 26).rotation.x = Math.PI / 2;
  k.hose(g, DARK, [[-0.6, 1.5, 0], [-1.05, 1.9, 0], [-1.3, 1.1, 0], [-1.7, 0.6, 0]], [0.09, 0.1, 0.1, 0.1]); // prettier-ignore
};
const block = (wide) => (k, g) => {
  k.box(g, wide + 0.7, 1.5, 1.7, '#5b6580', 0, 0.75, 0, 0.16);
  k.box(g, wide + 0.9, 0.24, 1.9, DARK, 0, 1.55, 0, 0.08);
  for (let i = 0; i < 3; i += 1) k.box(g, wide + 0.3, 0.1, 0.1, '#7d88a6', 0, 0.4 + i * 0.36, 0.88, 0.03);
};
const piston = (colour) => (k, g) => {
  k.drum(g, 0.2, 0.2, 1, STEEL, 0, -0.4, 0, 16);
  k.drum(g, 0.52, 0.52, 0.62, colour, 0, 0.3, 0, 28);
  k.drum(g, 0.55, 0.55, 0.12, GOLD, 0, 0.62, 0, 28);
};
const ring = (k, g) => (k.hoop(g, 0.72, 0.1, k.paint('#ffffff', true), 0, 0, 0).rotation.x = Math.PI / 2);

export function fuelJob(ctx, plan, lend, kept) {
  const tall = ctx.tall,
    left = tall ? -2.2 : -4.3,
    right = tall ? 1.3 : 2.5,
    gap = tall ? 1.24 : 1.5,
    pumpAt = tall ? [-0.2, 0, 3.4] : [-1.35, 0, 0.9];
  let round = null,
    filled = 0,
    level = 0,
    phase = 'fill',
    at = 0, // in the beat
    pool = null,
    tap = null,
    pots = [];
  const top = () => Math.max(round.mark + 2, 6),
    y = (n) => 0.4 + (TANK.high * n) / top();
  function bang(i, then) {
    const one = pots[i];
    one.kick = 1;
    ctx.chime(i * 2);
    ctx.burst(V(one.x, 2.9, 0.2), 6, { colours: ['#ffb347', '#ffe066'], speed: 2.4, life: 0.5 });
    if (then) ctx.later(0.62, then);
  }
  function play() {
    rounds.wait();
    phase = 'hear';
    at = 0;
    round.beat.forEach((i, n) => ctx.later(0.7 + n * 0.68, () => bang(i)));
    ctx.later(0.9 + round.beat.length * 0.68, () => {
      phase = 'beat';
      rounds.wait(false);
      ctx.say(JOB_SAY.fuelTurn);
    });
  }
  const rounds = makeRounds(ctx, plan, {
    kept,
    done: JOB_SAY.fuelDone,
    line: () => [JOB_SAY.fuelMore],
    begin(one, n, had) {
      round = one;
      filled = had?.filled ?? one.had;
      level = filled;
      phase = had?.phase === 'beat' ? 'beat' : 'fill';
      at = 0;
      const wide = (one.many - 1) * gap + 0.9;
      rounds.own(ctx.put(tank(top()), left, 0, 0));
      pool = rounds.own(ctx.put((k, g) => k.drum(g, TANK.r, TANK.r, 1, k.paint('#ffb020', true), 0, 0.5, 0, 30), left, 0.4, 0));
      rounds.own(ctx.put(star, left + (tall ? 1.5 : 1.75), y(one.mark), 0.86, null, tall ? 0.72 : 1));
      rounds.own(ctx.put(block(wide), right, 0, 0));
      pots = row(one.many, gap).map((x, i) => {
        const g = rounds.own(ctx.put(piston(TINT[i]), right + x, 1.95, 0.1)),
          halo = rounds.own(ctx.put(ring, right + x, 2.64, 0.1));
        return { i, g, halo, x: right + x, at: V(right + x, 2.3, 0.4), kick: 0 };
      });
      tap = { g: rounds.own(ctx.put(pump, ...pumpAt)), at: V(pumpAt[0], 1, pumpAt[2] + 0.5) };
    },
  });
  function fill() {
    ctx.sfx('splash');
    ctx.hop(tap.g, 0.18);
    filled += 1;
    if (filled > round.mark) {
      ctx.burst(V(left, 4.2, 0.4), 16, { colours: ['#ffb020', '#ffd98a'], speed: 3 });
      rounds.wait();
      ctx.missed([JOB_SAY.fuelSpill]);
      ctx.later(1.2, () => {
        filled = round.mark - 1;
        rounds.wait(false);
      });
      return;
    }
    ctx.tell(COUNT[filled - 1]);
    if (filled < round.mark) return;
    rounds.wait();
    ctx.later(0.7, () => {
      ctx.sfx('success');
      ctx.say(JOB_SAY.fuelListen);
      ctx.later(1.7, play);
    });
  }
  function beat(i) {
    if (i !== round.beat[at]) {
      pots[i].kick = 0.4;
      ctx.sfx('boing');
      ctx.missed([JOB_SAY.fuelNo]);
      rounds.wait();
      ctx.later(1.5, play);
      return;
    }
    bang(i);
    at += 1;
    if (at < round.beat.length) return;
    ctx.sfx('success');
    phase = 'run';
    ctx.burst(V(right, 3.4, 0.4), 26, { speed: 5 });
    rounds.won(3);
  }
  rounds.put();
  return {
    look: tall
      ? { x0: -3.4, x1: 3.6, y1: 4.6, z: 4.6, back: 0, lean: 0.3 }
      : { x0: -5.7, x1: 5.3, y1: 4.5, z: 2.6, back: 0, lean: 0.2 },
    ask: () => [rounds.n() ? JOB_SAY.fuelMore : JOB_SAY.fuel],
    again: () => (phase === 'beat' ? [JOB_SAY.fuelTurn] : [rounds.n() ? JOB_SAY.fuelMore : JOB_SAY.fuel]),
    down(px, py) {
      if (!rounds.open()) return false;
      if (phase === 'fill') {
        const hit = touched(ctx, px, py, [tap], 0.16);
        if (hit) fill();
        return Boolean(hit);
      }
      const hit = touched(ctx, px, py, pots, 0.14);
      if (hit) beat(hit.i);
      return Boolean(hit);
    },
    step: () => rounds.open() && (phase === 'fill' ? fill() : beat(round.beat[at])),
    targets: () => (rounds.open() ? [ctx.project(phase === 'fill' ? tap.at : pots[round.beat[at]].at)] : []),
    keep: () => rounds.keep({ filled: Math.min(filled, round.mark), phase }, false),
    state: () => ({ ...rounds.state(phase === 'fill' ? filled : 100 + at), phase }),
    tick(dt, clock) {
      level += (Math.min(filled, round.mark + 0.6) - level) * Math.min(1, dt * 6);
      pool.scale.y = Math.max(0.02, (TANK.high * level) / top());
      pots.forEach((one) => {
        one.kick = Math.max(0, one.kick - dt * 2.4);
        const run = phase === 'run' && !ctx.reduced ? Math.sin(clock * 14 + one.i * 1.7) * 0.3 : 0;
        one.g.position.y = 1.95 + Math.sin(one.kick * Math.PI) * 0.55 + run;
        one.halo.position.y = one.g.position.y + 0.72;
        one.halo.visible = one.kick > 0.05 || (phase === 'beat' && rounds.open() && plan.little && !ctx.reduced && Math.sin(clock * 5) > 0.2 && one.i === round.beat[at] && at === 0); // prettier-ignore
      });
    },
  };
}
