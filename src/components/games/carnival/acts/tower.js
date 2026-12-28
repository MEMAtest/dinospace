import { COLOUR, bell, bellCup, block, pile, podium } from '../carnivalModels.js';
import { ASK, DONE, WRONG } from '../carnivalWords.js';
import { V, row } from './actTools.js';

const HIGH = 0.45,
  MOST = 9,
  TINT = ['red', 'blue', 'yellow', 'green'];

// Three towers which grow or shrink. He builds the fourth, and rings the bell when it is right.
export function towerAct(ctx, plan) {
  const { steps, need } = plan,
    xs = row(5, 2.3),
    z = -0.6,
    mine = [];
  const top = (n) => 0.44 + n * HIGH;
  xs.slice(0, 4).forEach((x, i) => ctx.put(podium(COLOUR[TINT[i]]), x, 0, z, 0, 0.92));
  const towers = steps.map((n, i) =>
    Array.from({ length: n }, (_, j) => ctx.put(block(COLOUR[TINT[i]]), xs[i], top(j), z, 0, 1)),
  );
  steps.forEach((n, i) => ctx.sign(n, COLOUR[TINT[i]], xs[i], 0.62, z + 1.35, 0.46));
  const count = ctx.sign('ask', '#46c04d', xs[3], 0.62, z + 1.35, 0.5);
  ctx.put(bell, xs[4], 0, z, 0, 1.15);
  const cup = ctx.put(bellCup, xs[4], 2.62, z, 0, 1.15);
  const large = ctx.tall ? 1.6 : 1.05,
    pileAt = [xs[2] + 0.4, 0, ctx.tall ? 4 : 3.1];
  ctx.put(pile, ...pileAt, 0, large);
  let over = false,
    ringing = 0;
  const label = () => count.userData.show(mine.length || 'ask', '#46c04d');
  function add() {
    if (over || mine.length >= MOST) return;
    const g = ctx.put(block('#46c04d'), pileAt[0], 1, pileAt[2]);
    mine.push(g);
    ctx.go(g, [xs[3], top(mine.length - 1), z], 0.32, { arc: 1.1 });
    ctx.chime(mine.length - 1);
    label();
  }
  function off() {
    if (over || !mine.length) return;
    const g = mine.pop();
    ctx.go(g, [pileAt[0], 0.3, pileAt[2]], 0.3, { arc: 0.8, then: () => g.removeFromParent() });
    ctx.sfx('pop');
    label();
  }
  function ringBell() {
    if (over || !mine.length) return;
    ringing = 1.4;
    ctx.play('drums', 7);
    over = true;
    const good = mine.length === need;
    ctx.closing = good;
    // Every tower says how tall it is, so that he can hear the steps.
    [...towers, mine].forEach((tower, i) =>
      ctx.later(0.4 + i * 0.42, () => {
        ctx.chime(tower.length);
        ctx.hop(tower.at(-1), 0.45);
      }),
    );
    ctx.later(2.2, () => {
      if (good) {
        ctx.play('drums', 7);
        ringing = 2;
        ctx.finish(DONE.tower);
        return;
      }
      over = false;
      ctx.sfx('boing');
      ctx.missed(mine.length < need ? WRONG.low : WRONG.high);
    });
  }
  const things = () => [
    { id: 'pile', at: V(pileAt[0], 0.6, pileAt[2] + 0.3), run: add },
    { id: 'bell', at: V(xs[4], 1.7, z + 0.3), run: ringBell },
    ...(mine.length ? [{ id: 'tower', at: V(xs[3], top(mine.length) - 0.3, z + 0.4), run: off }] : []),
  ];
  const next = () =>
    over ? null : things().find(({ id }) => id === (mine.length === need ? 'bell' : mine.length < need ? 'pile' : 'tower'));
  return {
    look: { wide: 11.6, high: Math.max(3.4, top(Math.max(...steps, need)) + 0.3), near: ctx.tall ? 6 : 4.4 },
    ask: () => [plan.by < 0 ? ASK.shrink : ASK.tower],
    down(px, py) {
      const one = ctx.pick(px, py, things(), 0.13);
      one?.run();
      return Boolean(one);
    },
    step: () => next()?.run(),
    targets: () => (next() ? [{ id: next().id, ...ctx.project(next().at) }] : []),
    state: () => ({ mine: mine.length, need }),
    tick(dt, clock) {
      ringing = Math.max(0, ringing - dt);
      cup.rotation.z = Math.sin(clock * 15) * 0.3 * Math.min(1, ringing);
    },
  };
}
