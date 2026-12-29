import { V } from '../../carnival/acts/actTools.js';
import { touched } from '../../jobs/jobKit.js';
import { makeRounds } from '../../jobs/rounds.js';
import { DARK, STEEL } from '../trainModels.js';
import { DIRS, ENDS, current, off } from './jobPlan.js';
import { JOB_SAY } from './jobWords.js';

// The current comes from the windmill and wants to go to the train. He turns the tiles until the wire goes all the way through.
const SIZE = 1.5;
const board = (k, g) => {
  k.box(g, SIZE - 0.1, SIZE - 0.1, 0.3, '#ffffff', 0, 0, 0, 0.14);
  k.box(g, SIZE - 0.26, SIZE - 0.26, 0.34, '#e4ebfa', 0, 0, 0, 0.12);
};
const wire = (kind, on) => (k, g) => {
  const c = on ? k.paint('#ffc91f', true) : '#7683a3';
  ENDS[kind].forEach((d) => {
    const [x, y] = DIRS[d];
    k.limb(g, c, [0, 0, 0.22], [x * (SIZE / 2 - 0.02), -y * (SIZE / 2 - 0.02), 0.22], 0.15);
  });
  k.ball(g, 0.2, c, 0, 0, 0.22);
};
const mill = (k, g) => {
  k.drum(g, 0.14, 0.3, 4.4, '#ffffff', 0, 2.2, 0, 18);
  k.box(g, 0.44, 0.4, 0.8, '#e8eefb', 0, 4.4, 0.1, 0.1);
};
const sails = (k, g) => {
  k.ball(g, 0.24, '#ef3b45', 0, 0, 0);
  for (let j = 0; j < 3; j += 1) {
    const a = (j / 3) * Math.PI * 2;
    k.box(g, 0.34, 1.7, 0.08, '#ffffff', Math.sin(a) * 0.95, Math.cos(a) * 0.95, 0, 0.04).rotation.z = -a;
  }
};
const lead = (on, x0, x1) => (k, g) => k.limb(g, on ? k.paint('#ffc91f', true) : '#7683a3', [x0, 0, 0.1], [x1, 0, 0.1], 0.13);
const bulb = (on) => (k, g) => {
  k.drum(g, 0.22, 0.26, 0.4, STEEL, 0, 0.2, 0, 18);
  k.ball(g, 0.5, on ? k.paint('#fff0a0', true) : '#aeb8cf', 0, 0.8, 0);
};

