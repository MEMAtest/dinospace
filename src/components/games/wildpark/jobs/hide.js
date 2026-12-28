import { JOB_SAY, hideClue } from '../parkWords.js';
import { V, row } from '../../carnival/acts/actTools.js';

const BUILD = {
  tree(k, g) {
    k.drum(g, 0.2, 0.3, 1.1, '#9a6238', 0, 0.55, 0, 10);
    k.egg(g, '#3f9b46', [0, 1.75, 0], [2, 1.7, 1.5]);
    k.egg(g, '#54b457', [-0.45, 2.15, 0.15], [1.1, 0.9, 0.9]);
    for (const [x, y] of [
      [0.4, 1.6],
      [-0.5, 1.5],
      [0.1, 2.1],
    ])
      k.ball(g, 0.13, '#ff4b3e', x, y, 0.72);
  },
  rock(k, g) {
    k.egg(g, '#9aa3b5', [0, 0.75, 0], [2.1, 1.9, 1.3]);
    k.egg(g, '#b3bccb', [-0.4, 1.05, 0.3], [1, 0.9, 0.7]);
    k.egg(g, '#848da1', [0.75, 0.35, 0.3], [0.9, 0.8, 0.8]);
  },
  bush(k, g) {
    for (const [x, y, s] of [
      [-0.55, 0.6, 1.2],
      [0.55, 0.6, 1.2],
      [0, 0.95, 1.5],
    ])
      k.egg(g, '#5cbf4a', [x, y, 0], [s, s, 1]);
    for (const [x, y] of [
      [-0.6, 0.9],
      [0, 1.35],
      [0.55, 0.85],
      [0.05, 0.6],
      [-0.25, 0.4],
    ])
      k.ball(g, 0.15, '#ff7ac2', x, y, 0.55);
  },
};
const BIG = { big: 1.35, small: 0.72 };

// Somebody hides. He listens where, and looks there.
export function hideJob(ctx, plan, { y, herd, animal, sway }, kept) {
  const { places, rounds } = plan,
    wide = ctx.tall ? 2.6 : 3.3,
    more = ctx.tall ? 1.25 : 1;
  // The big ones stand at the back, so that nothing is out of sight.
  const bigs = places.filter((one) => one.size === 'big').length,
    rows = bigs === places.length ? [bigs] : [bigs, places.length - bigs];
  let behind = 0,
    before = 0;
  const all = places.map((one, i) => {
    const line = one.size === 'big' ? 0 : 1,
      x = row(rows[line], wide)[line ? before++ : behind++],
      z = rows.length < 2 ? -0.4 : line ? 1.1 : -2.3,
      big = BIG[one.size] * more * (rows.length < 2 ? 1.25 : 1);
    return { ...one, i, x, z, g: ctx.put(BUILD[one.what], x, y, z, 0, big), at: V(x, y + big * 0.95, z + 0.4), shake: 0 };
  });
  let round = kept ?? 0,
    over = false,
    help = false;
  const front = row(rounds.length, 2.3),
    who = rounds.map((_, i) => {
      const model = herd[(herd.length - 1 - i + herd.length * 2) % herd.length],
        g = animal(ctx, model, [front[i], y, 3.3], 1.9, 1.7, -0.9);
      g.visible = i < round;
      return g;
    });
  const now = () => rounds[round],
    ask = () => (over ? [] : hideClue(places[now().at], now().clue));
  function look(one) {
    if (over || ctx.moving(who[round])) return;
    one.shake = 1;
    if (one.i !== now().at) {
      ctx.sfx('swish');
      ctx.burst(one.at, 8, { speed: 2, colours: ['#7bd35f', '#a8e08a'] });
      ctx.missed(JOB_SAY.hideNo);
      return;
    }
    const g = who[round];
    g.position.set(one.x, y + 0.2, one.z - 0.2);
    g.scale.setScalar(0.4);
    g.visible = true;
    ctx.go(g, [front[round], y, 3.3], 0.8, { arc: 1.8, big: 1 });
    ctx.sfx('boing');
    ctx.burst(one.at, 18, { speed: 4 });
    round += 1;
    help = false;
    if (round === rounds.length) {
      over = true;
      ctx.closing = true;
      who.forEach((other, i) => ctx.later(1 + i * 0.2, () => ctx.hop(other, 0.6)));
      ctx.later(1.9, () => ctx.finish(JOB_SAY.hideDone));
    } else ctx.later(0.9, () => ctx.say(JOB_SAY.hideNext, ...ask()));
  }
  const next = () => (over ? null : all[now().at]);
  return {
    look: { x0: -wide * 1.5 - 0.6, x1: wide * 1.5 + 0.6, y1: y + 3.3, z: 4.2, back: -2.3 },
    ask: () => [JOB_SAY.hide, ...ask()],
    again: ask,
    down(px, py) {
      const one = ctx.pick(px, py, all, 0.14);
      if (one) look(one);
      return Boolean(one);
    },
    step: () => next() && look(next()),
    targets() {
      help = true;
      return next() ? [ctx.project(next().at)] : [];
    },
    keep: () => round,
    state: () => ({ round, over, help }),
    tick(dt, clock) {
      all.forEach((one) => {
        one.shake = Math.max(0, one.shake - dt * 1.6);
        one.g.rotation.z = ctx.reduced ? 0 : Math.sin(clock * 26) * 0.09 * one.shake;
      });
      who.forEach((g, i) => g.visible && sway(g, clock + i, over));
    },
  };
}
