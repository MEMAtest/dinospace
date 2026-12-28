// Something in front goes to a place on the house: drag it there, or touch it and then the place.
// `things()`: [{ id, at }]. `spots()`: [{ id, at }]. `lift(thing)` gives what follows his finger.
// `give(thing, spot, g)` says whether it stays there; otherwise `back(thing, g)`.
export function makeChoose(ctx, { things, spots, lift, give, back, chosen, wall = 3.2, low = 0.5 }) {
  let held = null, // the thing he has chosen
    g = null, // what hangs on his finger
    from = null,
    now = null,
    moved = false;
  const put = (spot) => {
    const thing = held,
      one = g ?? lift(thing);
    g = null;
    if (give(thing, spot, one)) held = null;
    else back(thing, one);
  };
  return {
    down(px, py) {
      const one = ctx.pick(px, py, things(), 0.13),
        spot = held && ctx.pick(px, py, spots(), 0.13);
      from = now = [px, py];
      moved = false;
      if (one) {
        const again = held?.id === one.id;
        held = one;
        chosen(one, again);
        return true;
      }
      from = null;
      if (spot) put(spot);
      return Boolean(spot);
    },
    move(px, py) {
      if (!from || !held) return;
      now = [px, py];
      if (Math.hypot(px - from[0], py - from[1]) > 14) moved = true;
      if (!moved) return;
      g ??= lift(held);
      const p = ctx.reach(px, py, { z: wall });
      if (p) g.position.set(p.x, Math.max(0.1, p.y - low), wall);
    },
    up() {
      if (!from) return;
      const far = Math.hypot(now[0] - from[0], now[1] - from[1]);
      from = null;
      if (!g) return;
      const spot = ctx.pick(...now, spots(), 0.13);
      if (spot) put(spot);
      else {
        back(held, g);
        g = null;
        if (far > 60) held = null;
      }
    },
    held: () => held,
    drop: () => (held = null),
  };
}
