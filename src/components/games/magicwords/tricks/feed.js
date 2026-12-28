import { V, row } from '../../carnival/acts/actTools.js';
import { makeRounds, touched } from './trickBits.js';
import { TRICK_SAY, rhymeWith, startLike, yuck, yum } from './trickWords.js';

const FUR = '#8d5cf6',
  DARK = '#6d3bd1';

// The monster holds up a thing, and eats whatever rhymes with it, or starts the same.
export function feedTrick(ctx, plan, lend, kept) {
  const many = Math.max(...plan.rounds.map(({ all }) => all.length)),
    two = ctx.tall && many > 3,
    mouth = V(0, 2.05, 1.5),
    dream = ctx.tall ? V(2.25, 4.9, -0.2) : V(3.9, 3, -0.2);
  const body = ctx.put(
    (k, g) => {
      k.egg(g, FUR, [0, 2, 0], [4.1, 4.1, 3.2]);
      k.egg(g, '#c9b2ff', [0, 1.35, 0.72], [2.7, 2.2, 2]);
      for (const s of [-1, 1]) {
        k.cone(g, 0.34, 0.9, '#ffcf2e', s * 1.05, 4.05, 0, 18).rotation.z = -s * 0.35;
        k.egg(g, DARK, [s * 1, 0.22, 0.7], [1.15, 0.5, 1.4]);
        k.limb(g, FUR, [s * 1.85, 2.1, 0.2], [s * 2.45, 1.3, 0.8], 0.27);
        k.ball(g, 0.36, DARK, s * 2.5, 1.2, 0.86);
      }
      for (const [x, y, r] of [
        [-0.62, 3.25, 0.44],
        [0.62, 3.25, 0.44],
      ]) {
        k.ball(g, r, '#ffffff', x, y, 1.12);
        k.ball(g, r * 0.5, '#24305c', x * 0.94, y - 0.04, 1.42);
        k.ball(g, r * 0.16, k.paint('#ffffff', true), x * 0.94 + 0.09, y + 0.09, 1.62);
      }
      for (let i = 0; i < 7; i += 1) k.cone(g, 0.18, 0.4, DARK, (i - 3) * 0.26, 4.05 - Math.abs(i - 3) * 0.08, 0.1, 10);
    },
    0,
    0,
    -0.6,
  );
  const jaws = ctx.put(
    (k, g) => {
      k.egg(g, '#4a1f52', [0, 0, 0], [1.9, 1.15, 0.7]);
      k.egg(g, '#ff6f91', [0, -0.28, 0.16], [1.1, 0.45, 0.55]);
      for (const x of [-0.5, 0, 0.5]) k.cone(g, 0.13, 0.26, '#ffffff', x, 0.42, 0.22, 10).rotation.z = Math.PI;
    },
    mouth.x,
    mouth.y,
    mouth.z - 0.5,
  );
  let round = null,
    food = [],
    left = 0,
    chew = 0,
    wide = 0.35,
    tummy = 1;
  const spots = (n) => {
    if (!two) return row(n, ctx.tall ? 2.15 : 2.5).map((x) => [x, 0, 4]);
    return [...row(Math.ceil(n / 2), 3.1).map((x) => [x, 0, 3.1]), ...row(Math.floor(n / 2), 3.1).map((x) => [x, 0, 6.5])];
  };
  const rounds = makeRounds(ctx, plan, {
    kept,
    line: () => [want()],
    // `had`: what it has eaten of these already.
    begin(one, n, had) {
      round = one;
      left = one.good.length - (had?.length ?? 0);
      const like = rounds.own(lend.thing(one.like)),
        glass = rounds.own(lend.bubble());
      like.position.copy(dream).setY(dream.y - 0.72);
      glass.position.copy(dream);
      glass.scale.setScalar(1.36);
      ctx.box.add(like, glass);
      food = one.all.map((id, i) => {
        const [x, y, z] = spots(one.all.length)[i];
        rounds.own(
          ctx.put(
            (k, g) => {
              k.drum(g, 1.02, 1.08, 0.14, '#ffffff', 0, 0.07, 0, 34);
              k.drum(g, 0.9, 0.9, 0.04, '#dfe8ff', 0, 0.15, 0, 34);
            },
            x,
            y,
            z,
          ),
        );
        const g = rounds.own(lend.thing(id));
        g.position.set(x, 0.16, z);
        ctx.box.add(g);
        const eaten = Boolean(had?.includes(id));
        if (eaten) g.visible = false;
        else ctx.hop(g, 0.4);
        return { id, g, home: [x, 0.16, z], good: one.good.includes(id), at: V(x, 0.8, z), eaten };
      });
    },
  });
  const want = () => (round.by === 'rhyme' ? rhymeWith : startLike)(round.like);
  function give(one) {
    rounds.wait();
    ctx.sfx('whoosh');
    wide = 1.35;
    ctx.go(one.g, [mouth.x, mouth.y - 0.5, mouth.z + 0.3], 0.5, {
      arc: 1.5,
      big: 0.55,
      then() {
        if (!one.good) {
          // It comes straight out again.
          ctx.sfx('boing');
          ctx.go(one.g, one.home, 0.55, { arc: 2, big: 1, then: () => rounds.wait(false) });
          wide = 0.35;
          ctx.missed(yuck(one.id));
          return;
        }
        one.eaten = true;
        one.g.visible = false;
        chew = 1.1;
        tummy += 0.02;
        left -= 1;
        ctx.sfx('pop');
        ctx.later(0.25, () => ctx.sfx('success'));
        ctx.burst(V(0, 2, 2.4), 16, { speed: 3.6 });
        if (left) {
          ctx.tell(yum(one.id), TRICK_SAY.more);
          ctx.later(1, () => rounds.wait(false));
          return;
        }
        ctx.tell(yum(one.id));
        ctx.hop(body, 0.5);
        rounds.won(2.6);
      },
    });
  }
  rounds.put();
  const there = () => food.filter((one) => !one.eaten),
    right = () => there().find((one) => one.good),
    edge = two ? 3.35 : ctx.tall ? 3.4 : 5.3;
  return {
    look: {
      x0: -edge,
      x1: edge,
      y1: ctx.tall ? 6.2 : 4.5,
      z: two ? 7.6 : 5.1,
      back: -0.4,
      lean: two ? 0.6 : ctx.tall ? 0.4 : 0.28,
    },
    ask: () => [...(rounds.n() ? [] : [TRICK_SAY.feed]), want()],
    again: () => [want()],
    down(px, py) {
      if (!rounds.open()) return false;
      const hit = touched(ctx, px, py, there(), 0.15);
      if (hit) give(hit);
      return Boolean(hit);
    },
    step: () => rounds.open() && give(right()),
    targets: () => (rounds.open() && right() ? [ctx.project(right().at)] : []),
    keep: () => rounds.keep(food.filter((one) => one.eaten).map(({ id }) => id)),
    state: () => ({ ...rounds.state(round.good.length - left), like: round.like, good: round.good }),
    tick(dt, clock) {
      chew = Math.max(0, chew - dt);
      if (chew > 0) wide = 0.35;
      const open = chew > 0 ? 0.45 + Math.abs(Math.sin(clock * 13)) * 0.5 : wide + (ctx.reduced ? 0 : Math.sin(clock * 2) * 0.04);
      jaws.scale.y += (open - jaws.scale.y) * Math.min(1, dt * 14);
      const breath = ctx.reduced ? 0 : Math.sin(clock * 2) * 0.012;
      body.scale.set(tummy + breath, 1 - breath, tummy + breath);
      jaws.position.y = mouth.y + body.position.y;
      there().forEach(({ g }) => ctx.swing(g, clock, 1));
    },
  };
}
