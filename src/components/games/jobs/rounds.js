import { makeSet } from './jobKit.js';

// What the tricks and jobs with a few rounds share, and what belongs to one of them. `begin(round, n)` puts one up,
// `line()` gives what is asked then, `done` is said at the end.
// `keep(more)`: how far he is, for when the screen is turned. The round that he was in gets `more` back: `begin(round, n, more)`.
export function makeRounds(ctx, plan, { begin, line, done, kept = 0 }) {
  const set = makeSet();
  let n = kept?.n ?? kept,
    more = kept?.more ?? null,
    wait = false,
    over = false;
  const put = () => {
    set.clear();
    wait = false;
    const had = more;
    more = null;
    begin(plan.rounds[n], n, had);
  };
  return {
    ...set,
    put,
    n: () => n,
    open: () => !wait && !over,
    wait: (yes = true) => (wait = yes),
    // This round is right. The next one comes, or it is all over.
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
      ctx.later(seconds, () => ctx.finish(done));
    },
    keep: (now = null) => (now && !wait ? { n, more: now } : n),
    state: (at = 0) => ({ round: n + (over ? 1 : 0), at, open: !wait && !over, over }),
  };
}
