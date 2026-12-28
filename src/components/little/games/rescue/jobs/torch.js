import { Vector3 } from 'three';
import { JOB_WORDS } from '../streetWords.js';
import { near } from './jobKit.js';

const bin = (k, g) => {
  k.drum(g, 0.56, 0.48, 1.2, '#5f93dd', 0, 0.6, 0, 22);
  k.drum(g, 0.62, 0.62, 0.14, '#3f6cb5', 0, 1.24, 0, 22);
};
const kennel = (k, g) => {
  k.box(g, 1.7, 1.2, 1.3, '#e58b3a', 0, 0.6, 0, 0.06);
  for (const s of [-1, 1]) k.box(g, 1.25, 0.16, 1.6, '#c23c34', s * 0.48, 1.48, 0, 0.05).rotation.z = -s * 0.6;
  k.pane(g, 0.8, 0.8, 0.05, '#3b2747', 0, 0.44, 0.66);
};
const boxes = (k, g) => {
  k.box(g, 1.3, 0.9, 0.9, '#d9a866', 0, 0.45, 0, 0.05);
  k.box(g, 0.9, 0.6, 0.7, '#e8c08a', 0.12, 1.2, 0, 0.05);
  k.pane(g, 0.16, 0.92, 0.02, '#fff0c8', 0, 0.45, 0.46);
};
const bush = (k, g) => {
  for (const [bx, z, r, c] of [
    [0, 0, 0.75, '#47b04a'],
    [0.72, 0.1, 0.55, '#5fc857'],
    [-0.65, 0.16, 0.52, '#3aa043'],
  ])
    k.ball(g, r, c, bx, r * 0.72, z);
};
const trunk = (k, g) => {
  k.drum(g, 0.3, 0.42, 2.2, '#93602f', 0, 1.1, 0, 12);
  for (const [bx, y, r, c] of [
    [0, 3, 1.15, '#43ab47'],
    [0.75, 2.6, 0.8, '#5cc455'],
    [-0.7, 2.6, 0.8, '#379a40'],
  ])
    k.ball(g, r, c, bx, y, 0);
};
// Where somebody can hide: the thing, its place, and where the friend stands before and after.
const PLACES = [
  { model: bush, at: [-2.6, 0, -1.5], hide: [-2.4, 0.42, -2.3], out: [-2.4, 1.1, -2.2] },
  { model: bin, at: [0.1, 0, -1.6], hide: [0.1, 0.62, -1.75], out: [0.1, 1.15, -1.7] },
  { model: kennel, at: [2.5, 0, -1.5], hide: [2.5, 0.95, -2.5], out: [2.5, 1.55, -2.3] },
  { model: boxes, at: [5, 0, -0.9], hide: [5.1, 0.72, -1.75], out: [5.1, 1.35, -1.6] },
  { model: trunk, at: [7, 0, -2], hide: [6.2, 0.05, -2.4], out: [5.9, 0.6, -0.9] },
];
const eyes = (k, g) => {
  for (const s of [-1, 1]) {
    k.ball(g, 0.15, k.paint('#fffbe0', true), s * 0.2, 0, 0);
    k.ball(g, 0.075, k.paint('#24305c', true), s * 0.2, 0, 0.11);
  }
};

// It is dark here. Only two eyes can be seen, until the light finds whoever it is.
export function torchJob(ctx, home, safe) {
  const { x, put } = ctx;
  PLACES.forEach(({ model, at }) => put(model, ...at));
  const beam = ctx.beam(),
    all = safe
      ? []
      : home.lost.map(({ id, place }, i) => {
          const g = ctx.pet(id),
            p = PLACES[place],
            look = put(eyes, p.hide[0], p.hide[1] + 1.18, p.hide[2] + 0.62);
          put(null, 0, 0, 0).add(g);
          g.position.set(...p.hide);
          g.visible = false;
          return { g, look, p, lit: 0, found: false, t: 0, i };
        });
  let on = false,
    over = safe,
    finger = null;
  const aim = new Vector3(x + 1.5, 2.4, -2.6),
    want = aim.clone();
  const point = (px, py) => {
    finger = [px, py];
    on = true;
    const hit = ctx.onWall(px, py, -2.4);
    if (hit) want.set(hit.x, Math.max(0.2, hit.y), hit.z);
  };
  const left = () => all.filter(({ found }) => !found);
  return {
    guest: all[0]?.g ?? null,
    look: { mid: 6.4, wide: 17, tall: 13.6, high: 9.8, up: 2.8 },
    dark: () => (over ? 0 : 1),
    ask: () => [JOB_WORDS.torch],
    down: point,
    move: (px, py) => on && point(px, py),
    up: () => {
      on = false;
      finger = null;
    },
    step() {
      const one = left()[0];
      if (!one) return;
      const p = ctx.project(new Vector3(x + one.look.position.x, one.look.position.y, one.look.position.z));
      point(p.x, p.y);
    },
    targets: () =>
      left().map((one) => ({
        id: one.i,
        ...ctx.project(new Vector3(x + one.look.position.x, one.look.position.y, one.look.position.z)),
      })),
    state: () => ({ left: left().length, on }),
    tick(dt, clock) {
      aim.lerp(want, 1 - Math.exp(-dt * 12));
      beam.set(aim, ctx.active() && !over);
      for (const one of all) {
        const { g, look, p } = one;
        if (!g.parent || g.parent.parent !== look.parent) continue;
        look.visible = !one.found && ctx.active();
        // They blink now and then.
        look.scale.y = Math.sin(clock * 1.3 + one.i * 2) > 0.985 ? 0.12 : 1;
        if (!one.found && on && finger) {
          const q = ctx.project(new Vector3(x + look.position.x, look.position.y, look.position.z)),
            close = Math.hypot(q.x - finger[0], q.y - finger[1]) < Math.max(56, ctx.size().height * 0.085);
          one.lit = close ? one.lit + dt : 0;
          if (one.lit > 0.35) {
            one.found = true;
            g.visible = true;
            ctx.burst(new Vector3(x + p.out[0], p.out[1] + 1, p.out[2]), 18, { speed: 4 });
            if (left().length) ctx.tell(JOB_WORDS.found, 'success');
            else {
              over = true;
              ctx.finish(home.lost.length > 1 ? JOB_WORDS.allFound : JOB_WORDS.found, 'success');
            }
          }
        }
        if (one.found) {
          one.t += dt;
          g.position.x = near(g.position.x, p.out[0], 9, dt);
          g.position.y = near(g.position.y, p.out[1] + (ctx.reduced ? 0 : Math.abs(Math.sin(one.t * 6)) * 0.2), 9, dt);
          g.position.z = near(g.position.z, p.out[2], 9, dt);
          g.rotation.y = -Math.PI / 2;
          ctx.swing(g, 1, true);
        }
      }
    },
  };
}
