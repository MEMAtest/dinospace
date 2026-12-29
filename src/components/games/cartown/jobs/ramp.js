import { starShape } from '../../../little/games/train/trainModels.js';
import { V } from '../../carnival/acts/actTools.js';
import { touched } from '../../jobs/jobKit.js';
import { makeRounds } from '../../jobs/rounds.js';
import { SIZE } from '../cars.js';
import { rollOf } from './jobPlan.js';
import { JOB_SAY } from './jobWords.js';

// How high must the ramp be? He tries it out: a higher ramp sends the car further, and grass, road and ice are not the same.
const FLOOR = { road: '#69718f', grass: '#57b84c', ice: '#c6efff' },
  STEP = 0.62; // how high one block is
const track = (floor, long) => (k, g) => {
  k.box(g, long, 0.12, 2, FLOOR[floor], long / 2, 0.06, 0, 0.04);
  for (const z of [-1.08, 1.08]) k.box(g, long, 0.2, 0.16, '#ffffff', long / 2, 0.1, z, 0.04);
  if (floor === 'road') for (let x = 0.6; x < long; x += 1.2) k.box(g, 0.6, 0.02, 0.1, '#ffffff', x, 0.13, 0, 0.01);
  if (floor === 'grass') for (let i = 0; i < long * 7; i += 1) k.cone(g, 0.07, 0.3, i % 2 ? '#7ed36a' : '#3f9e3c', 0.2 + (i / 7), 0.24, Math.sin(i * 2.4) * 0.9, 5); // prettier-ignore
  if (floor === 'ice') for (let i = 0; i < long; i += 1) k.egg(g, k.paint('#ffffff', true), [0.6 + i, 0.13, Math.sin(i * 2) * 0.5], [0.9, 0.03, 0.3]); // prettier-ignore
};
const flag = (k, g) => {
  k.drum(g, 0.07, 0.07, 2.2, '#ffffff', 0, 1.1, 0, 12);
  for (let i = 0; i < 4; i += 1) for (let j = 0; j < 3; j += 1) k.box(g, 0.24, 0.24, 0.06, (i + j) % 2 ? '#2b3350' : '#ffffff', 0.18 + i * 0.24, 1.5 + j * 0.24, 0, 0.01); // prettier-ignore
  k.put(g, k.shape('rampstar', starShape), k.paint('#ffd21f', true), 0, 2.5, 0).scale.setScalar(0.7);
};
const block = (i) => (k, g) => {
  k.box(g, 1.7, STEP - 0.04, 1.8, ['#ef3b45', '#ffb51e', '#22b573', '#2f86ff', '#8b5cf6'][i], 0, STEP / 2, 0, 0.1);
};
const plank = (k, g) => {
  // One long, a unit wide board: it is stretched to the ramp.
  k.box(g, 1, 0.14, 1.7, '#ff8a1f', 0.5, 0, 0, 0.04);
};
const button = (up) => (k, g) => {
  k.drum(g, 0.86, 0.94, 0.3, '#ffffff', 0, 0, 0, 40).rotation.x = Math.PI / 2;
  k.drum(g, 0.74, 0.74, 0.36, up ? '#22b573' : '#2f86ff', 0, 0, 0, 40).rotation.x = Math.PI / 2;
  const s = up ? 1 : -1;
  for (const x of [-1, 1]) k.limb(g, '#ffffff', [x * 0.36, -0.16 * s, 0.22], [0, 0.22 * s, 0.22], 0.11);
};

