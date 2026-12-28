import { unbake } from '../../../little/games/train/trainModels.js';
import { V } from '../../carnival/acts/actTools.js';
import { SHOW_SAY } from './showWords.js';

// What all four tricks have in common: three rounds, the bell that begins each of them, and what belongs to one round.
// `begin(round, first)` puts up a round, `rung()` is what the bell sets off.
export function makeRounds(ctx, plan, { at: [x, z], begin, rung, kept = 0, more = SHOW_SAY.more }) {
  const bell = ctx.put(
    (k, g) => {
      k.drum(g, 0.62, 0.7, 0.16, '#7a4a24', 0, 0.08, 0, 26);
      k.egg(g, '#ffc928', [0, 0.36, 0], [1.05, 0.86, 1.05]);
      k.drum(g, 0.55, 0.6, 0.1, '#e8a80f', 0, 0.24, 0, 26);
      k.ball(g, 0.12, '#fff3c4', 0, 0.84, 0);
    },
    x,
    0,
    z,
  );
  const mine = new Set();
  let n = kept,
    waits = true,
    shake = 0,
    over = false;
  const own = (g) => {
      mine.add(g);
      return g;
    },
    clear = () => {
      mine.forEach((g) => {
        unbake(g);
        g.removeFromParent();
      });
      mine.clear();
    };
  const at = V(x, 0.5, z);
  function put(first) {
    clear();
    waits = true;
    begin(plan.rounds[n], first);
  }
  return {
    own,
    put,
    bellAt: at,
    waits: () => waits,
    over: () => over,
    n: () => n,
    // He had rung already before the screen was turned.
    rang: () => (waits = false),
    // Before the bell: a friend says hello when he is touched. Only the bell counts.
    hello(px, py, friends) {
      if (ctx.pick(px, py, [{ at }], 0.17)) return this.ring();
      const one = ctx.pick(px, py, friends, 0.13);
      if (one) {
        ctx.sfx('pop');
        ctx.hop(one.g, 0.45);
      }
      return false;
    },
    ring() {
      if (!waits || over) return false;
      waits = false;
      shake = 1;
      ctx.sfx('doorbell');
      ctx.burst(V(x, 1, z), 10, { speed: 3 });
      ctx.later(0.45, rung);
      return true;
    },
    // This round is right. The next one comes, or the trick is over.
    won(seconds = 1.6) {
      if (n + 1 < plan.rounds.length) {
        ctx.later(seconds, () => {
          n += 1;
          put(false);
          ctx.say(more);
        });
        return;
      }
      over = true;
      ctx.closing = true;
      ctx.later(seconds, () => ctx.finish(SHOW_SAY.done));
    },
    tick(dt, clock) {
      shake = Math.max(0, shake - dt * 1.5);
      bell.rotation.z = ctx.reduced ? 0 : Math.sin(clock * 40) * 0.16 * shake;
      const want = waits ? 1 + (ctx.reduced ? 0 : Math.sin(clock * 5) * 0.05) : shake > 0.2 ? 1 : 0.001;
      bell.scale.setScalar(bell.scale.x + (want - bell.scale.x) * Math.min(1, dt * 9));
      bell.visible = bell.scale.x > 0.02;
    },
  };
}
// A friend jumps for joy a few times.
export const cheer = (ctx, g, times = 3) => {
  for (let i = 0; i < times; i += 1) ctx.later(0.05 + i * 0.36, () => ctx.hop(g, 0.7));
};
