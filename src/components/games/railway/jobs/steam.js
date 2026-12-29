import { V } from '../../carnival/acts/actTools.js';
import { touched } from '../../jobs/jobKit.js';
import { makeRounds } from '../../jobs/rounds.js';
import { DARK, GOLD, STEEL } from '../trainModels.js';
import { COUNT, JOB_SAY } from './jobWords.js';

// An engine cut open: water above, fire below, and the steam that pushes a wheel. He puts in what it needs, in the right order.
const X = -0.9,
  WIDE = 4,
  FLOOR = 1.75, // of the boiler
  HIGH = 1.9;
const boiler = (k, g) => {
  k.box(g, WIDE + 0.5, HIGH + 0.5, 0.3, '#4b5570', 0, FLOOR + HIGH / 2, -0.75, 0.2);
  k.box(g, WIDE + 0.5, 0.24, 1.7, '#ef3b45', 0, FLOOR - 0.12, 0, 0.1);
  k.box(g, WIDE + 0.5, 0.3, 1.7, '#ef3b45', 0, FLOOR + HIGH + 0.15, 0, 0.14);
  for (const s of [-1, 1]) k.box(g, 0.24, HIGH + 0.5, 1.7, '#ef3b45', s * (WIDE / 2 + 0.14), FLOOR + HIGH / 2, 0, 0.1);
  for (const s of [-1, 1]) k.box(g, 0.1, HIGH + 0.6, 1.76, GOLD, s * (WIDE / 2 + 0.3), FLOOR + HIGH / 2, 0, 0.04);
  // The dome and the chimney.
  k.drum(g, 0.42, 0.5, 0.5, GOLD, 0.7, FLOOR + HIGH + 0.5, 0, 26);
  k.ball(g, 0.42, GOLD, 0.7, FLOOR + HIGH + 0.75, 0);
  k.drum(g, 0.32, 0.38, 1.1, DARK, -1.3, FLOOR + HIGH + 0.8, 0, 24);
  k.drum(g, 0.52, 0.34, 0.34, DARK, -1.3, FLOOR + HIGH + 1.4, 0, 24);
  // The fire box under it, open in front.
  k.box(g, WIDE + 0.3, 0.2, 1.7, DARK, 0, 0.12, 0, 0.05);
  k.box(g, WIDE + 0.3, FLOOR, 0.3, '#33394e', 0, FLOOR / 2, -0.75, 0.05);
  for (const s of [-1, 1]) k.box(g, 0.3, FLOOR, 1.7, DARK, s * (WIDE / 2 + 0.1), FLOOR / 2, 0, 0.05);
  // The pipe to the wheel.
  k.hose(g, STEEL, [[1.6, FLOOR + HIGH + 0.2, 0], [1.9, FLOOR + HIGH + 0.9, 0], [2.7, FLOOR + HIGH + 0.7, 0], [2.9, 2.6, 0]], [0.15, 0.15, 0.15, 0.15]); // prettier-ignore
  k.drum(g, 0.42, 0.42, 1.1, STEEL, 2.9, 2.2, 0, 24);
  k.hoop(g, 0.43, 0.07, GOLD, 2.9, 2.68, 0).rotation.x = Math.PI / 2;
  k.box(g, 0.3, 0.9, 0.3, DARK, 4.1, 0.45, -0.3, 0.05);
};
const wheel = (k, g) => {
  k.hoop(g, 0.95, 0.15, '#ef3b45', 0, 0, 0);
  k.drum(g, 0.24, 0.24, 0.34, GOLD, 0, 0, 0, 22).rotation.x = Math.PI / 2;
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI;
    k.limb(g, '#ef3b45', [-Math.cos(a) * 0.9, -Math.sin(a) * 0.9, 0], [Math.cos(a) * 0.9, Math.sin(a) * 0.9, 0], 0.07);
  }
  k.ball(g, 0.14, GOLD, 0.55, 0, 0.24);
};
const TOOL = {
  water(k, g) {
    k.drum(g, 0.62, 0.46, 0.85, '#3b8df0', 0, 0.44, 0, 26);
    k.drum(g, 0.54, 0.54, 0.1, k.paint('#9fe4ff', true), 0, 0.84, 0, 26);
    k.hoop(g, 0.6, 0.06, '#ffffff', 0, 0.84, 0).rotation.x = Math.PI / 2;
    k.hose(g, STEEL, [[-0.6, 0.8, 0], [-0.4, 1.4, 0], [0.4, 1.4, 0], [0.6, 0.8, 0]], [0.05, 0.06, 0.06, 0.05]); // prettier-ignore
  },
  coal(k, g) {
    k.box(g, 1.5, 0.5, 1.1, '#b9783c', 0, 0.25, 0, 0.1);
    for (const [x, y, z, r] of [[-0.4, 0.6, 0.1, 0.32], [0.1, 0.66, -0.1, 0.36], [0.46, 0.58, 0.16, 0.28], [0, 0.6, 0.34, 0.26], [-0.1, 0.95, 0.05, 0.26]]) k.rock(g, r, '#2b2f42', x, y, z); // prettier-ignore
  },
  match(k, g) {
    k.limb(g, '#d9a45a', [-0.4, 0.1, 0], [0.3, 0.9, 0], 0.09);
    k.egg(g, k.paint('#ff8a1f', true), [0.42, 1.12, 0], [0.5, 0.78, 0.46], -0.3);
    k.egg(g, k.paint('#ffe066', true), [0.4, 1.02, 0.14], [0.26, 0.44, 0.3], -0.3);
  },
  lever(k, g) {
    k.box(g, 1, 0.4, 0.8, DARK, 0, 0.2, 0, 0.1);
    k.limb(g, STEEL, [0, 0.3, 0], [-0.36, 1.15, 0], 0.09);
    k.ball(g, 0.26, '#22c55e', -0.4, 1.25, 0);
  },
};
const flame = (k, g) => {
  for (const [x, h, c] of [[-0.18, 0.7, '#ff7a1f'], [0.16, 0.85, '#ff9a2b'], [0, 0.5, '#ffe066']]) k.egg(g, k.paint(c, true), [x, h / 2, c === '#ffe066' ? 0.16 : 0], [0.4, h, 0.3]); // prettier-ignore
};
const lump = (k, g) => k.rock(g, 0.24, '#2b2f42', 0, 0, 0);
const NEXT = { water: 'coal', coal: 'match', match: 'lever' },
  ASKS = { water: 'steam', coal: 'steamCoal', match: 'steamMatch', lever: 'steamLever' };

