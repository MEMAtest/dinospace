import { V, row } from '../../carnival/acts/actTools.js';
import { podium } from '../../carnival/carnivalModels.js';
import { cheer, makeRounds } from './showBits.js';
import { SHOW_SAY, thereIs } from './showWords.js';

const DISC = ['#ffb347', '#6cc7ff', '#b79bff', '#8edb7a'];
// Where they stand: in one row, or in two with the back one on a step.
function seats(many, tall) {
  const front = many <= (tall ? 3 : 5) ? many : Math.ceil(many / 2),
    gap = 1.75,
    behind = many - front;
  return [...row(front, gap).map((x) => [x, 0, 0]), ...row(behind, gap).map((x) => [x, 1.15, -1.9])];
}

// Everybody stands on the stage. The curtain closes, and one of them is gone.
export function goneTrick(ctx, plan, house, kept = 0) {
  const most = Math.max(...plan.rounds.map(({ all }) => all.length)),
    places = plan.rounds.map(({ all }) => seats(all.length, ctx.tall)),
    half = Math.max(...places.flat().map(([x]) => x)) + 1.1,
    two = places.some((all) => all.some(([, y]) => y > 0)),
    choices = Math.max(...plan.rounds.map((one) => one.choices.length)),
    gap = ctx.tall ? 1.9 : 2.3,
    side = Math.max(half, ((choices - 1) * gap) / 2 + 1.1),
    high = two ? 4.4 : 3.2;
  if (two) ctx.put((k, g) => k.box(g, half * 2, 1.15, 1.7, '#8e6bd8', 0, 0.575, -1.9, 0.1));
  const cloths = [-1, 1].map((s) => {
    const g = house.cloth(side + 0.3, high + 0.6);
    ctx.box.add(g);
    return { g, s };
  });
  let round = null,
    spots = null,
    phase = 'bell', // bell, close, ask, wait
    shut = 0, // 0: open, 1: closed
    wants = 0,
    there = new Map(),
    cards = [];
  const show = makeRounds(ctx, plan, {
    at: [0, 3.6],
    kept,
    begin(one) {
      round = one;
      spots = places[show.n()];
      phase = 'bell';
      wants = 0;
      cards = [];
      there = new Map(one.all.map((id, i) => [id, show.own(ctx.friend(id, ...spots[i], 1))]));
    },
    rung() {
      phase = 'close';
      wants = 1;
      ctx.sfx('whoosh');
      ctx.later(1.1, () => {
        there.get(round.gone).visible = false;
        round.left.forEach((id, i) => id && there.get(id).position.set(...spots[i]));
        ctx.sfx('sparkle');
      });
      ctx.later(1.7, () => {
        wants = 0;
        ctx.sfx('whoosh');
      });
      ctx.later(2.5, () => {
        const xs = row(round.choices.length, gap);
        cards = round.choices.map((id, i) => ({
          id,
          x: xs[i],
          disc: show.own(ctx.put(podium(DISC[i]), xs[i], 0, 3.1, 0, 0.8)),
          g: show.own(ctx.friend(id, xs[i], 0.34, 3.1, 0.95)),
          off: false,
        }));
        cards.forEach(({ g }) => ctx.hop(g, 0.4));
        ctx.sfx('pop');
        phase = 'ask';
        ctx.say(SHOW_SAY.goneAsk);
      });
    },
  });
  function choose(one) {
    if (phase !== 'ask' || one.off) return;
    if (one.id !== round.gone) {
      one.off = true;
      ctx.sfx('boing');
      ctx.missed(SHOW_SAY.goneNo);
      // Whoever was never here goes away again.
      ctx.go(one.g, [one.x, -2.4, 3.1], 0.5, { arc: 0.6 });
      ctx.go(one.disc, [one.x, -2.4, 3.1], 0.5);
      return;
    }
    phase = 'wait';
    ctx.sfx('success');
    ctx.say(thereIs(one.id));
    const free = round.left.indexOf(null);
    ctx.go(one.g, spots[free], 0.7, { arc: 1.8, then: () => cheer(ctx, one.g, 2) });
    ctx.burst(V(one.x, 1.6, 3.4), 16, { speed: 4 });
    ctx.later(0.8, () => round.all.forEach((id) => id !== round.gone && ctx.hop(there.get(id), 0.5)));
    show.won(2.7);
  }
  show.put(true);
  const free = () => cards.filter((one) => !one.off).map((one) => ({ one, at: V(one.x, 1.1, 3.3) })),
    right = () => cards.find((one) => one.id === round.gone);
  return {
    look: { x0: -side, x1: side, y1: high, z: 4.4, back: two ? -1.9 : 0, lean: two ? 0.36 : 0.3 },
    ask: () => [show.waits() ? (show.n() ? SHOW_SAY.more : SHOW_SAY.gone) : SHOW_SAY.goneAsk],
    down(px, py) {
      if (show.waits()) return ctx.pick(px, py, [{ at: show.bellAt }], 0.17) ? show.ring() : undefined;
      const hit = ctx.pick(px, py, free(), 0.15);
      if (hit) choose(hit.one);
      return Boolean(hit);
    },
    step: () => (show.waits() ? show.ring() : phase === 'ask' && choose(right())),
    targets: () => (show.waits() ? [ctx.project(show.bellAt)] : phase === 'ask' ? [ctx.project(V(right().x, 1.1, 3.3))] : []),
    keep: () => show.n(),
    state: () => ({ phase, round: show.n() + (show.over() ? 1 : 0), over: show.over(), gone: round.gone, many: most }),
    tick(dt, clock) {
      show.tick(dt, clock);
      shut += Math.sign(wants - shut) * Math.min(Math.abs(wants - shut), dt * (ctx.reduced ? 9 : 1.5));
      cloths.forEach(({ g, s }) => {
        g.position.set(s * (side / 2 + (1 - shut) * (side + 1.6)), 0, 1.25);
        g.visible = shut > 0.01;
      });
      let i = 0;
      there.forEach((g) => ctx.swing(g, clock + (i += 1), 1, phase === 'wait'));
      cards.forEach(({ g }, n) => ctx.swing(g, clock + n * 0.7, 1, phase === 'wait'));
    },
  };
}
