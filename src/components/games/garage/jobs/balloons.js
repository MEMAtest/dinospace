import { V, row } from '../../carnival/acts/actTools.js';
import { cheer, touched } from '../../jobs/jobKit.js';
import { makeRounds } from '../../jobs/rounds.js';
import { factsOf } from '../garagePlan.js';
import { JOB_SAY, teach } from './jobWords.js';

const balloon = (colour) => (k, g) => {
  k.egg(g, colour, [0, 1.75, 0], [1.1, 1.32, 1.1]);
  k.egg(g, '#ffffff', [-0.24, 2.05, 0.42], [0.18, 0.3, 0.1]);
  k.cone(g, 0.1, 0.16, colour, 0, 1.05, 0, 12);
  k.limb(g, '#ffffff', [0, 1.02, 0], [0, 0, 0], 0.018);
};
const stump = (k, g) => {
  k.drum(g, 0.86, 0.95, 0.34, '#ffffff', 0, 0.17, 0, 30);
  k.drum(g, 0.78, 0.78, 0.05, '#ffcf2e', 0, 0.36, 0, 30);
};

// A balloon for every friend: he hears which colour, and who gets it.
export function balloonsJob(ctx, plan, lend, kept) {
  const many = Math.max(...plan.rounds.map(({ friends }) => friends.length)),
    tints = Math.max(...plan.rounds.map(({ colours }) => colours.length)),
    gap = ctx.tall ? (many > 3 ? 1.95 : 2.3) : 2.5,
    high = 2.15, // the friends stand on a stage behind the balloons
    spots = (n) => row(n, gap).map((x) => [x, high, -1.4]),
    edge = Math.max(((many - 1) * gap) / 2, ((tints - 1) * gap) / 2) + 1.25;
  ctx.put((k, g) => {
    k.box(g, edge * 2 + 0.6, high - 0.3, 2.4, '#ff9f6b', 0, (high - 0.3) / 2, -1.4, 0.12);
    k.box(g, edge * 2 + 0.7, 0.12, 2.5, '#ffd9a8', 0, high - 0.32, -1.4, 0.05);
  });
  let round = null,
    them = [],
    air = [],
    held = null, // the balloon that he has chosen
    who = null, // the friend, if he chose the friend first
    slips = 0;
  const colourFirst = () => [JOB_SAY.colour, ...teach(round.colour, lend.met)],
    whoNext = (also) => [JOB_SAY.who, ...teach(round.who, lend.met, also)],
    want = () => {
      if (round.both && !held && !who) return [...colourFirst(), ...whoNext([round.colour])];
      return held ? whoNext() : colourFirst();
    };
  const rounds = makeRounds(ctx, plan, {
    kept,
    done: JOB_SAY.done,
    line: want,
    begin(one, _n, had) {
      round = one;
      held = null;
      who = null;
      slips = 0;
      them = one.friends.map((word, i) => {
        const [x, y, z] = spots(one.friends.length)[i];
        rounds.own(ctx.put(stump, x, y - 0.32, z, null, 0.95));
        const g = rounds.own(lend.friend(word));
        g.position.set(x, y + 0.05, z);
        ctx.box.add(g);
        ctx.hop(g, 0.35);
        return { word, g, x, y, z, at: V(x, y + 0.8, z + 0.2) };
      });
      air = one.colours.map((word, i) => {
        const x = row(one.colours.length, gap)[i],
          g = rounds.own(ctx.put(balloon(factsOf(word).hex), x, -0.5, 2.7, null, 0.9));
        return { word, g, x, y: -0.5, z: 2.7, i, at: V(x, 1.1, 2.7) };
      });
      if (had?.held) {
        held = air.find((balloon) => balloon.word === one.colour);
        held.g.position.set(held.x, -0.42, 3.5);
      }
      if (had?.who) who = them.find(({ word }) => word === one.who);
    },
  });
  function no(word) {
    slips += 1;
    lend.heard(word, false);
    ctx.sfx('boing');
    ctx.missed([JOB_SAY.balloonNo, ...lend.again(word)]);
  }
  function takeBalloon(one) {
    if (one.word !== round.colour) {
      ctx.hop(one.g, 0.3);
      no(round.colour);
      return;
    }
    lend.heard(one.word, true);
    held = one;
    ctx.sfx('pop');
    if (who) {
      give();
      return;
    }
    // It comes to the front and waits.
    ctx.go(one.g, [one.x, -0.42, 3.5], 0.3, { big: 1.12 });
    if (round.both) ctx.tell(lend.de(one.word));
    else ctx.say(lend.de(one.word), ...whoNext());
  }
  function takeFriend(one) {
    // First the colour: with nothing to give, a friend only says hello.
    if (!held && !round.both) {
      ctx.sfx('pop');
      ctx.hop(one.g, 0.4);
      ctx.say(...colourFirst());
      return true;
    }
    if (one.word !== round.who) {
      ctx.hop(one.g, 0.25);
      no(round.who);
      return true;
    }
    lend.heard(one.word, true);
    who = one;
    ctx.hop(one.g, 0.5);
    if (held) give();
    else {
      ctx.sfx('pop');
      ctx.say(lend.de(one.word), ...colourFirst());
    }
    return true;
  }
  function give() {
    rounds.wait();
    ctx.sfx('success');
    ctx.tell(lend.de(round.who), lend.de(round.colour));
    ctx.go(held.g, [who.x + 0.62, who.y + 0.5, who.z + 0.25], 0.7, {
      arc: 0.8,
      big: 0.9,
      then() {
        ctx.burst(V(who.x, who.y + 2, who.z + 0.5), 24, { speed: 4 });
        cheer(ctx, who.g, 3);
      },
    });
    rounds.won(3);
  }
  rounds.put();
  const right = () => (held ? them.find((one) => one.word === round.who) : air.find((one) => one.word === round.colour));
  return {
    look: { x0: -edge, x1: edge, y1: high + 2.9, z: 3.5, back: -1.6, lean: 0.24 },
    ask: () => [...(rounds.n() ? [] : [JOB_SAY.balloons]), ...want()],
    again: want,
    down(px, py) {
      if (!rounds.open()) return false;
      const hit = touched(ctx, px, py, [...air.filter((one) => one !== held), ...them.filter((one) => one !== who)], 0.15);
      if (!hit) return false;
      if (!air.includes(hit)) return takeFriend(hit);
      if (held) return false;
      takeBalloon(hit);
      return true;
    },
    step: () => rounds.open() && (held ? takeFriend(right()) : takeBalloon(right())),
    targets: () => (rounds.open() ? [ctx.project(right().at)] : []),
    keep: () => rounds.keep({ held: Boolean(held), who: Boolean(who) }, true),
    state: () => ({ ...rounds.state((held ? 1 : 0) + (who ? 2 : 0)), colour: round.colour, who: round.who, slips }),
    tick(dt, clock) {
      if (ctx.reduced) return;
      air.forEach(({ g, i }) => (g.rotation.z = Math.sin(clock * 1.4 + i * 1.7) * 0.06));
    },
  };
}
