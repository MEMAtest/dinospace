import { V, row } from '../../carnival/acts/actTools.js';
import { touched } from '../../jobs/jobKit.js';
import { makeRounds } from '../../jobs/rounds.js';
import { DARK, GOLD, STEEL } from '../carModels.js';
import { FRIENDS } from '../cars.js';
import { JOB_SAY } from './jobWords.js';

// The red bus with two floors: first some get off, then others get on, and then he counts who is there. The bus stays
// from stop to stop: whoever sits in it now is still there at the next one.
const GAP = 1.24,
  SEATS = 5,
  LOW = 0.86,
  HIGH = 2.72;
const bus = (k, g) => {
  const red = '#e8323c',
    wide = SEATS * GAP + 1.7;
  k.box(g, wide, 0.86, 1.7, red, 0.3, 0.72, -0.1, 0.18);
  for (const y of [0.98, 2.84]) k.box(g, wide - 0.2, 0.12, 1.6, '#c9d3ea', 0.3, y, -0.1, 0.03);
  k.box(g, wide, 0.4, 1.7, red, 0.3, 2.72, -0.1, 0.1);
  k.box(g, wide, 0.3, 1.7, red, 0.3, 4.66, -0.1, 0.14);
  k.box(g, wide - 0.1, 3.9, 0.1, '#ffe9bd', 0.3, 2.7, -0.94, 0.04);
  for (const x of [-wide / 2 + 0.38, wide / 2 + 0.22]) k.box(g, 0.2, 3.9, 1.7, red, x, 2.7, -0.1, 0.06);
  for (let i = 0; i <= SEATS; i += 1) k.box(g, 0.12, 3.6, 0.1, red, (i - SEATS / 2) * GAP, 2.7, 0.7, 0.04);
  k.box(g, wide + 0.04, 0.12, 1.74, GOLD, 0.3, 1.16, -0.1, 0.03);
  // The driver's window and the lamps.
  k.box(g, 0.1, 1, 1.3, k.paint('#c9f1ff', true), wide / 2 + 0.32, 1.9, -0.1, 0.04);
  k.box(g, 0.1, 1, 1.3, k.paint('#c9f1ff', true), wide / 2 + 0.32, 3.7, -0.1, 0.04);
  for (const z of [-0.6, 0.4]) k.ball(g, 0.18, k.paint('#fff2b8', true), wide / 2 + 0.32, 0.8, z);
  for (const x of [-2.4, 2.5])
    for (const z of [-0.8, 0.72]) {
      k.drum(g, 0.52, 0.52, 0.26, '#2f3650', x, 0.44, z, 28).rotation.x = Math.PI / 2;
      k.drum(g, 0.3, 0.3, 0.3, STEEL, x, 0.44, z, 22).rotation.x = Math.PI / 2;
    }
};
const stop = (k, g) => {
  k.drum(g, 0.09, 0.09, 3, DARK, 0, 1.5, 0, 12);
  k.drum(g, 0.62, 0.62, 0.12, '#e8323c', 0, 3.2, 0, 32).rotation.x = Math.PI / 2;
  k.drum(g, 0.42, 0.42, 0.14, '#ffffff', 0, 3.2, 0, 32).rotation.x = Math.PI / 2;
  k.box(g, 1.5, 0.26, 0.16, '#2f5fe0', 0, 3.2, 0.02, 0.04);
};
const spotLight = (k, g) => k.drum(g, 0.5, 0.5, 0.04, k.paint('#ffe066', true), 0, 0.02, 0, 28);

