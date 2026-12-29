import { V, row } from '../../../../games/carnival/acts/actTools.js';
import { makeChoose } from '../../../../games/jobs/jobKit.js';
import { price } from '../money.js';
import { JOB_SAY } from './jobWords.js';

const basket = (colour) => (k, g) => {
  k.box(g, 1.5, 0.12, 1.1, colour, 0, 0.06, 0, 0.05);
  for (const z of [-0.52, 0.52]) k.box(g, 1.5, 0.42, 0.1, colour, 0, 0.24, z, 0.04);
  for (const x of [-0.72, 0.72]) k.box(g, 0.1, 0.42, 1.1, colour, x, 0.24, 0, 0.04);
  k.box(g, 1.54, 0.09, 0.14, '#ffffff', 0, 0.46, 0.52, 0.03);
};
const COLOURS = ['#ff7d70', '#4f9df0', '#a97bf0', '#4fbf6e'];

// The train has brought a box. Askia puts the same things together. Amari puts them in a row from cheap to dear.
export function shelfJob(ctx, plan, { good, label }, kept = []) {
  const { places, box } = plan,
    dear = typeof places[0] === 'number',
    n = places.length,
    gap = ctx.tall ? Math.min(1.75, 5.2 / n) : 2,
    xs = row(n, gap),
    rear = -0.7,
    size = dear ? 0.92 : 0.8;
  const up = (i) => (dear ? 0.3 + i * 0.34 : 0);
  const spots = places.map((id, i) => {
    if (dear)
      ctx.put(
        (k, g) => {
          // One step higher for every one, with more and more coins on it.
          k.box(g, gap * 0.92, up(i), 1.3, COLOURS[i], 0, up(i) / 2, 0, 0.05);
          for (let c = 0; c <= i; c += 1) k.drum(g, 0.2, 0.2, 0.07, '#ffcf2e', (c - i / 2) * 0.3, up(i) + 0.04, 0.42, 20);
        },
        xs[i],
        0,
        rear,
      );
    else {
      ctx.put(basket(COLOURS[i]), xs[i], 0, rear);
      ctx.put((k, g) => k.box(g, 1.25, 1.25, 0.1, k.paint('#fffaf0', true), 0, 0.62, 0, 0.08), xs[i], 0.78, rear - 0.75);
      good(ctx, id, [xs[i], 0.92, rear - 0.6], 0.95);
    }
    return { id, i, x: xs[i], at: V(xs[i], up(i) + (dear ? 0.5 : 0.55), rear), have: 0 };
  });
  // The picture behind a basket belongs to it: he may touch that too.
  const touched = [...spots, ...(dear ? [] : spots.map(({ i, x }) => ({ i, at: V(x, 1.4, rear - 0.65) })))];
  // On an upright screen there are two rows in front of him.
  const rows = !dear && ctx.tall ? 2 : 1,
    each = box.length / rows,
    fx = row(each, ctx.tall ? Math.min(1.75, 5.2 / each) : dear ? 2 : 1.35),
    front = ctx.tall ? 1.9 : 1.9;
  const placed = (spot, j) => (dear ? [spot.x, up(spot.i), rear - 0.1] : [spot.x + (j ? 0.34 : -0.34), 0.14, rear]);
  const all = box.map((one, i) => {
    const id = dear ? one.good : one,
      spot = spots.find((s) => s.id === (dear ? one.cost : one)),
      home = [fx[i % each], 0, front + Math.floor(i / each) * 1.45],
      done = kept.includes(i),
      g = good(ctx, id, done ? placed(spot, spot.have++) : home, size);
    const tag = dear ? label(price(one.cost), [0, 0, 0], 0.98) : null;
    if (tag) ctx.box.add(tag);
    return { id: i, spot, g, tag, home, at: V(home[0], 0.42, home[2]), done };
  });
  let over = false;
  const open = () => all.filter((one) => !one.done);
  const choose = makeChoose(ctx, {
    things: () => (over ? [] : open().filter((one) => !ctx.moving(one.g))),
    spots: () => (over ? [] : spots),
    hit: (px, py) => spots[ctx.pick(px, py, over ? [] : touched, 0.13)?.i] ?? null,
    lift: (one) => one.g,
    wall: 1.4,
    low: 0.4,
    chosen(one) {
      ctx.sfx('pop');
      ctx.hop(one.g, 0.35);
    },
    give(one, spot) {
      if (spot !== one.spot) {
        ctx.sfx('boing');
        ctx.missed(dear ? JOB_SAY.dearNo : JOB_SAY.shelfNo);
        return false;
      }
      one.done = true;
      ctx.go(one.g, placed(spot, spot.have++), 0.45, { arc: 0.8 });
      ctx.sfx(`bell${Math.min(7, all.length - open().length)}`);
      ctx.burst(V(spot.x, up(spot.i) + 1, rear + 0.8), 12, { speed: 3 });
      if (!open().length) {
        over = true;
        ctx.closing = true;
        all.forEach((other, i) => ctx.later(0.7 + i * 0.12, () => ctx.hop(other.g, 0.4)));
        ctx.later(1.9, () => ctx.finish(dear ? JOB_SAY.dearDone : JOB_SAY.shelfDone));
      }
      return true;
    },
    back: (one) => ctx.go(one.g, one.home, 0.4, { arc: 0.5 }),
  });
  // The hand shows the cheapest one first, just as he is asked.
  const first = () => (dear ? open().sort((a, b) => a.spot.i - b.spot.i)[0] : open()[0]);
  const next = () => (over ? null : (choose.held()?.spot ?? first() ?? null)),
    wide = Math.max(xs.at(-1), fx.at(-1)) + (dear ? 0.85 : 0.75);
  return {
    look: { x0: -wide, x1: wide, y1: dear ? up(n - 1) + 1.15 : 2.1, z: front + (rows - 1) * 1.45 + 0.75, back: rear - 0.4 },
    ask: () => [dear ? JOB_SAY.dear : JOB_SAY.shelf],
    ...choose,
    step() {
      if (!next()) return;
      const p = ctx.project(next().at);
      choose.down(p.x, p.y);
      choose.up();
    },
    targets: () => (next() ? [ctx.project(next().at)] : []),
    keep: () => all.filter((one) => one.done).map((one) => one.id),
    state: () => ({ left: open().length, held: choose.held()?.id ?? null, over }),
    tick(dt, clock) {
      all.forEach((one) => {
        const mine = choose.held()?.id === one.id && !one.done;
        if (!ctx.moving(one.g)) one.g.scale.setScalar(mine && !ctx.reduced ? 1.14 + Math.sin(clock * 7) * 0.06 : 1);
        const { x, y, z } = one.g.position;
        one.tag?.position.set(x, y + 0.3, z + (one.done ? 0.78 : 0.62));
      });
    },
  };
}
