import { V, row } from '../../carnival/acts/actTools.js';
import { buildCritter } from '../../critters/critters.js';
import { touched } from '../../jobs/jobKit.js';
import { makeRounds } from '../../jobs/rounds.js';
import { TAU } from '../../worldquest/questKit.js';
import { DARK, STEEL, buildTownCar, hull } from '../carModels.js';
import { JOB_SAY } from './jobWords.js';

// A road with something special on it, and a post without its sign. He looks along the road and finds the sign that tells it.
const POST = [-2.5, 0, 1.1];
const TAR = '#69718f';
const lane =
  (from, to, colour = TAR) =>
  (k, g) => {
    k.box(g, to - from, 0.1, 2.9, colour, (from + to) / 2, 0.05, 0, 0.03);
    for (const s of [-1, 1]) k.box(g, to - from, 0.14, 0.24, '#ffffff', (from + to) / 2, 0.06, s * 1.5, 0.03);
    for (let x = from + 0.6; x < to - 0.4; x += 1.6) k.box(g, 0.8, 0.02, 0.12, '#ffffff', x, 0.11, 0, 0.01);
  };
const cow = (k, g) => {
  k.egg(g, '#ffffff', [0, 1.1, 0], [1.9, 1.05, 0.9]);
  for (const [x, y, z, r] of [[-0.4, 1.36, 0.34, 0.3], [0.4, 1.06, 0.4, 0.24], [0.1, 1.5, -0.1, 0.3], [-0.6, 0.94, -0.36, 0.26]]) k.ball(g, r, DARK, x, y, z).scale.z = 0.5; // prettier-ignore
  k.egg(g, '#ffffff', [1.06, 1.56, 0], [0.7, 0.66, 0.62]);
  k.egg(g, '#ffb3c4', [1.36, 1.42, 0], [0.38, 0.4, 0.5]);
  k.eyes(g, 1.3, 1.72, 0.17, 0.08);
  for (const s of [-1, 1]) {
    k.cone(g, 0.07, 0.24, '#e9d3a0', 1, 1.96, s * 0.2, 10);
    k.egg(g, DARK, [0.94, 1.72, s * 0.4], [0.16, 0.16, 0.34]);
    for (const x of [-0.56, 0.56]) k.pill(g, 0.13, 0.5, '#ffffff', x, 0.36, s * 0.24);
  }
  k.hose(g, '#ffffff', [[-0.9, 1.4, 0], [-1.2, 1.2, 0], [-1.2, 0.8, 0]], [0.06, 0.05, 0.05]); // prettier-ignore
};
const animal = (k, g, id, x, y, z, turn, big = 1) => {
  const one = buildCritter(k, id);
  one.userData.wheels = undefined;
  one.position.set(x, y, z);
  one.rotation.y = turn;
  one.scale.setScalar(big);
  g.add(one);
};
// What there is on the road, from x = 0.6 to x = 7.
const VIEW = {
  cow(k, g) {
    lane(-7, 8)(k, g);
    for (const [x, z, turn] of [
      [1.8, -0.3, 0.6],
      [4.4, 0.4, 2.6],
    ]) {
      const one = k.part(g, [x, 0.1, z], null);
      one.rotation.y = turn;
      cow(k, one);
    }
    for (let i = 0; i < 6; i += 1) k.box(g, 0.16, 1, 0.16, '#c98645', 0.4 + i * 1.4, 0.5, -2.1, 0.03);
    for (const y of [0.5, 0.86]) k.box(g, 7.2, 0.12, 0.1, '#e0a052', 3.9, y, -2.1, 0.03);
  },
  children(k, g) {
    lane(-7, 8)(k, g);
    k.box(g, 5, 2.2, 1.8, '#ffd9a0', 4.4, 1.1, -3.2, 0.12);
    k.box(g, 5.4, 0.4, 2.2, '#ef3b45', 4.4, 2.4, -3.2, 0.12);
    k.drum(g, 0.6, 0.6, 0.2, '#ffffff', 4.4, 2.9, -2.4, 26).rotation.x = Math.PI / 2;
    k.box(g, 0.08, 0.4, 0.1, DARK, 4.4, 3.06, -2.26, 0.02);
    k.box(g, 0.3, 0.08, 0.1, DARK, 4.52, 2.9, -2.26, 0.02);
    for (const x of [2.8, 6]) k.box(g, 1, 0.9, 0.1, k.paint('#c9f1ff', true), x, 1.3, -2.27, 0.05);
    animal(k, g, 'bunny', 2, 0.1, 0.5, -Math.PI / 2, 0.95);
    animal(k, g, 'bear', 3.3, 0.1, 0.3, -Math.PI / 2, 0.8);
    k.ball(g, 0.3, '#ef3b45', 4.6, 0.4, 0.8);
  },
  round(k, g) {
    lane(-7, 1.4)(k, g);
    k.drum(g, 3.1, 3.1, 0.1, TAR, 4.2, 0.05, 0, 48);
    k.drum(g, 1.5, 1.6, 0.36, '#ffffff', 4.2, 0.2, 0, 40);
    k.drum(g, 1.36, 1.36, 0.42, '#7ecb5c', 4.2, 0.24, 0, 40);
    k.drum(g, 0.16, 0.2, 0.9, '#8a5a34', 4.2, 0.8, 0, 12);
    for (const [x, y, z] of [[0, 1.7, 0], [0.4, 1.3, 0.2], [-0.4, 1.3, 0]]) k.ball(g, 0.5, '#4bb45c', 4.2 + x, y, z); // prettier-ignore
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * TAU,
        tip = k.cone(g, 0.3, 0.66, k.paint('#ffe066', true), 4.2 + Math.cos(a) * 2.3, 0.13, Math.sin(a) * 2.3, 3);
      tip.scale.set(1, 1, 0.12);
      tip.rotation.set(-Math.PI / 2, 0, -a + Math.PI, 'XYZ');
    }
  },
  works(k, g) {
    lane(-7, 8)(k, g);
    k.drum(g, 0.9, 0.9, 0.06, '#5b3b22', 3, 0.1, 0.4, 26);
    k.cone(g, 1, 0.9, '#b98a52', 5, 0.5, 0.5, 20);
    for (const [x, z] of [
      [1.4, 1],
      [2, -0.8],
      [4, 1.2],
      [6.3, 1],
    ]) {
      k.cone(g, 0.26, 0.8, '#ff8a1f', x, 0.5, z, 18);
      k.box(g, 0.6, 0.08, 0.6, '#ff8a1f', x, 0.12, z, 0.02);
      k.drum(g, 0.17, 0.2, 0.14, '#ffffff', x, 0.52, z, 18);
    }
    k.box(g, 2.2, 0.8, 1.2, '#ffb51e', 4.8, 0.9, -1.2, 0.16);
    k.box(g, 0.9, 1, 1, '#ffb51e', 5.2, 1.7, -1.2, 0.12);
    k.box(g, 0.94, 0.5, 1.04, k.paint('#c9f1ff', true), 5.2, 1.86, -1.2, 0.06);
    k.limb(g, '#ffb51e', [4.4, 1.3, -1.2], [3.4, 2.9, -0.8], 0.16);
    k.limb(g, '#ffb51e', [3.4, 2.9, -0.8], [2.9, 1.2, -0.2], 0.13);
    k.box(g, 0.6, 0.5, 0.7, STEEL, 2.9, 0.9, -0.1, 0.1);
    k.box(g, 2.6, 0.4, 1.3, DARK, 4.9, 0.3, -1.2, 0.2);
    animal(k, g, 'bear', 6.8, 0.1, 0.2, -Math.PI / 2, 0.9);
  },
  ice(k, g) {
    lane(-7, 0.6)(k, g);
    lane(0.6, 8, '#c6efff')(k, g);
    for (const [x, z, w] of [[2, 0.3, 1.8], [4.6, -0.4, 2.2], [6.6, 0.5, 1.4]]) k.egg(g, k.paint('#ffffff', true), [x, 0.12, z], [w, 0.05, 0.7]); // prettier-ignore
    k.box(g, 8, 0.1, 3, '#ffffff', 4.4, 0.04, -3.2, 0.04);
    k.ball(g, 0.8, '#ffffff', 3.2, 0.7, -2.6);
    k.ball(g, 0.58, '#ffffff', 3.2, 1.8, -2.6);
    k.cone(g, 0.1, 0.5, '#ff8a1f', 3.2, 1.8, -1.9, 12).rotation.x = Math.PI / 2;
    for (const s of [-1, 1]) k.ball(g, 0.07, DARK, 3.2 + s * 0.2, 1.98, -2.08);
    k.drum(g, 0.4, 0.4, 0.5, DARK, 3.2, 2.5, -2.6, 22);
    k.drum(g, 0.62, 0.62, 0.08, DARK, 3.2, 2.28, -2.6, 22);
    for (const x of [5.4, 7]) for (const [r, y, c] of [[1, 1.4, '#2c8d57'], [0.96, 1.66, '#ffffff'], [0.7, 2.3, '#2c8d57'], [0.64, 2.56, '#ffffff']]) k.cone(g, r, 1.1, c, x, y, -3, 14); // prettier-ignore
  },
  stop(k, g) {
    lane(-7, 0.9)(k, g);
    // Another road goes across, and there is a lot going on.
    k.box(g, 3, 0.1, 13, TAR, 3, 0.04, -1, 0.03);
    for (const s of [-1, 1]) k.box(g, 0.24, 0.14, 13, '#ffffff', 3 + s * 1.55, 0.05, -1, 0.03);
    k.box(g, 0.3, 0.05, 2.7, '#ffffff', 0.7, 0.12, 0, 0.02);
    for (const [id, c, x, z, turn] of [
      ['mini', '#ffb51e', 2.3, -3.2, -Math.PI / 2],
      ['electric', '#8b5cf6', 3.8, 0.4, Math.PI / 2],
      ['bus', '#ef3b45', 3.8, -5.6, Math.PI / 2],
    ]) {
      // prettier-ignore
      const one = buildTownCar(k, id, c);
      one.userData.wheels = undefined;
      one.position.set(x, 0.1, z);
      one.rotation.y = turn;
      one.scale.setScalar(0.72);
      g.add(one);
    }
  },
  hill(k, g) {
    lane(-7, 1)(k, g);
    hull(k, g, 'steep', [[0.8, 0], [6.4, 2.9], [8.4, 2.9], [8.4, 0]], 3.4, '#7ecb5c', { sharp: true, edge: 0.08 }); // prettier-ignore
    const slope = k.box(g, 6.3, 0.12, 2.9, TAR, 3.62, 1.52, 0, 0.03);
    slope.rotation.z = Math.atan2(2.9, 5.6);
    k.box(g, 2, 0.12, 2.9, TAR, 7.4, 2.98, 0, 0.03);
    for (let i = 0; i < 4; i += 1) k.box(g, 0.8, 0.02, 0.12, '#ffffff', 1.7 + i * 1.3, 0.62 + i * 0.673, 0, 0.01).rotation.z = Math.atan2(2.9, 5.6); // prettier-ignore
  },
  bridge(k, g) {
    lane(-7, 0.8)(k, g);
    k.box(g, 2, 0.06, 9, k.paint('#6fcdf5', true), 3.6, 0.05, -1, 0.02);
    const n = 13;
    for (let i = 0; i < n; i += 1) {
      const t = i / (n - 1),
        x = 0.9 + t * 5.4,
        y = Math.sin(t * Math.PI) * 1.5,
        turn = Math.atan2(Math.cos(t * Math.PI) * 1.5 * Math.PI, 5.4),
        part = k.box(g, 0.62, 0.3, 2.9, TAR, x, y + 0.05, 0, 0.03);
      part.rotation.z = turn;
      for (const s of [-1, 1]) k.box(g, 0.62, 0.8, 0.26, '#d79a72', x, y + 0.32, s * 1.5, 0.05).rotation.z = turn;
    }
    lane(6.2, 8)(k, g);
  },
};
const post = (k, g) => {
  k.drum(g, 0.1, 0.12, 3, STEEL, 0, 1.5, 0, 14);
  k.drum(g, 0.4, 0.46, 0.16, '#8a93ad', 0, 0.08, 0, 20);
};
const empty = (k, g) => {
  for (let i = 0; i < 14; i += 1) {
    const a = (i / 14) * TAU;
    k.ball(g, 0.075, k.paint('#ffe066', true), Math.cos(a) * 0.86, Math.sin(a) * 0.86, 0);
  }
  k.box(g, 0.16, 0.4, 0.1, k.paint('#ffe066', true), 0, 0.1, 0, 0.04);
  k.ball(g, 0.11, k.paint('#ffe066', true), 0, -0.32, 0);
};
const easel = (k, g) => {
  k.box(g, 1.9, 1.9, 0.12, '#ffffff', 0, 0, -0.1, 0.2);
  k.box(g, 1.7, 1.7, 0.14, '#cfe2fb', 0, 0, -0.08, 0.16);
};

