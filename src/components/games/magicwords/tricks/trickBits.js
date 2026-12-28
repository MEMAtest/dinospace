import { cheer, makeSet } from '../../jobs/jobKit.js';
import { TRICK_SAY } from './trickWords.js';

// What all four tricks share: three rounds, and what belongs to one of them. `begin(round, first)` puts one up;
// `first()` and `line()` give what is asked then.
export function makeRounds(ctx, plan, { begin, line, kept = 0 }) {
  const set = makeSet();
  let n = kept,
    wait = false,
    over = false;
  const put = () => {
    set.clear();
    wait = false;
    begin(plan.rounds[n], n);
  };
  return {
    ...set,
    put,
    n: () => n,
    open: () => !wait && !over,
    wait: (yes = true) => (wait = yes),
    // This round is right. The next one comes, or the trick is over.
    won(seconds = 1.6) {
      wait = true;
      if (n + 1 < plan.rounds.length) {
        ctx.later(seconds, () => {
          n += 1;
          put();
          ctx.say(...line());
        });
        return;
      }
      over = true;
      ctx.closing = true;
      ctx.later(seconds, () => ctx.finish(TRICK_SAY.done));
    },
    keep: () => n,
    state: (at = 0) => ({ round: n + (over ? 1 : 0), at, open: !wait && !over, over }),
  };
}
export { cheer };