export function powerJob(ctx, plan, lend, kept) {
  const tall = ctx.tall,
    most = Math.max(...plan.rounds.map(({ wide }) => wide)),
    big = tall ? Math.min(1.1, 4.3 / (most * SIZE)) : most > 3 ? 1 : 1.25;
  let round = null,
    cells = [],
    spin = null,
    leads = [],
    bulbs = [],
    train = null,
    live = null,
    gone = false;
  const show = () => {
    live = current({ ...round, tiles: cells.map(({ kind, turn }) => ({ kind, turn })) });
    cells.forEach((one, i) => {
      one.lit.visible = live.live.has(i);
      one.dull.visible = !one.lit.visible;
    });
    leads[2].visible = live.done;
    leads[1].visible = !live.done;
    bulbs[1].visible = live.done;
    bulbs[0].visible = !live.done;
  };
  const rounds = makeRounds(ctx, plan, {
    kept,
    done: JOB_SAY.powerDone,
    line: () => [JOB_SAY.powerMore],
    begin(one, n, had) {
      round = one;
      gone = false;
      const s = SIZE * big,
        base = tall ? 1.1 : 0.95,
        x0 = (-(one.wide - 1) / 2) * s,
        y = (j) => base + (one.high - 1 - j) * s;
      cells = one.tiles.map(({ kind, turn }, i) => {
        const x = x0 + (i % one.wide) * s,
          h = y(Math.floor(i / one.wide)),
          g = rounds.own(ctx.put(board, x, h, 0, null, big)),
          hub = rounds.own(ctx.put(wire(kind, false), x, h, 0, null, big)),
          bright = rounds.own(ctx.put(wire(kind, true), x, h, 0, null, big)),
          now = had?.turns[i] ?? turn;
        hub.rotation.z = bright.rotation.z = (-now * Math.PI) / 2;
        return { i, kind, turn: now, shown: now, g, dull: hub, lit: bright, at: V(x, h, 0.3) };
      });
      const edge = (one.wide / 2) * s,
        far = edge + (tall ? 0.75 : 1.5);
      rounds.own(ctx.put(mill, -far - 0.2, 0, -0.5));
      spin = rounds.own(ctx.put(sails, -far - 0.2, 4.4, 0.1));
      leads = [
        rounds.own(ctx.put(lead(true, -far - 0.2, -edge), 0, y(one.from), 0)),
        rounds.own(ctx.put(lead(false, edge, far), 0, y(one.to), 0)),
        rounds.own(ctx.put(lead(true, edge, far), 0, y(one.to), 0)),
      ];
      rounds.own(ctx.put((k, g) => k.drum(g, 0.1, 0.14, y(one.to), DARK, 0, y(one.to) / 2, 0, 14), far, 0, 0));
      bulbs = [false, true].map((on) => rounds.own(ctx.put(bulb(on), far, y(one.to), 0)));
      train = rounds.own(lend.train('electric', n, ctx.box));
      train.position.set(tall ? 0.4 : 1.2, 0.2, -4);
      show();
    },
  });
  function turn(one) {
    one.turn = (one.turn + 1) % 4;
    ctx.sfx('click');
    const was = live.live.size;
    show();
    if (live.live.size > was) ctx.chime(live.live.size);
    if (!live.done) return;
    ctx.sfx('success');
    ctx.tell(JOB_SAY.powerGo);
    cells.filter(({ lit }) => lit.visible).forEach(({ at }, i) => ctx.later(i * 0.08, () => ctx.burst(at, 6, { colours: ['#ffe066', '#ffffff'], speed: 2 }))); // prettier-ignore
    ctx.later(0.9, () => {
      gone = true;
      ctx.sfx('whoosh');
      ctx.go(train, [22, 0.2, -4], 2);
    });
    rounds.won(2.8);
  }
  rounds.put();
  // The first tile on the way that is not right yet.
  const next = () =>
      cells.find((one, i) => off(one, round.right[i]) && needed(i)) ?? cells.find((one, i) => off(one, round.right[i])),
    needed = (i) => {
      const done = current({ ...round, tiles: round.tiles.map((one, j) => ({ ...one, turn: round.right[j] })) });
      return done.live.has(i);
    };
  return {
    look: tall
      ? { x0: -3.3, x1: 3.3, y1: 5, z: 0.6, back: -1, lean: 0.14 }
      : { x0: -5.4, x1: 5.4, y1: 5.2, z: 0.8, back: -1, lean: 0.12 },
    ask: () => [rounds.n() ? JOB_SAY.powerMore : JOB_SAY.power],
    down(px, py) {
      if (!rounds.open()) return false;
      const hit = touched(ctx, px, py, cells, 0.1);
      if (hit) turn(hit);
      return Boolean(hit);
    },
    step: () => rounds.open() && turn(next()),
    targets: () => (rounds.open() && next() ? [ctx.project(next().at)] : []),
    keep: () => rounds.keep({ turns: cells.map((one) => one.turn) }, true),
    state: () => ({ ...rounds.state(rounds.open() ? cells.filter((one, i) => !off(one, round.right[i])).length : 99) }),
    tick(dt) {
      spin.rotation.z -= dt * 1.8;
      cells.forEach((one) => {
        const far = (one.turn - one.shown + 4) % 4;
        one.shown = (one.shown + Math.min(far, dt * 9)) % 4;
        one.dull.rotation.z = one.lit.rotation.z = (-one.shown * Math.PI) / 2;
      });
      if (gone) lend.roll(train, dt * 14);
    },
  };
}
