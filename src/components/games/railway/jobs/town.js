import { V } from '../../carnival/acts/actTools.js';
import { touched } from '../../jobs/jobKit.js';
import { makeRounds } from '../../jobs/rounds.js';
import { buildShop } from '../../town/townModels.js';
import { DARK } from '../trainModels.js';
import { COUNT, JOB_SAY } from './jobWords.js';

// The van brings what came by train. It goes round the roundabout, and he says where it has to leave: at the first, second or third way out.
const R = 2.5, // where the van drives round
  WAYS = ['first', 'second', 'third', 'fourth'],
  TURN = Math.PI * 2;
const ringRoad = (k, g) => {
  k.drum(g, R + 0.95, R + 0.95, 0.08, '#6b7391', 0, 0.03, 0, 54);
  k.drum(g, R - 0.8, R - 0.7, 0.3, '#ffffff', 0, 0.14, 0, 44);
  k.drum(g, R - 0.95, R - 0.9, 0.36, '#7ecb5c', 0, 0.16, 0, 44);
  k.drum(g, 0.3, 0.4, 0.9, '#8a5a34', 0, 0.7, 0, 14);
  for (const [x, y, z] of [[0, 1.8, 0], [0.5, 1.4, 0.3], [-0.5, 1.4, 0.2], [0, 1.4, -0.5]]) k.ball(g, 0.62, y > 1.5 ? '#57c25f' : '#3fae58', x, y, z); // prettier-ignore
  // Arrows on the road: this way round.
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * TURN + 0.3,
      tip = k.cone(g, 0.34, 0.75, k.paint('#ffe066', true), Math.cos(a) * R, 0.1, Math.sin(a) * R, 3);
    tip.scale.set(1, 1, 0.12);
    tip.rotation.set(-Math.PI / 2, 0, -a + Math.PI, 'XYZ');
  }
};
const street = (long) => (k, g) => {
  k.box(g, 1.9, 0.06, long, '#6b7391', 0, 0.03, long / 2, 0.02);
  for (let i = 1; i < long; i += 1) k.box(g, 0.12, 0.03, 0.5, '#ffffff', 0, 0.07, i, 0.01);
};
const van = (k, g) => {
  k.box(g, 1.5, 0.95, 0.95, '#ffffff', -0.2, 0.78, 0, 0.12);
  k.box(g, 0.62, 0.7, 0.93, '#ef3b45', 0.76, 0.64, 0, 0.14);
  k.box(g, 0.1, 0.32, 0.8, k.paint('#bfe9ff', true), 1.06, 0.8, 0, 0.04);
  k.box(g, 1.3, 0.24, 0.98, '#ef3b45', -0.2, 0.72, 0, 0.03);
  for (const x of [-0.55, 0.62])
    for (const z of [-0.44, 0.44]) k.drum(g, 0.24, 0.24, 0.16, DARK, x, 0.26, z, 18).rotation.x = Math.PI / 2;
};