export function steamJob(ctx, plan, lend, kept) {
  const homes = ctx.tall ? [[-2, 2.6], [2, 2.6], [-2, 5.4], [2, 5.4]] : [[-3.6, 3], [-1.2, 3], [1.2, 3], [3.6, 3]], // prettier-ignore
    place = (i) => [X - 1.45 + (i % 6) * 0.58, 0.42 + Math.floor(i / 6) * 0.34, 0.2 - Math.floor(i / 6) * 0.2];
  let round = null,
    stage = 'water',
    water = 0,
    lumps = [],
    lit = false,
    turning = 0,
    level = 0, // of the water, as it is drawn
    pool = null,
    mark = null,
    sign = null,
    hub = null,
    flames = [],
    tools = [],
    puffs = 0;
  const want = () => (stage === 'coal' && round.had ? JOB_SAY.steamCoalHad : JOB_SAY[ASKS[stage]]),
    add = (i) => rounds.own(ctx.put(lump, ...place(i))),
    show = () => {
      if (sign) rounds.drop(sign);
      sign = null;
      if (stage === 'coal') sign = rounds.own(ctx.sign(String(round.coal), '#ea580c', X - WIDE / 2 - 0.62, 0.95, 0.9, 0.62));
      if (stage === 'water')
        sign = rounds.own(ctx.sign(String(round.water), '#1d74e0', X - WIDE / 2 - 0.62, FLOOR + 1, 0.9, 0.62));
    };
  const rounds = makeRounds(ctx, plan, {
    kept,
    done: JOB_SAY.steamDone,
    line: () => [JOB_SAY.steamMore],
    begin(one, n, had) {
      round = one;
      stage = had?.stage ?? 'water';
      water = had?.water ?? 0;
      level = water;
      lit = stage === 'lever';
      turning = 0;
      rounds.own(ctx.put(boiler, X, 0, 0));
      hub = rounds.own(ctx.put(wheel, X + 4.1, 1.15, 0.2));
      pool = rounds.own(ctx.put((k, g) => k.box(g, WIDE, 1, 1.2, k.paint('#4fb8f5', true), 0, 0.5, 0, 0.02), X, FLOOR, 0));
      mark = rounds.own(ctx.put((k, g) => {
          k.box(g, WIDE + 0.1, 0.07, 0.08, k.paint('#ffffff', true), 0, 0, 0.66, 0.02);
          for (let i = 1; i < one.water; i += 1) k.box(g, 0.5, 0.05, 0.08, k.paint('#cfe9ff', true), -WIDE / 2 + 0.3, ((i - one.water) * HIGH * 0.8) / one.water, 0.66, 0.02); // prettier-ignore
        }, X, FLOOR + HIGH * 0.8, 0)); // prettier-ignore
      lumps = Array.from({ length: had?.coal ?? one.had }, (_, i) => add(i));
      flames = [-1.3, -0.4, 0.5, 1.4].map((x) => rounds.own(ctx.put(flame, X + x, 0.5, 0.35)));
      tools = one.tools.map((id, i) => {
        const [x, z] = homes[i];
        return { id, g: rounds.own(ctx.put(TOOL[id], x, 0, z)), x, z, at: V(x, 0.7, z) };
      });
      show();
    },
  });
  const next = () => {
    stage = NEXT[stage];
    show();
    ctx.sfx('success');
    ctx.say(want());
  };
  const no = (line, one) => {
    ctx.sfx('boing');
    ctx.hop(one.g, 0.2);
    ctx.missed([JOB_SAY[line]]);
  };
  function take(one) {
    const { id, g, x, z } = one;
    if (id === 'water') {
      if (stage !== 'water') return no('steamFull', one);
      ctx.sfx('splash');
      ctx.hop(g, 0.5);
      water += 1;
      ctx.burst(V(X, FLOOR + 0.6, 0.7), 10, { colours: ['#9fe4ff', '#ffffff'], speed: 2.4 });
      if (water < round.water) return ctx.tell(COUNT[water - 1]);
      rounds.wait();
      ctx.tell(COUNT[water - 1]);
      return ctx.later(0.8, () => {
        rounds.wait(false);
        next();
      });
    }
    if (stage === 'water') return no('steamNoWater', one);
    if (id === 'coal') {
      if (stage !== 'coal') return no('steamTooMuch', one);
      rounds.wait();
      const i = lumps.length,
        fly = rounds.own(ctx.put(lump, x, 0.8, z));
      ctx.sfx('pop');
      ctx.go(fly, place(i), 0.42, {
        arc: 1.2,
        then() {
          ctx.sfx('tock');
          if (i + 1 > round.coal) {
            ctx.go(fly, [x, 0.6, z], 0.45, { arc: 1.4, then: () => rounds.drop(fly) });
            rounds.wait(false);
            ctx.missed([JOB_SAY.steamTooMuch]);
            return;
          }
          lumps.push(fly);
          ctx.tell(COUNT[i]);
          rounds.wait(false);
          // The big one says himself when it is enough: he lights it.
          if (plan.little && lumps.length === round.coal) next();
        },
      });
      return undefined;
    }
    if (stage === 'coal') {
      if (id === 'match' && lumps.length === round.coal) stage = 'match';
      else return no('steamNoCoal', one);
    }
    if (id === 'match') {
      if (stage !== 'match') return ctx.hop(g, 0.2);
      rounds.wait();
      lit = true;
      ctx.sfx('whoosh');
      ctx.go(g, [X, 0.9, 1.1], 0.45, { arc: 1, then: () => ctx.go(g, [x, 0, z], 0.4, { arc: 0.8 }) });
      return ctx.later(1.1, () => {
        rounds.wait(false);
        next();
      });
    }
    if (stage !== 'lever') return no('steamNoFire', one);
    ctx.sfx('whistle');
    ctx.hop(g, 0.25);
    turning = 1;
    ctx.say(JOB_SAY.steamPush);
    ctx.later(0.6, () => ctx.burst(V(X + 4.1, 2, 0.6), 24, { speed: 4 }));
    rounds.won(3.6);
    return undefined;
  }
  rounds.put();
  // For the big one the coal is done when the number is right: then it is the match.
  const right = () => {
    const id = stage === 'coal' && lumps.length === round.coal ? 'match' : stage;
    return tools.find((one) => one.id === id);
  };
  return {
    look: ctx.tall
      ? { x0: -4, x1: 4.3, y1: 5.2, z: 6.6, back: 0, lean: 0.52 }
      : { x0: -5, x1: 5, y1: 5, z: 4, back: 0, lean: 0.26 },
    ask: () => [rounds.n() ? JOB_SAY.steamMore : JOB_SAY.steam],
    again: () => [want()],
    down(px, py) {
      if (!rounds.open()) return false;
      const hit = touched(ctx, px, py, tools, 0.14);
      if (hit) take(hit);
      return Boolean(hit);
    },
    step: () => rounds.open() && take(right()),
    targets: () => (rounds.open() ? [ctx.project(right().at)] : []),
    keep: () => rounds.keep({ stage, water, coal: lumps.length }, false),
    state: () => ({
      ...rounds.state(['water', 'coal', 'match', 'lever'].indexOf(stage) * 100 + water + lumps.length),
      right: right()?.id,
    }),
    tick(dt, clock) {
      level += (water - level) * Math.min(1, dt * 5);
      const h = Math.max(0.02, (level / round.water) * HIGH * 0.8);
      pool.scale.y = h;
      pool.visible = level > 0.05;
      mark.visible = stage === 'water';
      flames.forEach((g, i) => {
        const on = lit ? 1 : 0;
        g.scale.setScalar(Math.max(0.001, on * (ctx.reduced ? 1 : 1 + Math.sin(clock * 11 + i * 2) * 0.14)));
        g.visible = Boolean(on);
      });
      if (turning) hub.rotation.z -= dt * 5;
      // Steam above the water, and out of the chimney when it runs.
      puffs += dt;
      if (lit && puffs > (turning ? 0.16 : 0.34) && !ctx.reduced) {
        puffs = 0;
        ctx.burst(turning ? V(X - 1.3, FLOOR + HIGH + 1.7, 0) : V(X - 1 + Math.random() * 2, FLOOR + h + 0.2, 0.3), 3, { colours: ['#ffffff', '#eaf4ff'], speed: 1.6, fall: -1.2, life: 0.9, size: 1.5 }); // prettier-ignore
      }
      const one = rounds.open() ? right() : null;
      tools.forEach((t) => {
        if (!ctx.moving(t.g))
          t.g.position.y = plan.little && t === one && !ctx.reduced ? Math.abs(Math.sin(clock * 3)) * 0.22 : 0;
      });
    },
  };
}
