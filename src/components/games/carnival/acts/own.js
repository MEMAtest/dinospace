import { OWN_SIZE, run } from '../carnivalPlan.js';
import { COLOUR, curtain, podium, ring, stageBox } from '../carnivalModels.js';
import { ASK, DONE } from '../carnivalWords.js';
import { V, makeCarry, row } from './actTools.js';

const Y = 0.44,
  Z = -0.7,
  TIMES = 3;

// No right or wrong here: his three friends come again and again.
export function ownAct(ctx, plan) {
  const { friends } = plan,
    wide = 12.6,
    xs = row(OWN_SIZE, 2.6),
    all = row(OWN_SIZE * TIMES, 1.36),
    large = ctx.tall ? 1.6 : 1,
    // Two rows on an upright screen.
    homes = friends.map((_, i) =>
      ctx.tall ? [row(3, 3.9)[i % 3], 0.05, i < 3 ? 5.4 : 10] : [row(friends.length, 2)[i], 0.05, 2.9],
    );
  ctx.put(stageBox('#46c04d', wide), 0, 0, Z);
  ctx.put(curtain('#ffa3cb', '#ff7ab0', wide + 0.5, 3.8), 0, 0, -2.2);
  const stands = xs.map((x, i) => ctx.put(podium(Object.values(COLOUR)[i]), x, Y - 0.1, Z, 0, 0.75)),
    hoops = xs.map((x) => ctx.put(ring('#ffffff'), x, Y + 0.34, Z)),
    asks = xs.map((x) => ctx.sign('ask', '#ff5fae', x, 1.75, Z + 0.2, 0.52)),
    things = friends.map((id, i) => ({ id, home: homes[i], g: ctx.friend(id, ...homes[i], large) })),
    mine = xs.map(() => null);
  let over = false,
    show = [];
  const spots = () => (over ? [] : xs.map((x, i) => ({ id: i, at: V(x, 1.4, Z) })).filter(({ id }) => !mine[id]));
  const give = (thing, { id: i }) => {
    const g = ctx.friend(thing.id, xs[i], Y + 0.28, Z);
    mine[i] = { id: thing.id, g };
    asks[i].visible = hoops[i].visible = false;
    ctx.hop(g, 0.6);
    ctx.chime(friends.indexOf(thing.id));
    ctx.burst(V(xs[i], 1.6, Z), 10, { speed: 3 });
    if (mine.every(Boolean)) finish();
    return false; // the one he carried goes back, and can be chosen again
  };
  function finish() {
    over = true;
    const unit = mine.map(({ id }) => id),
      line = run(unit, OWN_SIZE * TIMES);
    ctx.later(0.9, () => {
      stands.forEach((g) => (g.visible = false));
      mine.forEach(({ g }) => g.removeFromParent());
      ctx.sfx('whoosh');
      show = line.map((id, i) => ctx.friend(id, all[i], Y, Z, 0.9));
      show.forEach((g) => ctx.hop(g, 0.8, 0.4));
      ctx.sing(
        line.map((id, i) => ({ n: friends.indexOf(id), run: () => ctx.hop(show[i], 0.9) })),
        () => ctx.finish(DONE.own, unit),
        0.32,
      );
    });
  }
  const free = () => (over ? [] : things),
    carry = makeCarry(ctx, { things: free, spots, give, lift: 0.8 * large, touch: () => ctx.sfx('tap') });
  const next = () => spots()[0] && { thing: things[(spots()[0].id * 2) % things.length], spot: spots()[0] };
  return {
    look: { wide: wide + 0.5, high: 4, near: ctx.tall ? 10.8 : 3.9 },
    ask: () => [ASK.own],
    ...carry,
    step: () => next() && give(next().thing, next().spot),
    targets: () => (next() && !ctx.moving(next().thing.g) ? [carry.target(next().thing, next().spot)] : []),
    state: () => ({ mine: mine.map((one) => one?.id ?? null) }),
    tick(dt, clock) {
      things.forEach(({ g }, i) => ctx.swing(g, clock + i * 1.3, 1.2, clock % 5 > 4.3));
      mine.forEach((one, i) => one && ctx.swing(one.g, clock + i, 1, true));
      show.forEach((g, i) => ctx.swing(g, clock + i, 1, true));
      asks.forEach((g) => g.scale.setScalar(0.5 + Math.sin(clock * 4) * (ctx.reduced ? 0 : 0.05)));
    },
  };
}
