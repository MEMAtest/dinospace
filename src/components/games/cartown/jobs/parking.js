import { V } from '../../carnival/acts/actTools.js';
import { touched } from '../../jobs/jobKit.js';
import { makeRounds } from '../../jobs/rounds.js';
import { isOut, slide, wayOut } from './jobPlan.js';
import { JOB_SAY } from './jobWords.js';

// A full car park from above. A touch lets a car roll until something is in its way. His own car has to get out on the right.
const yard = (n, cell, row) => (k, g) => {
  const wide = n * cell;
  k.box(g, wide + 0.5, 0.14, wide + 0.5, '#69718f', 0, 0.07, 0, 0.1);
  for (let i = 0; i <= n; i += 1) {
    k.box(g, 0.06, 0.02, wide, '#8f98b6', -wide / 2 + i * cell, 0.15, 0, 0.01);
    k.box(g, wide, 0.02, 0.06, '#8f98b6', 0, 0.15, -wide / 2 + i * cell, 0.01);
  }
  // A wall all round, with one gap.
  const wall = (x, z, w, d) => k.box(g, w, 0.5, d, '#ffffff', x, 0.3, z, 0.1);
  wall(0, -wide / 2 - 0.25, wide + 1, 0.4);
  wall(0, wide / 2 + 0.25, wide + 1, 0.4);
  wall(-wide / 2 - 0.25, 0, 0.4, wide + 0.4);
  const gap = -wide / 2 + row * cell;
  if (row) wall(wide / 2 + 0.25, (-wide / 2 + gap) / 2, 0.4, gap + wide / 2);
  if (row < n - 1) wall(wide / 2 + 0.25, (gap + cell + wide / 2) / 2, 0.4, wide / 2 - gap - cell);
  // The way out, with arrows.
  k.box(g, 2.6, 0.1, cell, '#7d86a6', wide / 2 + 1.5, 0.05, gap + cell / 2, 0.04);
  for (const x of [0.8, 1.8]) {
    const tip = k.cone(g, 0.32, 0.6, k.paint('#5dffa0', true), wide / 2 + x, 0.14, gap + cell / 2, 3);
    tip.scale.set(1, 1, 0.12);
    tip.rotation.set(-Math.PI / 2, 0, -Math.PI / 2, 'XYZ');
  }
};
const ring = (long, cell) => (k, g) => {
  for (const s of [-1, 1]) {
    k.box(g, long * cell - 0.06, 0.04, 0.1, k.paint('#ffe066', true), 0, 0, s * (cell / 2 - 0.05), 0.02);
    k.box(g, 0.1, 0.04, cell - 0.06, k.paint('#ffe066', true), s * ((long * cell) / 2 - 0.05), 0, 0, 0.02);
  }
};
const KIND = {
  2: ['mini', 'electric', 'jeep', 'icecream', 'mini', 'electric'],
  3: ['bus', 'tipper', 'bus', 'tipper', 'bus', 'tipper'],
};

