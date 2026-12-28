import { JOB_SAY } from '../parkSay.js';
import { V } from '../../carnival/acts/actTools.js';

const HIGH = { 3: [1.2, 2.1, 3.3], 4: [1.1, 1.7, 2.45, 3.4], 5: [1, 1.45, 2, 2.65, 3.4] },
  // An upright screen is narrow. There they look at him, which takes less room, and all of them are bigger.
  TALL = { 3: [1.4, 2.2, 3.3], 4: [1.35, 1.9, 2.55, 3.3], 5: [1.3, 1.7, 2.2, 2.75, 3.4] };

// All of them are the same kind, and each has another size. He taps them in order, and they walk to their place.
export function lineJob(ctx, plan, { dino }, kept = 0) {
  const { sizes, down } = plan,
    tall = ctx.tall,
    FACE = tall ? -1.5 : -1.25,
    high = (tall ? TALL : HIGH)[sizes.length],
    rear = -2,
    front = tall ? 3.8 : 2.9,
    gap = tall ? 0.2 : 0.45,
    order = [...sizes].sort((a, b) => (down ? b - a : a - b));
  const all = sizes.map((size, i) => {
    const one = dino(ctx, plan.dino, { high: high[size], wide: high[size] * (tall ? 0.8 : 1.25), at: [0, 0, front], face: FACE });
    return { size, one, w: one.wide, i, placed: false, no: 0 };
  });
  const wide = all.reduce((sum, { w }) => sum + w + gap, -gap),
    spread = (list) => {
      let x = -wide / 2;
      return new Map(
        list.map((it) => {
          const at = x + it.w / 2;
          x += it.w + gap;
          return [it.size, at];
        }),
      );
    },
    from = spread(all),
    to = spread(order.map((size) => all.find((one) => one.size === size)));
  ctx.put(
    (k, g) => {
      k.box(g, wide + 1.6, 0.5, 2.6, '#c98d4e', 0, 0.25, rear, 0.15);
      k.box(g, wide + 1.4, 0.1, 2.4, '#ffd98a', 0, 0.5, rear, 0.05);
    },
    0,
    0,
    0,
  );
  // A dark spot for each of them on the stage, as big as the one who belongs there.
  order.forEach((size) => {
    const it = all.find((one) => one.size === size);
    ctx.put((k, g) => k.egg(g, '#b97a35', [0, 0, 0], [it.w * 0.95, 0.06, 1.5]), to.get(size), 0.57, rear);
  });
  let n = kept,
    over = false;
  all.forEach((it) => {
    it.placed = order.indexOf(it.size) < kept;
    [it.one.x, it.one.y, it.one.z] = it.placed ? [to.get(it.size), 0.58, rear] : [from.get(it.size), 0, front];
    it.at = () => V(it.one.x, it.one.y + it.one.high / 2, it.one.z);
  });
  const ask = () => (over ? [] : [n ? (down ? JOB_SAY.nextDown : JOB_SAY.nextUp) : down ? JOB_SAY.lineDown : JOB_SAY.lineUp]);
  function choose(it) {
    if (over || it.placed) return;
    if (it.size !== order[n]) {
      it.no = 1;
      ctx.sfx('boing');
      ctx.missed(JOB_SAY.lineNo);
      return;
    }
    it.placed = true;
    it.one.speed = 7;
    it.one.to = [to.get(it.size), rear];
    it.one.onArrive = () => {
      it.one.joy = 0.7;
      ctx.burst(it.at(), 10, { speed: 3 });
    };
    n += 1;
    ctx.sfx(`bell${n}`);
    if (n < all.length) {
      ctx.later(0.3, () => ctx.say(...ask()));
      return;
    }
    over = true;
    ctx.closing = true;
    // All of them once more from one end to the other, each with its own note.
    order.forEach((size, i) =>
      ctx.later(1.5 + i * 0.3, () => {
        all.find((one) => one.size === size).one.joy = 0.6;
        ctx.sfx(`bell${i + 1}`);
      }),
    );
    ctx.later(1.8 + order.length * 0.3, () => {
      all.forEach((other) => (other.one.joy = 3));
      ctx.finish(JOB_SAY.lineDone);
    });
  }
  const next = () => (over ? null : all.find((it) => it.size === order[n]));
  return {
    look: {
      x0: -wide / 2 - 0.8,
      x1: wide / 2 + 0.8,
      y1: high.at(-1) + 0.9,
      z: front + 1.2,
      back: rear,
      lean: tall ? 0.78 : 0.55,
    },
    ask,
    // Big ones are touched on their whole body, small ones a little beside it too.
    down(px, py) {
      const near = all
        .filter((it) => !it.placed)
        .map((it) => {
          const p = ctx.project(it.at()),
            side = ctx.project(it.at().add(V(it.w / 2, 0, 0))),
            top = ctx.project(it.at().add(V(0, it.one.high / 2, 0)));
          return {
            it,
            far: Math.max(Math.abs(px - p.x) / Math.max(26, side.x - p.x), Math.abs(py - p.y) / Math.max(28, p.y - top.y)),
          };
        })
        .sort((a, b) => a.far - b.far)[0];
      if (!near || near.far > 1.25) return false;
      choose(near.it);
      return true;
    },
    step: () => next() && choose(next()),
    targets: () => (next() ? [ctx.project(next().at())] : []),
    keep: () => n,
    state: () => ({ n, over }),
    leave: () => all.forEach(({ one }) => one.leave()),
    tick(dt, clock) {
      all.forEach((it) => {
        it.no = Math.max(0, it.no - dt * 1.6);
        it.one.face = FACE + (ctx.reduced ? 0 : Math.sin(clock * 16) * 0.35 * it.no);
        // Up on the stage when he comes to its edge.
        if (it.placed) it.one.y = Math.min(0.58, Math.max(it.one.y, it.one.z < rear + 1.5 ? it.one.y + dt * 4 : 0));
        it.one.tick(dt, clock);
      });
    },
  };
}