export function signsJob(ctx, plan, lend, kept) {
  const { tall } = ctx,
    shift = tall ? -1 : 0, // on an upright screen the road is a little shorter
    big = tall ? 0.62 : 1;
  let round = null,
    cards = [],
    ring = null,
    car = null,
    go = false;
  const away = (x, y, z) => [x * big + shift, y * big, z * big - 0.6];
  const rounds = makeRounds(ctx, plan, {
    kept,
    done: JOB_SAY.signsDone,
    line: () => [JOB_SAY.signsMore],
    begin(one) {
      round = one;
      go = false;
      rounds.own(ctx.put(VIEW[one.right], ...away(0, 0, 0), null, big));
      rounds.own(ctx.put(post, ...away(...POST), null, big));
      ring = rounds.own(ctx.put(empty, ...away(POST[0], 3.6, POST[2]), null, big));
      car = rounds.own(ctx.put(() => {}, ...away(tall ? -4.1 : -5.6, 0.1, 0.1), null, big * 0.92));
      car.userData.car = lend.car(null, 0, car, lend.driver);
      const gap = tall ? 1.72 : 2.3,
        z = tall ? 4.6 : 4.4;
      cards = row(one.cards.length, gap).map((x, i) => {
        const id = one.cards[i],
          g = rounds.own(ctx.put(easel, x, 1, z, null, tall ? 0.84 : 1.06)),
          face = lend.sign(id, 1.56);
        g.add(face);
        return { id, g, home: [x, 1, z], at: V(x, 1, z + 0.2) };
      });
    },
  });
  function choose(one) {
    if (one.id !== round.right) {
      ctx.sfx('boing');
      ctx.hop(one.g, 0.3);
      ctx.missed([JOB_SAY.signsNo]);
      return;
    }
    rounds.wait();
    ctx.sfx('jump');
    ctx.go(one.g, away(POST[0], 3.6, POST[2]), 0.6, {
      arc: 0.8,
      big: big * 1.06,
      then() {
        ring.visible = false;
        ctx.sfx('success');
        ctx.burst(one.g.position.clone(), 22, { speed: 4 });
        ctx.tell(JOB_SAY[one.id]);
        ctx.later(0.7, () => {
          // Slowly up to it, because he knows now.
          go = true;
          ctx.go(car, away(round.right === 'stop' ? -0.9 : -0.6, 0.1, 0.1), 2, {});
        });
        rounds.won(3.6);
      },
    });
  }
  rounds.put();
  const goal = () => cards.find(({ id }) => id === round.right);
  return {
    look: tall ? { x0: -3.6, x1: 3.6, y1: 4, z: 5.4, back: -2, lean: 0.5 } : { x0: -6.6, x1: 7, y1: 4.6, z: 5.2, back: -1.6, lean: 0.42 }, // prettier-ignore
    ask: () => [rounds.n() ? JOB_SAY.signsMore : JOB_SAY.signs],
    down(px, py) {
      if (!rounds.open()) return false;
      const hit = touched(ctx, px, py, cards, 0.12);
      if (hit) choose(hit);
      return Boolean(hit);
    },
    step: () => rounds.open() && choose(goal()),
    targets: () => (rounds.open() ? [ctx.project(goal().at)] : []),
    keep: () => rounds.keep(null),
    state: () => ({ ...rounds.state(0), right: round.right }),
    tick(dt, clock) {
      if (ring.visible && !ctx.reduced) ring.rotation.y = Math.sin(clock * 2) * 0.4;
      if (go && ctx.moving(car)) lend.roll(car.userData.car, dt * 3);
    },
  };
}
