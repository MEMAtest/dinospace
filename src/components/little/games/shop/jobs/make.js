import { Group } from 'three';
import { V, row } from '../../../../games/carnival/acts/actTools.js';
import { JOB_SAY } from './jobWords.js';

// What is built from layers in each shop: scoops on a cone, a cake, a tower of rings, a rocket …
const PAINT = { red: '#ff5257', blue: '#2f8dff', yellow: '#ffcb1f', green: '#36b866', purple: '#a366f2' },
  TAU = Math.PI * 2,
  CREAM = '#fff6e6';
const flat = (mesh) => ((mesh.rotation.x = Math.PI / 2), mesh);

const LAYER = {
  ices(k, g, c) {
    k.ball(g, 0.5, c, 0, 0.3, 0).scale.y = 0.82;
    for (let i = 0; i < 11; i += 1) k.ball(g, 0.13, c, Math.cos((i / 11) * TAU) * 0.44, 0.1, Math.sin((i / 11) * TAU) * 0.44);
  },
  bakery(k, g, c) {
    k.drum(g, 0.66, 0.66, 0.38, c, 0, 0.19, 0, 34);
    flat(k.hoop(g, 0.62, 0.065, CREAM, 0, 0.38, 0));
    for (let i = 0; i < 12; i += 1)
      k.ball(g, 0.085, CREAM, Math.cos((i / 12) * TAU) * 0.64, 0.33, Math.sin((i / 12) * TAU) * 0.64);
    for (let i = 0; i < 6; i += 1) k.ball(g, 0.05, CREAM, Math.cos(i * 1.047) * 0.3, 0.38, Math.sin(i * 1.047) * 0.3);
  },
  toys(k, g, c) {
    flat(k.hoop(g, 0.45, 0.2, c, 0, 0.21, 0));
  },
  space(k, g, c) {
    k.drum(g, 0.5, 0.5, 0.4, c, 0, 0.2, 0, 34);
    k.drum(g, 0.53, 0.53, 0.07, '#f7f9ff', 0, 0.03, 0, 34);
    flat(k.drum(g, 0.15, 0.15, 0.05, '#ffffff', 0, 0.23, 0.49, 24));
    flat(k.drum(g, 0.1, 0.1, 0.06, '#9fe4ff', 0, 0.23, 0.5, 24));
  },
  dino(k, g, c) {
    k.ball(g, 0.58, c, 0, 0.21, 0).scale.y = 0.42;
    for (const [a, r] of [
      [0.2, 0.1],
      [-0.6, 0.075],
      [0.95, 0.08],
      [2.6, 0.1],
    ])
      k.ball(g, r, CREAM, Math.sin(a) * 0.53, 0.24, Math.cos(a) * 0.53).scale.set(1, 0.8, 0.5);
  },
  fruit(k, g, c) {
    k.drum(g, 0.58, 0.58, 0.42, c, 0, 0.22, 0, 36);
    k.drum(g, 0.6, 0.6, 0.05, CREAM, 0, 0.03, 0, 36);
    flat(k.hoop(g, 0.55, 0.05, CREAM, 0, 0.42, 0));
    // Seeds all round, and on top like a slice of melon.
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * TAU + 0.2;
      k.ball(g, 0.035, '#3a2a3f', Math.cos(a) * 0.575, 0.2 + (i % 2) * 0.05, Math.sin(a) * 0.575);
      k.ball(g, 0.035, '#3a2a3f', Math.cos(a) * 0.3, 0.43, Math.sin(a) * 0.3);
    }
  },
  garden(k, g, c) {
    for (let i = 0; i < 7; i += 1)
      k.ball(g, 0.2, c, Math.cos((i / 7) * TAU) * 0.33, 0.21, Math.sin((i / 7) * TAU) * 0.33).scale.y = 0.85;
    k.ball(g, 0.2, '#fff1a8', 0, 0.3, 0);
  },
};
// What it stands on, 0.6 high, and what comes on top when it is done.
const FOOT = {
  ices(k, g) {
    k.drum(g, 0.44, 0.28, 0.56, '#e2a75c', 0, 0.32, 0, 30);
    for (const y of [0.16, 0.3, 0.44]) flat(k.hoop(g, 0.29 + y * 0.27, 0.022, '#c4853d', 0, y + 0.04, 0));
  },
  bakery(k, g) {
    k.drum(g, 0.3, 0.46, 0.44, '#ffffff', 0, 0.22, 0, 30);
    k.drum(g, 0.88, 0.8, 0.12, '#ffd6e6', 0, 0.52, 0, 36);
  },
  toys(k, g, high) {
    k.drum(g, 0.72, 0.8, 0.5, '#ffcf6a', 0, 0.25, 0, 34);
    k.drum(g, 0.16, 0.16, high + 0.3, '#ffcf6a', 0, 0.5 + high / 2, 0, 20);
  },
  space(k, g) {
    k.drum(g, 0.4, 0.5, 0.26, '#56628a', 0, 0.46, 0, 30);
    k.cone(g, 0.3, 0.4, k.paint('#ff9a2e', true), 0, 0.2, 0, 20).rotation.x = Math.PI;
    for (let i = 0; i < 4; i += 1) {
      const a = (i / 4) * TAU + 0.78,
        fin = k.box(g, 0.1, 0.62, 0.42, '#ff4f5e', Math.sin(a) * 0.58, 0.34, Math.cos(a) * 0.58, 0.04);
      fin.rotation.set(0.25, a, 0, 'YXZ');
    }
  },
  dino(k, g) {
    for (const [x, z, r] of [
      [0, 0, 0.62],
      [0.5, 0.2, 0.34],
      [-0.48, 0.16, 0.38],
      [0.1, 0.45, 0.3],
    ])
      k.ball(g, r, '#a98a68', x, r * 0.55, z).scale.y = 0.75;
  },
  fruit(k, g) {
    k.drum(g, 0.5, 0.62, 0.4, '#b9793f', 0, 0.2, 0, 30);
    k.drum(g, 0.78, 0.74, 0.12, '#d39a5c', 0, 0.5, 0, 34);
  },
  garden(k, g) {
    k.drum(g, 0.56, 0.4, 0.5, '#e8743c', 0, 0.25, 0, 30);
    k.drum(g, 0.64, 0.62, 0.14, '#f58b52', 0, 0.5, 0, 30);
  },
};
const TOP = {
  ices(k, g) {
    k.ball(g, 0.17, '#e8323c', 0, 0.1, 0);
    k.drum(g, 0.02, 0.02, 0.26, '#5a9a3c', 0.05, 0.32, 0, 8).rotation.z = -0.3;
  },
  bakery(k, g) {
    k.drum(g, 0.06, 0.06, 0.4, '#5cc7e8', 0, 0.2, 0, 14);
    k.ball(g, 0.09, k.paint('#ffd76a', true), 0, 0.5, 0).scale.y = 1.5;
  },
  toys(k, g) {
    k.ball(g, 0.27, '#ff5d8f', 0, 0.2, 0);
  },
  space(k, g) {
    k.cone(g, 0.5, 0.66, '#f7f9ff', 0, 0.33, 0, 34);
    k.ball(g, 0.1, '#ff4f5e', 0, 0.68, 0);
  },
  dino(k, g) {
    k.ball(g, 0.3, '#fff1cf', 0, 0.28, 0).scale.y = 1.25;
    for (const [x, y] of [
      [0, 0.3],
      [0.15, 0.45],
      [-0.15, 0.16],
    ])
      k.ball(g, 0.07, '#8b6bd6', x, y, 0.24).scale.z = 0.5;
  },
  fruit(k, g) {
    k.drum(g, 0.035, 0.05, 0.3, '#7a4b28', 0, 0.14, 0, 10);
    const l = k.ball(g, 0.2, '#5cbf4a', 0.2, 0.26, 0);
    l.scale.set(1.25, 0.4, 0.7);
    l.rotation.z = 0.4;
  },
  garden(k, g) {
    for (const s of [-1, 1]) {
      const wing = k.ball(g, 0.2, '#5aa8ff', s * 0.17, 0.26, 0.05);
      wing.scale.set(1, 1.25, 0.25);
      wing.rotation.z = -s * 0.5;
    }
    k.pill(g, 0.045, 0.24, '#24305c', 0, 0.22, 0.08);
  },
};
const BASE = 0.6;

