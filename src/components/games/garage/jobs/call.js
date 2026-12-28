import { V, row } from '../../carnival/acts/actTools.js';
import { touched } from '../../jobs/jobKit.js';
import { makeRounds } from '../../jobs/rounds.js';
import { SHAPES, factsOf } from '../garagePlan.js';
import { JOB_SAY, teach } from './jobWords.js';

// The cars stand in a row with their numbers over them. Whoever is called may drive off.
export function callJob(ctx, plan, lend, kept) {
  const many = Math.max(...plan.rounds.map(({ cars }) => cars.length)),
    two = ctx.tall && many > 3,
    gap = ctx.tall ? 2.5 : 2.55,
    spots = (n) => {
      if (!two) return row(n, gap).map((x) => [x, 0, 0]);
      const front = Math.floor(n / 2);
      return [...row(n - front, gap).map((x) => [x, 0, -1.4]), ...row(front, gap).map((x) => [x, 0, 4.2])];
    };
  let round = null,
    cars = [],
    sent = 0,
    slips = 0;
  const group = () => {
      const from = sent - (sent % round.at);
      return round.called.slice(from, from + round.at);
    },
    word = () => round.called[sent],
    want = () => {
      const all = group().slice(sent % round.at);
      return all.flatMap((one, i) => teach(one, lend.met, all.slice(0, i)));
    };
  const rounds = makeRounds(ctx, plan, {
    kept,
    done: JOB_SAY.done,
    line: () => [JOB_SAY.callMore, ...want()],
    begin(one, _n, had) {
      round = one;
      sent = had?.sent ?? 0;
      slips = 0;
      const off = one.called.slice(0, sent);
      cars = one.cars.map(({ number, colour }, i) => {
        const [x, y, z] = spots(one.cars.length)[i],
          g = rounds.own(lend.build({ body: SHAPES[i % SHAPES.length], colour, wheels: 4 }));
        g.position.set(x, y, z);
        g.rotation.y = -Math.PI / 2;
        ctx.box.add(g);
        ctx.hop(g, 0.3);
        const sign = ctx.sign(String(factsOf(number).n), '#24305c', x, 2.5, z + 0.1, 0.62);
        rounds.own(sign);
        g.visible = sign.visible = !off.includes(number);
        return { number, g, sign, x, z, i, gone: off.includes(number), at: V(x, 1.3, z + 0.6) };
      });
    },
  });
  function send(one) {
    if (one.number !== word()) {
      slips += 1;
      lend.heard(word(), false);
      ctx.sfx('boing');
      ctx.hop(one.g, 0.25);
      ctx.missed([JOB_SAY.callNo, ...lend.again(word())]);
      return;
    }
    lend.heard(one.number, true);
    one.gone = true;
    sent += 1;
    ctx.sfx('jump');
    ctx.tell(lend.de(one.number));
    // Straight towards him and away, past the edge of the picture.
    const far = one.z + 15;
    ctx.go(one.g, [one.x, 0, far], 1.3);
    ctx.go(one.sign, [one.x, 2.5, far + 0.1], 1.3);
    ctx.later(1, () => (one.g.visible = one.sign.visible = false));
    ctx.burst(V(one.x, 0.4, one.z - 1), 12, { speed: 2.6, colours: ['#ffffff', '#dfe6f0'], fall: 2 });
    if (sent < round.called.length) {
      if (sent % round.at) return;
      rounds.wait();
      ctx.later(1.3, () => {
        rounds.wait(false);
        ctx.say(...want());
      });
      return;
    }
    rounds.wait();
    ctx.later(0.8, () => {
      ctx.sfx('success');
      cars.filter(({ gone }) => !gone).forEach(({ g }) => ctx.hop(g, 0.5));
    });
    rounds.won(2.6);
  }
  rounds.put();
  const there = () => cars.filter(({ gone }) => !gone),
    right = () => cars.find(({ number }) => number === word()),
    edge = Math.max(...spots(many).map(([x]) => x)) + 1.4;
  return {
    look: { x0: -edge, x1: edge, y1: 3.2, z: two ? 5.8 : 1.7, back: two ? -2.4 : -1, lean: two ? 0.5 : 0.3 },
    ask: () => [
      rounds.n() ? JOB_SAY.callMore : JOB_SAY.call,
      ...(round.at > 1 && !rounds.n() ? [JOB_SAY.callOrder] : []),
      ...want(),
    ],
    again: want,
    down(px, py) {
      if (!rounds.open()) return false;
      // The car and its number both count.
      const all = there().flatMap((one) => [one.g, one.sign].map((g) => ({ one, g, at: one.at }))),
        hit = touched(ctx, px, py, all, 0.16)?.one;
      if (hit) send(hit);
      return Boolean(hit);
    },
    step: () => rounds.open() && send(right()),
    targets: () => (rounds.open() && right() ? [ctx.project(right().at)] : []),
    keep: () => rounds.keep({ sent }, true),
    state: () => ({ ...rounds.state(sent), called: round.called, slips }),
    tick(dt) {
      cars.forEach(({ g }) => lend.roll(g, ctx.moving(g) ? dt * 9 : 0));
    },
  };
}
