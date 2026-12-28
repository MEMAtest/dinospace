import { V, row } from '../../carnival/acts/actTools.js';
import { makeSet } from '../../jobs/jobKit.js';
import { putAlien } from './campKit.js';
import { CAMP_SAY, asks } from './campWords.js';

// A few aliens stand in a row. Who is it? Askia listens to what one looks like, Amari reads their names.
// Amari's friends fly home one after the other.
export function whoJob(ctx, plan, lend, kept = 0) {
  const { all, asks: list } = plan.who,
    named = Boolean(all[0].name),
    set = makeSet(),
    // On an upright screen four of them stand two by two.
    two = ctx.tall && all.length > 3,
    front = two ? 2 : all.length,
    gap = two ? 3 : ctx.tall ? 2.25 : 3,
    tall = two ? 0.95 : ctx.tall ? 0.85 : 1.05,
    spots = [...row(front, gap).map((x) => [x, 0, 1.6]), ...row(all.length - front, gap).map((x) => [x, 2.7, -2])];
  if (two) ctx.put((k, g) => k.box(g, gap * 2 + 0.2, 2.7, 2.4, '#7d6cc9', 0, 1.35, -2, 0.12));
  let n = kept,
    wait = false,
    over = false;
  const them = all.map((one, i) => {
    const [x, y, z] = spots[i],
      // Further away everything looks smaller: the ones behind are made bigger, so that the biggest is the biggest.
      big = tall * one.big * (z < 0 ? 1.2 : 1),
      g = set.own(putAlien(ctx, one, [x, y, z], big)),
      card = one.name ? lend.card(one.name, [x, y + 0.42, z + 1.25], two || !ctx.tall ? 1.9 : 1.7) : null;
    if (card) ctx.box.add(card);
    // From his boots to his horns, all of him can be touched.
    const parts = [0.35, 1.35, 2.5].map((up) => V(x, y + up * big, z + 0.5));
    return { ...one, g, card, x, y, z, at: parts[1], parts, head: V(x, y + 2.2 * big, z + 0.5), gone: false };
  });
  const here = () => them.filter((one) => !one.gone),
    asked = () => them[list[n]?.i],
    line = () => asks(asked(), list[n].by);
  const away = (one) => {
    one.gone = true;
    if (one.card) one.card.visible = false;
  };
  if (named)
    list.slice(0, n).forEach(({ i }) => {
      away(them[i]);
      them[i].g.visible = false;
    });
  function choose(one) {
    if (wait || over) return;
    if (one !== asked()) {
      ctx.sfx('boing');
      ctx.hop(one.g, 0.25);
      ctx.missed(line());
      return;
    }
    wait = true;
    ctx.sfx('sparkle');
    ctx.burst(V(one.x, one.y + 2.6, one.z + 0.6), 20, { speed: 4 });
    ctx.hop(one.g, 0.8, 0.4);
    const last = n + 1 >= list.length;
    if (named && !last)
      ctx.later(1.1, () => {
        away(one);
        ctx.sfx('whoosh');
        ctx.go(one.g, [one.x * 0.4, 12, one.z - 6], 1, { arc: 0, big: 0.2, then: () => (one.g.visible = false) });
      });
    if (last) {
      over = true;
      ctx.closing = true;
      ctx.later(1, () => {
        ctx.sfx('success');
        here().forEach(({ g }, i) => {
          for (let j = 0; j < 3; j += 1) ctx.later(i * 0.12 + j * 0.4, () => ctx.hop(g, 0.7));
        });
      });
      ctx.later(2.6, () => ctx.finish(CAMP_SAY.whoDone));
      return;
    }
    ctx.later(named ? 2.1 : 1.3, () => {
      n += 1;
      wait = false;
      ctx.say(line());
    });
  }
  const open = () => !wait && !over,
    edge = Math.max(...spots.map(([x]) => x)) + (ctx.tall ? 1.15 : 1.45);
  return {
    look: { x0: -edge, x1: edge, y1: two ? 6 : 3.9, z: 3.2, back: two ? -2 : 1.2, lean: 0.24 },
    ask: () => (n ? [line()] : [CAMP_SAY.who, line()]),
    again: () => [line()],
    down(px, py) {
      const card = (one) => (one.card ? [V(one.x, one.y + 0.42, one.z + 1.25)] : []),
        near = open() ? here().flatMap((one) => [...one.parts, ...card(one)].map((at) => ({ one, at }))) : [],
        hit = ctx.pick(px, py, near, 0.16);
      if (hit) choose(hit.one);
      return Boolean(hit);
    },
    step: () => open() && choose(asked()),
    // The hand never covers a name.
    targets: () => (open() ? [ctx.project(named ? asked().head : asked().at)] : []),
    keep: () => Math.min(wait ? n + 1 : n, list.length - 1),
    state: () => ({ n, asked: asked()?.name ?? list[n]?.by ?? null, over, wait }),
    tick(dt, clock) {
      if (ctx.reduced) return;
      here().forEach((one, i) => {
        if (!ctx.moving(one.g)) one.g.rotation.y = Math.sin(clock * 1.5 + i * 1.3) * 0.16;
      });
    },
  };
}
