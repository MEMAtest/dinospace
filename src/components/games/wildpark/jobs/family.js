import { BABY, JOB_SAY } from '../parkWords.js';
import { V, row } from '../../carnival/acts/actTools.js';
import { makeChoose } from '../../jobs/jobKit.js';

// The mums stand at the back, and the babies are lost in front. Each baby goes to its own mum.
export function familyJob(ctx, plan, { y, herdOf, animal, sway }, kept = []) {
  const { who, babies } = plan,
    xs = row(who.length, ctx.tall ? 2.15 : who.length > 3 ? 2.9 : 3.5),
    size = ctx.tall ? 2.3 : 2.9,
    small = ctx.tall ? 1.6 : 1.7,
    // A penguin is as wide as it is high, and would look like a giant.
    fit = (id) => (id === 'penguin' ? 0.72 : 1),
    front = ctx.tall ? 3.2 : 2.7,
    rear = ctx.tall ? -1.6 : -1.3;
  const mums = who.map((id, i) => ({
    id,
    x: xs[i],
    g: animal(ctx, id === 'lion' ? 'lioness' : herdOf(id)[0], [xs[i], y, rear], size * fit(id), size * fit(id), -0.95),
    at: V(xs[i], y + size * 0.45, rear),
  }));
  const place = (id) => {
    const i = who.indexOf(id);
    return [xs[i] + 0.35, y, rear + 1.75];
  };
  const kids = babies.map((id, i) => {
    const home = [xs[i], y, front],
      safe = kept.includes(id),
      g = animal(ctx, herdOf(id).at(-1), safe ? place(id) : home, small * fit(id), small * fit(id), -0.8);
    return { id, g, home, at: V(xs[i], y + 0.7, front), safe };
  });
  let over = false;
  const choose = makeChoose(ctx, {
    things: () => (over ? [] : kids.filter((one) => !one.safe && !ctx.moving(one.g))),
    spots: () => (over ? [] : mums),
    lift: (one) => one.g,
    wall: 2.4,
    low: 0.7,
    chosen(one) {
      ctx.sfx('pop');
      ctx.hop(one.g, 0.4);
    },
    give(one, mum) {
      if (mum.id !== one.id) {
        ctx.sfx('boing');
        ctx.hop(mum.g, 0.2);
        ctx.missed(JOB_SAY.familyNo);
        return false;
      }
      one.safe = true;
      ctx.go(one.g, place(one.id), 0.5, { arc: 0.8 });
      ctx.hop(mum.g, 0.4);
      ctx.sfx('success');
      ctx.burst(V(mum.x, y + 2.4, rear + 1), 14, { speed: 2.4, fall: -1.4, colours: ['#ff5d8f', '#ff9fc0'], size: 1.4 });
      ctx.say(BABY[one.id]);
      if (kids.every((other) => other.safe)) {
        over = true;
        ctx.closing = true;
        kids.forEach((other, i) => ctx.later(0.8 + i * 0.2, () => ctx.hop(other.g, 0.5)));
        ctx.later(3.4, () => ctx.finish(JOB_SAY.familyDone));
      }
      return true;
    },
    back: (one) => ctx.go(one.g, one.home, 0.4, { arc: 0.5 }),
  });
  const next = () => {
    if (over) return null;
    const held = choose.held();
    return held ? mums.find((mum) => mum.id === held.id) : kids.find((one) => !one.safe);
  };
  const edge = xs.at(-1) + size / 2 + 0.3;
  return {
    look: { x0: -edge, x1: edge, y1: y + size * 0.95, z: front + 1.1, back: rear },
    ask: () => [JOB_SAY.family],
    ...choose,
    step() {
      const one = next();
      if (!one) return;
      const p = ctx.project(one.at);
      choose.down(p.x, p.y);
      choose.up();
    },
    targets: () => (next() ? [ctx.project(next().at)] : []),
    keep: () => kids.filter((one) => one.safe).map((one) => one.id),
    state: () => ({ safe: kids.filter((one) => one.safe).length, held: choose.held()?.id ?? null, over }),
    tick(dt, clock) {
      mums.forEach(({ g }, i) => sway(g, clock + i, over));
      kids.forEach((one, i) => {
        const mine = choose.held()?.id === one.id && !one.safe;
        sway(one.g, clock + i * 2, over);
        if (!ctx.moving(one.g)) one.g.scale.setScalar(mine && !ctx.reduced ? 1.15 + Math.sin(clock * 7) * 0.05 : 1);
      });
    },
  };
}
