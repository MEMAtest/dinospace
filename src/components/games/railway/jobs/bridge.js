import { Group } from 'three';
import { V, row } from '../../carnival/acts/actTools.js';
import { touched } from '../../jobs/jobKit.js';
import { makeRounds } from '../../jobs/rounds.js';
import { STEEL } from '../trainModels.js';
import { fills } from './jobPlan.js';
import { JOB_SAY } from './jobWords.js';

// A bridge with a hole in it. Planks of different lengths: together they have to be just as long as the hole.
const TINT = ['#ff8a3c', '#2f86ff', '#ffc91f', '#22b573', '#8b5cf6'],
  Y = 2.3;
const plank = (long, u) => (k, g) => {
  const c = TINT[long - 1];
  k.box(g, long * u - 0.05, 0.36, 1.5, c, 0, 0, 0, 0.08);
  // As many lines as it is long.
  for (let i = 1; i < long; i += 1) k.box(g, 0.05, 0.38, 1.52, '#ffffff', (i - long / 2) * u, 0, 0, 0.01);
};
const cliff = (side) => (k, g) => {
  k.box(g, 9, 2.6, 4, '#9b8778', side * 4.5, 0.78, -0.6, 0.3);
  k.box(g, 9.1, 0.4, 4.2, '#7ecb5c', side * 4.5, 2.02, -0.6, 0.14);
  for (const z of [-0.45, 0.45]) k.box(g, 9, 0.12, 0.12, STEEL, side * 4.5, 2.5, z, 0.03);
  for (let i = 0; i < 9; i += 1) k.box(g, 0.34, 0.14, 1.5, '#8a5a34', side * (0.5 + i), 2.36, 0, 0.03);
};
const HOLD = {
  beam: (wide) => (k, g) => {
    for (const x of row(2, wide / 2.2)) k.box(g, 0.5, 2.6, 1.3, '#d8cbbb', x, Y - 1.5, 0, 0.1);
  },
  arch: (wide) => (k, g) => {
    const n = 14;
    for (let i = 0; i < n; i += 1) {
      const a = ((i + 0.5) / n) * Math.PI,
        one = k.box(g, ((wide / 2) * Math.PI) / n + 0.1, 0.42, 1.3, i % 2 ? '#e88b64' : '#d97a55', -Math.cos(a) * (wide / 2), Y - 2 + Math.sin(a) * 1.6, 0, 0.05); // prettier-ignore
      one.rotation.z = Math.atan2(1.6 * Math.cos(a), (wide / 2) * Math.sin(a));
    }
  },
  hanging: (wide) => (k, g) => {
    for (const z of [-0.85, 0.85]) {
      for (const s of [-1, 1]) k.box(g, 0.34, 4, 0.34, '#ef3b45', s * (wide / 2 + 0.2), Y + 1.2, z, 0.08);
      const at = (x) => Y + 0.5 + (x / (wide / 2)) ** 2 * 2.4;
      k.hose(g, '#fff3d9', row(7, wide / 6).map((x) => [x, at(x), z]), Array(7).fill(0.09)); // prettier-ignore
      for (const x of row(6, wide / 7)) k.limb(g, '#fff3d9', [x, Y, z], [x, at(x), z], 0.045);
    }
  },
};

