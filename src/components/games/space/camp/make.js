import { V, row } from '../../carnival/acts/actTools.js';
import { boot, eye, horn } from './alienModels.js';
import { cheer, makeSet } from '../../jobs/jobKit.js';
import { putAlien } from './campKit.js';
import { CAMP_SAY, needs } from './campWords.js';

// So many eyes, boots or horns on a plate.
const heap = (part, n) => (k, g) => {
  k.drum(g, 0.98, 1.04, 0.14, '#ffffff', 0, 0.07, 0, 34);
  k.drum(g, 0.86, 0.86, 0.04, '#e6ecff', 0, 0.15, 0, 34);
  const pairs = part === 'legs' && n > 5,
    back = n > 3 ? Math.floor(n / 2) : 0,
    lines = back ? [back, n - back] : [n];
  lines.forEach((many, r) => {
    const z = lines.length > 1 ? (r ? 0.34 : -0.38) : 0,
      gap = Math.min(0.56, 1.5 / many);
    row(many, gap).forEach((x) => {
      if (part === 'eyes') eye(k, g, x, 0.36, z, Math.min(0.24, gap * 0.48));
      else if (part === 'legs') boot(k, g, x, 0.17, z - 0.1, pairs ? 0.13 : 0.18);
      else horn(k, g, x, 0.17, z, 0, 0.36);
    });
  });
};

// An alien friend: first his eyes, then his legs, then his horns. Each time one of three plates is just right.
export function makeJob(ctx, plan, lend, kept = { n: 0, at: 0 }) {
  const { make: friends, little } = plan,
    front = 3.6,
    xs = row(3, ctx.tall ? 2.2 : 2.7),
    home = [0, 0, -0.4],
    big = ctx.tall ? 1.15 : 1.3,
    set = makeSet(),
    done = [];
  let { n, at } = kept,
    him = null,
    plates = [],
    sign = null,
    wait = false,
    over = false;
  const one = () => friends[n],
    step = () => one().steps[at],
    // What he has by now: all of the steps before this one, and what was on him from the start.
    now = (more = 0) => Object.fromEntries(one().steps.map(({ part, have, want }, i) => [part, i < at + more ? want : have])),
    corner = (i) => [(ctx.tall ? 2.5 : 4.2) * (i % 2 ? 1 : -1), 0, -2.2];
  const show = (more) => {
    if (him) set.drop(him);
    him = set.own(putAlien(ctx, { colour: one().colour, ...now(more) }, home, big));
  };
  function offer() {
    show(0);
    plates = step().choices.map((count, i) => {
      const g = set.own(ctx.put(heap(step().part, count), xs[i], 0, front, null, ctx.tall ? 1 : 1.2));
      ctx.hop(g, 0.3);
      return { count, g, at: V(xs[i], 0.35, front) };
    });
    sign = set.own(ctx.sign(step().want, '#3565cf', ctx.tall ? 1.9 : 2.5, 2.9, 0, 0.62));
    wait = false;
  }
  // Between two friends it is still the last thing he put on.
  const line = () => {
    const { want, part } = one().steps[Math.min(at, one().steps.length - 1)];
    return needs(want, part);
  };
  function choose(plate) {
    if (wait || over) return;
    const { have, want } = step();
    if (have + plate.count !== want) {
      ctx.sfx('boing');
      ctx.hop(plate.g, 0.25);
      ctx.missed(CAMP_SAY.makeNo);
      return;
    }
    wait = true;
    ctx.sfx('pop');
    ctx.go(plate.g, [home[0], 1.9, home[2] + 1.2], 0.42, {
      arc: 0.8,
      big: 0.6,
      then() {
        plates.forEach(({ g }) => set.drop(g));
        set.drop(sign);
        plates = [];
        show(1);
        ctx.sfx('sparkle');
        ctx.burst(V(0, 2, 1.2), 22, { speed: 4 });
        ctx.hop(him, 0.4);
        ctx.later(0.8, next);
      },
    });
  }
  function next() {
    at += 1;
    if (at < one().steps.length) {
      offer();
      ctx.say(line());
      return;
    }
    ctx.sfx('success');
    cheer(ctx, him, 3);
    if (n + 1 < friends.length) {
      ctx.later(1.5, () => {
        // He stands aside, and the next one comes.
        set.drop(him);
        him = null;
        stand(n);
        n += 1;
        at = 0;
        offer();
        ctx.say(CAMP_SAY.makeNext, line());
      });
      return;
    }
    over = true;
    ctx.closing = true;
    ctx.later(1.6, () => ctx.finish(CAMP_SAY.makeDone));
  }
  function stand(i) {
    const { colour, steps } = friends[i],
      all = Object.fromEntries(steps.map(({ part, want }) => [part, want]));
    done.push(putAlien(ctx, { colour, ...all }, corner(i), 0.85));
  }
  for (let i = 0; i < n; i += 1) stand(i);
  offer();
  const right = () => plates.find(({ count }) => step().have + count === step().want),
    edge = ctx.tall ? 3.35 : 4.1;
  return {
    look: { x0: -edge, x1: edge, y1: 4.3, z: front + 1.1, back: -0.4, lean: 0.36 },
    ask: () => (at || n || over ? [line()] : [CAMP_SAY.make, line()]),
    again: () => [line()],
    down(px, py) {
      const plate = ctx.pick(px, py, wait ? [] : plates, 0.15);
      if (plate) choose(plate);
      return Boolean(plate);
    },
    step: () => !wait && !over && choose(right()),
    targets: () => (wait || over || !plates.length ? [] : [ctx.project(right().at)]),
    keep: () => ({ n, at: Math.min(at, one().steps.length - 1) }),
    state: () => ({ n, at, part: step()?.part ?? null, want: step()?.want ?? null, little, over, wait }),
    tick(dt, clock) {
      if (ctx.reduced) return;
      if (him && !ctx.moving(him)) him.rotation.y = Math.sin(clock * 1.6) * 0.12;
      done.forEach((g, i) => (g.rotation.y = Math.sin(clock * 2 + i) * 0.3));
    },
  };
}
