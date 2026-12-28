import { V, row } from '../../carnival/acts/actTools.js';
import { smooth } from '../../dinos/stage.js';
import { cheer, makeRounds } from './showBits.js';
import { SHOW_SAY, whereIs, thereIs, thatIs } from './showWords.js';

const COLOURS = ['#ff5a5f', '#3d8bfd', '#22b573'],
  UP = 2.1; // how high a cup is lifted
const PACE = { little: [0.95, 0.8, 0.68], big: [0.62, 0.52, 0.43] };
const cup = (colour) => (k, g) => {
  k.drum(g, 0.72, 0.98, 1.78, colour, 0, 0.89, 0, 34);
  k.drum(g, 1.03, 1.03, 0.16, '#fff6dc', 0, 0.09, 0, 34);
  k.drum(g, 0.85, 0.89, 0.2, '#fff6dc', 0, 0.95, 0, 34);
  k.drum(g, 0.66, 0.72, 0.1, '#fff6dc', 0, 1.8, 0, 34);
};

// Somebody hides under a cup, the cups change places, and he says where his friend is now.
export function cupsTrick(ctx, plan, _house, kept = 0) {
  const { little, level } = plan,
    pace = PACE[little ? 'little' : 'big'][level],
    many = plan.rounds[0].many,
    xs = row(many, many > 3 && ctx.tall ? 2.15 : 2.5);
  let round = null,
    phase = 'bell', // bell, mix, ask, wait
    cups = [],
    swaps = [],
    now = null;
  const show = makeRounds(ctx, plan, {
    at: [0, 3.3],
    kept,
    begin(one) {
      round = one;
      phase = 'bell';
      swaps = [...one.swaps];
      now = null;
      cups = xs.map((x, i) => {
        const who = one.hidden.find(({ at }) => at === i)?.id ?? null,
          friend = who && show.own(ctx.friend(who, x, 0, 0, 0.84)),
          // For the little one the first cups have colours of their own.
          g = show.own(ctx.put(cup(little && !level ? COLOURS[i] : COLOURS[0]), x, who ? UP : 0, 0));
        return { who, friend, g, spot: i, x, z: 0, tried: false };
      });
    },
    rung() {
      phase = 'mix';
      ctx.sfx('whoosh');
      cups.forEach((one) => one.g.position.y > 0 && ctx.go(one.g, [one.x, 0, 0], 0.45));
      ctx.later(0.9, next);
    },
  });
  function next() {
    const pair = swaps.shift();
    if (!pair) {
      phase = 'ask';
      ctx.say(whereIs(round.ask));
      return;
    }
    now = { a: cups.find((one) => one.spot === pair[0]), b: cups.find((one) => one.spot === pair[1]), t: 0 };
    ctx.sfx('swish');
  }
  function choose(one) {
    if (phase !== 'ask' || one.tried) return;
    phase = 'wait';
    ctx.sfx('pop');
    ctx.go(one.g, [one.x, UP, 0], 0.35);
    if (one.who === round.ask) {
      ctx.later(0.35, () => {
        ctx.sfx('success');
        ctx.say(thereIs(one.who));
        ctx.burst(V(one.x, 1.6, 0.6), 18, { speed: 4 });
        cheer(ctx, one.friend);
        cups.filter((other) => other !== one).forEach((other) => ctx.go(other.g, [other.x, UP, 0], 0.4));
      });
      show.won(2.6);
      return;
    }
    ctx.later(0.4, () => ctx.missed(one.who ? thatIs(one.who) : SHOW_SAY.cupsNo));
    ctx.later(1.5, () => {
      // An empty cup stays up, so that he does not look there again.
      one.tried = true;
      ctx.go(one.g, [one.x, UP * 0.8, 0], 0.3);
      phase = 'ask';
    });
  }
  show.put(true);
  const all = () => cups.filter((one) => !one.tried).map((one) => ({ one, at: V(one.x, 0.9, one.z + 0.7) })),
    right = () => cups.find((one) => one.who === round.ask);
  const edge = xs.at(-1) + 1.2;
  return {
    look: { x0: -edge, x1: edge, y1: 4.2, z: 4, back: 0, lean: 0.6 },
    ask: () => (show.waits() ? [show.n() ? SHOW_SAY.more : SHOW_SAY.cups] : [whereIs(round.ask)]),
    down(px, py) {
      if (show.waits()) return show.hello(px, py, cups.filter(({ friend }) => friend).map(({ friend, x }) => ({ g: friend, at: V(x, 0.8, 0) }))); // prettier-ignore
      const hit = ctx.pick(px, py, all(), 0.17);
      if (hit) choose(hit.one);
      return Boolean(hit);
    },
    step: () => (show.waits() ? show.ring() : phase === 'ask' && choose(right())),
    targets: () =>
      show.waits() ? [ctx.project(show.bellAt)] : phase === 'ask' ? [ctx.project(V(right().x, 0.9, right().z + 0.7))] : [],
    keep: () => show.n(),
    state: () => ({
      phase,
      round: show.n() + (show.over() ? 1 : 0),
      over: show.over(),
      who: phase === 'ask' ? round.ask : null,
      spots: cups.map(({ who, x }) => ({ who, x })),
    }),
    tick(dt, clock) {
      show.tick(dt, clock);
      if (now) {
        const { a, b } = now;
        now.t = Math.min(1, now.t + dt / pace);
        const s = smooth(now.t),
          mid = (xs[a.spot] + xs[b.spot]) / 2,
          half = (xs[a.spot] - xs[b.spot]) / 2,
          deep = 0.7 + Math.abs(half) * 0.35;
        // One goes round the front, the other round the back.
        [a.x, a.z] = [mid + Math.cos(s * Math.PI) * half, Math.sin(s * Math.PI) * deep];
        [b.x, b.z] = [mid - Math.cos(s * Math.PI) * half, -Math.sin(s * Math.PI) * deep];
        for (const one of [a, b]) one.g.position.set(one.x, 0, one.z);
        if (now.t >= 1) {
          [a.spot, b.spot] = [b.spot, a.spot];
          now = null;
          ctx.later(0.12, next);
        }
      }
      cups.forEach((one, i) => {
        // A lifted cup is tipped, as if somebody held it.
        one.g.rotation.z = Math.min(1, one.g.position.y / UP) * -0.16;
        if (!one.friend) return;
        one.friend.visible = one.g.position.y > 0.1;
        if (!ctx.moving(one.friend)) one.friend.position.set(one.x, 0, one.z);
        ctx.swing(one.friend, clock + i, 1, phase === 'wait' && one.who === round.ask);
      });
    },
  };
}
