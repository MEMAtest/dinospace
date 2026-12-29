import { V, row } from '../../carnival/acts/actTools.js';
import { cheer, touched } from '../../jobs/jobKit.js';
import { makeRounds } from '../../jobs/rounds.js';
import { TAU } from '../../worldquest/questKit.js';
import { DARK, GOLD, STEEL } from '../carModels.js';
import { JOB_SAY } from './jobWords.js';

// Under the bonnet: every part is missing somewhere. The place that shines has the shape of the part that belongs there.
// `c(colour)`: the empty place shows the same shape in the dark.
const PART = {
  battery(k, g, c) {
    k.box(g, 1, 0.66, 0.56, c('#2f5fe0'), 0, -0.06, 0, 0.08);
    k.box(g, 1.02, 0.14, 0.58, c('#ffffff'), 0, 0.12, 0, 0.03);
    for (const [x, colour] of [[-0.28, '#ef3b45'], [0.28, '#2b3350']]) k.drum(g, 0.12, 0.12, 0.2, c(colour), x, 0.36, 0, 18); // prettier-ignore
    k.box(g, 0.26, 0.07, 0.04, c('#ffffff'), -0.28, -0.14, 0.29, 0.01);
    k.box(g, 0.07, 0.26, 0.04, c('#ffffff'), -0.28, -0.14, 0.29, 0.01);
    k.box(g, 0.26, 0.07, 0.04, c('#ffffff'), 0.28, -0.14, 0.29, 0.01);
  },
  oil(k, g, c) {
    k.box(g, 0.66, 0.76, 0.44, c('#ffb51e'), 0, -0.1, 0, 0.14);
    k.drum(g, 0.13, 0.2, 0.24, c('#ffb51e'), 0.14, 0.36, 0, 18);
    k.drum(g, 0.16, 0.16, 0.14, c('#ef3b45'), 0.14, 0.5, 0, 18);
    k.ball(g, 0.16, c('#5b3621'), 0, -0.2, 0.2).scale.z = 0.4;
    k.cone(g, 0.13, 0.26, c('#5b3621'), 0, -0.02, 0.2, 16).scale.z = 0.4;
  },
  plug(k, g, c) {
    k.drum(g, 0.15, 0.17, 0.5, c('#ffffff'), 0, 0.2, 0, 20);
    k.drum(g, 0.08, 0.08, 0.2, c(STEEL), 0, 0.54, 0, 14);
    k.drum(g, 0.29, 0.29, 0.2, c(STEEL), 0, -0.1, 0, 6);
    k.drum(g, 0.15, 0.15, 0.36, c(GOLD), 0, -0.34, 0, 18);
    k.box(g, 0.07, 0.2, 0.07, c(DARK), 0.12, -0.58, 0, 0.02);
    k.box(g, 0.2, 0.07, 0.07, c(DARK), 0.05, -0.66, 0, 0.02);
  },
  fan(k, g, c) {
    k.hoop(g, 0.56, 0.07, c(DARK), 0, 0, 0);
    const turn = k.part(g, [0, 0, 0], null);
    turn.userData.fan = true;
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * TAU;
      k.box(turn, 0.2, 0.46, 0.07, c('#22b573'), Math.sin(a) * 0.28, Math.cos(a) * 0.28, 0, 0.06).rotation.set(0, 0.4, -a, 'ZYX');
    }
    k.drum(turn, 0.14, 0.14, 0.2, c('#ffffff'), 0, 0, 0, 18).rotation.x = Math.PI / 2;
  },
  belt(k, g, c) {
    for (const [x, r] of [[-0.32, 0.27], [0.36, 0.17]]) k.drum(g, r, r, 0.16, c('#ff8a1f'), x, 0, 0, 24).rotation.x = Math.PI / 2; // prettier-ignore
    const points = Array.from({ length: 24 }, (_, i) => {
      const a = (i / 24) * TAU,
        left = Math.cos(a) < 0.1;
      return [(left ? -0.32 : 0.36) + Math.cos(a) * (left ? 0.36 : 0.26), Math.sin(a) * (left ? 0.36 : 0.26), 0];
    });
    points.forEach((p, i) => k.limb(g, c('#39425f'), p, points[(i + 1) % 24], 0.065));
  },
  filter(k, g, c) {
    k.box(g, 1, 0.64, 0.3, c('#ffffff'), 0, 0, 0, 0.06);
    for (let i = 0; i < 6; i += 1) k.box(g, 0.08, 0.5, 0.12, c('#5cc8ff'), -0.38 + i * 0.152, 0, 0.13, 0.02);
  },
};
const same = (colour) => colour;
const bay = (wide, high) => (k, g) => {
  // The front of the car, with its bonnet up.
  k.box(g, wide + 1.5, high + 1.1, 1.6, '#2f86ff', 0, high / 2 + 0.75, -0.9, 0.4);
  k.box(g, wide + 0.5, high + 0.2, 0.3, '#5d6787', 0, high / 2 + 0.85, 0, 0.2);
  k.box(g, wide + 0.2, high - 0.1, 0.3, '#7d88a8', 0, high / 2 + 0.85, 0.06, 0.16);
  const lid = k.box(g, wide + 1.2, 1.9, 0.2, '#2f86ff', 0, high + 2.1, -0.7, 0.1);
  lid.rotation.x = 0.35;
  for (const s of [-1, 1]) {
    k.limb(g, STEEL, [s * (wide / 2 + 0.2), high + 1, 0], [s * (wide / 2 + 0.2), high + 2.2, -0.5], 0.06);
    k.drum(g, 0.44, 0.44, 0.16, STEEL, s * (wide / 2 + 0.22), 0.62, 0.06, 26).rotation.x = Math.PI / 2;
    k.drum(g, 0.34, 0.34, 0.2, k.paint('#fff2b8', true), s * (wide / 2 + 0.22), 0.62, 0.08, 26).rotation.x = Math.PI / 2;
  }
  k.box(g, wide + 1.9, 0.34, 0.5, STEEL, 0, 0.2, 0, 0.16);
};
const plate = (k, g) => {
  k.box(g, 1.34, 1.44, 0.14, '#4a5474', 0, 0, 0, 0.2);
};
const halo = (k, g) => {
  for (const [w, h, x, y] of [[1.5, 0.1, 0, 0.76], [1.5, 0.1, 0, -0.76], [0.1, 1.5, 0.72, 0], [0.1, 1.5, -0.72, 0]]) k.box(g, w, h, 0.12, k.paint('#ffe066', true), x, y, 0.06, 0.04); // prettier-ignore
};
const bench = (wide, deep) => (k, g) => {
  k.box(g, wide, 0.3, deep, '#c98645', 0, 0.15, 0, 0.08);
  k.box(g, wide + 0.2, 0.1, deep + 0.2, '#e0a052', 0, 0.32, 0, 0.04);
};

