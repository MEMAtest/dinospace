import { Group } from 'three';
import { V, row } from '../../carnival/acts/actTools.js';
import { spellLine } from '../spellWords.js';
import { cheer, makeRounds } from './trickBits.js';
import { TRICK_SAY } from './trickWords.js';

// A friend wants to go over the water. The stones carry letters: only the ones of the word hold him.
export function hopTrick(ctx, plan, lend, kept) {
  const longest = Math.max(...plan.rounds.map(({ word }) => word.length)),
    lanes = Math.max(...plan.rounds.map(({ steps }) => steps[0].length)),
    // On an upright screen the way goes up, on a wide one it goes across.
    up = ctx.tall,
    along = up ? 1.85 : 2.15,
    across = up ? 2.05 : 1.75,
    half = (longest * along) / 2,
    shore = half + 1.25,
    wide = (lanes * across) / 2 + 0.7,
    place = (a, b, y = 0) => (up ? [b, y, -a] : [a, y, b]);
  ctx.put((k, g) => {
    const [w, d] = up ? [40, half * 2 + 0.5] : [half * 2 + 0.5, 40];
    k.box(g, w, 0.1, d, '#4fb8ff', 0, 0, 0, 0.02);
    for (let i = 0; i < 16; i += 1) {
      const a = (((i * 7) % 16) / 16 - 0.5) * half * 1.8,
        b = (((i * 11) % 16) / 16 - 0.5) * 17,
        [x, , z] = place(a, b);
      k.egg(g, '#9bdcff', [x, 0.06, z], [0.9, 0.02, 0.14]);
    }
    for (const s of [-1, 1]) {
      const [x, , z] = place(s * (half + 0.45), 0),
        [bw, bd] = up ? [40, 0.5] : [0.5, 40];
      k.box(g, bw, 0.16, bd, '#f0dca0', x, 0.02, z, 0.05);
    }
  });
  let round = null,
    at = 0,
    him = null,
    goal = null,
    stones = [],
    sunk = null;
  const here = () => (at ? stones.find((one) => one.step === at - 1 && one.right) : null),
    start = place(-shore, 0, 0.05);
  const rounds = makeRounds(ctx, plan, {
    kept,
    line: () => ask(),
    // `had`: so many letters he had hopped already.
    begin(one, n, had) {
      round = one;
      at = had ?? 0;
      sunk = null;
      const first = -((one.word.length - 1) / 2) * along;
      stones = one.steps.flatMap((letters, step) =>
        row(letters.length, across).map((b, i) => {
          const g = new Group(),
            l = lend.letter(letters[i]),
            [x, y, z] = place(first + step * along, b, 0.04);
          g.add(
            ctx.model((k, s) => {
              k.drum(s, 0.72, 0.82, 0.3, '#8f9bb5', 0, 0.1, 0, 26);
              k.drum(s, 0.68, 0.7, 0.05, '#f4f7ff', 0, 0.27, 0, 26);
            }),
          );
          l.rotation.x = -Math.PI / 2;
          l.position.y = 0.31;
          l.scale.setScalar(1.24);
          g.add(l);
          g.position.set(x, y, z);
          ctx.box.add(rounds.own(g));
          return {
            g,
            step,
            letter: letters[i],
            right: letters[i] === one.word[step],
            home: [x, y, z],
            at: V(x, 0.3, z),
            gone: false,
          };
        }),
      );
      const on = here();
      him = rounds.own(ctx.friend(one.who, ...(on ? [on.home[0], 0.32, on.home[2]] : start), 0.92));
      goal = rounds.own(lend.thing(one.word));
      goal.position.set(...place(shore + 0.35, 0, 0.05));
      goal.scale.setScalar(up ? 1 : 1.1);
      ctx.box.add(goal);
      if (one.show) {
        const c = rounds.own(lend.card(one.word));
        c.scale.set(...(up ? [3.4, 0.85, 1] : [4.4, 1.1, 1]));
        c.position.set(...(up ? [0, 3, -shore - 0.6] : [0, 1.7, -wide - 0.9]));
        c.rotation.x = -0.7; // it looks up at him
        ctx.box.add(c);
      }
    },
  });
  const ask = () => [...(rounds.n() || at ? [] : [TRICK_SAY.hop]), spellLine(round.word)];
  const choices = () => stones.filter((one) => one.step === at && !one.gone);
  function hopTo(one) {
    rounds.wait();
    ctx.sfx('jump');
    const on = [one.home[0], 0.32, one.home[2]];
    ctx.go(him, on, 0.42, {
      arc: 1.1,
      then() {
        if (one.right) {
          ctx.sfx('pop');
          ctx.burst(V(one.home[0], 0.6, one.home[2]), 8, { speed: 2.6 });
          at += 1;
          if (at === round.word.length) arrive();
          else rounds.wait(false);
          return;
        }
        // The wrong stone goes under, and he jumps back.
        one.gone = true;
        sunk = one;
        ctx.sfx('splash');
        ctx.burst(V(one.home[0], 0.4, one.home[2]), 22, { speed: 4, colours: ['#ffffff', '#9bdcff', '#4fb8ff'] });
        ctx.go(one.g, [one.home[0], -1, one.home[2]], 0.5);
        const back = here();
        ctx.go(him, back ? [back.home[0], 0.32, back.home[2]] : start, 0.5, { arc: 1.4, then: () => rounds.wait(false) });
        ctx.missed(TRICK_SAY.hopNo);
      },
    });
  }
  function arrive() {
    ctx.later(0.2, () => {
      ctx.go(him, place(shore, up ? 1.5 : -1.35, 0.05), 0.5, { arc: 1.3 });
      ctx.sfx('jump');
    });
    ctx.later(0.8, () => {
      ctx.sfx('success');
      ctx.burst(V(...place(shore, 0, 1.8)), 34, { speed: 5 });
      cheer(ctx, him, 3);
      cheer(ctx, goal, 3);
    });
    rounds.won(2.8);
  }
  rounds.put();
  const right = () => stones.find((one) => one.step === at && one.right);
  return {
    look: up
      ? { x0: -wide, x1: wide, y1: 2.6, z: shore + 0.9, back: -shore - 0.4, lean: 0.92 }
      : { x0: -shore - 1, x1: shore + 1.4, y1: plan.little ? 3 : 1.6, z: wide + 0.2, back: -wide, lean: 0.86 },
    ask,
    again: () => [spellLine(round.word)],
    down(px, py) {
      if (!rounds.open()) return false;
      const hit = ctx.pick(px, py, choices(), 0.13);
      if (hit) hopTo(hit);
      return Boolean(hit);
    },
    step: () => rounds.open() && hopTo(right()),
    targets: () => (rounds.open() && right() ? [ctx.project(right().at)] : []),
    keep: () => rounds.keep(at),
    state: () => ({ ...rounds.state(at), word: round.word, sunk: sunk?.letter ?? null }),
    tick(dt, clock) {
      ctx.swing(him, clock, 1);
      stones.forEach((one, i) => {
        if (one.gone || ctx.moving(one.g)) return;
        // The next stones come up out of the water, the others lie deeper.
        const next = one.step === at && rounds.open(),
          want = one.step < at ? 0.04 : next ? 0.14 + (ctx.reduced ? 0 : Math.sin(clock * 4 + i) * 0.05) : -0.08;
        one.g.position.y += (want - one.g.position.y) * Math.min(1, dt * 8);
        const big = next ? 1.1 : 0.94;
        one.g.scale.setScalar(one.g.scale.x + (big - one.g.scale.x) * Math.min(1, dt * 8));
      });
    },
  };
}
