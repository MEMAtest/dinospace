import { Group, Vector3 } from 'three';
import { V } from '../../carnival/acts/actTools.js';
import { smooth } from '../../dinos/stage.js';
import { makeRounds } from '../../jobs/rounds.js';
import { WAYS, placesOf, turned } from './jobPlan.js';
import { JOB_SAY, teach } from './jobWords.js';
import { D, place } from './townModels.js';

const R = 2.7, // from the middle of a crossing to where he waits
  START = 1.6, // where the car stands on the stage
  STREETS = 5,
  PACE = 1.9; // seconds from crossing to crossing
const TURN = { Links: 1, Geradeaus: 0, Rechts: -1 };

const arrow = (k, g) => {
  k.drum(g, 0.95, 0.95, 0.12, '#ffffff', 0, 0.06, 0, 34);
  k.drum(g, 0.82, 0.82, 0.05, '#2f86ff', 0, 0.13, 0, 34);
  k.box(g, 0.26, 0.05, 0.62, '#ffffff', 0, 0.17, 0.2, 0.02);
  k.drum(g, 0.44, 0.44, 0.05, '#ffffff', 0, 0.17, -0.26, 3).rotation.y = Math.PI;
};
const fence = (k, g) => {
  for (const x of [-1.1, 1.1]) k.box(g, 0.16, 0.9, 0.16, '#8a94b8', x, 0.45, 0, 0.03);
  for (let i = 0; i < 6; i += 1) k.box(g, 0.44, 0.4, 0.12, i % 2 ? '#ffffff' : '#ef3b45', -1.1 + i * 0.44, 0.72, 0, 0.02);
};
// Which way the car looks, as an angle.
const angle = (look) => (look * Math.PI) / 2;

