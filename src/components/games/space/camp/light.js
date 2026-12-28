import { BoxGeometry, Mesh, MeshBasicMaterial } from 'three';
import { V } from '../../carnival/acts/actTools.js';
import { shine } from './campPlan.js';
import { cheer, makeSet } from '../../jobs/jobKit.js';
import { putAlien } from './campKit.js';
import { CAMP_ASK, CAMP_SAY } from './campWords.js';

const UP = 0.62; // so high the light runs over the ground

// A lamp, a few mirrors and a crystal. A tap turns a mirror, and he sees at once where the light goes now.
export function lightJob(ctx, plan, lend, kept = { n: 0, turned: null }) {
  const { light: puzzles, little } = plan,
    set = makeSet(),
    ray = lend.own('ray', () => new BoxGeometry(1, 0.13, 0.13)),
    halo = lend.own('halo', () => new BoxGeometry(1, 0.34, 0.34)),
    gold = lend.own('rays', () => new MeshBasicMaterial({ color: '#fff3a0', fog: false })),
    soft = lend.own('halos', () => new MeshBasicMaterial({ color: '#ffd23c', transparent: true, opacity: 0.35, depthWrite: false, fog: false })); // prettier-ignore
  const { wide, high } = puzzles[0],
    size = ctx.tall ? Math.min(1.7, 6.2 / (wide + 0.6)) : 1.75,
    x0 = -((wide - 1) / 2) * size + 0.35 * size,
    spot = (x, y) => [x0 + x * size, 0, 1 + ((high - 1) / 2 - y) * size];
  const friend = putAlien(
    ctx,
    { colour: 'blue', eyes: 1, legs: 3, horns: 2 },
    // Behind the middle, where he hides neither the crystal nor the astronaut.
    [x0 + ((wide - 1) / 2) * size - 0.6, 0, spot(0, high - 1)[2] - 2.1],
    0.8,
  );
  let { n } = kept,
    turned = kept.turned,
    mirrors = [],
    beams = [],
    crystal = null,
    now = null,
    wait = false,
    over = false;
  const face = (up) => (up ? Math.PI / 4 : -Math.PI / 4);
  function begin(first) {
    const one = puzzles[n];
    turned = first && turned ? turned : [...one.start];
    // The ground, square by square.
    set.own(
      ctx.put((k, g) => {
        for (let x = 0; x < wide; x += 1)
          for (let y = 0; y < high; y += 1) {
            const [u, , v] = spot(x, y);
            k.box(g, size * 0.93, 0.08, size * 0.93, (x + y) % 2 ? '#7a88d0' : '#5563b4', u, 0.03, v, 0.06);
          }
      }),
    );
    const [lx, , lz] = spot(-1, one.row);
    set.own(
      ctx.put(
        (k, g) => {
          k.box(g, 0.75, 0.5, 0.75, '#ef4d4d', 0, 0.25, 0, 0.1);
          k.drum(g, 0.34, 0.26, 0.55, '#ffcf2e', 0.1, UP, 0, 22).rotation.z = -Math.PI / 2;
          k.ball(g, 0.2, k.paint('#fff6b0', true), 0.36, UP, 0);
        },
        lx + 0.12 * size,
        0,
        lz,
      ),
    );
    const [cx, , cz] = spot(one.goal.x, one.goal.y);
    crystal = set.own(
      ctx.loose(
        (k, g) => {
          k.drum(g, 0.5, 0.58, 0.16, '#6a5acd', 0, 0.1, 0, 22);
          k.drum(g, 0.42, 0.14, 0.5, '#7fe0f2', 0, 0.42, 0, 6);
          k.drum(g, 0.02, 0.42, 0.8, '#7fe0f2', 0, 1.07, 0, 6);
        },
        cx,
        0,
        cz,
      ),
    );
    mirrors = one.mirrors.map(({ x, y }, i) => {
      const [u, , v] = spot(x, y),
        g = set.own(
          ctx.put(
            (k, m) => {
              k.drum(m, 0.52, 0.6, 0.2, '#ffcf2e', 0, 0.12, 0, 26);
              k.box(m, 1.24, 0.95, 0.12, '#ffffff', 0, 0.7, 0, 0.05);
              k.box(m, 1.08, 0.78, 0.17, '#8fe0ff', 0, 0.7, 0, 0.04);
            },
            u,
            0,
            v,
            face(turned[i]),
            size / 1.75,
          ),
        );
      return { i, g, at: V(u, 0.6, v) };
    });
    wait = false;
    draw();
  }
  function draw() {
    beams.forEach(set.drop);
    beams = [];
    now = shine(puzzles[n], turned);
    now.path.slice(1).forEach((to, i) => {
      const a = spot(...now.path[i]),
        b = spot(...to),
        // It ends at the edge when nothing is in its way.
        long = Math.hypot(b[0] - a[0], b[2] - a[2]);
      for (const [shape, skin] of [
        [ray, gold],
        [halo, soft],
      ]) {
        const m = new Mesh(shape, skin);
        m.position.set((a[0] + b[0]) / 2, UP, (a[2] + b[2]) / 2);
        m.scale.x = long;
        m.rotation.y = Math.atan2(-(b[2] - a[2]), b[0] - a[0]);
        ctx.box.add(set.own(m));
        beams.push(m);
      }
    });
    crystal.children.slice(1).forEach((m) => ctx.colour(m, now.lit ? '#ff5fd2' : '#7fe0f2', now.lit));
  }
  const spin = new Map();
  function turn(one) {
    if (wait || over) return;
    turned[one.i] = !turned[one.i];
    spin.set(one, face(turned[one.i]));
    ctx.sfx('click');
    draw();
    if (!now.lit) return;
    wait = true;
    ctx.sfx('sparkle');
    ctx.later(0.4, () => {
      ctx.sfx('success');
      ctx.burst(crystal.position.clone().setY(1.2), 34, { speed: 5 });
      cheer(ctx, friend, 3);
    });
    if (n + 1 < puzzles.length) {
      ctx.later(2.3, () => {
        spin.clear();
        set.clear();
        beams = [];
        n += 1;
        begin(false);
        ctx.say(CAMP_SAY.lightNext);
      });
      return;
    }
    over = true;
    ctx.closing = true;
    ctx.later(2, () => ctx.finish(CAMP_SAY.lightDone));
  }
  begin(true);
  // The first mirror on the way of the light which stands wrongly.
  const wrong = () => {
    const { right, start } = puzzles[n];
    return (
      mirrors.find(({ i }) => turned[i] !== right[i] && start[i] !== right[i]) ?? mirrors.find(({ i }) => turned[i] !== right[i])
    );
  };
  const left = spot(-1, 0)[0] - 0.75,
    side = spot(wide - 1, 0)[0] + size * 0.6;
  return {
    look: {
      x0: left,
      x1: side,
      y1: 2.4,
      z: spot(0, 0)[2] + size * 0.6,
      back: spot(0, high - 1)[2] - 1.9,
      lean: ctx.tall ? 0.86 : 0.7,
    },
    ask: () => (n ? [CAMP_SAY.lightNext] : [CAMP_SAY.light]),
    again: () => [CAMP_ASK.light],
    down(px, py) {
      const one = ctx.pick(px, py, mirrors, 0.11);
      if (one) turn(one);
      return Boolean(one);
    },
    step: () => !wait && !over && turn(wrong()),
    targets: () => (wait || over || !wrong() ? [] : [ctx.project(wrong().at)]),
    keep: () => (wait ? { n: Math.min(n + 1, puzzles.length - 1), turned: null } : { n, turned: [...turned] }),
    state: () => ({ n, turned: turned.map(Number).join(''), lit: now.lit, over, wait, little }),
    tick(dt, clock) {
      spin.forEach((to, one) => {
        const by = to - one.g.rotation.y;
        one.g.rotation.y += by * Math.min(1, dt * (ctx.reduced ? 60 : 14));
        if (Math.abs(by) < 0.01) spin.delete(one);
      });
      if (now.lit && !ctx.reduced) crystal.rotation.y += dt * 3;
      if (!ctx.moving(friend) && !ctx.reduced) friend.rotation.y = -0.3 + Math.sin(clock * 1.6) * 0.15;
    },
  };
}
