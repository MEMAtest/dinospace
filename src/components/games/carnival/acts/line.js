import { at, run } from '../carnivalPlan.js';
import { curtain, ring, stageBox } from '../carnivalModels.js';
import { ASK, DONE, WRONG } from '../carnivalWords.js';
import { FRONT, V, makeCarry, row } from './actTools.js';

const Y = 0.44,
  Z = -0.8;

// Friends in a row on the stage. One or two places are empty.
export function lineAct(ctx, plan) {
  const { unit, long, gaps, waiting } = plan,
    step = 1.42,
    xs = row(long, step),
    wide = long * step + 1,
    kinds = [...new Set(unit)],
    line = run(unit, long);
  ctx.put(stageBox('#8d5cf6', wide), 0, 0, Z);
  ctx.put(curtain('#ffd86b', '#ffb454', wide + 0.6, 3.5), 0, 0, -2.25);
  const stand = line.map((id, i) => (gaps.includes(i) ? null : ctx.friend(id, xs[i], Y, Z)));
  const open = new Map(
    gaps.map((i) => [
      i,
      { ask: ctx.sign('ask', '#ff5fae', xs[i], 1.55, Z + 0.2, 0.52), hoop: ctx.put(ring('#ffffff'), xs[i], Y + 0.06, Z) },
    ]),
  );
  const homes = row(waiting.length, ctx.tall ? Math.min(4, (wide - 1.4) / waiting.length) : 2.3),
    front = ctx.tall ? 4.6 : 3,
    large = ctx.tall ? 1.6 : 1;
  const things = waiting.map((id, i) => ({ id, home: [homes[i], 0.05, front], g: ctx.friend(id, homes[i], 0.05, front, large) }));
  let over = false;
  const spots = () => [...open.keys()].sort((a, b) => a - b).map((i) => ({ id: i, at: V(xs[i], 1.3, Z) }));
  const give = (thing, { id: i }) => {
    if (thing.id !== at(unit, i)) {
      ctx.sfx('boing');
      ctx.missed(WRONG.line);
      return false;
    }
    const gap = open.get(i);
    open.delete(i);
    gap.ask.visible = gap.hoop.visible = false;
    const g = thing.g;
    stand[i] = g;
    ctx.go(g, [xs[i], Y, Z], 0.4, { arc: 0.9, big: 1 });
    ctx.sfx('success');
    // Somebody just like him steps forward, if he is needed again.
    thing.g = null;
    if ([...open.keys()].some((j) => at(unit, j) === thing.id)) thing.g = ctx.friend(thing.id, ...thing.home, large);
    if (!open.size) {
      over = true;
      things.forEach((one) => one.g && ctx.go(one.g, [one.home[0], 0.05, front - 1.4], 0.4, { arc: 0.4 }));
      ctx.sing(
        line.map((id, j) => ({ n: kinds.indexOf(id), run: () => ctx.hop(stand[j]) })),
        () => ctx.finish(DONE.line),
      );
    }
    return true;
  };
  const free = () => (over ? [] : things.filter((one) => one.g)),
    carry = makeCarry(ctx, {
      things: free,
      spots,
      give,
      fits: (one, spot) => one.id === at(unit, spot.id),
      lift: 0.8 * large,
      touch: () => ctx.sfx('tap'),
    });
  const next = () => {
    const spot = spots()[0];
    return spot && { thing: free().find((one) => one.id === at(unit, spot.id)), spot };
  };
  return {
    look: { wide: wide + 0.6, high: 3.9, near: front + 1 },
    ask: () => [gaps.length > 1 ? ASK.lineTwo : ASK.line],
    ...carry,
    step() {
      const one = next();
      if (one?.thing) give(one.thing, one.spot);
    },
    targets() {
      const one = next();
      return one?.thing && !ctx.moving(one.thing.g) ? [carry.target(one.thing, one.spot)] : [];
    },
    state: () => ({ open: [...open.keys()] }),
    tick(dt, clock) {
      stand.forEach((g, i) => g && ctx.swing(g, clock + i, 1, over));
      free().forEach(({ g }, i) => {
        ctx.swing(g, clock + i * 1.7, 1.3, clock % 6 > 5);
        if (!ctx.moving(g)) g.rotation.y = FRONT;
      });
      open.forEach(({ ask }) => ask.scale.setScalar(0.5 + Math.sin(clock * 4) * (ctx.reduced ? 0 : 0.05)));
    },
  };
}