// The layers go on one by one, from the bottom up.
export function makeJob(ctx, { want, given, choices }, { shop }, kept = given) {
  const step = given ? (ctx.tall ? 0.42 : 0.36) : 0.52, // Amari's tower is high, so its layers are flatter
    squash = given ? step / 0.5 : 1,
    copy = !given, // Askia has one to look at
    side = copy ? (ctx.tall ? 1.05 : 1.65) : 0,
    front = ctx.tall ? 2.7 : 2.3,
    high = want.length * step,
    y1 = BASE + high + 0.75,
    layer = (id) => (k, g) => LAYER[shop](k, g, PAINT[id]),
    spot = (i) => [side, BASE + i * step, 0];
  const pile = (x, n) => {
    ctx.put((k, g) => FOOT[shop](k, g, high), x, 0, 0);
    return want.slice(0, n).map((id, i) => {
      const g = ctx.put(layer(id), x, BASE + i * step, 0);
      g.scale.y = squash;
      return g;
    });
  };
  const model = copy ? pile(-side, want.length) : [];
  if (copy) ctx.put((k, g) => TOP[shop](k, g), -side, BASE + high, 0);
  pile(side, kept);
  let at = kept,
    over = false,
    wait = false,
    again = 0; // for a moment the layer that he has to look at jumps
  // A soft question mark waits where the next one goes.
  const ask = given ? ctx.sign('ask', '#2f6fd0', side, 0, 0.55, 0.3) : null;
  const xs = row(choices.length, ctx.tall ? 1.55 : 1.9),
    cards = choices.map((id, i) => {
      const plate = ctx.put(
          (k, g) => {
            k.drum(g, 0.78, 0.7, 0.1, '#ffffff', 0, 0.05, 0, 34);
          },
          xs[i],
          0,
          front,
        ),
        g = ctx.put(layer(id), xs[i], 0.1, front);
      ctx.hop(g, 0.35);
      return { id, g, plate, home: [xs[i], 0.1, front], at: V(xs[i], 0.35, front) };
    });
  const right = () => cards.find(({ id }) => id === want[at]);
  const place = () => {
    if (!ask) return;
    ask.visible = at < want.length;
    ask.position.set(side, BASE + at * step + 0.3, 0.2);
  };
  place();
  function finish() {
    over = true;
    ctx.closing = true;
    const top = ctx.put((k, g) => TOP[shop](k, g), side, BASE + high + 2.4, 0);
    ctx.go(top, [side, BASE + high, 0], 0.55, { arc: 0 });
    ctx.later(0.6, () => {
      ctx.sfx('success');
      ctx.burst(V(side, y1 - 0.4, 0.6), 26, { speed: 3.6 });
    });
    ctx.later(1.7, () => ctx.finish(copy ? JOB_SAY.makeDone : JOB_SAY.makeBigDone));
  }
  function choose(one) {
    if (over || wait) return;
    if (one !== right()) {
      ctx.sfx('boing');
      ctx.hop(one.g, 0.25);
      again = 1.6;
      ctx.missed(copy ? JOB_SAY.makeNo : JOB_SAY.makeBigNo);
      return;
    }
    wait = true;
    ctx.sfx('swish');
    const flying = ctx.put(layer(one.id), ...one.home);
    ctx.go(flying, spot(at), 0.5, {
      arc: 1.3,
      then() {
        flying.scale.y = squash;
        ctx.sfx('pop');
        ctx.burst(V(side, spot(at)[1] + 0.3, 0.7), 9, { speed: 2.4 });
        at += 1;
        wait = false;
        place();
        if (at === want.length) finish();
      },
    });
  }
  const wide = Math.max(side + 0.95, xs.at(-1) + 0.85);
  return {
    look: { x0: -wide, x1: wide, y1, z: front + 0.75, back: -0.6 },
    ask: () => [copy ? (at ? JOB_SAY.makeNo : JOB_SAY.make) : JOB_SAY.makeBig],
    down(px, py) {
      const one = ctx.pick(px, py, over || wait ? [] : cards, 0.14);
      if (one) choose(one);
      return Boolean(one);
    },
    step: () => right() && choose(right()),
    targets: () => (over || wait || !right() ? [] : [ctx.project(right().at)]),
    keep: () => at,
    state: () => ({ at, over, given }),
    tick(dt, clock) {
      again = Math.max(0, again - dt);
      // The first one jumps until he has it: it is the one at the bottom.
      const grow = (again > 0 || !at) && !ctx.reduced ? 1 + Math.abs(Math.sin(clock * (again > 0 ? 7 : 3))) * 0.14 : 1;
      model.forEach((g, i) => g.scale.set(i === at ? grow : 1, squash * (i === at ? grow : 1), i === at ? grow : 1));
      if (ask && !ctx.reduced) ask.scale.setScalar(0.3 + Math.sin(clock * 4) * 0.025);
    },
  };
}
