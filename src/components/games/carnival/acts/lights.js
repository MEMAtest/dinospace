import { at } from '../carnivalPlan.js';
import { COLOUR, bulbBox } from '../carnivalModels.js';
import { ASK, DONE, WRONG } from '../carnivalWords.js';
import { V, row } from './actTools.js';

// A long string of lamps. One or two have the wrong colour. The big boy also finds the right one for it.
export function lightsAct(ctx, plan, big) {
  const { unit, long } = plan,
    // On an upright screen a long string hangs in two rows, so the lamps stay big.
    two = ctx.tall && long > 7,
    per = two ? Math.ceil(long / 2) : long,
    step = Math.min(1.35, 12.6 / per),
    place = row(per, step),
    wide = per * step + 1,
    UP = 1.75,
    more = two ? UP : 0,
    kinds = [...new Set(unit)],
    large = ctx.tall ? 1.6 : 1,
    sag = (x) => 3.25 - (1 - (x / (wide / 2)) ** 2) * 0.7,
    xs = Array.from({ length: long }, (_, i) => place[i % per]),
    ys = xs.map((x, i) => sag(x) + (i < per ? more : 0));
  ctx.put(
    (k, g) => {
      k.box(g, wide + 1, 4.3 + more, 0.2, '#2c3568', 0, 2.1 + more / 2, -1.2, 0.1);
      for (let i = 0; i < 26; i += 1)
        k.ball(g, 0.05, k.paint('#8f9be0', true), -wide / 2 + ((i * 1.73) % wide), 0.5 + ((i * 0.97) % 3.4), -1.08);
      for (const s of [-1, 1]) {
        k.drum(g, 0.14, 0.2, 4.2 + more, '#ffffff', (s * wide) / 2, 2.1 + more / 2, 0);
        k.ball(g, 0.28, '#ffd23c', (s * wide) / 2, 4.3 + more, 0);
      }
      for (let i = 0; i < 20; i += 1) {
        const a = -wide / 2 + (i / 20) * wide,
          b = -wide / 2 + ((i + 1) / 20) * wide;
        for (const y of two ? [0.42, 0.42 + UP] : [0.42]) k.limb(g, '#f2f5ff', [a, sag(a) + y, 0], [b, sag(b) + y, 0], 0.05);
      }
    },
    0,
    0,
    0,
  );
  const bulb = (colour, x, y, z, one = 1) => {
    let glass = null;
    const g = ctx.loose(
      (k, group) => {
        k.drum(group, 0.17, 0.2, 0.22, '#d5dbee', 0, 0.44, 0, 14);
        glass = k.egg(group, k.paint(COLOUR[colour], true), [0, 0, 0], [0.84, 0.94, 0.84]);
        k.egg(group, k.paint('#ffffff', true), [-0.17, 0.16, 0.34], [0.16, 0.22, 0.1]);
      },
      x,
      y,
      z,
      null,
      one,
    );
    return { g, glass };
  };
  const fit = Math.min(1, step / 1.02),
    wrong = new Map(plan.wrong.map(({ i, colour }) => [i, colour])),
    lamps = xs.map((x, i) => ({
      i,
      x,
      ...bulb(wrong.get(i) ?? at(unit, i), x, ys[i], 0, fit),
      at: V(x, ys[i], 0.2),
      shake: 0,
    }));
  let spares = [],
    hole = null, // the lamp that was taken out
    over = false,
    rest = 0;
  if (big) {
    ctx.put(bulbBox, 0, 0, 2.9, 0, Math.max(1, kinds.length / 3) * large);
    spares = kinds.map((id, i) => {
      const x = row(kinds.length, 1.75 * large)[i];
      return { id, x, ...bulb(id, x, 1.05 * large, 2.9, 1.15 * large), at: V(x, 1.05 * large, 3) };
    });
  }
  function put(i) {
    const lamp = lamps[i];
    wrong.delete(i);
    ctx.colour(lamp.glass, COLOUR[at(unit, i)], true);
    lamp.g.visible = true;
    ctx.sfx('success');
    ctx.burst(lamp.at, 12, { speed: 3 });
    if (wrong.size) return;
    over = true;
    ctx.sing(
      lamps.map((one, j) => ({ n: kinds.indexOf(at(unit, j)), run: () => (one.shake = 1) })),
      () => ctx.finish(DONE.lights),
      0.24,
    );
  }
  function touch(lamp) {
    if (over || rest > 0 || hole !== null) return;
    if (!wrong.has(lamp.i)) {
      rest = 0.9;
      lamp.shake = 0.8;
      ctx.sfx('boing');
      ctx.missed(WRONG.lights);
      return;
    }
    if (!big) {
      put(lamp.i);
      return;
    }
    hole = lamp.i;
    lamp.g.visible = false;
    ctx.sfx('pop');
    ctx.say(ASK.bulb);
  }
  function choose(one) {
    if (hole === null || over || rest > 0) return;
    if (one.id !== at(unit, hole)) {
      rest = 0.8;
      ctx.hop(one.g, 0.4);
      ctx.sfx('boing');
      ctx.missed(WRONG.bulb);
      return;
    }
    const i = hole;
    rest = 9;
    ctx.go(one.g, [lamps[i].x, ys[i], 0], 0.45, {
      arc: 0.7,
      then() {
        one.g.position.set(one.x, 1.05 * large, 2.9);
        rest = 0;
        hole = null;
        put(i);
      },
    });
  }
  const next = () => {
    if (over || rest > 0) return null;
    if (hole !== null) return { ...spares.find((one) => one.id === at(unit, hole)), run: choose };
    return { ...lamps[Math.min(...wrong.keys())], run: touch };
  };
  return {
    look: { wide: wide + 0.7, high: 4.4 + more, near: big ? 3 + large : 1.4 },
    ask: () => [hole !== null ? ASK.bulb : wrong.size > 1 ? ASK.lightsTwo : ASK.lights],
    down(px, py) {
      const spare = hole !== null && ctx.pick(px, py, spares, 0.14),
        lamp = !spare && ctx.pick(px, py, lamps, 0.1);
      if (spare) choose(spare);
      else if (lamp) touch(lamp);
      return Boolean(spare || lamp);
    },
    step() {
      const one = next();
      one?.run(one.id ? spares.find(({ id }) => id === one.id) : lamps[one.i]);
    },
    targets() {
      const one = next();
      return one ? [{ id: one.id ?? one.i, ...ctx.project(one.at) }] : [];
    },
    state: () => ({ wrong: [...wrong.keys()], hole }),
    tick(dt, clock) {
      rest = Math.max(0, rest - dt);
      lamps.forEach((one, i) => {
        one.shake = Math.max(0, one.shake - dt * 1.6);
        const calm = ctx.reduced ? 0 : 1;
        one.g.rotation.z = Math.sin(clock * 1.3 + i * 0.6) * 0.06 * calm + Math.sin(clock * 24) * 0.25 * one.shake * calm;
        one.g.scale.setScalar(fit * (1 + one.shake * 0.25));
      });
    },
  };
}