export function busJob(ctx, plan, lend, kept) {
  const { tall } = ctx,
    big = tall ? 0.78 : 1,
    busX = tall ? -0.2 : -1.6,
    // Each seat: five below, and five more upstairs.
    seat = (i) => [busX + ((i % SEATS) - (SEATS - 1) / 2) * GAP * big, (i < SEATS ? LOW : HIGH) * big + 0.16, 0.1],
    line = tall ? 2.5 : 2.2;
  let round = null,
    inside = [], // { g, i, leaves }
    outside = [],
    cards = [],
    phase = 'off',
    moved = 0,
    coach = null;
  const wantOf = () => (phase === 'off' ? JOB_SAY.busMore : phase === 'count' ? JOB_SAY.busCount : rounds.n() || round.off ? JOB_SAY.busOn : JOB_SAY.bus); // prettier-ignore
  const someone = (n) => FRIENDS[(n * 3 + rounds.n() * 2) % FRIENDS.length];
  const rounds = makeRounds(ctx, plan, {
    kept,
    done: JOB_SAY.busDone,
    line: () => [round.off ? JOB_SAY.busMore : JOB_SAY.busOn],
    begin(one, n, had) {
      round = one;
      moved = 0;
      cards = [];
      phase = had?.phase ?? (one.off ? 'off' : 'on');
      const gone = phase === 'off' ? (had?.moved ?? 0) : one.off,
        on = phase === 'count' ? one.up : phase === 'on' ? (had?.moved ?? 0) : 0;
      moved = phase === 'off' ? gone : on;
      coach = rounds.own(ctx.put(bus, busX, 0, 0, null, big));
      rounds.own(ctx.put(stop, tall ? 2.9 : 3.9, 0, tall ? 0.9 : 0.6, null, tall ? 0.8 : 1));
      const first = Math.max(0, one.had - one.off),
        sit = (i) => {
          const g = rounds.own(ctx.friend(someone(i + n), ...seat(i), 0.74 * big));
          return { g, i };
        };
      // Those who want to get off sit at the end of the line.
      inside = Array.from({ length: one.had - gone }, (_, i) => ({ ...sit(i), leaves: i >= first }));
      for (let i = 0; i < on; i += 1) inside.push({ ...sit(first + i), leaves: false });
      const xs = row(one.up, tall ? 1.16 : 1.5);
      outside = xs.slice(on).map((x, j) => {
        const g = rounds.own(ctx.friend(someone(first + on + j + n), x + (tall ? 0 : -0.4), 0.02, line, tall ? 0.9 : 1.05)),
          glow = rounds.own(ctx.put(spotLight, x + (tall ? 0 : -0.4), 0, line));
        return { g, glow, at: V(x + (tall ? 0 : -0.4), 0.9, line) };
      });
      if (phase === 'count') ask(false);
    },
  });
  const leavers = () => inside.filter(({ leaves }) => leaves);
  function step2() {
    if (phase === 'off' && !leavers().length) {
      phase = 'on';
      moved = 0;
      ctx.later(0.5, () => {
        ctx.say(JOB_SAY.busOn);
        rounds.wait(false);
      });
    } else if (phase === 'on' && !outside.length) {
      ctx.later(0.5, () => {
        phase = 'count';
        ask(true);
        rounds.wait(false);
      });
    } else rounds.wait(false);
  }
  function ask(talk) {
    const z = tall ? 3.6 : 3.1;
    cards = row(round.cards.length, tall ? 1.55 : 2.1).map((x, i) => {
      const g = rounds.own(ctx.put(() => {}, x + (tall ? 0 : -0.4), 0.8, z));
      g.add(lend.card(String(round.cards[i]), [0, 0, 0], tall ? 1.5 : 1.95));
      if (talk) ctx.hop(g, 0.4);
      return { n: round.cards[i], g, at: V(x + (tall ? 0 : -0.4), 0.8, z) };
    });
    if (talk) ctx.say(JOB_SAY.busCount);
  }
  function off(one) {
    rounds.wait();
    ctx.sfx('jump');
    inside = inside.filter((other) => other !== one);
    const x = (tall ? 2 : 3.2) + moved * 0.2;
    moved += 1;
    ctx.chime(moved);
    ctx.go(one.g, [x, 0.02, line], 0.6, {
      arc: 1,
      big: tall ? 0.9 : 1.05,
      then() {
        ctx.go(one.g, [tall ? 6 : 10, 0.02, line], 1.2, { arc: 0.3 });
        step2();
      },
    });
  }
  function on(one) {
    rounds.wait();
    ctx.sfx('jump');
    outside = outside.filter((other) => other !== one);
    one.glow.visible = false;
    const i = inside.length;
    moved += 1;
    ctx.chime(moved * 2);
    inside.push({ g: one.g, i, leaves: false });
    ctx.go(one.g, seat(i), 0.6, { arc: 1.3, big: 0.74 * big, then: step2 });
  }
  function count(one) {
    if (one.n !== round.now) {
      ctx.sfx('boing');
      ctx.hop(one.g, 0.3);
      ctx.missed([JOB_SAY.busNo]);
      // Everybody jumps once, one after another, so that he can count along.
      inside.forEach(({ g }, i) => ctx.later(0.7 + i * 0.3, () => (ctx.hop(g, 0.24, 0.26), ctx.chime(i))));
      return;
    }
    rounds.wait();
    ctx.sfx('success');
    ctx.hop(one.g, 0.6);
    ctx.burst(one.at.clone(), 24, { speed: 5 });
    if (rounds.n() + 1 < plan.rounds.length)
      ctx.later(0.9, () => {
        ctx.sfx('horn');
        const far = tall ? 9 : 14;
        for (const g of [coach, ...inside.map((other) => other.g)])
          ctx.go(g, [g.position.x + far, g.position.y, g.position.z], 1.2);
      });
    rounds.won(2.2);
  }
  rounds.put();
  const list = () => (phase === 'off' ? leavers().map((one) => ({ ...one, one, at: one.g.position.clone().setY(one.g.position.y + 0.6) })) : phase === 'on' ? outside.map((one) => ({ ...one, one })) : cards.map((one) => ({ ...one, one }))), // prettier-ignore
    act = ({ one }) => (phase === 'off' ? off : phase === 'on' ? on : count)(one),
    goal = () => (phase === 'count' ? list().find(({ n }) => n === round.now) : list()[0]);
  return {
    look: tall ? { x0: -3.4, x1: 3.4, y1: 3.9, z: 4, back: 0, lean: 0.26 } : { x0: -6, x1: 5, y1: 4.7, z: 3.4, back: 0, lean: 0.2 }, // prettier-ignore
    ask: () => [wantOf()],
    down(px, py) {
      if (!rounds.open()) return false;
      const hit = touched(ctx, px, py, list(), 0.1);
      if (hit) act(hit);
      return Boolean(hit);
    },
    step: () => rounds.open() && act(goal()),
    targets: () => (rounds.open() && goal() ? [ctx.project(goal().at)] : []),
    keep: () => rounds.keep({ phase, moved }),
    state: () => ({ ...rounds.state((phase === 'off' ? 0 : phase === 'on' ? 20 : 40) + moved), phase }),
    tick(dt, clock) {
      inside.forEach(({ g, leaves, i }) => {
        ctx.swing(g, clock + i, 1, leaves && phase === 'off');
        // Who wants to get off waves and bobs.
        if (leaves && phase === 'off' && !ctx.moving(g))
          g.position.y = seat(i)[1] + (ctx.reduced ? 0.1 : Math.abs(Math.sin(clock * 5)) * 0.2);
      });
      outside.forEach(({ g, glow }, i) => {
        ctx.swing(g, clock + i);
        glow.visible = phase === 'on';
      });
    },
  };
}
