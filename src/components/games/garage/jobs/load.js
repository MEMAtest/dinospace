import { V, row } from '../../carnival/acts/actTools.js';
import { touched } from '../../jobs/jobKit.js';
import { makeRounds } from '../../jobs/rounds.js';
import { countOf } from './jobPlan.js';
import { JOB_SAY, teach } from './jobWords.js';
import { food } from './foodModels.js';
import { NUMBERS } from './jobBits.js';

const PAINT = ['#2f86ff', '#ef3b45', '#22b573'],
  FLOOR = 0.98, // of the lorry
  STEP = 0.46;

const lorry = (colour) => (k, g) => {
  k.box(g, 6.3, 0.3, 1.9, '#39425f', 0.2, 0.7, 0, 0.1);
  k.box(g, 1.7, 1.75, 1.9, colour, 2.75, 1.65, 0, 0.3);
  k.box(g, 0.1, 0.72, 1.5, k.paint('#c4ecff', true), 3.58, 2, 0, 0.06);
  k.box(g, 1, 0.66, 0.08, k.paint('#c4ecff', true), 2.85, 2, 0.95, 0.06);
  k.ball(g, 0.15, k.paint('#fff3a0', true), 3.6, 1.2, 0.62);
  // An open back with a low side: everything on it can be counted.
  k.box(g, 4.5, 0.16, 1.9, '#d6a56a', -0.55, 0.9, 0, 0.05);
  k.box(g, 4.4, STEP, 0.86, '#e2b67c', -0.55, FLOOR + STEP / 2 - 0.02, -0.44, 0.04);
  k.box(g, 4.5, 1.5, 0.12, '#c08a4c', -0.55, 1.6, -0.92, 0.05);
  k.box(g, 0.12, 1.5, 1.9, '#c08a4c', -2.78, 1.6, 0, 0.05);
  k.box(g, 4.5, 0.2, 0.12, colour, -0.55, 0.95, 0.94, 0.05);
};
// Something is on it: now he can send it off with this.
const off = (k, g) => {
  k.drum(g, 0.62, 0.62, 0.14, '#ffffff', 0, 0, 0, 34).rotation.x = Math.PI / 2;
  k.drum(g, 0.52, 0.52, 0.18, '#22c55e', 0, 0, 0, 34).rotation.x = Math.PI / 2;
  k.box(g, 0.42, 0.16, 0.06, '#ffffff', -0.1, 0, 0.12, 0.02);
  const tip = k.drum(g, 0.27, 0.27, 0.06, '#ffffff', 0.17, 0, 0.12, 3);
  tip.rotation.set(Math.PI / 2, Math.PI / 2, 0);
};
const wheel = (k, g) => {
  k.drum(g, 0.5, 0.5, 0.36, '#2b3145', 0, 0, 0, 26).rotation.x = Math.PI / 2;
  k.drum(g, 0.24, 0.24, 0.4, '#ffffff', 0, 0, 0, 20).rotation.x = Math.PI / 2;
  k.box(g, 0.1, 0.4, 0.42, '#aab4cc', 0, 0, 0, 0.02);
};
const crate = (k, g) => {
  k.box(g, 1.7, 0.16, 1.5, '#b9783c', 0, 0.08, 0, 0.05);
  for (const z of [-0.7, 0.7]) k.box(g, 1.7, 0.46, 0.12, '#d99a55', 0, 0.36, z, 0.05);
  for (const x of [-0.8, 0.8]) k.box(g, 0.12, 0.46, 1.5, '#c98645', x, 0.36, 0, 0.05);
};

