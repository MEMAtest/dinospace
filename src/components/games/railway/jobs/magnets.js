import { V, row } from '../../carnival/acts/actTools.js';
import { touched } from '../../jobs/jobKit.js';
import { makeRounds } from '../../jobs/rounds.js';
import { DARK, STEEL } from '../trainModels.js';
import { JOB_SAY } from './jobWords.js';

// Magnets above and magnets below. He turns his own row over, one at a time: the same colours push, different ones pull.
const TINT = { red: '#ff3b3b', blue: '#2f7dff' },
  OTHER = { red: 'blue', blue: 'red' };
const magnet = (up, down) => (k, g) => {
  k.box(g, 0.94, 0.42, 1.1, TINT[up], 0, 0.21, 0, 0.1);
  k.box(g, 0.94, 0.42, 1.1, TINT[down], 0, -0.21, 0, 0.1);
};
// Waves between two magnets that push.
const waves = (k, g) => {
  for (const y of [-0.16, 0.16]) k.hose(g, k.paint('#ffffff', true), [[-0.34, y - 0.08, 0], [0, y + 0.08, 0], [0.34, y - 0.08, 0]], [0.05, 0.06, 0.05]); // prettier-ignore
};
const bed = (wide) => (k, g) => {
  k.box(g, wide, 0.5, 1.7, '#dfe6fb', 0, -0.25, 0, 0.1);
  k.box(g, wide, 0.1, 1.74, k.paint('#5ff2ff', true), 0, -0.3, 0, 0.02);
};
const beam = (wide) => (k, g) => {
  k.box(g, wide, 0.4, 1.3, '#ffb51e', 0, 0.2, 0, 0.1);
  for (const s of [-1, 1]) k.limb(g, DARK, [s * wide * 0.36, 0.4, 0], [0, 2.4, 0], 0.06);
  k.limb(g, DARK, [0, 2.4, 0], [0, 7, 0], 0.08);
  k.ball(g, 0.2, STEEL, 0, 2.4, 0);
};
const under = (wide) => (k, g) => {
  // The wagon that wants to be picked up.
  k.box(g, wide, 1, 1.5, '#22b573', 0, -0.5, 0, 0.12);
  k.box(g, wide + 0.1, 0.16, 1.6, '#ffffff', 0, -0.06, 0, 0.04);
  for (const x of row(4, wide / 4))
    for (const s of [-1, 1]) k.drum(g, 0.28, 0.28, 0.16, DARK, x, -1.12, s * 0.7, 20).rotation.x = Math.PI / 2;
};

export function magnetsJob(ctx, plan, lend, kept) {
  const most = Math.max(...plan.rounds.map(({ train }) => train.length)),
    gap = ctx.tall ? Math.min(1.35, 6 / most) : 1.5,
    LOW = 1.55;
  let round = null,
    mine = [], // the row that he turns
    top = null, // everything above
    low = null, // everything below
    floats = 0,
    won = false;
  const push = () => round.goal === 'push',
    fits = (one, i) => (push() ? one.colour === round.train[i] : one.colour !== round.train[i]);
  const rounds = makeRounds(ctx, plan, {
    kept,
    done: JOB_SAY.magnetsDone,
    line: () => [JOB_SAY[round.goal]],
    begin(one, n, had) {
      round = one;
      won = false;
      floats = 0;
      const xs = row(one.train.length, gap),
        wide = xs.length * gap + 0.5,
        colours = had ?? one.track;
      top = rounds.own(ctx.put(() => {}, 0, 0, 0));
      low = rounds.own(ctx.put(() => {}, 0, 0, 0));
      const own = push() ? low : top,
        other = push() ? top : low;
      // `colour`: the side that looks at the other magnet.
      const make = (parent, x, y, colour, up) => {
        const g = ctx.model(up ? magnet(colour, OTHER[colour]) : magnet(OTHER[colour], colour));
        g.position.set(x, y, 0);
        parent.add(g);
        return g;
      };
      const [lowY, topY] = [LOW, LOW + 1.5];
      xs.forEach((x, i) => make(other, x, push() ? topY : lowY, one.train[i], !push()));
      mine = xs.map((x, i) => {
        const y = push() ? lowY : topY,
          g = make(own, x, y, one.track[i], push());
        // He may have turned it already.
        g.rotation.x = colours[i] === one.track[i] ? 0 : Math.PI;
        const wave = rounds.own(ctx.put(waves, x, LOW + 0.75, 0.3));
        return { i, g, x, y, wave, colour: colours[i], turn: g.rotation.x, at: V(x, y, 0.6) };
      });
      if (push()) {
        const track = ctx.model(bed(wide + 3));
        track.position.y = LOW - 0.5;
        low.add(track);
        const train = lend.train('maglev', n);
        train.scale.setScalar(ctx.tall ? 0.8 : 0.95);
        train.position.set(0, topY + 0.32, 0);
        top.add(train);
      } else {
        const hook = ctx.model(beam(wide));
        hook.position.y = topY + 0.44;
        top.add(hook);
        const wagon = ctx.model(under(wide));
        wagon.position.y = lowY - 0.44;
        low.add(wagon);
      }
    },
  });
  function turn(one) {
    one.colour = OTHER[one.colour];
    one.turn += Math.PI;
    ctx.sfx('click');
    if (fits(one, one.i)) ctx.chime(one.i * 2);
    if (!mine.every(fits)) return;
    rounds.wait();
    won = true;
    ctx.later(0.5, () => {
      ctx.sfx('success');
      ctx.say(JOB_SAY[push() ? 'floats' : 'holds']);
      ctx.burst(V(0, LOW + 1, 0.8), 26, { speed: 5 });
    });
    ctx.later(2.6, () => {
      ctx.sfx('whoosh');
      if (push()) ctx.go(top, [20, top.position.y, 0], 1.3);
    });
    rounds.won(4);
  }
  rounds.put();
  const next = () => mine.find((one, i) => !fits(one, i));
  return {
    look: { x0: ctx.tall ? -3.5 : -5.4, x1: ctx.tall ? 3.5 : 5.4, y1: 6.4, z: 1, back: -0.6, lean: 0.12 },
    ask: () => [JOB_SAY[round.goal]],
    down(px, py) {
      if (!rounds.open()) return false;
      const hit = touched(ctx, px, py, mine, 0.12);
      if (hit) turn(hit);
      return Boolean(hit);
    },
    step: () => rounds.open() && turn(next()),
    targets: () => (rounds.open() && next() ? [ctx.project(next().at)] : []),
    keep: () => rounds.keep(mine.map(({ colour }) => colour), true), // prettier-ignore
    state: () => ({ ...rounds.state(mine.filter(fits).length), goal: round.goal }),
    tick(dt, clock) {
      mine.forEach((one, i) => {
        one.g.rotation.x += (one.turn - one.g.rotation.x) * Math.min(1, dt * 12);
        one.wave.visible = push() && fits(one, i);
        one.wave.position.y = LOW + 0.75 + floats / 2;
      });
      floats += ((won ? 1 : 0) - floats) * Math.min(1, dt * 3);
      const bob = won && !ctx.reduced ? Math.sin(clock * 3) * 0.06 : 0;
      if (push()) top.position.y = floats * 0.42 + bob;
      else {
        // The magnets jump together, and up goes the wagon.
        low.position.y = floats * 0.66;
        top.position.y = 0;
        low.position.y += won ? Math.max(0, floats - 0.7) * 1.6 : 0;
        top.position.y += won ? Math.max(0, floats - 0.7) * 1.6 : 0;
      }
    },
  };
}