export function townJob(ctx, plan, lend, kept) {
  const tall = ctx.tall,
    // The way in is in front. From there it goes round like the hands of a clock, and the ways out are spread over the rest.
    angle = (i, many) => Math.PI / 2 + ((i + 1) * TURN) / (many + 1),
    reach = tall ? 4.6 : 5.2;
  let round = null,
    shops = [],
    car = null,
    drive = null;
  const want = () => [...(round.see ? [JOB_SAY[round.shops[round.exit]]] : []), JOB_SAY[WAYS[round.exit]]],
    stand = (a, r) => [Math.cos(a) * r, 0.04, Math.sin(a) * r];
  const rounds = makeRounds(ctx, plan, {
    kept,
    done: JOB_SAY.townDone,
    line: want,
    begin(one) {
      round = one;
      drive = null;
      rounds.own(ctx.put(ringRoad, 0, 0, 0));
      rounds.own(ctx.put(street(4), 0, 0, R + 0.4));
      const many = one.shops.length;
      shops = one.shops.map((id, i) => {
        const a = angle(i, many),
          // An ellipse: the picture is wider than it is high.
          far = reach + Math.abs(Math.cos(a)) * (tall ? 0 : 1.6),
          [x, , z] = stand(a, far),
          road = rounds.own(ctx.put(street(far - R), Math.cos(a) * (R + 0.4), 0, Math.sin(a) * (R + 0.4)));
        road.rotation.y = Math.atan2(Math.cos(a), Math.sin(a));
        const g = rounds.own(ctx.put((k, q) => q.add(buildShop(k, id)), x, 0, z - 0.4, null, tall ? 0.6 : 0.78));
        return { i, id, a, g, x, z, far, at: V(x, 1.4, z + 0.5) };
      });
      car = rounds.own(ctx.put(van, -0.5, 0.04, R + 2.6, Math.PI / 2, tall ? 1 : 1.1));
    },
  });
  function go(one) {
    if (one.i !== round.exit) {
      ctx.sfx('boing');
      ctx.hop(one.g, 0.25);
      ctx.missed([JOB_SAY.townNo, JOB_SAY[WAYS[round.exit]]]);
      return;
    }
    rounds.wait();
    ctx.sfx('jump');
    drive = { part: 'in', t: 0, a: Math.PI / 2, passed: 0, to: one };
  }
  function moveOn(dt) {
    const { to } = drive;
    if (drive.part === 'in') {
      drive.t = Math.min(1, drive.t + dt * 1.6);
      car.position.set(-0.5 + drive.t * 0.5, 0.04, R + 2.6 - drive.t * 2.6);
      if (drive.t === 1) drive.part = 'round';
    } else if (drive.part === 'round') {
      drive.a += dt * 1.5;
      const next = shops[drive.passed];
      if (next && drive.a >= next.a - 0.12 && next.i <= to.i) {
        // Every way out is counted as he passes it.
        ctx.tell(COUNT[next.i]);
        ctx.chime(next.i * 2);
        drive.passed += 1;
      }
      if (drive.a >= to.a) {
        drive.a = to.a;
        drive.part = 'out';
        drive.t = 0;
      }
      car.position.set(...stand(drive.a, R));
      // It looks along the ring.
      car.rotation.y = -drive.a - Math.PI / 2;
    } else if (drive.part === 'out') {
      drive.t = Math.min(1, drive.t + dt * 1.3);
      const r = R + drive.t * (to.far - R - 1.9);
      car.position.set(...stand(drive.a, r));
      const goal = -drive.a,
        from = -drive.a - Math.PI / 2;
      car.rotation.y = from + (goal - from) * Math.min(1, drive.t * 3);
      if (drive.t < 1) return;
      drive.part = 'there';
      ctx.sfx('success');
      ctx.hop(to.g, 0.4);
      ctx.burst(V(to.x, 2, to.z + 0.4), 24, { speed: 4.4 });
      rounds.won(1.8);
    }
  }
  rounds.put();
  const right = () => shops[round.exit];
  return {
    look: tall
      ? { x0: -5.5, x1: 5.5, y1: 2, z: 6, back: -5, lean: 0.86 }
      : { x0: -7.6, x1: 7.6, y1: 2.4, z: 5.6, back: -4.6, lean: 0.74 },
    ask: () => [...(rounds.n() ? [] : [JOB_SAY.town]), ...want()],
    again: want,
    down(px, py) {
      if (!rounds.open()) return false;
      const hit = touched(ctx, px, py, shops, 0.12);
      if (hit) go(hit);
      return Boolean(hit);
    },
    step: () => rounds.open() && go(right()),
    targets: () => (rounds.open() ? [ctx.project(right().at)] : []),
    keep: () => rounds.keep(null),
    state: () => ({ ...rounds.state(0), exit: round.exit }),
    tick(dt) {
      if (drive) moveOn(ctx.reduced ? dt * 2 : dt);
    },
  };
}