export function bridgeJob(ctx, plan, lend, kept) {
  const most = Math.max(...plan.rounds.map(({ gap }) => gap)),
    u = Math.min(1, (ctx.tall ? 5.4 : 8) / most),
    front = 3.3;
  let round = null,
    placed = [], // [{ long, g }]
    piles = [],
    marks = null,
    train = null,
    gone = false;
  const used = () => placed.reduce((sum, { long }) => sum + long, 0),
    left = () => (-round.gap / 2) * u,
    lay = () => {
      let at = left();
      placed.forEach((one) => {
        one.x = at + (one.long * u) / 2;
        one.at = V(one.x, Y, 0.7);
        at += one.long * u;
      });
    };
  const rounds = makeRounds(ctx, plan, {
    kept,
    done: JOB_SAY.bridgeDone,
    line: () => [JOB_SAY.bridgeMore],
    begin(one, n, had) {
      round = one;
      gone = false;
      const wide = one.gap * u;
      for (const s of [-1, 1]) rounds.own(ctx.put(cliff(s), (s * wide) / 2, 0, 0));
      rounds.own(ctx.put((k, g) => k.box(g, wide + 0.4, 0.3, 5, k.paint('#5cc8f5', true), 0, 0, -0.6, 0.02), 0, 0, 0));
      // The hole, one box for each step.
      marks = rounds.own(ctx.put((k, g) => {
          for (let i = 0; i < one.gap; i += 1) {
            const x = left() + (i + 0.5) * u;
            for (const y of [-0.2, 0.2]) k.box(g, u - 0.12, 0.05, 0.05, k.paint('#ffffff', true), x, Y + y, 0.8, 0.01);
            for (const s of [-1, 1]) k.box(g, 0.05, 0.44, 0.05, k.paint('#ffffff', true), x + s * (u / 2 - 0.06), Y, 0.8, 0.01);
          }
        }, 0, 0, 0)); // prettier-ignore
      placed = (had ?? []).map((long) => ({ long, g: rounds.own(ctx.put(plank(long, u), 0, Y, 0)) }));
      lay();
      placed.forEach(({ g, x }) => (g.position.x = x));
      const total = one.planks.reduce((sum, long) => sum + long, 0) * u + (one.planks.length - 1) * 0.5;
      let x = -total / 2;
      piles = one.planks.map((long) => {
        const mid = x + (long * u) / 2;
        x += long * u + 0.5;
        const g = rounds.own(ctx.put((k, q) => {
            for (const y of [0.18, 0.56]) {
const part = new Group();
              plank(long, u)(k, part);
              part.position.y = y;
              q.add(part);
            }
          }, mid, 0, front)); // prettier-ignore
        rounds.own(ctx.sign(String(long), TINT[long - 1], mid, 1.14, front + 0.5, 0.4));
        return { long, g, x: mid, at: V(mid, 0.5, front + 0.6) };
      });
      train = rounds.own(lend.train('diesel', n, ctx.box));
      train.position.set((-wide / 2) - 9.5, Y + 0.24, 0); // prettier-ignore
    },
  });
  function add(pile) {
    const rest = round.gap - used();
    if (pile.long > rest) {
      ctx.sfx('boing');
      ctx.hop(pile.g, 0.25);
      ctx.missed([JOB_SAY.bridgeLong]);
      return;
    }
    rounds.wait();
    const one = { long: pile.long, g: rounds.own(ctx.put(plank(pile.long, u), pile.x, 0.6, front)) };
    placed.push(one);
    lay();
    ctx.sfx('pop');
    ctx.go(one.g, [one.x, Y, 0], 0.5, {
      arc: 1.4,
      then() {
        ctx.sfx('tock');
        const now = round.gap - used();
        if (!now) {
          full();
          return;
        }
        rounds.wait(false);
        if (!round.planks.some((long) => long <= now)) ctx.missed([JOB_SAY.bridgeStuck]);
      },
    });
  }
  // Out again, and the ones after it move up.
  function out(one) {
    placed = placed.filter((other) => other !== one);
    lay();
    const pile = piles.find(({ long }) => long === one.long);
    ctx.sfx('swish');
    ctx.go(one.g, [pile.x, 0.6, front], 0.4, { arc: 1, then: () => rounds.drop(one.g) });
    placed.forEach((other) => ctx.go(other.g, [other.x, Y, 0], 0.3));
  }
  function full() {
    marks.visible = false;
    ctx.sfx('success');
    const hold = rounds.own(ctx.put(HOLD[round.kind](round.gap * u), 0, 0, 0));
    hold.scale.set(1, 0.01, 1);
    grow = { g: hold, t: 0 };
    ctx.burst(V(0, Y + 0.6, 1), 24, { speed: 5 });
    ctx.say(JOB_SAY[round.kind]);
    ctx.later(1, () => {
      gone = true;
      ctx.sfx('whistle');
      ctx.go(train, [(round.gap * u) / 2 + 13, Y + 0.24, 0], 3);
    });
    rounds.won(4.2);
  }
  let grow = null;
  rounds.put();
  // What to touch next: a plank that still leaves a way to the end, or the one that has to come out.
  const next = () => {
    const rest = round.gap - used(),
      pile = [...piles].reverse().find(({ long }) => long <= rest && fills(rest - long, round.planks));
    return pile ?? placed.at(-1);
  };
  return {
    look: ctx.tall
      ? { x0: -3.6, x1: 3.6, y1: 5, z: 4.4, back: 0, lean: 0.24 }
      : { x0: -5.6, x1: 5.6, y1: 4.9, z: 4, back: 0, lean: 0.2 },
    ask: () => [rounds.n() ? JOB_SAY.bridgeMore : JOB_SAY.bridge],
    down(px, py) {
      if (!rounds.open()) return false;
      const hit = touched(ctx, px, py, piles, 0.12);
      if (hit) {
        add(hit);
        return true;
      }
      const lying = touched(ctx, px, py, placed, 0.06);
      if (lying) out(lying);
      return Boolean(lying);
    },
    step() {
      if (!rounds.open()) return;
      const one = next();
      if (piles.includes(one)) add(one);
      else out(one);
    },
    targets: () => (rounds.open() && next() ? [ctx.project(next().at)] : []),
    keep: () => rounds.keep(placed.map(({ long }) => long), false), // prettier-ignore
    state: () => ({ ...rounds.state(used()), gap: round.gap, stuck: !piles.includes(next()) }),
    tick(dt) {
      if (grow) {
        grow.t = Math.min(1, grow.t + dt * 2.4);
        grow.g.scale.y = Math.max(0.01, 1 - (1 - grow.t) ** 3);
        if (grow.t === 1) grow = null;
      }
      if (gone) lend.roll(train, dt * 11);
    },
  };
}
