import { V, row } from '../../carnival/acts/actTools.js';
import { cheer, makeRounds, touched } from './trickBits.js';
import { TRICK_SAY, called } from './trickWords.js';
import { phrase } from './trickPlan.js';

// A card calls one of them. Amari reads it, Askia hears it.
export function cardTrick(ctx, plan, lend, kept) {
  const many = Math.max(...plan.rounds.map(({ all }) => all.length)),
    two = ctx.tall && many > 3,
    gap = two ? 3.4 : ctx.tall ? 2.35 : 2.9,
    high = two ? 4.9 : 3.5,
    post = [0, 0, -2.4];
  ctx.put(
    (k, g) => {
      for (const s of [-1, 1]) k.drum(g, 0.13, 0.16, high, '#8a5a34', s * 2, high / 2, -0.3, 14);
      k.box(g, 5, 1.7, 0.18, '#a56bff', 0, high, 0, 0.2);
      k.ball(g, 0.2, '#ffcf2e', -2.4, high + 0.85, 0);
      k.ball(g, 0.2, '#ffcf2e', 2.4, high + 0.85, 0);
    },
    ...post,
  );
  let round = null,
    them = [],
    card = null;
  const spots = (n) =>
    two
      ? [...row(Math.ceil(n / 2), gap).map((x) => [x, 0, 0.2]), ...row(Math.floor(n / 2), gap).map((x) => [x, 0, 4.4])]
      : row(n, gap).map((x) => [x, 0, 1.6]);
  const rounds = makeRounds(ctx, plan, {
    kept,
    line: () => ask(),
    begin(one) {
      round = one;
      card = rounds.own(lend.card(phrase(one.all[one.right])));
      card.position.set(0, high, post[2] + 0.12);
      card.scale.set(4.7, 1.175, 1);
      ctx.box.add(card);
      them = one.all.map((what, i) => {
        const [x, y, z] = spots(one.all.length)[i],
          g = rounds.own(lend.thing(what.id, what)),
          big = what.size === 'big' ? 1.45 : what.size === 'tiny' ? 0.6 : 1;
        g.position.set(x, y, z);
        ctx.box.add(g);
        ctx.hop(g, 0.4);
        return { ...what, i, g, x, z, at: V(x, 0.75 * big, z) };
      });
    },
  });
  const right = () => them[round.right],
    // Amari hears it only when it is right: until then he reads.
    ask = () => (round.read ? [TRICK_SAY.read] : [TRICK_SAY.listen, called(right())]);
  function choose(one) {
    if (one !== right()) {
      ctx.sfx('boing');
      ctx.hop(one.g, 0.25);
      if (round.read) ctx.missed(TRICK_SAY.cardNo);
      else ctx.missed(called(right()));
      return;
    }
    rounds.wait();
    ctx.sfx('success');
    ctx.tell(called(one));
    ctx.burst(V(one.x, 2, one.z + 0.4), 30, { speed: 5 });
    cheer(ctx, one.g, 4);
    rounds.won(2.8);
  }
  rounds.put();
  const edge = Math.max(...spots(many).map(([x]) => x)) + 1.3;
  return {
    look: {
      x0: -Math.max(edge, 2.8),
      x1: Math.max(edge, 2.8),
      y1: high + 1.1,
      z: two ? 5.6 : 2.9,
      back: post[2],
      lean: two ? 0.56 : 0.26,
    },
    ask,
    down(px, py) {
      if (!rounds.open()) return false;
      const hit = touched(ctx, px, py, them, 0.16);
      if (hit) choose(hit);
      return Boolean(hit);
    },
    step: () => rounds.open() && choose(right()),
    targets: () => (rounds.open() ? [ctx.project(right().at)] : []),
    keep: rounds.keep,
    state: () => ({ ...rounds.state(), card: phrase(right()) }),
    tick(dt, clock) {
      them.forEach(({ g }, i) => ctx.swing(g, clock + i, 1));
    },
  };
}
