import { V, row } from '../../carnival/acts/actTools.js';
import { touched } from '../../jobs/jobKit.js';
import { makeRounds } from '../../jobs/rounds.js';
import { DARK, STEEL, container } from '../trainModels.js';
import { JOB_SAY } from './jobWords.js';

// The crane at the harbour puts boxes on the wagons: by colour, by number, or two that make the number together.
export const PAINT = { red: '#ef3b45', blue: '#2f86ff', yellow: '#ffb51e', green: '#22b573', purple: '#8b5cf6' };
const LONG = 2.1,
  ON = 0.92; // how high the wagon is
const wagon = (wide) => (k, g) => {
  k.box(g, wide, 0.26, 1.7, DARK, 0, 0.72, 0, 0.06);
  k.box(g, wide - 0.1, 0.1, 1.6, '#c98a4b', 0, 0.88, 0, 0.03);
  for (const s of [-1, 1])
    for (const z of [-0.72, 0.72]) {
      k.drum(g, 0.34, 0.34, 0.16, DARK, s * (wide / 2 - 0.55), 0.36, z, 22).rotation.x = Math.PI / 2;
      k.drum(g, 0.16, 0.16, 0.2, STEEL, s * (wide / 2 - 0.55), 0.36, z, 18).rotation.x = Math.PI / 2;
    }
};
const rails = (k, g) => {
  for (let i = -20; i <= 20; i += 1) k.box(g, 0.3, 0.1, 2, '#8a5a34', i * 0.8, 0.02, 0, 0.02);
  for (const z of [-0.6, 0.6]) k.box(g, 40, 0.12, 0.1, STEEL, 0, 0.12, z, 0.02);
};
const box = (colour) => (k, g) => container(k, g, PAINT[colour], LONG, 0, 0);
const flag = (colour) => (k, g) => {
  k.drum(g, 0.06, 0.06, 2.5, '#ffffff', 0, 1.25, 0, 12);
  k.box(g, 1.1, 0.74, 0.08, k.paint(PAINT[colour], true), 0.58, 2.1, 0, 0.03);
};
const hook = (k, g) => {
  k.limb(g, DARK, [0, 1.6, 0], [0, 9, 0], 0.06);
  k.box(g, 1.5, 0.16, 0.9, '#ffb51e', 0, 1.6, 0, 0.05);
  for (const s of [-1, 1]) k.limb(g, DARK, [s * 0.7, 1.55, 0], [s * 0.9, 1.3, 0], 0.05);
};
const here = (k, g) => (k.cone(g, 0.34, 0.6, k.paint('#22e07a', true), 0, 0, 0, 20).rotation.x = Math.PI);

