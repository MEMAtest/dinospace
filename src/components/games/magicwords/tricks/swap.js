import { Group } from 'three';
import { V, row } from '../../carnival/acts/actTools.js';
import { cheer, makeRounds } from './trickBits.js';
import { TRICK_SAY, nowItIs, turnInto } from './trickWords.js';

const COLOURS = ['#ff8a5c', '#4fb4ff', '#6fd16a'],
  SIDE = 1.5;

// The cat stands on the magic table, and its word stands in front of it. One other letter, and it is a hat.
export function swapTrick(ctx, plan, lend, kept) {
  const { little } = plan,
    many = Math.max(...plan.rounds.map(({ choices }) => choices.length)),
    front = 3.9,
    table = [ctx.tall ? -1.35 : -2.1, 1.72, -1.9],
    dream = ctx.tall ? V(1.6, 3.2, -2.1) : V(2.1, 3.1, -2),
    xs = row(3, SIDE + 0.12);
  let round = null,
    phase = 'pick', // find (which letter goes?), pick (which one comes?)
    him = null,
    blocks = [],
    stones = [];
  ctx.put(
    (k, g) => {
      k.drum(g, 1.35, 1.1, 0.24, '#8d5cf6', 0, 1.6, 0, 34);
      k.drum(g, 0.34, 0.7, 1.5, '#6d3bd1', 0, 0.75, 0, 20);
      for (let i = 0; i < 9; i += 1)
        k.ball(g, 0.1, k.paint('#ffe04a', true), Math.cos(i * 0.7) * 1.3, 1.62, Math.sin(i * 0.7) * 1.3);
    },
    table[0],
    0,
    table[2],
  );
  function block(letter, i) {
    const g = new Group();
    g.add(ctx.model((k, b) => k.box(b, SIDE, SIDE, SIDE * 0.7, COLOURS[i], 0, SIDE / 2, 0, 0.16)));
    g.add(ctx.model((k, b) => k.box(b, SIDE * 0.8, SIDE * 0.8, 0.05, k.paint('#fdfbff', true), 0, SIDE / 2, SIDE * 0.35, 0.1)));
    const l = lend.letter(letter);
    l.position.set(0, SIDE / 2, SIDE * 0.35 + 0.04);
    l.scale.setScalar(SIDE * 0.86);
    g.add(l);
    g.position.set(xs[i], 0, 1);
    ctx.box.add(rounds.own(g));
    return { letter, i, g, at: V(xs[i], SIDE / 2, 1.5) };
  }
  // The place is empty now, and the letters which could go there come up.
  function offer() {
    phase = 'pick';
    const gap = ctx.tall ? Math.min(1.75, 6 / many) : 1.9,
      big = Math.min(1, gap / 1.75);
    stones = row(round.choices.length, gap).map((x, i) => {
      const letter = round.choices[i],
        g = new Group();
      g.add(
        ctx.model((k, b) => {
          k.drum(b, 0.76, 0.82, 0.3, '#ffcf2e', 0, 0.15, 0, 34);
          k.drum(b, 0.66, 0.66, 0.05, '#fffbe6', 0, 0.31, 0, 34);
        }),
      );
      const l = lend.letter(letter);
      l.position.set(0, 0.35, 0);
      l.rotation.x = -Math.PI / 2;
      l.scale.setScalar(1.24);
      g.add(l);
      g.rotation.x = 0.55; // turned a little towards him
      g.position.set(x, 0.3, front);
      g.scale.setScalar(big);
      ctx.box.add(rounds.own(g));
      ctx.hop(g, 0.4);
      return { letter, x, g, at: V(x, 0.5, front) };
    });
  }
  function away(one) {
    ctx.go(one.g, [one.g.position.x, 6, -3], 0.55, { arc: 1, big: 0.1, then: () => rounds.drop(one.g) });
    blocks = blocks.filter((other) => other !== one);
  }
  const rounds = makeRounds(ctx, plan, {
    kept,
    line: () => ask(),
    // `had`: he has found the letter that goes.
    begin(one, n, had) {
      round = one;
      stones = [];
      him = rounds.own(lend.thing(one.from));
      him.position.set(...table);
      ctx.box.add(him);
      // What it shall become floats in a bubble.
      const wish = rounds.own(lend.thing(one.to)),
        round3 = rounds.own(lend.bubble());
      wish.position.copy(dream).setY(dream.y - 0.62);
      wish.scale.setScalar(0.82);
      round3.position.copy(dream);
      round3.scale.setScalar(1.42);
      ctx.box.add(wish, round3);
      blocks = [...one.from].map(block);
      phase = one.find && had !== 'pick' ? 'find' : 'pick';
      if (phase === 'find') return;
      const gone = blocks[one.at];
      rounds.drop(gone.g);
      blocks = blocks.filter((other) => other !== gone);
      offer();
    },
  });
  const ask = () => [turnInto(round.from, round.to), ...(phase === 'find' ? [TRICK_SAY.swapFind] : [])];
  // The empty place glows.
  const hole = ctx.put((k, g) => k.box(g, SIDE, 0.08, SIDE * 0.7, k.paint('#fff3a0', true), 0, 0.05, 0, 0.03), 0, 0, 1);
  function find(one) {
    if (one.i !== round.at) {
      ctx.sfx('boing');
      ctx.hop(one.g, 0.25);
      ctx.missed(TRICK_SAY.swapStay);
      return;
    }
    rounds.wait();
    ctx.sfx('whoosh');
    away(one);
    ctx.later(0.6, () => {
      offer();
      rounds.wait(false);
      ctx.say(TRICK_SAY.swapPick);
    });
  }
  function pick(one) {
    if (one.letter !== round.to[round.at]) {
      ctx.sfx('boing');
      ctx.hop(one.g, 0.25);
      ctx.missed(TRICK_SAY.swapNo);
      return;
    }
    rounds.wait();
    ctx.sfx('pop');
    const x = xs[round.at];
    ctx.go(one.g, [x, SIDE / 2, 1.2], 0.45, {
      arc: 1.4,
      then() {
        rounds.drop(one.g);
        stones = stones.filter((other) => other !== one);
        stones.forEach(({ g }) => rounds.drop(g));
        stones = [];
        const b = block(one.letter, round.at);
        blocks.push(b);
        ctx.sfx('clack');
        blocks.forEach(({ g, i }) => ctx.later(i * 0.12, () => ctx.hop(g, 0.4)));
        ctx.later(0.55, turn);
      },
    });
  }
  function turn() {
    ctx.sfx('sparkle');
    ctx.burst(V(table[0], 2.8, table[2] + 1), 40, { speed: 6 });
    rounds.drop(him);
    him = rounds.own(lend.thing(round.to));
    him.position.set(...table);
    ctx.box.add(him);
    cheer(ctx, him, 3);
    ctx.say(nowItIs(round.to));
    ctx.later(0.5, () => ctx.sfx('success'));
    rounds.won(3);
  }
  rounds.put();
  const right = () =>
      phase === 'find' ? blocks.find(({ i }) => i === round.at) : stones.find(({ letter }) => letter === round.to[round.at]),
    edge = ctx.tall ? 3.15 : 4.3;
  return {
    look: { x0: -edge, x1: edge, y1: ctx.tall ? 4.7 : 4.4, z: front + 0.9, back: -1.7, lean: ctx.tall ? 0.36 : 0.3 },
    ask,
    down(px, py) {
      if (!rounds.open()) return false;
      const hit = ctx.pick(px, py, phase === 'find' ? blocks : stones, 0.15);
      if (hit) (phase === 'find' ? find : pick)(hit);
      return Boolean(hit);
    },
    step: () => rounds.open() && (phase === 'find' ? find : pick)(right()),
    targets: () => (rounds.open() && right() ? [ctx.project(right().at)] : []),
    keep: () => rounds.keep(phase),
    state: () => ({ ...rounds.state(phase === 'find' ? 0 : 1), little, from: round.from, to: round.to }),
    tick(dt, clock) {
      hole.visible = phase === 'pick' && blocks.length < 3;
      hole.position.x = xs[round.at];
      hole.scale.setScalar(ctx.reduced ? 1 : 1 + Math.sin(clock * 5) * 0.04);
      if (him) ctx.swing(him, clock, 1);
    },
  };
}
