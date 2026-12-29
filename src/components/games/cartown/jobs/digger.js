import { starShape } from '../../../little/games/train/trainModels.js';
import { V, row } from '../../carnival/acts/actTools.js';
import { clamp } from '../../dinos/stage.js';
import { touched } from '../../jobs/jobKit.js';
import { makeRounds } from '../../jobs/rounds.js';
import { DARK, STEEL } from '../carModels.js';
import { canFill } from './jobPlan.js';
import { COUNT, JOB_SAY } from './jobWords.js';

// The digger fills the lorry: one scoop at a time, or with buckets of different sizes that have to make the number together.
const YELLOW = '#ffb51e',
  SAND = '#e0b066';
const base = (k, g) => {
  for (const z of [-0.8, 0.8]) {
    k.box(g, 3.2, 0.8, 0.6, DARK, 0, 0.45, z, 0.38);
    for (let i = 0; i < 4; i += 1) k.drum(g, 0.24, 0.24, 0.7, STEEL, -1.08 + i * 0.72, 0.45, z, 18).rotation.x = Math.PI / 2;
  }
};
const cabin = (k, g) => {
  k.box(g, 2.5, 0.8, 1.9, YELLOW, -0.2, 0.4, 0, 0.2);
  k.box(g, 1.2, 1.5, 1.2, YELLOW, 0.1, 1.4, 0.3, 0.16);
  k.box(g, 1.24, 0.8, 1.24, k.paint('#c9f1ff', true), 0.1, 1.6, 0.3, 0.1);
  k.box(g, 0.8, 0.5, 1.6, DARK, -1.2, 0.7, 0, 0.1);
};
const boom = (k, g) => {
  k.limb(g, YELLOW, [0, 0, 0], [1.3, 1.9, 0], 0.24);
  k.limb(g, STEEL, [0.4, 0.2, 0.2], [0.9, 1.1, 0.2], 0.1);
};
const arm = (k, g) => {
  k.limb(g, YELLOW, [0, 0, 0], [1.5, -0.7, 0], 0.18);
};
const scoop = (k, g) => {
  k.box(g, 0.9, 0.7, 1.1, STEEL, 0.1, -0.25, 0, 0.16);
  for (const z of [-0.36, 0, 0.36]) k.cone(g, 0.09, 0.26, '#ffffff', 0.5, -0.5, z, 8).rotation.z = -2;
};
const load = (k, g) => k.ball(g, 0.46, SAND, 0.1, 0.16, 0);
const bed = (k, g) => {
  k.box(g, 4.4, 0.26, 1.8, DARK, 0.2, 0.7, 0, 0.08);
  k.box(g, 3, 0.2, 1.9, '#2f86ff', -0.5, 0.95, 0, 0.05);
  k.box(g, 3, 0.86, 0.14, '#2f86ff', -0.5, 1.4, -0.95, 0.05);
  k.box(g, 3, 0.42, 0.14, '#2f86ff', -0.5, 1.2, 0.95, 0.05);
  for (const x of [-2, 1]) k.box(g, 0.14, 0.86, 1.9, '#2f86ff', x, 1.4, 0, 0.05);
  k.box(g, 1.2, 1.5, 1.8, '#ef3b45', 1.9, 1.5, 0, 0.2);
  k.box(g, 0.3, 0.7, 1.5, k.paint('#c9f1ff', true), 2.44, 1.8, 0, 0.08);
  k.box(g, 0.7, 0.6, 1.84, k.paint('#c9f1ff', true), 2, 1.85, 0, 0.08);
  for (const x of [-1.6, -0.5, 1.8])
    for (const z of [-0.84, 0.84]) {
      k.drum(g, 0.46, 0.46, 0.34, '#2f3650', x, 0.46, z, 26).rotation.x = Math.PI / 2;
      k.drum(g, 0.26, 0.26, 0.38, STEEL, x, 0.46, z, 20).rotation.x = Math.PI / 2;
    }
};
const heap = (k, g) => {
  k.cone(g, 2.3, 1.9, SAND, 0, 0.9, 0, 30);
  k.cone(g, 1.5, 1.2, '#e8bd78', -1.5, 0.55, 0.6, 26);
};
const button = (n, most) => (k, g) => {
  const s = 0.62 + (n / most) * 0.42;
  k.drum(g, 1, 1.06, 0.2, '#ffffff', 0, 0.1, 0, 36);
  k.box(g, s * 1.3, s * 0.9, s, STEEL, 0, 0.24 + s * 0.45, 0, 0.12);
  k.egg(g, SAND, [0, 0.24 + s * 0.94, 0], [s * 1.16, s * 0.6, s * 0.86]);
};
const board = (k, g) => {
  k.drum(g, 0.1, 0.1, 1, STEEL, 0, 0.4, 0, 12);
  k.box(g, 3.5, 1.3, 0.16, '#ffb51e', 0, 1.4, 0, 0.2);
  // From what is on the lorry to what it needs.
  k.limb(g, '#ffffff', [-0.2, 1.4, 0.12], [0.18, 1.4, 0.12], 0.07);
  for (const s of [-1, 1]) k.limb(g, '#ffffff', [0, 1.4 + s * 0.2, 0.12], [0.2, 1.4, 0.12], 0.07);
  k.put(g, k.shape('digstar', starShape), k.paint('#ffd21f', true), 0.95, 2.3, 0).scale.setScalar(0.8);
};

