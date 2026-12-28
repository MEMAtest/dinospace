import { JOB_SAY } from '../parkSay.js';
import { V, row } from '../../carnival/acts/actTools.js';

const LINES = [-1.15, 0, 1.15],
  TOP = 0.5; // how high the bridge lies
// A log `n` steps long. The marks show the steps, so that he can count them.
const log =
  (n, step, [pale, dark]) =>
  (k, g) => {
    const long = n * step - 0.08;
    k.box(g, long, 0.42, 0.92, pale, 0, 0, 0, 0.12);
    for (let i = 1; i < n; i += 1) k.box(g, 0.07, 0.03, 0.9, dark, -((n * step) / 2) + i * step, 0.21, 0, 0.01);
  };
const OLD = ['#a9835a', '#7d5b38'],
  NEW = ['#ffb347', '#b8651b'];

// The bridge is broken in three lines. One line at a time lights up, and he taps the log that is as long as the gap.
export function bridgeJob(ctx, plan, { dino, light }, kept = 0) {
  const { long, laid, logs } = plan,
    numbers = long > 6,
    tall = ctx.tall,
    step = (tall ? 6.2 : 8) / long,
    half = (long * step) / 2,
    left = (n) => -half + n * step;
  // The river, the banks, and the sand in front where the new logs lie.
  ctx.put(
    (k, g) => {
      k.box(g, half * 2 + 0.1, 0.06, 22, '#3fb4ea', 0, -0.02, -7.9, 0.02);
      for (const side of [-1, 1]) k.box(g, 2.6, TOP, 4.6, '#8f6a43', side * (half + 1.3), TOP / 2, 0, 0.2);
      for (const side of [-1, 1]) k.box(g, 2.6, 0.12, 4.6, '#7cc65c', side * (half + 1.3), TOP - 0.02, 0, 0.05);
      k.egg(g, '#ecd29a', [0, 0, 5.2], [half * 2 + 4, 0.2, 5.4]);
    },
    0,
    0,
    0,
  );
  const waves = Array.from({ length: 5 }, (_, i) =>
    ctx.put(
      (k, g) => k.box(g, 1, 0.03, 0.12, '#c8efff', 0, 0, 0, 0.01),
      left(((i * 0.37) % 1) * long * 0.8 + long * 0.1),
      0.05,
      -4 + i * 1.4,
    ),
  );
  laid.forEach((n, i) => {
    const g = ctx.put(log(n, step, OLD), left(n / 2), TOP - 0.2, LINES[i]);
    if (numbers) {
      const s = ctx.sign(n, '#5c4326', 0, 0.44, 0.02, 0.38);
      s.rotation.x = -1.05;
      g.add(s);
    }
  });
  const gapAt = (i) => V(left(laid[i] + (long - laid[i]) / 2), TOP, LINES[i]),
    glow = laid.map((n, i) => {
      const at = gapAt(i),
        g = ctx.loose((k, box) => k.box(box, (long - n) * step - 0.1, 0.05, 0.8, '#ffe14d', 0, 0, 0, 0.02), at.x, 0.12, at.z);
      g.children[0].material = light;
      return g;
    });
  // The logs side by side, and in a second row when there is no more room.
  const rows = [[]],
    edge = half + 2.3,
    room = edge * 2 - 0.6;
  logs.forEach((n) => {
    const used = rows.at(-1).reduce((sum, one) => sum + one * step + 0.7, 0);
    if (used + n * step > room) rows.push([]);
    rows.at(-1).push(n);
  });
  const all = rows.flatMap((some, j) => {
    const wide = some.reduce((sum, n) => sum + n * step + 0.7, -0.7);
    let x = -wide / 2;
    return some.map((n) => {
      const home = [x + (n * step) / 2, 0.32, 3.7 + j * 1.35],
        g = ctx.put(log(n, step, NEW), ...home);
      x += n * step + 0.7;
      if (numbers) {
        const s = ctx.sign(n, '#c2410c', 0, 0.46, 0.04, 0.44);
        s.rotation.x = -1.05;
        g.add(s);
      }
      return { n, g, home, at: V(home[0], 0.4, home[2]), laid: false, dip: 0 };
    });
  });
  const missing = (i) => long - laid[i];
  let line = 0,
    over = false;
  const put = (one, i) => {
    one.laid = true;
    const at = gapAt(i);
    return [at.x, TOP - 0.2, at.z];
  };
  for (; line < kept; line += 1) {
    const one = all.find((each) => each.n === missing(line));
    one.g.position.set(...put(one, line));
  }
  // The family waits on the left bank, and walks over when the bridge is whole.
  const herd = row(3, 1.15).map((z, i) =>
    dino(ctx, plan.dino, { high: [1.9, 1.2, 1.5][i], wide: 2.1, at: [-half - 1.4 - (i % 2) * 0.5, TOP + 0.08, z], face: 0 }),
  );
  function choose(one) {
    if (over || one.laid || ctx.moving(one.g)) return;
    const want = missing(line),
      at = gapAt(line);
    if (one.n === want) {
      ctx.go(one.g, put(one, line), 0.45, { arc: 1.4 });
      ctx.sfx(`bell${line + 1}`);
      ctx.later(0.45, () => ctx.burst(at, 14, { speed: 3 }));
      line += 1;
      if (line < laid.length) return;
      over = true;
      ctx.closing = true;
      ctx.later(0.9, () => {
        ctx.say(JOB_SAY.bridgeDone);
        herd.forEach((walker, i) => {
          walker.speed = 3.2;
          walker.to = [half + 1.6 - i * 0.5, walker.z * 0.7];
          walker.onArrive = () => (walker.joy = 3);
        });
      });
      ctx.later(1.2 + (half * 2 + 3) / 3.2, () => ctx.finish());
      return;
    }
    const big = one.n > want;
    ctx.sfx('whoosh');
    ctx.go(one.g, [at.x, big ? TOP + 0.35 : 0.05, at.z], 0.45, {
      arc: 1.4,
      then() {
        ctx.sfx(big ? 'boing' : 'splash');
        if (!big) ctx.burst(at.clone().setY(0.3), 14, { colours: ['#bfeaff', '#ffffff'], speed: 4 });
        ctx.missed(big ? JOB_SAY.bridgeLong : JOB_SAY.bridgeShort);
        ctx.later(0.7, () => ctx.go(one.g, one.home, 0.5, { arc: 1.2 }));
      },
    });
  }
  const busy = () => all.some((one) => ctx.moving(one.g)),
    next = () => (over ? null : all.find((one) => !one.laid && one.n === missing(line)));
  return {
    look: { x0: -edge, x1: edge, y1: 2.1, z: 4.4 + (rows.length - 1) * 1.35, back: -1.8, lean: tall ? 0.8 : 0.74 },
    ask: () => (over ? [] : [JOB_SAY.bridge]),
    down(px, py) {
      if (busy()) return false;
      const free = all.filter((one) => !one.laid),
        p = ctx.reach(px, py, { y: 0.4 }),
        // The whole log can be touched, not only its middle.
        on = p && free.find((one) => Math.abs(p.x - one.at.x) < (one.n * step) / 2 + 0.25 && Math.abs(p.z - one.at.z) < 0.72),
        one = on ?? ctx.pick(px, py, free, 0.11);
      if (one) choose(one);
      return Boolean(one);
    },
    step: () => !busy() && next() && choose(next()),
    targets: () => (next() ? [ctx.project(next().at)] : []),
    keep: () => line,
    state: () => ({ line, over }),
    leave: () => herd.forEach((one) => one.leave()),
    tick(dt, clock) {
      glow.forEach((g, i) => {
        g.visible = !over && i === line;
        g.position.y = 0.12 + (ctx.reduced ? 0 : Math.sin(clock * 4) * 0.05);
      });
      waves.forEach((g, i) => (g.position.z = -7 + ((clock * 0.8 + i * 1.9) % 9.4)));
      herd.forEach((one) => one.tick(dt, clock));
    },
  };
}
