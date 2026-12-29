import { V } from '../../carnival/acts/actTools.js';
import { touched } from '../../jobs/jobKit.js';
import { makeRounds } from '../../jobs/rounds.js';
import { DARK, GOLD, STEEL } from '../trainModels.js';
import { LIGHTS, LIGHT_FOR } from './jobPlan.js';
import { JOB_SAY } from './jobWords.js';

// A few tracks, one below the other, each with a train that waits. He looks what is on the track and gives it the right light.
const SHINE = { red: '#ff2f2f', yellow: '#ffc400', green: '#1fe066' },
  TRAINS = ['steam', 'electric', 'diesel', 'metro'],
  LINE = { red: 'mustStop', yellow: 'maySlow', green: 'mayGo' };
const track = (k, g) => {
  k.box(g, 40, 0.1, 1.7, '#c9b696', 0, 0.05, 0, 0.02);
  for (let i = -16; i <= 16; i += 1) k.box(g, 0.3, 0.12, 1.5, '#8a5a34', i * 0.8, 0.12, 0, 0.02);
  for (const z of [-0.45, 0.45]) k.box(g, 40, 0.12, 0.1, STEEL, 0, 0.24, z, 0.02);
};
const post = (k, g) => {
  k.drum(g, 0.1, 0.14, 1.2, STEEL, 0, 0.6, 0, 14);
  k.box(g, 2.9, 1.06, 0.3, DARK, 0, 1.55, 0, 0.3);
};
const lamp = (colour, on) => (k, g) => {
  k.drum(g, 0.41, 0.41, 0.2, on ? k.paint(SHINE[colour], true) : { red: '#7a3540', yellow: '#77663a', green: '#2f6a4c' }[colour], 0, 0, 0, 28).rotation.x = Math.PI / 2; // prettier-ignore
  if (on) k.hoop(g, 0.45, 0.06, k.paint('#ffffff', true), 0, 0, 0.06);
};
const THING = {
  cow: null, // a friend
  tree(k, g) {
    // It fell across the rails.
    k.limb(g, '#8a5a34', [-0.4, 0.5, -1.2], [0.4, 0.5, 1], 0.26);
    for (const [x, y, z, r] of [[0.5, 0.7, 1.2, 0.6], [0.2, 1.1, 1, 0.5], [0.9, 0.5, 0.8, 0.45]]) k.ball(g, r, '#3fae58', x, y, z); // prettier-ignore
  },
  works(k, g) {
    for (const x of [-0.7, 0.7]) {
      k.cone(g, 0.28, 0.7, '#ff7a1f', x, 0.55, 0.9, 20);
      k.box(g, 0.66, 0.1, 0.66, '#ff7a1f', x, 0.24, 0.9, 0.04);
      k.drum(g, 0.17, 0.21, 0.14, '#ffffff', x, 0.56, 0.9, 20);
    }
    k.box(g, 1.7, 0.5, 0.12, '#ffd21f', 0, 1.2, -0.95, 0.05);
    for (const x of [-0.6, 0, 0.6]) k.box(g, 0.24, 0.5, 0.14, DARK, x, 1.2, -0.95, 0.02).rotation.z = -0.5;
    for (const x of [-0.7, 0.7]) k.box(g, 0.1, 1.1, 0.1, DARK, x, 0.55, -0.95, 0.02);
  },
};
const flag = (k, g) => {
  k.drum(g, 0.06, 0.06, 1.8, STEEL, 0, 0.9, 0, 10);
  k.box(g, 0.9, 0.6, 0.08, k.paint('#ffffff', true), 0.5, 1.5, 0, 0.02);
  for (let i = 0; i < 6; i += 1) if (i % 2 === 0) k.box(g, 0.3, 0.3, 0.1, DARK, 0.2 + (i % 3) * 0.3, 1.35 + Math.floor(i / 3) * 0.3, 0, 0.01); // prettier-ignore
};
const helmet = (k, g) => {
  k.egg(g, GOLD, [0.02, 1.62, 0], [0.92, 0.5, 0.92]);
  k.drum(g, 0.52, 0.52, 0.07, GOLD, 0.05, 1.52, 0, 24);
};

