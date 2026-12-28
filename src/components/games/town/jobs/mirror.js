import { JOB_SAY } from '../townWords.js';
import { DEEP, WIDE, windowX } from '../townModels.js';
import { V, row } from '../../carnival/acts/actTools.js';
import { makeChoose } from '../../jobs/jobKit.js';

const BUILD = {
  rose(k, g) {
    k.drum(g, 0.2, 0.14, 0.24, '#d9582b', 0, 0.12, 0, 14);
    for (const [x, y] of [
      [-0.18, 0.4],
      [0.18, 0.4],
      [0, 0.56],
    ])
      k.ball(g, 0.17, '#ff2f55', x, y, 0.05);
  },
  sun(k, g) {
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      k.ball(g, 0.12, '#ffd21f', Math.cos(a) * 0.24, 0.36 + Math.sin(a) * 0.24, 0);
    }
    k.ball(g, 0.18, '#7a4a2c', 0, 0.36, 0.06);
  },
  lamp(k, g) {
    k.drum(g, 0.12, 0.2, 0.12, '#24305c', 0, 0.62, 0, 14);
    k.egg(g, k.paint('#5fd4ff', true), [0, 0.36, 0], [0.42, 0.5, 0.42]);
    k.drum(g, 0.14, 0.12, 0.08, '#24305c', 0, 0.1, 0, 14);
  },
};

// The left side of the house has flowers and lamps. The right side must become just the same, like in a mirror.
export function mirrorJob(ctx, plan, { floorY }, kept = []) {
  const { rows, kinds, spots } = plan,
    z = DEEP / 2 + 0.3,
    front = ctx.tall ? 4.6 : 4,
    big = ctx.tall ? 2.5 : 2.1,
    xs = row(kinds.length, ctx.tall ? 1.9 : 1.8),
    place = ({ f, c }, right) => [windowX(right ? 4 - c : c), floorY(f) + 0.28, z];
  const strip = ctx.put(
    (k, g) => k.box(g, 0.1, floorY(rows) - 1.7, 0.08, k.paint('#ffffff', true), 0, 0, 0, 0.02),
    windowX(2),
    0,
    z,
  );
  strip.position.y = (floorY(rows) + 1.8) / 2;
  spots.forEach((spot) => ctx.put(BUILD[spot.kind], ...place(spot, false), 0, 1.15));
  const places = spots.map((spot, i) => {
    const p = place(spot, true);
    return {
      ...spot,
      id: i,
      p,
      at: V(p[0], p[1] + 0.35, z),
      ask: ctx.sign('ask', '#ff5fae', p[0], p[1] + 0.36, z + 0.1, 0.3),
      full: false,
    };
  });
  places.forEach((one) => {
    if (!kept.includes(one.id)) return;
    one.full = true;
    one.ask.visible = false;
    ctx.put(BUILD[one.kind], ...one.p, 0, 1.15);
  });
  const tray = kinds.map((id, i) => ({
    id,
    g: ctx.put(BUILD[id], xs[i], 0.05, front, 0, big),
    at: V(xs[i], 0.8, front + 0.2),
  }));
  let over = false;
  const open = () => places.filter((one) => !one.full);
  const choose = makeChoose(ctx, {
    things: () => (over ? [] : tray),
    spots: () => (over ? [] : open()),
    lift: (one) => ctx.put(BUILD[one.id], one.g.position.x, 0.4, front, 0, 1.5),
    low: 0.5,
    chosen(one) {
      ctx.sfx('pop');
      ctx.hop(one.g, 0.4);
    },
    give(one, spot, g) {
      if (spot.kind !== one.id) {
        ctx.sfx('boing');
        ctx.missed(JOB_SAY.mirrorNo);
        return false;
      }
      spot.full = true;
      spot.ask.visible = false;
      ctx.go(g, spot.p, 0.3, { arc: 0.3, big: 1.15 });
      ctx.sfx('success');
      ctx.burst(spot.at, 10, { speed: 2.5 });
      if (!open().length) {
        over = true;
        ctx.closing = true;
        for (let n = 0; n < 4; n += 1)
          ctx.later(0.4 + n * 0.25, () => ctx.burst(V(windowX(2), floorY(rows) - n, z + 0.5), 16, { speed: 4 }));
        ctx.later(1.5, () => ctx.finish(JOB_SAY.mirrorDone));
      }
      return true;
    },
    back: (one, g) => ctx.go(g, [one.g.position.x, 0.3, front], 0.3, { arc: 0.4, then: () => g.removeFromParent() }),
  });
  const next = () =>
    over
      ? null
      : choose.held()
        ? open().find((one) => one.kind === choose.held().id)
        : tray.find((one) => one.id === open()[0].kind);
  const again = () => (choose.held() && !next() ? tray.find((one) => one.id === open()[0].kind) : next());
  return {
    look: { x0: -WIDE / 2 - 0.9, x1: WIDE / 2 + 0.6, y1: floorY(rows) + 0.3, z: front + 0.6 },
    ask: () => [JOB_SAY.mirror],
    ...choose,
    step() {
      const one = again();
      if (!one) return;
      const p = ctx.project(one.at);
      choose.down(p.x, p.y);
      choose.up();
    },
    targets: () => (over || !again() ? [] : [ctx.project(again().at)]),
    keep: () => places.filter((one) => one.full).map((one) => one.id),
    state: () => ({ open: open().length, held: choose.held()?.id ?? null, over }),
    tick(dt, clock) {
      const calm = ctx.reduced ? 0 : 1;
      places.forEach(({ ask }, i) => ask.scale.setScalar(0.3 + Math.sin(clock * 4 + i) * 0.03 * calm));
      tray.forEach((one) => {
        const mine = choose.held()?.id === one.id;
        if (!ctx.moving(one.g)) one.g.scale.setScalar(big * (mine ? 1.2 + Math.sin(clock * 7) * 0.05 * calm : 1));
      });
    },
  };
}