export function rampJob(ctx, plan, lend, kept) {
  const { tall } = ctx,
    most = plan.rounds[0].most,
    wide = tall ? 4.2 : 8,
    unit = wide / rollOf(most, 'ice'),
    foot = tall ? -1 : -2.2, // where the ramp ends and the track starts
    lay = tall ? 1.5 : 2.6, // how long the ramp is on the ground
    size = tall ? 0.42 : 0.56;
  let round = null,
    high = 1,
    blocks = [],
    board = null,
    car = null,
    buttons = [],
    drive = null,
    tried = 0;
  const topY = () => high * STEP * (tall ? 0.8 : 1),
    lean = () => Math.atan2(topY(), lay);
  function set() {
    blocks.forEach((g, i) => (g.visible = i < high));
    const long = Math.hypot(lay, topY());
    board.scale.set(long, 1, tall ? 0.8 : 1);
    board.rotation.z = -lean();
    board.position.set(foot - lay, topY() + 0.05, 0);
    home();
  }
  function home() {
    car.position.set(foot - lay - (tall ? 0.3 : 0.45), topY() + 0.02, 0);
    car.rotation.z = 0;
  }
  const rounds = makeRounds(ctx, plan, {
    kept,
    done: JOB_SAY.rampDone,
    line: () => [rounds.n() ? JOB_SAY.rampMore : JOB_SAY.ramp, JOB_SAY[{ road: 'rampRoad', grass: 'rampGrass', ice: 'rampIce' }[round.floor]]], // prettier-ignore
    begin(one, _, had) {
      round = one;
      high = had?.high ?? one.start;
      drive = null;
      tried = 0;
      rounds.own(ctx.put(track(one.floor, wide + 0.9), foot, 0, 0, null, 1));
      rounds.own(ctx.put(flag, foot + rollOf(one.high, one.floor) * unit, 0, -1.25, null, tall ? 0.8 : 1));
      rounds.own(ctx.put((k, g) => k.box(g, 0.14, 0.03, 1.9, k.paint('#ffe066', true), 0, 0.14, 0, 0.01), foot + rollOf(one.high, one.floor) * unit, 0, 0)); // prettier-ignore
      const f = tall ? 0.8 : 1;
      blocks = Array.from({ length: one.most }, (_u, i) => {
        const g = rounds.own(ctx.put(block(i), foot - lay - 0.62 * f, i * STEP * f, 0, null, f));
        return g;
      });
      board = rounds.own(ctx.put(plank, 0, 0, 0));
      car = rounds.own(ctx.put(() => {}, 0, 0, 0, null, size * (3 / SIZE.mini.long)));
      car.userData.car = lend.car('mini', 0, car, lend.driver);
      const z = tall ? 4.4 : 4.1;
      buttons = [['down', tall ? -1.9 : -3.4], ['up', tall ? 0 : -1.1]].map(([id, x]) => ({ id, g: rounds.own(ctx.put(button(id === 'up'), x, 0.9, z, null, tall ? 0.8 : 0.96)), at: V(x, 0.9, z + 0.3) })); // prettier-ignore
      const goX = tall ? 1.9 : 2.2,
        go = rounds.own(ctx.put((k, g) => {
          k.drum(g, 1.02, 1.1, 0.3, '#ffffff', 0, 0, 0, 44).rotation.x = Math.PI / 2;
          k.drum(g, 0.9, 0.9, 0.36, '#ffb51e', 0, 0, 0, 44).rotation.x = Math.PI / 2;
            for (const x of [-0.24, 0.2]) for (const y of [-1, 1]) k.limb(g, '#ffffff', [x - 0.12, y * 0.4, 0.24], [x + 0.24, 0, 0.24], 0.12); // prettier-ignore
        }, goX, 1, z, null, tall ? 0.84 : 1.04)); // prettier-ignore
      buttons.push({ id: 'go', g: go, at: V(goX, 1, z + 0.3) });
      set();
    },
  });
  function press({ id, g }) {
    if (id === 'go') {
      rounds.wait();
      ctx.sfx('whoosh');
      ctx.hop(g, 0.14);
      tried += 1;
      drive = { part: 'down', t: 0, far: rollOf(high, round.floor) * unit };
      return;
    }
    const next = Math.min(round.most, Math.max(1, high + (id === 'up' ? 1 : -1)));
    ctx.hop(g, 0.14);
    if (next === high) {
      ctx.sfx('boing');
      return;
    }
    high = next;
    ctx.sfx('clack');
    ctx.chime(high * 2);
    set();
  }
  function roll(dt) {
    if (drive.part === 'down') {
      drive.t = Math.min(1, drive.t + dt * (1.1 + high * 0.24));
      const t = drive.t * drive.t;
      car.position.set(foot - lay * (1 - t), topY() * (1 - t) + 0.12, 0);
      car.rotation.z = -lean();
      lend.roll(car.userData.car, dt * 9);
      if (drive.t === 1) drive = { ...drive, part: 'flat', t: 0 };
    } else if (drive.part === 'flat') {
      drive.t = Math.min(1, drive.t + dt / (0.9 + drive.far * 0.12));
      // Fast at first, and slower and slower.
      const t = 1 - (1 - drive.t) ** 2.4;
      car.rotation.z = 0;
      const bump = round.floor === 'grass' && !ctx.reduced ? Math.abs(Math.sin(drive.t * 30)) * 0.05 * (1 - drive.t) : 0;
      car.position.set(foot + drive.far * t, 0.12 + bump, 0);
      lend.roll(car.userData.car, dt * 9 * (1 - drive.t));
      if (drive.t < 1) return;
      drive = null;
      if (high === round.high) {
        ctx.sfx('success');
        ctx.say(JOB_SAY.rampYes);
        ctx.burst(car.position.clone().setY(1.6), 34, { speed: 5 });
        rounds.won(2.2);
        return;
      }
      ctx.sfx('boing');
      // Trying it out is no mistake: that is how he finds it.
      (tried > 3 ? ctx.missed : ctx.tell)(high > round.high ? JOB_SAY.rampFar : JOB_SAY.rampShort);
      ctx.later(1.5, () => {
        home();
        ctx.sfx('pop');
        rounds.wait(false);
      });
    }
  }
  rounds.put();
  const goal = () => buttons.find(({ id }) => id === (high < round.high ? 'up' : high > round.high ? 'down' : 'go'));
  return {
    look: tall ? { x0: -3.2, x1: 3.5, y1: 4.6, z: 5.4, back: 0, lean: 0.4 } : { x0: -6, x1: 6.4, y1: 4.6, z: 5, back: 0, lean: 0.34 }, // prettier-ignore
    ask: () => [rounds.n() ? JOB_SAY.rampMore : JOB_SAY.ramp],
    down(px, py) {
      if (!rounds.open()) return false;
      const hit = touched(ctx, px, py, [...buttons, { ...buttons[2], g: car }], 0.12);
      if (hit) press(hit.g === car ? buttons[2] : hit);
      return Boolean(hit);
    },
    step: () => rounds.open() && press(goal()),
    targets: () => (rounds.open() ? [ctx.project(goal().at)] : []),
    keep: () => rounds.keep({ high }, true),
    state: () => ({ ...rounds.state(high * 100 + tried), high, want: round.high }),
    tick(dt) {
      if (drive) roll(dt);
    },
  };
}
