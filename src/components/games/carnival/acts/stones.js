import { at, run } from '../carnivalPlan.js';
import { SHAPE_COLOUR, lily, pond } from '../carnivalModels.js';
import { ASK, DONE, WRONG } from '../carnivalWords.js';
import { FRONT, V, row } from './actTools.js';

const Z = 0.9;

// Lily pads with shapes on them. The frog may only hop on the right ones.
export function stonesAct(ctx, plan, big) {
  const { unit, grid } = plan,
    long = grid.length,
    rows = grid[0].length,
    dx = 1.95,
    dz = 1.95,
    up = ctx.tall, // on an upright screen he hops away from himself
    along = row(long, dx),
    across = row(rows, dz),
    wide = up ? rows * dz + 0.7 : long * dx + 0.4,
    deep = up ? long * dx + 0.4 : rows * dz + 0.7,
    mid = up ? deep / 2 - 0.9 : Z,
    place3 = (i, r, y) => (up ? [across[r], y, mid - along[i]] : [along[i], y, across[r] + mid]);
  ctx.put(pond(wide, deep), 0, 0, mid);
  // The little one sees every step, the big one only the part that comes again.
  const shown = big ? [...unit, ...unit.slice(0, 1)] : run(unit, long),
    cards = row(shown.length, 1.35);
  ctx.put(
    (k, g) => {
      k.box(g, shown.length * 1.35 + 0.5, 1.5, 0.16, '#ffffff', 0, 0, 0, 0.2);
      for (const s of [-1, 1]) k.drum(g, 0.1, 0.12, 2.6, '#c98a4b', s * (shown.length * 0.6), -1.7, -0.05);
    },
    0,
    3.4,
    -2.2,
  );
  const signs = shown.map((id, i) => {
    const more = big && i === unit.length;
    return ctx.sign(more ? 'blank' : id, more ? '#d5dbee' : SHAPE_COLOUR[id], cards[i], 3.4, -2.05, more ? 0.3 : 0.56);
  });
  const pads = grid.flatMap((ids, i) =>
    ids.map((id, r) => {
      const g = ctx.put(lily, ...place3(i, r, 0.04), 0, 1.05),
        sign = ctx.sign(id, SHAPE_COLOUR[id], ...place3(i, r, 0.42), 0.6);
      sign.rotation.x = -0.75;
      return { i, r, id, g, sign, sink: 0, at: V(...place3(i, r, 0.4)) };
    }),
  );
  const start = up ? [0, 0.1, mid + deep / 2 + 1.9] : [-wide / 2 - 0.75, 0.1, mid],
    end = up ? [0, 0.1, mid - deep / 2 - 0.8] : [wide / 2 + 0.75, 0.1, mid],
    frog = ctx.friend('frog', ...start, 1.05);
  let n = 0,
    place = start,
    busy = false,
    over = false;
  function hop(pad) {
    if (busy || over) return;
    if (pad.i !== n) {
      pad.sink = 0.5;
      ctx.sfx('pop');
      return;
    }
    busy = true;
    frog.rotation.y = up ? Math.PI / 2 : 0;
    ctx.sfx('jump');
    const to = place3(pad.i, pad.r, 0.26);
    ctx.go(frog, to, 0.42, {
      arc: 1.3,
      then() {
        if (pad.id === at(unit, n)) {
          place = to;
          pad.sign.visible = false;
          ctx.chime([...new Set(unit)].indexOf(pad.id));
          if (!big) ctx.hop(signs[n], 0.3);
          n += 1;
          busy = false;
          if (n === long) home();
          return;
        }
        pad.sink = 1;
        ctx.sfx('splash');
        ctx.burst(V(...to), 16, { speed: 4, colours: ['#ffffff', '#8fdcff'] });
        ctx.missed(WRONG.stones);
        ctx.later(0.35, () => ctx.go(frog, place, 0.45, { arc: 1.2, then: () => (busy = false) }));
      },
    });
  }
  function home() {
    over = true;
    ctx.go(frog, end, 0.5, {
      arc: 1.3,
      then() {
        frog.rotation.y = FRONT;
        const done = run(unit, long);
        ctx.sing(
          done.map((id, i) => ({
            n: [...new Set(unit)].indexOf(id),
            run: () => {
              ctx.hop(frog, 0.4, 0.22);
              if (!big) ctx.hop(signs[i], 0.3);
            },
          })),
          () => ctx.finish(DONE.stones),
        );
      },
    });
  }
  const next = () => (busy || over ? null : pads.find((pad) => pad.i === n && pad.id === at(unit, n)));
  return {
    look: {
      wide: up ? Math.max(wide, shown.length * 1.35) + 1.2 : wide + 2.6,
      high: 4.2,
      lean: up ? undefined : 0.6, // from higher up, so the rows are well apart
      near: mid + deep / 2 + (up ? 2.7 : 0.2),
    },
    ask: () => [ASK.stones],
    down(px, py) {
      const pad = ctx.pick(px, py, pads, 0.12);
      if (pad) hop(pad);
      return Boolean(pad);
    },
    step: () => next() && hop(next()),
    targets: () => (next() ? [{ id: next().r, ...ctx.project(next().at) }] : []),
    state: () => ({ n, long }),
    tick(dt, clock) {
      ctx.swing(frog, clock, 1, over);
      if (!busy && !over) frog.rotation.y = FRONT;
      pads.forEach((pad) => {
        pad.sink = Math.max(0, pad.sink - dt * 1.4);
        const calm = ctx.reduced ? 0 : 1,
          y = Math.sin(clock * 1.6 + pad.i + pad.r * 2) * 0.03 * calm - pad.sink * 0.3,
          next2 = pad.i === n && !over ? 1.06 + Math.sin(clock * 4) * 0.04 * calm : 1;
        pad.g.position.y = 0.04 + y;
        pad.g.scale.setScalar(1.05 * next2);
        pad.sign.position.y = 0.42 + y;
      });
    },
  };
}