// He is the driver. A voice says links, rechts or geradeaus, and the town turns round him.
export function driveJob(ctx, plan, lend, kept) {
  const world = new Group(),
    streets = lend.town(STREETS),
    car = lend.car();
  world.add(streets);
  ctx.box.add(world, car);
  car.rotation.y = Math.PI / 2;
  car.position.set(0, 0.03, START);
  let round = null,
    ways = [],
    signs = [],
    pose = null, // where he stands: { x, z, turn }
    trip = null,
    leg = 0, // so many crossings behind him
    look = 0,
    goal = null,
    slips = 0,
    shake = 0;
  const show = () => {
    const { x, z, turn } = pose;
    world.rotation.y = -turn;
    world.position
      .set(x, 0, z)
      .applyAxisAngle(new Vector3(0, 1, 0), -turn)
      .negate();
    world.position.z += START;
  };
  const group = () => {
      const from = leg - (leg % round.at);
      return round.ways.slice(from, from + round.at);
    },
    word = () => round.ways[leg],
    want = () => {
      const all = group();
      return [JOB_SAY.way, ...all.flatMap((one, i) => teach(one, lend.met, all.slice(0, i)))];
    },
    where = () => [JOB_SAY.where, ...teach(round.to, lend.met)];
  const rounds = makeRounds(ctx, plan, {
    kept,
    done: JOB_SAY.done,
    line: () => [...where(), ...want()],
    begin(one, _n, had) {
      round = one;
      leg = had?.leg ?? 0;
      const before = one.ways.slice(0, leg),
        [cx, cz] = placesOf(before).at(-1);
      look = before.reduce(turned, 0);
      slips = 0;
      trip = null;
      // On the near side of the crossing, the way he came.
      pose = { x: cx * D + Math.sin(angle(look)) * R, z: cz * D + Math.cos(angle(look)) * R, turn: angle(look) };
      show();
      // The goal stands right in the last crossing.
      const [gx, gz] = placesOf(one.ways).at(-1),
        end = one.ways.reduce(turned, 0);
      goal = rounds.own(ctx.model(place(one.to)));
      goal.position.set(gx * D, 0, gz * D);
      goal.rotation.y = angle(end);
      goal.scale.setScalar(1.05);
      world.add(goal);
      put();
    },
  });
  // The arrows of this crossing. A way that is closed has a fence.
  function put() {
    signs.forEach(({ g }) => rounds.drop(g));
    signs = WAYS.map((way) => {
      const at = way === 'Links' ? [-3.7, 0.1, START - R] : way === 'Rechts' ? [3.7, 0.1, START - R] : [0, 0.1, START - R - 3.7],
        open = round.open[leg].includes(way),
        g = rounds.own(ctx.put(open ? arrow : fence, ...at, open ? TURN[way] * (Math.PI / 2) : (TURN[way] * Math.PI) / 2));
      if (open) ctx.hop(g, 0.5);
      return { way, g, open, at: V(at[0], 0.4, at[2]) };
    });
    ways = signs.filter((one) => one.open);
  }
  function go(way) {
    rounds.wait();
    if (way !== word()) {
      slips += 1;
      shake = 0.5;
      lend.heard(word(), false);
      ctx.sfx('boing');
      ctx.missed([JOB_SAY.driveNo, ...lend.again(word())]);
      ctx.later(0.7, () => rounds.wait(false));
      return;
    }
    lend.heard(way, true);
    ctx.sfx('success');
    ctx.tell(lend.de(way));
    signs.forEach(({ g }) => rounds.drop(g));
    signs = [];
    // While he drives nothing is laid out again.
    ctx.later(PACE + 0.2, () => {});
    trip = { way, t: 0, x: pose.x, z: pose.z, turn: angle(look) };
    ctx.sfx('whoosh');
  }
  // Round the corner, and then on to the next crossing.
  function drive(dt) {
    const side = TURN[trip.way],
      corner = side ? (Math.PI / 2) * R : 2 * R,
      last = leg + 1 === round.ways.length,
      ahead = D - 2 * R - (last ? 1 : 0),
      all = corner + ahead;
    trip.t = Math.min(1, trip.t + dt / (ctx.reduced ? 0.4 : PACE));
    const far = smooth(trip.t) * all,
      f = (turn) => [-Math.sin(turn), -Math.cos(turn)],
      left = (turn) => [-Math.cos(turn), Math.sin(turn)];
    let { x, z, turn } = trip;
    const on = Math.min(far, corner);
    if (side) {
      const [lx, lz] = left(turn),
        middle = [x + lx * R * side, z + lz * R * side];
      turn += side * (on / R);
      const [mx, mz] = left(turn);
      [x, z] = [middle[0] - mx * R * side, middle[1] - mz * R * side];
    } else {
      const [fx, fz] = f(turn);
      [x, z] = [x + fx * on, z + fz * on];
    }
    const [fx, fz] = f(turn),
      rest = far - on;
    pose = { x: x + fx * rest, z: z + fz * rest, turn };
    show();
    car.rotation.z = 0;
    if (trip.t < 1) return;
    look = turned(look, trip.way);
    trip = null;
    leg += 1;
    if (last) {
      lend.heard(round.to, true);
      ctx.sfx('jump');
      ctx.burst(V(0, 2.6, START - R - 1), 30, { speed: 5 });
      ctx.tell(JOB_SAY.there, lend.de(round.to));
      ctx.hop(car, 0.6);
      rounds.won(3);
      return;
    }
    put();
    rounds.wait(false);
    // Two at once: the second one he has to remember.
    if (leg % round.at === 0) ctx.say(...want());
  }
  rounds.put();
  const right = () => signs.find((one) => one.way === word());
  return {
    look: {
      town: true,
      x0: -4.7,
      x1: 4.7,
      y1: 2.3,
      z: START + 2.2,
      back: START - R - 4.4,
      lean: ctx.tall ? 0.86 : 0.72,
    },
    ask: () => [...(rounds.n() ? [] : [JOB_SAY.drive]), ...where(), ...want()],
    again: want,
    down(px, py) {
      if (!rounds.open()) return false;
      const hit = ctx.pick(px, py, ways, 0.15);
      if (hit) go(hit.way);
      return Boolean(hit);
    },
    step: () => rounds.open() && go(word()),
    targets: () => (rounds.open() && right() ? [ctx.project(right().at)] : []),
    keep: () => rounds.keep({ leg: trip && leg + 1 < round.ways.length ? leg + 1 : leg }, true),
    state: () => ({ ...rounds.state(leg), to: round.to, way: word(), slips }),
    tick(dt) {
      if (trip) drive(dt);
      shake = Math.max(0, shake - dt);
      car.rotation.y = Math.PI / 2 + (ctx.reduced ? 0 : Math.sin(shake * 40) * shake * 0.3);
      lend.roll(car, trip ? dt * 9 : 0);
    },
  };
}
