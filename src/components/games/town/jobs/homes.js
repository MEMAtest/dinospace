import { JOB_SAY, homeSum, livesOn } from '../townWords.js';
import { DEEP, HIGH, WIDE } from '../townModels.js';
import { V, row } from '../../carnival/acts/actTools.js';
import { makeChoose } from '../../jobs/jobKit.js';

// The animals wait in front with the number of their floor, or a sum for it. Each one goes to its own floor.
export function homesJob(ctx, plan, { floors, floorY }, kept = []) {
  const { list } = plan,
    front = ctx.tall ? 4.6 : 3.9,
    big = ctx.tall ? 1.3 : 1.25,
    xs = row(list.length, ctx.tall ? 1.95 : 2.05).map((x) => x + 0.45),
    high = Math.min(floors, Math.max(3, ...list.map((one) => one.floor)) + 1);

  // The sign hangs in front of its tummy, so that it hides no floor.
  const chest = (x, y, z) => [x, y + 0.68, z + 0.8];
  const all = list.map((one, i) => {
    const g = ctx.friend(one.who, xs[i], 0.05, front, big),
      text = one.sum ? one.sum.join('') : one.floor,
      sign = ctx.sign(text, '#3565cf', ...chest(xs[i], 0.05, front), one.sum ? 0.62 : 0.52);
    return { ...one, id: i, g, sign, home: [xs[i], 0.05, front], at: V(xs[i], 0.9, front), in: false };
  });
  const ledges = Array.from({ length: high }, (_, i) => ({
    id: i + 1,
    at: V(0.12, floorY(i) + HIGH / 2, DEEP / 2 + 0.2),
    x: (i % 2 ? 1 : -1) * 0.7,
  }));
  let over = false,
    shake = null;
  function balcony(id, x) {
    ctx.put(
      (k, g) => {
        k.box(g, 1.5, 0.12, 0.9, '#ffffff', 0, 0, 0, 0.03);
        for (let i = 0; i < 5; i += 1) k.box(g, 0.07, 0.36, 0.07, '#ffcf2e', -0.68 + i * 0.34, 0.22, 0.4, 0.02);
        k.box(g, 1.5, 0.08, 0.09, '#ffcf2e', 0, 0.42, 0.4, 0.02);
      },
      x,
      floorY(id - 1) + 0.08,
      DEEP / 2 + 0.5,
    );
  }
  all.forEach((one) => {
    if (!kept.includes(one.id)) return;
    const { x } = ledges[one.floor - 1];
    one.in = true;
    one.sign.visible = false;
    balcony(one.floor, x);
    one.g.position.set(x, floorY(one.floor - 1) + 0.14, DEEP / 2 + 0.42);
    one.g.scale.setScalar(0.66);
  });
  const tell = (one) => (one.sum ? homeSum(one.sum) : livesOn(one.floor));
  const choose = makeChoose(ctx, {
    things: () => (over ? [] : all.filter((one) => !one.in && !ctx.moving(one.g))),
    spots: () => ledges,
    // The whole floor can be touched, its number too. On a small screen a near miss counts.
    hit(px, py, one) {
      const p = ctx.reach(px, py, { z: DEEP / 2 });
      if (!p || p.x < -WIDE / 2 - 1.5 || p.x > WIDE / 2 + 0.7 || p.y < floorY(0) - 0.25 || p.y > floorY(high) + 0.4) return null;
      const at = ctx.project(ledges[one.floor - 1].at);
      if (Math.abs(at.y - py) < 26) return ledges[one.floor - 1];
      return ledges[Math.max(0, Math.min(high - 1, Math.floor((p.y - floorY(0)) / HIGH)))];
    },
    lift: (one) => one.g,
    low: 0.8,
    chosen(one) {
      ctx.sfx('pop');
      ctx.hop(one.g, 0.4);
      ctx.say(tell(one));
    },
    give(one, { id, x }) {
      if (id !== one.floor) {
        ctx.sfx('boing');
        ctx.missed(JOB_SAY.homesNo);
        shake = { id, t: 1 };
        return false;
      }
      one.in = true;
      one.sign.visible = false;
      balcony(id, x);
      ctx.go(one.g, [x, floorY(id - 1) + 0.14, DEEP / 2 + 0.42], 0.45, { arc: 0.6, big: 0.66 });
      ctx.sfx('doorbell');
      ctx.burst(V(x, floorY(id - 1) + 0.8, DEEP / 2 + 0.9), 14, { speed: 3 });
      if (all.every((other) => other.in)) {
        over = true;
        ctx.closing = true;
        all.forEach((other, i) => ctx.later(0.7 + i * 0.25, () => ctx.hop(other.g, 0.4)));
        ctx.later(1.1 + all.length * 0.25, () => ctx.finish(JOB_SAY.homesDone));
      } else ctx.say(JOB_SAY.homesYes);
      return true;
    },
    back: (one) => ctx.go(one.g, one.home, 0.4, { arc: 0.5 }),
  });
  const next = () => (over ? null : choose.held() ? ledges[choose.held().floor - 1] : all.find((one) => !one.in));
  return {
    look: {
      x0: Math.min(-WIDE / 2 - 0.9, xs[0] - 0.9),
      x1: Math.max(WIDE / 2 + 0.6, xs.at(-1) + 0.9),
      y1: floorY(high) + 0.2,
      z: front + 0.6,
    },
    ask: () => [choose.held() ? tell(choose.held()) : JOB_SAY.homes],
    ...choose,
    step() {
      const one = next(),
        held = choose.held();
      if (!one) return;
      const p = ctx.project(held ? one.at : one.at);
      choose.down(p.x, p.y);
      choose.up();
    },
    targets: () => (next() ? [ctx.project(next().at)] : []),
    keep: () => all.filter((one) => one.in).map((one) => one.id),
    state: () => ({ in: all.filter((one) => one.in).length, held: choose.held()?.floor ?? null, over }),
    tick(dt, clock) {
      if (shake && (shake.t -= dt * 2) <= 0) shake = null;
      all.forEach((one, i) => {
        ctx.swing(one.g, clock + i, 1, over || (one.in && clock % 4 > 3));
        const mine = choose.held() === one || choose.held()?.id === one.id,
          s = one.sum ? 0.62 : 0.52,
          { x, y, z } = one.g.position;
        one.sign.position.set(...chest(x, y, z));
        one.sign.scale.setScalar(s * (mine && !ctx.reduced ? 1.18 + Math.sin(clock * 7) * 0.08 : 1));
      });
    },
  };
}