export function parkingJob(ctx, plan, lend, kept) {
  const { tall } = ctx;
  let round = null,
    now = [],
    bodies = [],
    halo = null,
    cell = 1,
    moves = 0,
    next = null,
    out = false;
  const spot = ({ x, y, long, flat }) => {
    const half = (round.n * cell) / 2;
    return [-half + (x + (flat ? long : 1) / 2) * cell + (tall ? -0.5 : -0.6), 0.14, -half + (y + (flat ? 1 : long) / 2) * cell];
  };
  const rounds = makeRounds(ctx, plan, {
    kept,
    done: JOB_SAY.parkingDone,
    line: () => [JOB_SAY.parkingMore],
    begin(one, _, had) {
      round = one;
      now = had?.now ?? one.cars;
      moves = had?.moves ?? 0;
      out = false;
      cell = (tall ? 5 : 7) / one.n;
      rounds.own(ctx.put(yard(one.n, cell, one.cars[0].y), tall ? -0.5 : -0.6, 0, 0));
      bodies = now.map((car, i) => {
        const g = rounds.own(ctx.put(() => {}, ...spot(car))),
          kind = i ? KIND[car.long][i % 6] : null,
          mine = lend.car(kind, i, g, i ? null : lend.driver);
        mine.scale.setScalar(Math.min((car.long * cell * 0.9) / mine.userData.long, (cell * 0.92) / 1.9));
        g.rotation.y = car.flat ? 0 : -Math.PI / 2;
        g.userData.car = mine;
        return { i, g, at: V(...spot(car)).setY(0.6) };
      });
      halo = rounds.own(ctx.put(ring(2, cell), 0, 0, 0));
      next = wayOut(one.n, now);
    },
  });
  function touch({ i, g }) {
    const made = isOut(round.n, now) && i === 0 ? null : slide(round.n, now, i);
    if (!made) {
      ctx.sfx('boing');
      ctx.hop(g, 0.2);
      ctx.missed([JOB_SAY.parkingNo]);
      return;
    }
    rounds.wait();
    const far = Math.abs(made[i].x - now[i].x) + Math.abs(made[i].y - now[i].y);
    now = made;
    moves += 1;
    ctx.sfx('whirr');
    ctx.go(g, spot(now[i]), 0.25 + far * 0.13, {
      then() {
        ctx.sfx('tock');
        bodies[i].at.set(...spot(now[i])).setY(0.6);
        if (isOut(round.n, now)) {
          leave();
          return;
        }
        const had = next?.length ?? 0;
        next = wayOut(round.n, now);
        if (!next) {
          // It cannot be solved from here: back to how it was.
          ctx.say(JOB_SAY.parkingAgain);
          ctx.later(1.8, () => {
            now = round.cars;
            bodies.forEach((one, j) => {
              ctx.go(one.g, spot(now[j]), 0.5, { arc: 0.5 });
              one.at.set(...spot(now[j])).setY(0.6);
            });
            next = wayOut(round.n, now);
            ctx.later(0.7, () => rounds.wait(false));
          });
          return;
        }
        if (next.length === 1 && had !== 1) ctx.say(JOB_SAY.parkingFree);
        rounds.wait(false);
      },
    });
  }
  function leave() {
    out = true;
    ctx.sfx('horn');
    ctx.say(JOB_SAY.parkingGo);
    const { g } = bodies[0];
    ctx.later(0.3, () => ctx.go(g, [g.position.x + (tall ? 7 : 12), g.position.y, g.position.z], 1.4));
    ctx.burst(V(g.position.x + 1, 1.4, g.position.z), 30, { speed: 5 });
    rounds.won(2);
  }
  rounds.put();
  return {
    look: tall ? { x0: -3.4, x1: 3.2, y1: 1, z: 3, back: -3, lean: 1.02 } : { x0: -5.4, x1: 5.6, y1: 1, z: 4, back: -4, lean: 0.98 }, // prettier-ignore
    ask: () => [rounds.n() ? JOB_SAY.parkingMore : JOB_SAY.parking],
    again: () => [next?.length === 1 ? JOB_SAY.parkingFree : JOB_SAY.parking],
    down(px, py) {
      if (!rounds.open()) return false;
      const hit = touched(ctx, px, py, bodies, 0.08);
      if (hit) touch(hit);
      return Boolean(hit);
    },
    step: () => rounds.open() && next && touch(bodies[next[0]]),
    targets: () => (rounds.open() && next?.length ? [ctx.project(bodies[next[0]].at)] : []),
    keep: () => rounds.keep({ now, moves }),
    state: () => ({ ...rounds.state(moves), left: next?.length }),
    tick(dt, clock) {
      bodies.forEach(({ g }) => ctx.moving(g) && lend.roll(g.userData.car, dt * 5));
      halo.position.copy(bodies[0].g.position).setY(0.18);
      halo.visible = !out && (ctx.reduced || Math.sin(clock * 4) > -0.5);
    },
  };
}
