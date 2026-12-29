import { V } from '../../carnival/acts/actTools.js';
import { touched } from '../../jobs/jobKit.js';
import { makeRounds } from '../../jobs/rounds.js';
import { DARK, GOLD, STEEL, toothed } from '../trainModels.js';
import { COGS, wayOf } from './jobPlan.js';
import { JOB_SAY } from './jobWords.js';

// Wheels with teeth in a row. One is missing: only the one that fits in between turns the last one, and that rings the bell.
const TINT = ['#2f86ff', '#ef3b45', '#22b573'],
  Y = 3.35;
const cog =
  (size, colour = TINT[size]) =>
  (k, g) => {
    const { r, teeth } = COGS[size];
    toothed(k, g, 0, 0, 0, r, teeth, colour, 0.36);
    k.drum(g, r * 0.62, r * 0.62, 0.42, '#ffffff', 0, 0, 0, 30).rotation.x = Math.PI / 2;
    k.drum(g, r * 0.46, r * 0.46, 0.48, colour, 0, 0, 0, 30).rotation.x = Math.PI / 2;
    k.drum(g, 0.14, 0.14, 0.62, STEEL, 0, 0, 0, 18).rotation.x = Math.PI / 2;
    // So that he sees it turn.
    k.ball(g, 0.12, '#ffffff', r * 0.8, 0, 0.18);
  };
const peg = (k, g) => {
  k.drum(g, 0.16, 0.16, 0.5, STEEL, 0, 0, 0, 18).rotation.x = Math.PI / 2;
  k.hoop(g, 0.36, 0.05, k.paint('#ffd21f', true), 0, 0, 0.12);
};
const wall = (wide) => (k, g) => {
  k.box(g, wide, 3.5, 0.3, '#e7d3b1', 0, Y, -0.5, 0.2);
  k.box(g, wide + 0.3, 3.8, 0.2, '#a9713d', 0, Y, -0.62, 0.24);
  for (const s of [-1, 1]) k.box(g, 0.3, 2, 0.3, '#8a5a34', s * (wide / 2 - 0.5), 0.9, -0.55, 0.05);
};
const handle = (k, g) => {
  k.box(g, 0.2, 0.9, 0.16, DARK, 0, 0.4, 0.34, 0.06);
  k.drum(g, 0.12, 0.12, 0.6, '#ef3b45', 0, 0.8, 0.6, 16).rotation.x = Math.PI / 2;
};
const bell = (k, g) => {
  k.turned(g, 'rail-bell', GOLD, [[0, 0.7], [0.3, 0.62], [0.38, 0.2], [0.6, 0]], 28); // prettier-ignore
  k.ball(g, 0.14, DARK, 0, -0.04, 0);
};
// A bent arrow: to the right (1) or to the left (-1).
const arrow = (way) => (k, g) => {
  const c = way > 0 ? '#22b573' : '#8b5cf6',
    at = Array.from({ length: 9 }, (_, i) => {
      const a = Math.PI * (1.05 - (i / 8) * 1.1);
      return [Math.cos(a) * 0.72 * way, Math.sin(a) * 0.72, 0];
    });
  k.drum(g, 1.08, 1.08, 0.2, '#ffffff', 0, 0.2, -0.1, 34).rotation.x = Math.PI / 2;
  k.hose(g, c, at, Array(9).fill(0.14));
  const tip = k.cone(g, 0.32, 0.5, c, at[8][0], at[8][1] - 0.2, 0, 18);
  tip.rotation.z = Math.PI;
};

