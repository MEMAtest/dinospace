import { JOB_SAY, NUMBER } from '../townWords.js';
import { DEEP, HIGH, WIDE } from '../townModels.js';
import { V } from '../../carnival/acts/actTools.js';

const MUD = ['#8a5a34', '#7a4d2b', '#96653c'],
  X = [-1.2, 0.2, 1.6];

// Mud all over the house. He rubs it off, and finds out who is behind it.
export function washJob(ctx, plan, { floorY }, kept = []) {
  const { rows, spots, peek } = plan,
    z = DEEP / 2 + 0.55;
  const mud = spots.map(({ f, x }, i) => {
    const at = V(X[x], floorY(f) + HIGH / 2, z),
      g = ctx.put(
        (k, group) => {
          const c = MUD[i % 3];
          k.egg(group, c, [0, 0, 0], [1.4, 1.1, 0.22]);
          for (let j = 0; j < 6; j += 1) {
            const a = j * 1.05 + i;
            k.egg(group, c, [Math.cos(a) * 0.58, Math.sin(a) * 0.5, 0], [0.5 + (j % 3) * 0.12, 0.42, 0.2]);
          }
        },
        ...at.toArray(),
      );
    g.visible = !kept.includes(i);
    return { i, g, at, left: g.visible ? 1 : 0 };
  });
  // Behind three of the patches somebody looks out of the window.
  const faces = peek
    .map((who, i) => mud[i] && ctx.friend(who, mud[i].at.x, mud[i].at.y - 0.55, DEEP / 2 + 0.12, 0.52))
    .filter(Boolean);
  const home = V(0, 0.5, ctx.tall ? 4.6 : 4),
    sponge = ctx.put(
      (k, g) => {
        k.box(g, 1.25, 0.72, 0.5, '#ffd23c', 0, 0, 0, 0.12);
        k.box(g, 1.25, 0.72, 0.18, '#46c04d', 0, 0, -0.3, 0.06);
        for (const [x, y] of [
          [-0.35, 0.12],
          [0.1, -0.14],
          [0.4, 0.15],
        ])
          k.ball(g, 0.07, '#d99f12', x, y, 0.24);
      },
      ...home.toArray(),
    );
  let over = false,
    clean = kept.length,
    last = null,
    want = home.clone();
  const bubbles = (at, n) =>
    ctx.burst(at, n, { speed: 2.5, up: 0.6, fall: 1, size: 1.4, colours: ['#ffffff', '#c9efff', '#e8f8ff'] });
  function rub(px, py, how) {
    const p = ctx.reach(px, py, { z });
    if (!p) return;
    want = V(p.x, p.y, z + 0.4);
    if (over) return;
    const one = mud
      .filter(({ left }) => left > 0)
      .map((patch) => ({ patch, far: Math.hypot(patch.at.x - p.x, (patch.at.y - p.y) * 1.2) }))
      .sort((a, b) => a.far - b.far)[0];
    if (!one || one.far > 0.95) return;
    const { patch } = one;
    patch.left -= how;
    if (patch.left > 0) return;
    clean += 1;
    patch.g.visible = false;
    bubbles(patch.at, 22);
    ctx.sfx('splash');
    ctx.say(NUMBER[clean]);
    if (clean < mud.length) return;
    over = true;
    ctx.closing = true;
    want = home.clone();
    faces.forEach((g, i) => ctx.later(0.4 + i * 0.3, () => ctx.hop(g, 0.3)));
    ctx.later(1.7, () => ctx.finish(JOB_SAY.washDone));
  }
  const next = () => (over ? null : mud.find(({ left }) => left > 0));
  return {
    look: { x0: -WIDE / 2 - 0.9, x1: WIDE / 2 + 0.6, y1: floorY(rows) + 0.3, z: home.z + 0.6 },
    ask: () => [JOB_SAY.wash],
    down(px, py) {
      last = [px, py];
      rub(px, py, 0.35);
      return true;
    },
    move(px, py) {
      if (!last) return;
      const wide = Math.max(40, Math.abs(ctx.project(V(1.5, 3, z)).x - ctx.project(V(0, 3, z)).x)),
        far = Math.hypot(px - last[0], py - last[1]);
      if (far < 4) return;
      last = [px, py];
      rub(px, py, Math.min(0.3, far / wide / 1.6));
    },
    up() {
      last = null;
      want = home.clone();
    },
    step() {
      const one = next();
      if (!one) return;
      const p = ctx.project(one.at);
      rub(p.x, p.y, 1);
      want = home.clone();
    },
    targets: () => (next() ? [ctx.project(next().at)] : []),
    keep: () => mud.filter(({ g }) => !g.visible).map(({ i }) => i),
    state: () => ({ clean, over }),
    tick(dt, clock) {
      sponge.position.lerp(want, Math.min(1, dt * 16));
      sponge.rotation.z = last && !ctx.reduced ? Math.sin(clock * 16) * 0.14 : 0;
      mud.forEach(({ g, left }) => g.scale.setScalar(0.45 + 0.55 * Math.max(0, left)));
      faces.forEach((g, i) => ctx.swing(g, clock + i, 1, over));
    },
  };
}