// The lorry wants so many of something. Everything he puts on it is counted aloud, in German.
export function loadJob(ctx, plan, lend, kept) {
  const crates = Math.max(...plan.rounds.map((one) => one.crates.length)),
    two = ctx.tall && crates > 3,
    big = ctx.tall && crates < 4 ? 1.35 : 1.1,
    gap = 1.95 * big,
    back = -0.6,
    spots = (n) =>
      two
        ? [...row(2, 2.8).map((x) => [x, 0, 2.7]), ...row(n - 2, 2.8).map((x) => [x, 0, 5.1])]
        : row(n, gap).map((x) => [x, 0, 3.2]),
    // Two rows of five on the lorry. The row behind stands on a step, so that he can count them all.
    place = (i) => [
      -2.35 + (i % 5) * 0.88,
      FLOOR + (i % 10 > 4 ? 0 : STEP) + Math.floor(i / 10) * 0.8,
      back + (i % 10 > 4 ? 0.42 : -0.38),
    ];
  let round = null,
    truck = null,
    button = null,
    wheels = [],
    boxes = [],
    on = [], // [{ food, g }]
    at = 0, // which thing on his list
    gone = 0,
    slips = 0;
  const order = () => round.orders[at],
    mine = () => on.filter((one) => one.food === order().food).length,
    want = () => {
      const { food: what, number } = order();
      return [JOB_SAY.what, ...teach(what, lend.met), JOB_SAY.many, ...teach(number, lend.met, [what])];
    },
    shown = () => V(0, 1.5, back + 0.9);
  const rounds = makeRounds(ctx, plan, {
    kept,
    done: JOB_SAY.done,
    line: () => [JOB_SAY.loadMore, ...want()],
    begin(one, n, had) {
      round = one;
      at = had?.at ?? 0;
      gone = 0;
      slips = 0;
      truck = rounds.own(ctx.put(lorry(PAINT[n % PAINT.length]), had ? 0 : -14, 0, back));
      wheels = [-1.75, 2.5].map((x) => {
        const g = ctx.model(wheel);
        g.position.set(x, 0.5, 0.95);
        truck.add(g);
        return g;
      });
      button = ctx.model(off);
      button.position.set(2.75, 1.45, 1.1);
      button.visible = false;
      truck.add(button);
      // What was on it when the screen was turned is still there.
      on = (had?.on ?? []).map((what, i) => ({ food: what, g: rounds.own(ctx.put(food(what), ...place(i), null, 0.88)) }));
      if (!had) {
        ctx.go(truck, [0, 0, back], 1);
        rounds.wait();
        ctx.later(1.05, () => rounds.wait(false));
      }
      boxes = one.crates.map((what, i) => {
        const [x, y, z] = spots(one.crates.length)[i],
          g = rounds.own(ctx.put(crate, x, y, z, null, big));
        // A little heap, so that he sees at once what is in it.
        for (const [dx, dz, turn] of [
          [-0.38, -0.22, 0.2],
          [0.38, -0.22, -0.2],
          [0, 0.26, 0],
        ]) {
          // prettier-ignore
          const item = ctx.model(food(what));
          item.position.set(dx, 0.2, dz);
          item.rotation.y = turn;
          item.scale.setScalar(0.88);
          g.add(item);
        }
        return { what, g, x, z, at: V(x, 0.7, z) };
      });
    },
  });
  function drop(one) {
    rounds.wait();
    const right = one.what === order().food;
    const g = rounds.own(ctx.put(food(one.what), one.x, 0.6, one.z, null, 0.88)),
      n = on.length;
    ctx.sfx('pop');
    ctx.go(g, right ? place(n) : [0, 1.3, back + 0.7], 0.5, {
      arc: 1.6,
      then() {
        if (!right) {
          ctx.sfx('boing');
          slips += 1;
          lend.heard(order().food, false);
          ctx.go(g, [one.x, 0.5, one.z], 0.5, {
            arc: 1.6,
            then() {
              rounds.drop(g);
              rounds.wait(false);
            },
          });
          ctx.missed([JOB_SAY.loadNo, ...lend.again(order().food)]);
          return;
        }
        on.push({ food: one.what, g });
        ctx.sfx('tock');
        const n2 = mine();
        // The numbers are counted aloud, in German.
        if (NUMBERS[n2 - 1]) ctx.tell(lend.de(NUMBERS[n2 - 1]));
        const enough = countOf(order().number);
        if (!round.stops && n2 === enough) full();
        else if (round.stops && n2 > enough + 1) ctx.later(0.6, () => empty(JOB_SAY.tooMany));
        else rounds.wait(false);
      },
    });
  }
  // Wrong number: it is all put back, and he counts again.
  function empty(line) {
    rounds.wait();
    slips += 1;
    lend.heard(order().number, false);
    ctx.sfx('boing');
    ctx.missed([line, ...lend.again(order().number)]);
    const back2 = on.filter((one) => one.food === order().food),
      from = boxes.find((one) => one.what === order().food);
    on = on.filter((one) => one.food !== order().food);
    back2.forEach(({ g }, i) =>
      ctx.later(i * 0.08, () => ctx.go(g, [from.x, 0.5, from.z], 0.45, { arc: 1.4, then: () => rounds.drop(g) })),
    );
    ctx.later(0.6 + back2.length * 0.08, () => rounds.wait(false));
  }
  function full() {
    rounds.wait();
    lend.heard(order().food, true);
    lend.heard(order().number, true);
    ctx.sfx('success');
    if (at + 1 < round.orders.length) {
      at += 1;
      ctx.later(0.9, () => {
        rounds.wait(false);
        ctx.say(...want());
      });
      return;
    }
    ctx.burst(V(0, 2.4, back + 0.6), 26, { speed: 5 });
    on.forEach(({ g }, i) => ctx.later(0.1 + i * 0.08, () => ctx.hop(g, 0.4)));
    ctx.later(1.3, () => {
      // Everything rides along.
      on.forEach(({ g }) => {
        g.position.x -= truck.position.x;
        g.position.z -= truck.position.z;
        truck.add(g);
      });
      gone = 1;
      ctx.sfx('jump');
      ctx.go(truck, [16, 0, back], 1.5);
    });
    rounds.won(3);
  }
  const send = () => {
    if (!mine()) {
      ctx.hop(truck, 0.15);
      ctx.sfx('boing');
      ctx.say(...want());
      return true;
    }
    if (mine() === countOf(order().number)) full();
    else empty(mine() > countOf(order().number) ? JOB_SAY.tooMany : JOB_SAY.tooFew);
    return true;
  };
  rounds.put();
  const enough = () => round.stops && mine() >= countOf(order().number),
    right = () => boxes.find((one) => one.what === order().food),
    edge = Math.max(3.9, ...spots(crates).map(([x]) => Math.abs(x) + 0.95 * big));
  return {
    look: { x0: -edge, x1: edge, y1: 3, z: two ? 6.2 : 4.3, back, lean: two ? 0.62 : 0.46 },
    ask: () => [rounds.n() ? JOB_SAY.loadMore : JOB_SAY.load, ...want(), ...(round.stops && !rounds.n() ? [JOB_SAY.send] : [])],
    again: () => [...want(), ...(enough() ? [JOB_SAY.send] : [])],
    down(px, py) {
      if (!rounds.open()) return false;
      const hit = touched(ctx, px, py, boxes, 0.15);
      if (hit) {
        drop(hit);
        return true;
      }
      if (
        round.stops &&
        ctx.pick(
          px,
          py,
          [-1.9, 0, 2.6].map((x) => ({ at: V(x, 1.5, back + 0.9) })),
          0.16,
        )
      )
        return send();
      return false;
    },
    step: () => rounds.open() && (enough() ? send() : drop(right())),
    targets: () => (rounds.open() ? [ctx.project(enough() ? shown() : right().at)] : []),
    keep: () => rounds.keep({ at, on: on.map((one) => one.food) }, true),
    state: () => ({ ...rounds.state(at * 100 + on.length), order: order(), on: on.length, slips }),
    tick(dt, clock) {
      const spin = ctx.moving(truck) ? dt * 9 : 0;
      wheels.forEach((g) => (g.rotation.z -= spin));
      button.visible = round.stops && rounds.open() && mine() > 0;
      button.scale.setScalar(ctx.reduced ? 1 : 1 + Math.sin(clock * 5) * 0.07);
      truck.rotation.z = !gone && !ctx.reduced && !ctx.moving(truck) ? Math.sin(clock * 9) * 0.0016 : 0;
    },
  };
}