export function cogsJob(ctx, plan, lend, kept) {
  const tall = ctx.tall,
    front = 2.6;
  let round = null,
    big = 1,
    wheels = [], // { size, g, x, i }: g is null while it is missing
    pegs = [],
    choices = [],
    arrows = [],
    crank = null,
    ring = null,
    phase = 'fit',
    turning = 0,
    angle = 0;
  const gap = () => wheels.find(({ g }) => !g),
    last = () => wheels.at(-1);
  const rounds = makeRounds(ctx, plan, {
    kept,
    done: JOB_SAY.cogsDone,
    line: () => [JOB_SAY.cogsMore],
    begin(one, n, had) {
      round = one;
      turning = 0;
      angle = 0;
      const rs = one.chain.map((size) => COGS[size].r),
        wide = rs.reduce((sum, r) => sum + r * 2, 0);
      big = Math.min(1.15, (tall ? 6 : 8.4) / wide);
      let x = (-wide / 2) * big;
      rounds.own(ctx.put(wall(wide * big + 1.2), 0, 0, 0));
      const there = had?.there ?? [];
      wheels = one.chain.map((size, i) => {
        const at = x + rs[i] * big,
          missing = one.gaps.includes(i) && !there.includes(i),
          paint = i === one.chain.length - 1 ? GOLD : i ? undefined : '#7f8db0';
        x += rs[i] * 2 * big;
        return {
          i,
          size,
          x: at,
          at: V(at, Y, 0.4),
          paint,
          g: missing ? null : rounds.own(ctx.put(cog(size, paint), at, Y, 0, null, big)),
        };
      });
      pegs = wheels.filter(({ g }) => !g).map((w) => ({ i: w.i, g: rounds.own(ctx.put(peg, w.x, Y, 0)) }));
      crank = rounds.own(ctx.put(handle, wheels[0].x, Y, 0, null, big));
      ring = rounds.own(ctx.put(bell, last().x, Y + COGS[1].r * big + 0.55, 0.1));
      phase = gap() ? 'fit' : one.ways ? 'way' : 'done';
      choices = COGS.map(({ r }, size) => {
        const dx = [-2.3, -0.1, 2.5][size] * (tall ? 1 : 1.2),
          g = rounds.own(ctx.put(cog(size), dx, r * 0.85 + 0.1, front, null, 0.8));
        return { size, g, x: dx, y: r * 0.85 + 0.1, at: V(dx, r + 0.1, front + 0.4) };
      });
      arrows = [-1, 1].map((way) => {
        const g = rounds.own(ctx.put(arrow(way), way * 1.7, 1, front));
        return { way, g, at: V(way * 1.7, 1.2, front + 0.2) };
      });
      show();
    },
  });
  function show() {
    choices.forEach(({ g }) => (g.visible = phase === 'fit'));
    arrows.forEach(({ g }) => (g.visible = phase === 'way'));
  }
  function run() {
    phase = 'done';
    show();
    rounds.wait();
    turning = 1;
    ctx.sfx('clank');
    [0.5, 1.1, 1.7].forEach((t) => ctx.later(t, () => {
        ctx.sfx('bell5');
        ctx.burst(V(last().x, Y + 1.9, 0.4), 12, { speed: 3 });
      })); // prettier-ignore
    rounds.won(3);
  }
  function fit(one) {
    const place = gap(),
      g = rounds.own(ctx.put(cog(one.size), one.x, one.y, front, null, 0.8)),
      right = one.size === place.size;
    rounds.wait();
    ctx.sfx('pop');
    ctx.go(g, [place.x, Y, right ? 0 : 0.5], 0.5, {
      arc: 0.8,
      big,
      then() {
        if (!right) {
          ctx.sfx('boing');
          ctx.missed([one.size > place.size ? JOB_SAY.cogBig : JOB_SAY.cogSmall]);
          ctx.later(0.7, () =>
            ctx.go(g, [one.x, one.y, front], 0.45, {
              arc: 0.8,
              then() {
                rounds.drop(g);
                rounds.wait(false);
              },
            }),
          );
          return;
        }
        place.g = g;
        pegs.filter(({ i }) => i === place.i).forEach((p) => (p.g.visible = false));
        ctx.sfx('tock');
        ctx.chime(place.i * 2);
        if (gap()) {
          rounds.wait(false);
          return;
        }
        if (!round.ways) {
          run();
          return;
        }
        phase = 'way';
        show();
        rounds.wait(false);
        ctx.say(JOB_SAY.cogWay);
      },
    });
  }
  function say(one) {
    if (one.way === wayOf(round.first, round.chain.length - 1)) {
      ctx.sfx('success');
      run();
      return;
    }
    ctx.sfx('boing');
    ctx.hop(one.g, 0.2);
    ctx.missed([JOB_SAY.cogNo]);
  }
  rounds.put();
  const right = () =>
    phase === 'fit'
      ? choices.find(({ size }) => size === gap()?.size)
      : arrows.find(({ way }) => way === wayOf(round.first, round.chain.length - 1));
  return {
    look: { x0: tall ? -3.6 : -5, x1: tall ? 3.6 : 5, y1: 6, z: 3.6, back: -0.6, lean: tall ? 0.2 : 0.16 },
    ask: () => [rounds.n() ? JOB_SAY.cogsMore : JOB_SAY.cogs],
    again: () => [phase === 'way' ? JOB_SAY.cogWay : rounds.n() ? JOB_SAY.cogsMore : JOB_SAY.cogs],
    down(px, py) {
      if (!rounds.open()) return false;
      const hit = touched(ctx, px, py, phase === 'fit' ? choices : arrows, 0.14);
      if (hit) (phase === 'fit' ? fit : say)(hit);
      return Boolean(hit);
    },
    step: () => rounds.open() && (phase === 'fit' ? fit(right()) : say(right())),
    targets: () => (rounds.open() && right() ? [ctx.project(right().at)] : []),
    keep: () => rounds.keep({ there: round.gaps.filter((i) => wheels[i].g) }, true),
    state: () => ({ ...rounds.state(wheels.filter(({ g }) => g).length + (phase === 'way' ? 10 : 0)), phase }),
    tick(dt, clock) {
      // The motor turns a little to and fro, so that he sees which way it wants to go.
      const slow = ctx.reduced ? 0 : Math.max(0, Math.sin(clock * 1.6)) * 0.5;
      if (turning) angle += dt * 2.6;
      else angle = phase === 'way' ? slow * 0.6 : 0;
      wheels.forEach(({ g, size, i }) => {
        if (!g || ctx.moving(g) || (!turning && i)) return;
        // `first` 1 is to the right, like the hands of a clock.
        g.rotation.z = (-wayOf(round.first, i) * angle * COGS[1].r) / COGS[size].r;
      });
      crank.rotation.z = -round.first * angle;
      ring.rotation.z = turning && !ctx.reduced ? Math.sin(clock * 16) * 0.24 : 0;
      const choice = rounds.open() ? right() : null;
      choices.forEach((one) => {
        if (!ctx.moving(one.g))
          one.g.position.y =
            one.y + (plan.little && !plan.level && one === choice && !ctx.reduced ? Math.abs(Math.sin(clock * 3)) * 0.2 : 0);
      });
    },
  };
}
