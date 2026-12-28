import { at } from '../carnivalPlan.js';
import { COLOUR, brush, longCart, pot } from '../carnivalModels.js';
import { ASK, DONE, WRONG } from '../carnivalWords.js';
import { V, row } from './actTools.js';

const HIGH = 1.9,
  Y = 1.05,
  BARE = '#f4f6fb';

// The side of a wagon, painted up to somewhere. He paints it on, with a tap or one long stroke.
export function paintAct(ctx, plan) {
  const { unit, long, given, paints } = plan,
    w = 1.12,
    xs = row(long, w),
    wide = long * w + 0.7;
  ctx.put(longCart(wide, '#2f8cff'), 0, 0, 0);
  ctx.put(
    (k, g) => {
      k.box(g, wide, HIGH + 0.3, 0.2, '#c98a4b', 0, Y + HIGH / 2, -0.15, 0.06);
      k.box(g, wide + 0.3, 0.24, 0.5, '#ffd23c', 0, Y + HIGH + 0.22, -0.05, 0.08);
    },
    0,
    0,
    0,
  );
  const walls = xs.map((x) => {
    let mesh = null;
    ctx.loose((k, g) => (mesh = k.box(g, w - 0.07, HIGH, 0.16, BARE, 0, 0, 0, 0.05)), x, Y + HIGH / 2, 0.04);
    return mesh;
  });
  const colours = xs.map((_, i) => (i < given ? at(unit, i) : null)),
    show = (i) => ctx.colour(walls[i], colours[i] ? COLOUR[colours[i]] : BARE),
    kinds = [...new Set(unit)],
    large = ctx.tall ? 1.45 : 1,
    front = ctx.tall ? 4.4 : 3.3,
    homes = row(paints.length, 2.5 * large),
    pots = paints.map((id, i) => ({
      id,
      g: ctx.put(pot(COLOUR[id]), homes[i], 0, front, null, large),
      brush: ctx.put(brush(COLOUR[id]), homes[i], 1, front, null, large),
      at: V(homes[i], 0.8 * large, front + 0.3),
    }));
  xs.forEach((_, i) => show(i));
  let held = null, // the brush that he is using
    over = false,
    stroke = false,
    last = null;
  const bare = () => colours.findIndex((c) => !c),
    choose = (one) => {
      held = one;
      ctx.sfx('pop');
    };
  function paint(i) {
    if (over || i < given || i === last) return;
    if (!held) {
      ctx.say(WRONG.pot);
      return;
    }
    last = i;
    if (colours[i] === held.id) return;
    colours[i] = held.id;
    show(i);
    ctx.chime(paints.indexOf(held.id));
    ctx.burst(V(xs[i], Y + 0.8, 0.6), 5, { speed: 2, size: 0.8, life: 0.5, colours: [COLOUR[held.id]] });
    if (bare() < 0) check();
  }
  function check() {
    const wrong = colours.map((c, i) => (c === at(unit, i) ? -1 : i)).filter((i) => i >= 0);
    over = true;
    if (!wrong.length) {
      ctx.sing(
        colours.map((c, i) => ({ n: kinds.indexOf(c), run: () => ctx.hop(walls[i].parent, 0.35) })),
        () => ctx.finish(DONE.paint),
      );
      return;
    }
    // Wrong paint runs off again. What is right stays.
    ctx.later(0.7, () => {
      wrong.forEach((i) => {
        ctx.burst(V(xs[i], Y + 0.3, 0.6), 8, { speed: 1.5, up: 0.2, colours: [COLOUR[colours[i]]] });
        colours[i] = null;
        show(i);
      });
      ctx.sfx('boing');
      ctx.missed(WRONG.paint);
      over = false;
      last = null;
    });
  }
  const wallAt = (px, py) => {
    const p = ctx.reach(px, py, { z: 0.1 });
    if (!p || p.y < Y - 0.3 || p.y > Y + HIGH + 0.4) return null;
    const i = Math.floor((p.x - xs[0]) / w + 0.5);
    return i >= 0 && i < long ? i : null;
  };
  const target = () => {
    const i = bare();
    if (over || i < 0) return null;
    return held?.id === at(unit, i)
      ? { id: i, at: V(xs[i], Y + 0.8, 0.2), run: () => paint(i) }
      : {
          id: 'pot',
          at: pots.find((one) => one.id === at(unit, i)).at,
          run: () => choose(pots.find((one) => one.id === at(unit, i))),
        };
  };
  return {
    look: { wide, high: 3.4, near: front + 1.1 },
    ask: () => [ASK.paint],
    down(px, py) {
      if (over) return false;
      last = null;
      const i = wallAt(px, py);
      stroke = i !== null;
      if (stroke) paint(i);
      else {
        const one = ctx.pick(px, py, pots, 0.14);
        if (one) choose(one);
        stroke = Boolean(one); // the brush can be drawn straight to the wagon
      }
      return true;
    },
    move(px, py) {
      const i = stroke && held ? wallAt(px, py) : null;
      if (i !== null) paint(i);
    },
    up: () => (stroke = false),
    step: () => target()?.run(),
    targets: () => (target() ? [{ id: target().id, ...ctx.project(target().at) }] : []),
    state: () => ({ colours: [...colours], held: held?.id ?? null }),
    tick(dt, clock) {
      pots.forEach((one, i) => {
        const mine = one === held,
          high = large * (mine ? 1.75 + Math.sin(clock * 4) * (ctx.reduced ? 0 : 0.08) : 1.05);
        one.brush.position.y += (high - one.brush.position.y) * Math.min(1, dt * 9);
        one.brush.rotation.z = mine ? Math.sin(clock * 3) * 0.12 : 0.2;
        one.g.scale.setScalar(
          large * (mine ? 1.12 : 1 + (held || ctx.reduced ? 0 : Math.max(0, Math.sin(clock * 3 - i)) * 0.05)),
        );
      });
    },
  };
}