export function diggerJob(ctx, plan, lend, kept) {
  const { tall, reduced } = ctx,
    s = tall ? 0.66 : 1,
    machine = tall ? [-1.4, 0, -0.6] : [-2.4, 0, -0.4],
    lorryAt = tall ? [1.5, 0, -0.4] : [3.4, 0, -0.2],
    front = tall ? 3.2 : 3.4;
  let round = null,
    had = 0,
    turn = 0, // how far the digger has turned towards the lorry
    aim = 0,
    full = false, // sand in its bucket
    parts = {},
    grains = [],
    picks = [],
    sums = null,
    count = null,
    lorry = null;
  const single = () => round.scoops.length === 1,
    rest = () => round.want - had;
  function show() {
    if (count) sums.remove(count);
    count = lend.card(String(had), [-0.95, 1.4, 0.12], 1.4);
    sums.add(count);
  }
  const heapUp = () => grains.forEach((g, i) => (g.visible = i < had));
  const rounds = makeRounds(ctx, plan, {
    kept,
    done: JOB_SAY.diggerDone,
    line: () => [JOB_SAY.diggerMore],
    begin(one, _, was) {
      round = one;
      had = was?.had ?? 0;
      turn = aim = 0;
      full = false;
      count = null;
      rounds.own(ctx.put(heap, machine[0] - 2.9 * s, 0, machine[2] - 0.4, null, s));
      rounds.own(ctx.put(base, ...machine, null, s));
      const body = rounds.own(ctx.put(cabin, machine[0], 0.8 * s, machine[2], null, s)),
        one2 = ctx.model(boom),
        two = ctx.model(arm),
        three = ctx.model(scoop),
        sand = ctx.model(load);
      one2.position.set(0.7, 0.6, -0.45);
      two.position.set(1.3, 1.9, 0);
      three.position.set(1.5, -0.7, 0);
      body.add(one2);
      one2.add(two);
      two.add(three);
      three.add(sand);
      parts = { body, one: one2, two, three, sand };
      lorry = rounds.own(ctx.put(bed, ...lorryAt, null, s));
      const many = one.want;
      grains = Array.from({ length: many }, (_u, i) => {
        const g = ctx.model((k, q) => k.ball(q, 0.34, i % 2 ? SAND : '#e8bd78', 0, 0, 0)),
          per = 5,
          layer = Math.floor(i / (per * 2));
        g.position.set(
          -1.7 + (i % per) * 0.6 + (layer % 2) * 0.2,
          1.3 + layer * 0.34,
          Math.floor((i % (per * 2)) / per) * 0.72 - 0.36,
        );
        lorry.add(g);
        return g;
      });
      heapUp();
      sums = rounds.own(ctx.put(board, lorryAt[0], tall ? 2.6 : 3, lorryAt[2] - 1.2, null, tall ? 0.94 : 1.1));
      sums.add(lend.card(String(one.want), [0.95, 1.4, 0.12], 1.4)); // prettier-ignore
      show();
      const most = Math.max(...one.scoops);
      picks = row(one.scoops.length, tall ? 2 : 2.7).map((x, i) => {
        const n = one.scoops[i],
          g = rounds.own(ctx.put(button(n, most), x, 0, front, null, tall ? 0.84 : 1.04));
        if (!single()) g.add(lend.card(String(n), [0, 0.42, 0.86], 1.1));
        return { n, g, at: V(x, 0.8, front + 0.3) };
      });
    },
  });
  function dig(one) {
    rounds.wait();
    ctx.sfx('whirr');
    ctx.hop(one.g, 0.2);
    full = true;
    aim = 1;
    const over = one.n > rest();
    ctx.later(0.75, () => {
      full = false;
      ctx.sfx('plop');
      ctx.burst(V(lorryAt[0] - 0.4 * s, 2.4 * s, lorryAt[2]), 14, { colours: [SAND, '#f2d7a0'], speed: 3 });
      if (over) {
        // It does not stay on the lorry.
        ctx.burst(V(lorryAt[0] - 0.4 * s, 2.6 * s, lorryAt[2] + 0.8), 26, { colours: [SAND, '#f2d7a0'], speed: 4.5, fall: 9 });
        ctx.missed([JOB_SAY.diggerSpill]);
        ctx.later(1, () => rounds.wait(false));
      } else {
        had += one.n;
        heapUp();
        show();
        ctx.chime(Math.min(11, had));
        if (had <= 20) ctx.tell(COUNT[had - 1]);
        if (!rest()) {
          ctx.later(0.9, () => {
            ctx.sfx('success');
            ctx.say(JOB_SAY.diggerGo);
            ctx.burst(V(lorryAt[0], 3, 0.4), 24, { speed: 5 });
            ctx.later(0.7, () => ctx.go(lorry, [lorryAt[0] + (tall ? 8 : 12), 0, lorryAt[2]], 1.5));
            rounds.won(2.4);
          });
        } else if (!canFill(rest(), round.scoops)) {
          ctx.later(1, () => {
            ctx.say(JOB_SAY.diggerStuck);
            ctx.later(1.6, () => {
              had = 0;
              heapUp();
              show();
              ctx.sfx('splash');
              rounds.wait(false);
            });
          });
        } else ctx.later(0.45, () => rounds.wait(false));
      }
      aim = 0;
    });
  }
  rounds.put();
  // The biggest bucket after which the rest still works out.
  const goal = () => [...picks].sort((a, b) => b.n - a.n).find(({ n }) => n <= rest() && canFill(rest() - n, round.scoops));
  return {
    look: tall ? { x0: -3.4, x1: 3.4, y1: 4.8, z: 4.4, back: -1, lean: 0.3 } : { x0: -6.8, x1: 6.8, y1: 5.2, z: 4.6, back: -1, lean: 0.28 }, // prettier-ignore
    ask: () => [rounds.n() ? JOB_SAY.diggerMore : single() ? JOB_SAY.digger : JOB_SAY.diggerBig],
    again: () => [single() ? JOB_SAY.digger : JOB_SAY.diggerBig],
    down(px, py) {
      if (!rounds.open()) return false;
      const hit = touched(ctx, px, py, single() ? [...picks, { ...picks[0], g: parts.body }] : picks, 0.12);
      if (hit) dig(hit);
      return Boolean(hit);
    },
    step: () => rounds.open() && dig(goal()),
    targets: () => (rounds.open() && goal() ? [ctx.project(goal().at)] : []),
    keep: () => rounds.keep({ had }),
    state: () => ({ ...rounds.state(had), rest: rest() }),
    tick(dt) {
      turn += (aim - turn) * Math.min(1, dt * (reduced ? 20 : 5));
      // Before the swing it looks at the sand on its left, and after it at the lorry.
      parts.body.rotation.y = Math.PI * (1 - turn);
      const dip = clamp(1 - Math.abs(turn - 0.15) * 5, 0, 1);
      parts.one.rotation.z = -0.12 - dip * 0.3;
      parts.two.rotation.z = -0.1 - (1 - turn) * 0.4;
      parts.three.rotation.z = aim && !full ? -1.2 : 0;
      parts.sand.visible = full;
    },
  };
}
