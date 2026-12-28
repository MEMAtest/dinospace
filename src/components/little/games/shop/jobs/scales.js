import { V, row } from '../../../../games/carnival/acts/actTools.js';
import { JOB_SAY, NUMBERS } from './jobWords.js';

// Where things lie on a pan, from the middle outwards.
const SLOTS = [
  [-0.36, 0.3],
  [0.36, 0.3],
  [0, -0.3],
  [-0.68, -0.25],
  [0.68, -0.25],
  [0, 0.75],
];
// Three weights side by side, so that every number can be read.
const BIG_SLOTS = [
  [-0.62, 0.05],
  [0.82, 0.05],
  [0.1, 0.62],
  [-0.6, 0.98],
  [0.75, 0.98],
];
const COLOURS = ['#ff5d5d', '#2f9bff', '#3ecb74', '#b57bff', '#ff9a3d'];
const TURN = 0.24; // as far as the beam can lean

// A pair of scales. Something lies on the left. He makes the right side just as heavy: put on, or take off.
export function scalesJob(ctx, plan, { good, top }, kept) {
  const { side, there, have, blocks } = plan,
    arm = ctx.tall ? 1.42 : 2.2,
    high = 2.5,
    small = plan.blocks ? 0.76 : ctx.tall ? 0.85 : 0.72, // on the pan
    front = ctx.tall ? 3.2 : 2.7,
    little = !blocks,
    places = little ? SLOTS : BIG_SLOTS,
    wide = little ? 1.08 : 1.22,
    LEFT = 0.95; // the pans hang so far under the beam
  ctx.put((k, g) => {
    k.drum(g, 0.95, 1.1, 0.24, top, 0, 0.12, 0, 34);
    k.drum(g, 0.13, 0.17, high, '#ffcf2e', 0, high / 2, 0, 18);
    k.ball(g, 0.27, '#ff6b57', 0, high, 0.06);
  });
  const lamp = ctx.loose((k, g) => k.ball(g, 0.2, k.paint('#cfd8ea', true), 0, high + 0.42, 0));
  const beam = ctx.put((k, g) => {
    k.box(g, arm * 2 + 0.2, 0.17, 0.2, '#ffcf2e', 0, 0, 0, 0.07);
    for (const s of [-1, 1]) k.ball(g, 0.15, '#ff6b57', s * arm, 0, 0);
  });
  beam.position.set(0, high, 0.1);
  const pan = (s) =>
    ctx.put((k, g) => {
      for (const x of [-0.72, 0, 0.72]) k.limb(g, '#aab4c8', [0, LEFT, 0], [x, 0.1, x ? 0 : -0.7], 0.03);
      k.drum(g, wide, wide * 0.78, 0.16, s < 0 ? '#8fd0ff' : '#ffd98a', 0, 0, 0, 34);
    });
  const pans = [pan(-1), pan(1)],
    lean = { now: 0, want: 0, speed: 0 },
    panAt = (s) => V(s * arm * Math.cos(lean.now), high - LEFT - s * Math.sin(lean.now) * arm, 0.1);
  // ---- what lies on the left ----
  const fixed = [];
  const lay = (g, s, i, one = false) => fixed.push({ g, s, at: one ? [0, 0] : places[i] });
  if (little) for (let i = 0; i < side; i += 1) lay(good(ctx, plan.good, [0, 0, 0], 0.72), -1, i);
  else {
    lay(good(ctx, plan.good, [0, 0, 0], 1.05), -1, 0, true);
    fixed[0].sign = ctx.sign(side, '#24305c', 0, 0, 0, 0.46);
  }
  const block = (n, i) => {
    const big = 0.42 + n * 0.014,
      g = ctx.put((k, box) => {
        k.drum(box, big * 0.86, big, 0.66, COLOURS[i % 5], 0, 0.33, 0, 26);
        k.ball(box, 0.13, '#ffcf2e', 0, 0.74, 0);
      }),
      sign = ctx.sign(n, '#24305c', 0, 0.34, big + 0.03, 0.31);
    g.add(sign);
    return g;
  };
  // ---- what he can put on, or take off ----
  const many = little ? have : blocks.length,
    xs = row(many, ctx.tall ? Math.min(1.3, 4.9 / many) : little ? 1.3 : 1.55);
  const all = Array.from({ length: many }, (_, i) => {
    const on = kept ? kept.includes(i) : little && i < there;
    return {
      id: i,
      n: little ? 1 : blocks[i],
      g: little ? good(ctx, plan.good, [xs[i], 0, front], ctx.tall ? 0.85 : 1) : block(blocks[i], i),
      home: [xs[i], 0, front],
      at: V(xs[i], 0.35, front),
      on,
      slot: null,
    };
  });
  if (!little) lay(block(there, 4), 1, 1); // on the far side, away from the post
  const taken = () => all.filter((one) => one.on).map((one) => one.slot),
    free = () => places.findIndex((_, i) => !taken().includes(i) && (little || i !== 1));
  all.forEach((one) => {
    one.g.position.set(...one.home);
    if (!one.on) return;
    one.slot = free();
  });
  const start = little ? 0 : there,
    heavy = () => start + all.reduce((sum, one) => sum + (one.on ? one.n : 0), 0);
  const settle = () => (lean.want = Math.max(-TURN, Math.min(TURN, (heavy() - side) * (little ? 0.075 : 0.04))));
  settle();
  lean.now = lean.want;
  let over = false,
    busy = 0;
  const onPan = (one) => {
    const p = panAt(1),
      [x, z] = places[one.slot];
    return V(p.x + x, p.y + 0.08, p.z + z);
  };
  function weighed(added) {
    busy -= 1;
    settle();
    const now = heavy();
    if (now === side) {
      over = true;
      ctx.closing = true;
      ctx.colour(lamp.children[0], '#35d06f', true);
      ctx.sfx('success');
      ctx.burst(V(0, high + 0.6, 0.6), 30, { speed: 4 });
      ctx.later(1.5, () => ctx.finish(JOB_SAY.scalesDone));
      return;
    }
    if (now > side && added) {
      ctx.sfx('boing');
      ctx.missed(JOB_SAY.heavy);
    } else if (little) ctx.say(NUMBERS[now]);
  }
  function move(one) {
    if (over || busy) return;
    busy += 1;
    ctx.sfx(one.on ? 'whoosh' : 'pop');
    if (one.on) {
      one.on = false;
      settle();
      ctx.go(one.g, one.home, 0.42, { arc: 0.8, big: 1, then: () => weighed(false) });
    } else {
      one.slot = free();
      const p = onPan(one);
      one.on = true;
      ctx.go(one.g, p.toArray(), 0.42, { arc: 0.9, big: small, then: () => (ctx.sfx('clank'), weighed(true)) });
    }
  }
  const middle = (one) => one.g.position.clone().setY(one.g.position.y + 0.35);
  const things = () => (over ? [] : all.filter((one) => !ctx.moving(one.g)).map((one) => ({ one, at: middle(one) })));
  // What has to go on: one of the weights is a trap.
  const answer = () => {
    const sets = Array.from({ length: 2 ** many }, (_, bits) => all.filter((_, i) => bits & (1 << i)));
    return sets.filter((set) => start + set.reduce((sum, one) => sum + one.n, 0) === side).sort((a, b) => a.length - b.length)[0];
  };
  function next() {
    if (over || busy) return null;
    if (little) return all.find((one) => one.on === heavy() > side) ?? null;
    const right = answer();
    return all.find((one) => one.on && !right.includes(one)) ?? right.find((one) => !one.on) ?? null;
  }
  let from = null;
  return {
    look: { x0: -arm - wide - 0.1, x1: arm + wide + 0.1, y1: high + 0.65, z: front + 0.75, back: -0.2 },
    ask: () => [little ? JOB_SAY.scales : JOB_SAY.scalesBig],
    down(px, py) {
      const one = ctx.pick(px, py, things(), 0.1)?.one;
      from = one ? null : [px, py];
      if (one) move(one);
      return Boolean(one);
    },
    step: () => next() && move(next()),
    targets: () => (next() ? [ctx.project(middle(next()))] : []),
    keep: () => all.filter((one) => one.on).map((one) => one.id),
    state: () => ({ heavy: heavy(), side, over, from }),
    tick(dt) {
      // It swings a little before it comes to rest.
      lean.speed += ((lean.want - lean.now) * 46 - lean.speed * 5) * dt;
      lean.now = ctx.reduced ? lean.want : Math.max(-TURN * 1.3, Math.min(TURN * 1.3, lean.now + lean.speed * dt));
      beam.rotation.z = -lean.now;
      pans.forEach((g, i) => g.position.copy(panAt(i ? 1 : -1)));
      fixed.forEach(({ g, s, at: [x, z], sign }) => {
        const p = panAt(s);
        g.position.set(p.x + x, p.y + 0.08, p.z + z);
        sign?.position.set(p.x, p.y - 0.12, p.z + 1.3); // in front of the pan, so that he sees what lies on it
      });
      all.forEach((one) => {
        if (!one.on || ctx.moving(one.g)) return;
        one.g.position.copy(onPan(one));
        one.g.scale.setScalar(small);
      });
    },
  };
}
