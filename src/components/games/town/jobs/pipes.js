import { flow, ways } from './jobPlan.js';
import { JOB_SAY } from '../townWords.js';
import { V } from '../../carnival/acts/actTools.js';

const SIZE = 1.3,
  DRY = '#8e9bb8',
  WET = '#2f9dff';

// Pipes between the water tank and the house. A tap turns one; blue shows how far the water comes.
export function pipesJob(ctx, plan, house, kept) {
  const { cols, rows, start, end } = plan,
    tiles = plan.tiles.map((one, i) => ({ ...one, turn: kept?.[i] ?? one.turn })),
    wide = cols * SIZE,
    x0 = ctx.tall ? 0 : -3.1 - wide / 2,
    z = ctx.tall ? 4.4 : 1.7,
    low = 0.75,
    px = (x) => x0 + (x - (cols - 1) / 2) * SIZE,
    py = (y) => low + (y + 0.5) * SIZE;
  const left = px(0) - SIZE / 2,
    right = px(cols - 1) + SIZE / 2;
  ctx.put(
    (k, g) => {
      k.box(g, wide + 0.3, rows * SIZE + 0.3, 0.2, '#fff4d8', x0, low + (rows * SIZE) / 2, z - 0.32, 0.08);
      for (const s of [-1, 1]) k.box(g, 0.24, low + 0.2, 0.24, '#c98a4b', x0 + s * (wide / 2 - 0.3), low / 2, z - 0.32, 0.04);
      // The tank, and the tap at the house.
      k.drum(g, 0.62, 0.62, 1.2, WET, left - 0.95, py(start) + 0.5, z, 22);
      k.drum(g, 0.68, 0.68, 0.14, '#ffffff', left - 0.95, py(start) + 1.12, z, 22);
      k.drum(g, 0.68, 0.68, 0.14, '#ffffff', left - 0.95, py(start) - 0.12, z, 22);
      k.drum(g, 0.1, 0.12, py(start) - 0.1, '#c98a4b', left - 0.95, (py(start) - 0.1) / 2, z, 10);
      k.drum(g, 0.2, 0.2, 0.5, WET, left - 0.2, py(start), z, 16).rotation.z = Math.PI / 2;
    },
    0,
    0,
    0,
  );
  let spout = null;
  ctx.loose(
    (k, g) => {
      spout = k.drum(g, 0.2, 0.2, 0.6, DRY, right + 0.25, py(end), z, 16);
      spout.rotation.z = Math.PI / 2;
      k.ball(g, 0.27, '#ffcf2e', right + 0.6, py(end), z);
    },
    0,
    0,
    0,
  );
  const views = tiles.map((one) => {
    const arms = [];
    const g = ctx.loose(
      (k, group) => {
        k.box(group, SIZE - 0.1, SIZE - 0.1, 0.1, '#ffffff', 0, 0, -0.2, 0.08);
        // Drawn with its ways up and right (or up and down), and then turned.
        for (const way of one.bent ? [0, 1] : [0, 2]) {
          const arm = k.drum(
            group,
            0.2,
            0.2,
            SIZE / 2,
            DRY,
            way === 1 ? SIZE / 4 : 0,
            way === 1 ? 0 : (1 - way) * (SIZE / 4),
            0,
            16,
          );
          if (way === 1) arm.rotation.z = Math.PI / 2;
          arms.push(arm);
        }
        arms.push(k.ball(group, 0.27, DRY, 0, 0, 0));
      },
      px(one.x),
      py(one.y),
      z,
    );
    g.rotation.z = (-one.turn * Math.PI) / 2;
    return { g, arms, turn: one.turn, wet: null };
  });
  const at = tiles.map((one) => V(px(one.x), py(one.y), z + 0.1));
  let over = false,
    reached = 0;
  function water() {
    const { wet, runs } = flow({ ...plan, tiles });
    views.forEach((view, i) => {
      if (view.wet === wet.has(i)) return;
      view.wet = wet.has(i);
      view.arms.forEach((mesh) => ctx.colour(mesh, view.wet ? WET : DRY));
    });
    const more = wet.size > reached;
    reached = wet.size;
    return { runs, more };
  }
  water();
  function turn(i) {
    if (over) return;
    tiles[i].turn = (tiles[i].turn + 1) % 4;
    views[i].turn += 1;
    const { runs, more } = water();
    ctx.sfx(more ? 'splash' : 'clack');
    if (!runs) return;
    over = true;
    ctx.closing = true;
    ctx.colour(spout, WET);
    for (let n = 0; n < 6; n += 1)
      ctx.later(0.3 + n * 0.28, () => {
        ctx.burst(V(right + 0.9, py(end) + 0.4, z), 22, { speed: 6, up: 1, fall: 9, colours: ['#8fdcff', '#2f9dff', '#ffffff'] });
        if (n % 2 === 0) ctx.sfx('splash');
      });
    ctx.later(1.6, () => ctx.finish(JOB_SAY.pipesDone));
  }
  // The first tile along the way that is not right yet.
  const next = () => {
    const i = tiles.findIndex(
      (one) => one.good !== undefined && ways(one).some((way) => !ways({ ...one, turn: one.good }).includes(way)),
    );
    return over || i < 0 ? null : i;
  };
  return {
    look: {
      x0: left - 1.7,
      x1: ctx.tall ? right + 1.3 : 2.4,
      y1: Math.max(low + rows * SIZE + 0.4, py(start) + 1.3),
      z: z + 0.3,
    },
    ask: () => [JOB_SAY.pipes],
    down(x, y) {
      const one = ctx.pick(
        x,
        y,
        at.map((p, i) => ({ i, at: p })),
        0.1,
      );
      if (one) turn(one.i);
      return Boolean(one);
    },
    step: () => next() !== null && turn(next()),
    targets: () => (next() === null ? [] : [ctx.project(at[next()])]),
    keep: () => tiles.map((one) => one.turn),
    state: () => ({ wet: reached, over }),
    tick(dt) {
      views.forEach(({ g, turn: want }) => {
        const to = (-want * Math.PI) / 2;
        g.rotation.z = ctx.reduced ? to : g.rotation.z + (to - g.rotation.z) * Math.min(1, dt * 14);
      });
    },
  };
}
