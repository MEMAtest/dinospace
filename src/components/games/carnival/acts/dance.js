import { at } from '../carnivalPlan.js';
import { MOVE_COLOUR, curtain, podium, stageBox } from '../carnivalModels.js';
import { ASK, DONE, WRONG } from '../carnivalWords.js';
import { FRONT, V, row } from './actTools.js';

const WHO = { jump: 'bunny', spin: 'cat', wave: 'panda' },
  LONG = 0.75;

// The dance hangs over the stage as pictures. Who dances next?
export function danceAct(ctx, plan) {
  const { unit, given, todo, moves } = plan,
    long = given + todo,
    step = Math.min(1.25, 11.4 / long),
    xs = row(long, step),
    wide = Math.max(9, long * step + 0.8);
  ctx.put(stageBox('#ff5fae', wide), 0, 0, -0.9);
  ctx.put(curtain('#7d68e8', '#6550d4', wide + 0.5, 4.9), 0, 0, -2.4);
  const size = step * 0.44,
    signs = xs.map((x, i) =>
      ctx.sign(
        i < given ? at(unit, i) : i === given ? 'ask' : 'blank',
        i < given ? MOVE_COLOUR[at(unit, i)] : '#b9c2d8',
        x,
        4.05,
        -2.05,
        size,
      ),
    );
  const large = ctx.tall ? 1.35 : 1,
    places = row(moves.length, 3 * large),
    dancers = moves.map((move, i) => {
      ctx.put(podium(MOVE_COLOUR[move]), places[i], 0.3, -0.5, 0, 0.95 * large);
      ctx.sign(move, MOVE_COLOUR[move], places[i], 0.42, 1.05, 0.5 * large);
      return { move, g: ctx.friend(WHO[move], places[i], 0.72, -0.5, 1.15 * large), t: 0, at: V(places[i], 1.6, -0.2) };
    });
  let n = given,
    over = false,
    rest = 0;
  const perform = (move) => (dancers.find((one) => one.move === move).t = LONG);
  function tap(one) {
    if (over || rest > 0) return;
    perform(one.move);
    if (one.move !== at(unit, n)) {
      rest = 0.8;
      ctx.sfx('boing');
      ctx.missed(WRONG.dance);
      return;
    }
    ctx.chime(moves.indexOf(one.move));
    signs[n].userData.show(one.move, MOVE_COLOUR[one.move]);
    ctx.hop(signs[n], 0.3);
    n += 1;
    if (n < long) {
      signs[n].userData.show('ask', '#ff5fae');
      return;
    }
    over = true;
    ctx.sing(
      signs.map((g, i) => ({
        n: moves.indexOf(at(unit, i)),
        run: () => {
          ctx.hop(g, 0.3);
          perform(at(unit, i));
        },
      })),
      () => ctx.finish(DONE.dance),
      0.36,
    );
  }
  const next = () => (over ? null : dancers.find((one) => one.move === at(unit, n)));
  return {
    look: { wide: wide + 0.6, high: 5.2, near: 1.6 },
    ask: () => [ASK.dance],
    down(px, py) {
      const one = ctx.pick(px, py, dancers, 0.16);
      if (one) tap(one);
      return Boolean(one);
    },
    step: () => next() && tap(next()),
    targets: () => (next() ? [{ id: next().move, ...ctx.project(next().at) }] : []),
    state: () => ({ n, long }),
    tick(dt, clock) {
      rest = Math.max(0, rest - dt);
      dancers.forEach((one, i) => {
        one.t = Math.max(0, one.t - dt);
        const s = one.t > 0 && !ctx.reduced ? 1 - one.t / LONG : 0;
        one.g.position.y = 0.72 + (one.move === 'jump' ? Math.sin(s * Math.PI) * 1.2 : 0);
        one.g.rotation.y = FRONT + (one.move === 'spin' ? s * Math.PI * 2 : 0);
        one.g.rotation.x = one.move === 'wave' ? Math.sin(s * Math.PI * 4) * 0.22 : 0;
        ctx.swing(one.g, clock + i, 1.2, one.t > 0);
      });
      if (!over) signs[n].scale.setScalar(size * (1.05 + Math.sin(clock * 4) * (ctx.reduced ? 0 : 0.08)));
    },
  };
}