export function signalsJob(ctx, plan, lend, kept) {
  const tall = ctx.tall,
    size = tall ? 0.66 : 0.86;
  let round = null,
    rows = [];
  const rounds = makeRounds(ctx, plan, {
    kept,
    done: JOB_SAY.signalsDone,
    line: () => [JOB_SAY.signalsMore, ...(round.tracks.includes('works') ? [JOB_SAY.signalsSlow] : [])],
    begin(one, n, had) {
      round = one;
      const many = one.tracks.length,
        step = tall ? 3.3 : 3.1;
      rows = one.tracks.map((what, i) => {
        const z = (i - (many - 1)) * step + 2.4,
          right = LIGHT_FOR[what],
          given = had?.[i] ?? null,
          ends = tall ? 3 : 4.8,
          from = tall ? 3.9 : 5;
        rounds.own(ctx.put(track, 0, 0, z));
        const train = rounds.own(lend.train(TRAINS[(i + n) % 4], i + n, ctx.box));
        train.scale.setScalar(size);
        train.position.set(-from, 0.2, z);
        rounds.own(ctx.put(post, -0.1, 0, z + 0.2, null, tall ? 0.9 : 1));
        const lamps = LIGHTS.map((colour, j) => {
          const q = tall ? 0.9 : 1,
            x = -0.1 + (j - 1) * 0.92 * q,
            dull = rounds.own(ctx.put(lamp(colour, false), x, 1.55 * q, z + 0.42, null, q)),
            lit = rounds.own(ctx.put(lamp(colour, true), x, 1.55 * q, z + 0.44, null, q));
          lit.visible = given === colour;
          return { colour, g: dull, lit, i, at: V(x, 1.55 * q, z + 0.6) };
        });
        const things = [];
        if (what === 'cow') {
          const cow = rounds.own(ctx.friend('cow', ends - 0.6, 0.24, z, 1.15));
          things.push(cow);
        } else if (what === 'free') rounds.own(ctx.put(flag, ends - 0.2, 0, z - 0.9));
        else things.push(rounds.own(ctx.put(THING[what], ends - 0.6, 0, z, null, tall ? 0.85 : 1)));
        if (what === 'works') {
          const worker = rounds.own(ctx.friend('bear', ends + 0.5, 0.1, z - 0.75, 0.8));
          worker.add(ctx.model(helmet));
        }
        return { i, what, right, given, z, train, lamps, things, ends };
      });
    },
  });
  const all = () => rows.flatMap((one) => (one.given ? [] : one.lamps));
  function give(one) {
    const line = rows[one.i];
    if (one.colour !== line.right) {
      ctx.sfx('boing');
      one.lit.visible = true;
      ctx.later(0.7, () => (one.lit.visible = line.given === one.colour));
      ctx.missed([JOB_SAY[LINE[line.right]]]);
      return;
    }
    line.given = one.colour;
    one.lit.visible = true;
    ctx.sfx('click');
    ctx.chime(one.i * 2 + 1);
    ctx.burst(one.at, 10, { colours: [SHINE[one.colour], '#ffffff'], speed: 2.4 });
    if (rows.some(({ given }) => !given)) return;
    rounds.wait();
    ctx.later(0.7, () => {
      ctx.sfx('whistle');
      rows.forEach((row) => {
        // The free one runs, the careful one creeps, and the other waits until its track is empty.
        if (row.right === 'green') ctx.go(row.train, [18, 0.2, row.z], 2.2);
        if (row.right === 'yellow') ctx.go(row.train, [row.ends - 3.2, 0.2, row.z], 3.2);
        if (row.right === 'red') row.things.forEach((g) => ctx.later(1.4, () => ctx.hop(g, 0.5)));
      });
    });
    rounds.won(4);
  }
  rounds.put();
  const next = () => {
    const line = rows.find(({ given }) => !given);
    return line?.lamps.find(({ colour }) => colour === line.right);
  };
  return {
    look: tall
      ? { x0: -4, x1: 4, y1: 2.6, z: 3.8, back: -6.4, lean: 0.7 }
      : { x0: -6.4, x1: 6.4, y1: 2.6, z: 3.8, back: -6, lean: 0.6 },
    ask: () =>
      rounds.n() ? [JOB_SAY.signalsMore] : [JOB_SAY.signals, ...(round.tracks.includes('works') ? [JOB_SAY.signalsSlow] : [])],
    down(px, py) {
      if (!rounds.open()) return false;
      const hit = touched(ctx, px, py, all(), 0.06);
      if (hit) give(hit);
      return Boolean(hit);
    },
    step: () => rounds.open() && next() && give(next()),
    targets: () => (rounds.open() && next() ? [ctx.project(next().at)] : []),
    keep: () => rounds.keep(rows.map(({ given }) => given), true), // prettier-ignore
    state: () => ({ ...rounds.state(rows.filter(({ given }) => given).length) }),
    tick(dt, clock) {
      rows.forEach(({ train, things, what }) => {
        if (ctx.moving(train)) lend.roll(train, dt * 8);
        if (what === 'cow') things.forEach((g) => ctx.swing(g, clock));
      });
    },
  };
}