export function cargoJob(ctx, plan, lend, kept) {
  const tall = ctx.tall,
    z0 = -1.4,
    spots = (n) =>
      tall ? Array.from({ length: n }, (_, i) => [(i % 2 ? 1 : -1) * 1.45, 1.7 + Math.floor(i / 2) * 3.2]) : row(n, 2.6).map((x) => [x, 2.4]); // prettier-ignore
  let round = null,
    wagons = [],
    boxes = [],
    train = null,
    crane = null,
    mark = null,
    away = false;
  const sum = () => round.kind === 'sum',
    now = () => wagons.find(({ load, need }) => load.length < need),
    fits = (one) => {
      const w = now();
      if (!w) return false;
      if (round.kind === 'colour') return one.colour === w.colour;
      if (!sum()) return one.n === w.n;
      return w.load.length ? one.n + w.load[0].n === w.n : boxes.some((b) => b !== one && b.n + one.n === w.n);
    },
    want = () => (sum() ? (now()?.load.length ? JOB_SAY.cargoOne : JOB_SAY.cargoSum) : round.kind === 'colour' ? JOB_SAY.cargoColour : JOB_SAY.cargoNumber); // prettier-ignore
  const place = (w, i) => [w.x + (w.need > 1 ? (i - 0.5) * (LONG + 0.12) : 0), ON, z0];
  const rounds = makeRounds(ctx, plan, {
    kept,
    done: JOB_SAY.cargoDone,
    line: () => [JOB_SAY.cargoMore, want()],
    begin(one, n, had) {
      round = one;
      away = false;
      const need = one.kind === 'sum' ? 2 : 1,
        wide = need * (LONG + 0.12) + 0.3,
        many = one.wagons.length,
        gap = Math.min(wide + 0.35, tall ? 6.6 / many : 9);
      rounds.own(ctx.put(rails, 0, 0, z0));
      train = rounds.own(ctx.put(() => {}, 0, 0, 0));
      wagons = one.wagons.map((w, i) => {
        const x = (i - (many - 1) / 2) * gap - (tall ? 0 : 0.9),
          g = ctx.model(wagon(wide));
        g.position.set(x, 0.1, z0);
        train.add(g);
        if (w.colour) {
          const f = ctx.model(flag(w.colour));
          f.position.set(x - wide / 2 + 0.2, 0.9, z0 - 0.9);
          train.add(f);
        } else {
          const s = ctx.sign(String(w.n), '#24305c', x, sum() ? 3.35 : 3.1, z0 - 0.9, sum() ? 0.86 : 0.66);
          train.add(s);
        }
        return { ...w, i, x, need, load: [] };
      });
      const engine = lend.train('diesel', n);
      engine.position.set(wagons.at(-1).x + wide / 2 + 3.2, 0.1, z0);
      train.add(engine);
      train.engine = engine;
      boxes = one.boxes.map((b, i) => {
        const [x, z] = spots(one.boxes.length)[i],
          // On an upright screen the back row stands on a shelf, so that every number can be seen.
          high = tall && one.boxes.length > 2 && i < one.boxes.length - 2 ? 1.25 : 0,
          g = rounds.own(ctx.put(box(b.colour), x, high, z, null, tall ? 1.05 : 1));
        const made = { ...b, id: i, g, x, z, at: V(x, high + 0.8, z + 0.7), high };
        if (b.n) {
          const s = ctx.sign(String(b.n), '#24305c', 0, 0, 0, 0.58);
          s.position.set(0, 0.76, 1.02);
          g.add(s);
        }
        return made;
      });
      if (tall && one.boxes.length > 2)
        rounds.own(ctx.put((k, g) => k.box(g, 5.6, 1.25, 2, '#c98a4b', 0, 0.62, 0, 0.1), 0, 0, spots(4)[0][1]));
      // What was on it when the screen was turned is still there.
      (had ?? []).forEach((ids, i) =>
        ids.forEach((id) => {
          const b = boxes[id];
          wagons[i].load.push(b);
          b.on = wagons[i];
          b.g.position.set(...place(wagons[i], wagons[i].load.length - 1));
        }),
      );
      crane = rounds.own(ctx.put(hook, 0, 5, z0));
      mark = rounds.own(ctx.put(here, 0, 0, z0));
    },
  });
  const home = (one, then) => {
    one.on.load = one.on.load.filter((b) => b !== one);
    one.on = null;
    ctx.go(one.g, [one.x, one.high, one.z], 0.5, { arc: 1.4, then });
  };
  function load(one) {
    const w = now();
    if (!sum() && !fits(one)) {
      ctx.sfx('boing');
      ctx.hop(one.g, 0.3);
      ctx.missed([JOB_SAY.cargoNo]);
      return;
    }
    rounds.wait();
    ctx.sfx('clank');
    one.on = w;
    w.load.push(one);
    const to = place(w, w.load.length - 1);
    ctx.go(one.g, [one.x, 3.4, one.z], 0.4, {
      then: () =>
        ctx.go(one.g, [to[0], 3.4, to[2]], 0.4, {
          then: () =>
            ctx.go(one.g, to, 0.35, {
              then() {
                ctx.sfx('tock');
                landed(w);
              },
            }),
        }),
    });
  }
  function landed(w) {
    if (w.load.length < w.need) {
      rounds.wait(false);
      ctx.say(JOB_SAY.cargoOne);
      return;
    }
    if (sum()) {
      const both = w.load.reduce((n, b) => n + b.n, 0);
      if (both !== w.n) {
        ctx.sfx('boing');
        ctx.missed([both < w.n ? JOB_SAY.cargoLight : JOB_SAY.cargoHeavy]);
        ctx.later(0.9, () => {
          [...w.load].forEach((b) => home(b));
          ctx.later(0.6, () => rounds.wait(false));
        });
        return;
      }
    }
    ctx.chime(w.i * 3);
    ctx.burst(V(w.x, 2.8, z0 + 0.8), 14, { speed: 3.4 });
    if (now()) {
      rounds.wait(false);
      return;
    }
    ctx.sfx('success');
    ctx.later(0.8, () => {
      wagons.forEach(({ load: all }) => all.forEach(({ g }) => train.attach(g)));
      away = true;
      ctx.sfx('whistle');
      ctx.go(train, [24, 0, 0], 2.4);
    });
    rounds.won(2.8);
  }
  rounds.put();
  const free = () => boxes.filter(({ on }) => !on),
    right = () => free().find(fits),
    edge = tall ? 3.5 : 5.6;
  return {
    look: { x0: -edge, x1: edge, y1: 4.2, z: tall ? 6 : 3.4, back: z0, lean: tall ? 0.6 : 0.28 },
    ask: () => [want()],
    down(px, py) {
      if (!rounds.open()) return false;
      const hit = touched(ctx, px, py, free(), 0.13);
      if (hit) load(hit);
      return Boolean(hit);
    },
    step: () => rounds.open() && right() && load(right()),
    targets: () => (rounds.open() && right() ? [ctx.project(right().at)] : []),
    keep: () => rounds.keep(wagons.map(({ load: all }) => all.map(({ id }) => id)), false), // prettier-ignore
    state: () => ({ ...rounds.state(wagons.reduce((n, { load: all }) => n + all.length, 0)), kind: round.kind }),
    tick(dt, clock) {
      const held = boxes.find(({ g }) => ctx.moving(g));
      crane.visible = Boolean(held) && !away;
      if (held) crane.position.set(held.g.position.x, held.g.position.y + 0.1, held.g.position.z);
      const w = rounds.open() ? now() : null;
      mark.visible = Boolean(w);
      if (w) mark.position.set(w.x, 2.5 + (ctx.reduced ? 0 : Math.sin(clock * 4) * 0.14), z0 + 0.2);
      if (sum()) mark.visible = false;
      if (away) lend.roll(train.engine, dt * 10);
    },
  };
}