export function engineJob(ctx, plan, lend, kept) {
  const { tall } = ctx;
  let round = null,
    slots = [],
    things = [],
    light = null,
    body = null,
    at = 0,
    run = false;
  const places = (n) =>
    tall && n > 3
      ? [...row(Math.ceil(n / 2), 1.6).map((x) => [x, 3.3]), ...row(Math.floor(n / 2), 1.6).map((x) => [x, 1.7])]
      : row(n, 1.6).map((x) => [x, 1.95]);
  const rounds = makeRounds(ctx, plan, {
    kept,
    done: JOB_SAY.engineDone,
    line: () => [JOB_SAY.engineMore],
    begin(one, _, had) {
      round = one;
      run = false;
      at = had?.at ?? 0;
      const { need } = one,
        two = tall && need.length > 3,
        spots = places(need.length);
      body = rounds.own(ctx.put(bay(two ? 4.9 : need.length * 1.6 + 0.3, two ? 3.4 : 2.1), 0, 0, -0.4));
      slots = need.map((id, i) => {
        const [x, y] = spots[i],
          show = one.show;
        const back = ctx.put(plate, x, y, -0.16);
        rounds.own(back);
        const shade = rounds.own(ctx.put((k, g) => PART[id](k, g, show ? same : () => '#2b3350'), x, y, -0.08));
        shade.scale.set(1, 1, 0.12);
        const slot = { id, x, y, shade, g: back, at: V(x, y, 0.1) };
        if (i < at) fill(slot, null);
        return slot;
      });
      light = rounds.own(ctx.put(halo, 0, 0, -0.1));
      const list = one.bench,
        rows = tall && list.length > 4 ? 2 : 1,
        per = Math.ceil(list.length / rows),
        gap = tall ? 1.45 : 1.55;
      rounds.own(ctx.put(bench(per * gap + 0.3, rows * 1.7), 0, 0, rows > 1 ? 3.7 : 3.1));
      things = list.map((id, i) => {
        const x = row(per, gap)[i % per],
          back = rows > 1 && i < per,
          z = rows > 1 ? (back ? 2.8 : 4.6) : 3.1,
          y = back ? 1.24 : 0.94,
          g = rounds.own(ctx.put((k, q) => PART[id](k, q, same), x, y, z));
        g.visible = !need.slice(0, at).includes(id);
        return { id, g, at: V(x, y, z + 0.3) };
      });
    },
  });
  function fill(slot, g) {
    slot.shade.visible = false;
    slot.full = g ?? rounds.own(ctx.put((k, q) => PART[slot.id](k, q, same), slot.x, slot.y, 0.16));
  }
  function choose(one) {
    const slot = slots[at];
    if (one.id !== slot.id) {
      ctx.sfx('boing');
      ctx.hop(one.g, 0.3);
      ctx.missed([JOB_SAY.engineNo]);
      return;
    }
    rounds.wait();
    ctx.sfx('jump');
    ctx.go(one.g, [slot.x, slot.y, 0.16], 0.55, {
      arc: 0.8,
      then() {
        fill(slot, one.g);
        ctx.sfx('clank');
        ctx.burst(slot.at.clone(), 12, { speed: 3 });
        ctx.tell(JOB_SAY[slot.id]);
        at += 1;
        if (at < slots.length) {
          ctx.later(0.5, () => rounds.wait(false));
          return;
        }
        ctx.later(2.6, () => {
          run = true;
          ctx.sfx('whirr');
          ctx.say(JOB_SAY.engineGo);
          ctx.burst(V(0, 4, 0.4), 24, { speed: 5 });
          cheer(ctx, body, 2);
          rounds.won(2.6);
        });
      },
    });
  }
  const free = () => things.filter(({ g }) => g.visible && !slots.some(({ full }) => full === g));
  rounds.put();
  const two = tall && plan.rounds.some(({ need }) => need.length > 3);
  return {
    look: tall ? { x0: -3, x1: 3, y1: two ? 6.6 : 5.4, z: 5.2, back: -0.6, lean: 0.46 } : { x0: -5.4, x1: 5.4, y1: 5.3, z: 3.9, back: -0.6, lean: 0.26 }, // prettier-ignore
    ask: () => [rounds.n() ? JOB_SAY.engineMore : JOB_SAY.engine],
    down(px, py) {
      if (!rounds.open()) return false;
      const hit = touched(ctx, px, py, free(), 0.12);
      if (hit) choose(hit);
      return Boolean(hit);
    },
    step: () => rounds.open() && choose(free().find(({ id }) => id === slots[at].id)),
    targets: () => (rounds.open() ? [ctx.project(free().find(({ id }) => id === slots[at].id).at)] : []),
    keep: () => rounds.keep({ at }, true),
    state: () => ({ ...rounds.state(at), need: round.need[at] }),
    tick(dt, clock) {
      const slot = slots[at];
      light.visible = Boolean(slot) && rounds.open();
      if (slot) light.position.set(slot.x, slot.y, -0.1 + (ctx.reduced ? 0 : Math.sin(clock * 5) * 0.05));
      slots.forEach(({ full }) =>
        full?.userData.wheels?.forEach((part) => {
          if (part.userData.fan && run) part.rotation.z -= dt * 16;
        }),
      );
      if (run && !ctx.reduced) body.rotation.z = Math.sin(clock * 34) * 0.006;
    },
  };
}
