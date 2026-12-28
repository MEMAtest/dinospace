import { Box3, Matrix4, Vector3 } from 'three';
import { unbake } from '../../little/games/train/trainModels.js';

// What belongs to one picture or one puzzle, and goes away before the next one comes.
export function makeSet() {
  const mine = new Set();
  const drop = (g) => {
    unbake(g);
    g.removeFromParent();
    mine.delete(g);
  };
  return {
    own(g) {
      mine.add(g);
      return g;
    },
    drop,
    clear: () => [...mine].forEach(drop),
  };
}
// Which of these things did he touch? All of a thing counts, up to its edges; a little beside it is still good.
// `list`: [{ g, at }].
export function touched(ctx, px, py, list, reach) {
  const back = new Matrix4().copy(ctx.box.matrixWorld).invert(),
    on = list.flatMap((one) => {
      const { min, max } = new Box3().setFromObject(one.g),
        spots = [min.x, max.x].flatMap((x) =>
          [min.y, max.y].flatMap((y) => [min.z, max.z].map((z) => ctx.project(new Vector3(x, y, z).applyMatrix4(back)))),
        ),
        xs = spots.map(({ x }) => x),
        ys = spots.map(({ y }) => y),
        off = (p, all) => {
          const [low, high] = [Math.min(...all), Math.max(...all)];
          return Math.abs(p - (low + high) / 2) / Math.max(1, (high - low) / 2);
        },
        far = Math.max(off(px, xs), off(py, ys));
      return far <= 1 ? [{ one, far }] : [];
    });
  return on.sort((a, b) => a.far - b.far)[0]?.one ?? ctx.pick(px, py, list, reach);
}
// Jumping for joy.
export const cheer = (ctx, g, times = 3) => {
  for (let i = 0; i < times; i += 1) ctx.later(0.05 + i * 0.36, () => ctx.hop(g, 0.7));
};

// Something in front goes to a place on the house: drag it there, or touch it and then the place.
// `things()`: [{ id, at }]. `spots()`: [{ id, at }]. `lift(thing)` gives what follows his finger.
// `hit(px, py)`: his own way to find the place under the finger.
// `give(thing, spot, g)` says whether it stays there; otherwise `back(thing, g)`.
export function makeChoose(ctx, { things, spots, hit, lift, give, back, chosen, wall = 3.2, low = 0.5 }) {
  let held = null, // the thing he has chosen
    g = null, // what hangs on his finger
    from = null,
    now = null,
    moved = false;
  const under = (px, py) => (hit ? hit(px, py, held) : ctx.pick(px, py, spots(), 0.13)),
    beside = (one, px, py) => {
      const p = ctx.project(one.at);
      return Math.hypot(p.x - px, p.y - py) > 38;
    };
  const put = (spot) => {
    const thing = held,
      one = g ?? lift(thing);
    g = null;
    if (give(thing, spot, one)) held = null;
    else back(thing, one);
  };
  return {
    down(px, py) {
      const near = ctx.pick(px, py, things(), 0.13),
        spot = held && under(px, py),
        // With something in his hand, a place counts more than another thing close by.
        one = near && hit && spot && beside(near, px, py) ? null : near;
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
      const spot = under(...now);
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
