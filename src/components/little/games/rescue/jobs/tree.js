import { Vector3 } from 'three';
import { JOB_WORDS, cutWord } from '../streetWords.js';
import { makeSaw, near } from './jobKit.js';

const START = -2,
  LONG = 7.2,
  Z = 1.9,
  R = 0.56,
  HIGH = 0.62;
const log = (long, first, last) => (k, g) => {
  k.drum(g, R, R, long - 0.04, '#9a6535', 0, 0, 0, 22).rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) {
    const e = k.drum(g, R * 0.93, R * 0.93, 0.05, '#f3d3a0', s * (long / 2 - 0.01), 0, 0, 22);
    e.rotation.z = Math.PI / 2;
    k.drum(g, R * 0.5, R * 0.5, 0.06, '#e2b67a', s * (long / 2 - 0.01), 0, 0, 18).rotation.z = Math.PI / 2;
  }
  for (let i = 0; i < Math.round(long * 1.6); i += 1)
    k.box(g, 0.34, 0.05, 0.08, '#7d4f27', -long / 2 + 0.3 + i * 0.6, Math.sin(i * 2.1) * 0.3, R * 0.93, 0.02);
  if (first)
    for (let i = 0; i < 6; i += 1)
      k.limb(g, '#7d4f27', [-long / 2, 0, 0], [-long / 2 - 0.7, Math.sin(i * 1.05) * 0.95, Math.cos(i * 1.05) * 0.95], 0.13);
  if (last)
    for (const [bx, y, z, r, c] of [
      [0.9, 0.5, 0, 1.15, '#43ab47'],
      [1.7, 0.1, 0.5, 0.9, '#5cc455'],
      [1.3, 1.2, -0.5, 0.85, '#66cf5c'],
      [0.5, -0.1, 0.8, 0.62, '#379a40'],
      [2, 0.8, -0.3, 0.7, '#4fb84f'],
    ])
      k.ball(g, r, c, long / 2 + bx, y, z);
};
const line = (k, g) => {
  const m = k.hoop(g, R + 0.03, 0.055, k.paint('#fff36b', true), 0, 0, 0);
  m.rotation.y = Math.PI / 2;
};
const stem = (k, g) => k.drum(g, 0.035, 0.035, 1.7, '#ffffff', 0, 0.85, 0, 8);
const saw = (k, g) => {
  k.box(g, 0.05, 0.3, 2.7, '#e8eefb', 0, 0, 0, 0.02);
  for (let i = 0; i < 12; i += 1) k.cone(g, 0.09, 0.16, '#cfd8ee', 0, -0.2, -1.2 + i * 0.22, 4).rotation.x = Math.PI;
  k.limb(g, '#ef3b45', [0, 0, 1.35], [0, 0.95, 1.1], 0.09);
  k.limb(g, '#ef3b45', [0, 0, -1.35], [0, 0.95, -1.1], 0.09);
  k.limb(g, '#ef3b45', [0, 0.95, 1.1], [0, 0.95, -1.1], 0.09);
};

// A tree lies across the road. On the harder streets it is a number line, and he is told where to cut.
export function treeJob(ctx, home, safe) {
  const { x, put, sign } = ctx,
    step = LONG / home.long,
    placeOf = (n) => START + n * step,
    named = !ctx.gentle,
    joints = [0, ...[...home.cuts].sort((a, b) => a - b), home.long];
  // The logs are apart from the start; they only look like one tree.
  const logs = joints.slice(1).map((end, i) => {
    const long = (end - joints[i]) * step,
      g = put(log(long, i === 0, end === home.long), (placeOf(end) + placeOf(joints[i])) / 2, HIGH, Z);
    return { g, home: g.position.clone(), i };
  });
  const lines = (named ? Array.from({ length: home.long - 1 }, (_, i) => i + 1) : home.cuts).map((n) => ({
    n,
    g: put(line, placeOf(n), HIGH, Z),
    plate: named ? sign(n, placeOf(n), HIGH + 1.15, Z + 0.1, 0.36) : null,
    stem: named ? put(stem, placeOf(n), HIGH + 0.4, Z) : null,
  }));
  const blade = put(saw, 0, 0, 0),
    pet = safe ? null : ctx.pet(home.pet.id);
  // Turned a little, so that he sees the whole saw go to and fro.
  blade.rotation.y = 1.05;
  blade.visible = false;
  if (pet) {
    put(null, 0, 0, 0).add(pet);
    pet.position.set(START + LONG + 0.7, HIGH + 1.55, Z);
    pet.rotation.y = -Math.PI / 2;
  }
  let done = safe ? home.cuts.length : 0,
    cutting = null,
    deep = 0,
    aside = safe ? 1 : 0,
    shake = 0;
  const goal = () => home.cuts[done],
    pullSaw = makeSaw({
      on: (px, py) => {
        const p = ctx.project(spot(cutting ?? 0));
        return Math.hypot(p.x - px, p.y - py) < Math.max(95, ctx.size().height * 0.16);
      },
      far: () => Math.min(90, ctx.size().width * 0.085),
      onPull() {
        if (cutting === null) return;
        deep += 1;
        const at = new Vector3(x + placeOf(cutting), HIGH + 0.5 - (deep / home.strokes) * 0.9, Z + 0.6);
        ctx.burst(at, 12, { colours: ['#f3d3a0', '#e2b67a', '#ffffff'], speed: 3, life: 0.7, size: 0.9 });
        ctx.tell(null, 'tock');
        if (deep < home.strokes) return;
        done += 1;
        cutting = null;
        deep = 0;
        shake = 1;
        if (done === home.cuts.length) ctx.finish(JOB_WORDS.clear);
        else ctx.tell(named ? cutWord(goal()) : JOB_WORDS.saw, 'success');
      },
    }),
    begin = (n) => {
      if (n !== goal()) {
        ctx.tell(cutWord(goal()), 'boing');
        ctx.missed();
        return;
      }
      cutting = n;
      deep = 0;
      ctx.tell(JOB_WORDS.toAndFro, 'chime');
    },
    // On a narrow screen the numbers stand in two rows, so that each is big enough to touch.
    narrow = () => named && ctx.size().width < ctx.size().height * 0.8,
    plateHigh = (n) => HIGH + (narrow() ? (n % 2 ? 1.2 : 2.15) : 1.15),
    spot = (n) => new Vector3(x + placeOf(n), narrow() ? plateHigh(n) : HIGH + (named ? 0.7 : 0.2), Z + 0.3);
  return {
    guest: pet,
    look: { mid: 7, wide: 17.6, tall: 11.6, high: 9.2, up: 2 },
    ask: () => (cutting !== null ? [JOB_WORDS.toAndFro] : named ? [cutWord(goal() ?? 1)] : [JOB_WORDS.saw]),
    down(px, py) {
      if (cutting !== null) {
        pullSaw.down(px, py);
        return;
      }
      const best = lines
        .filter(({ n }) => !home.cuts.slice(0, done).includes(n))
        .map(({ n }) => {
          const p = ctx.project(spot(n));
          return { n, far: narrow() ? Math.hypot(p.x - px, p.y - py) : Math.hypot((p.x - px) * 1.6, (p.y - py) * 0.7) };
        })
        .sort((a, b) => a.far - b.far)[0];
      if (best && best.far < Math.max(70, ctx.size().height * 0.13)) begin(best.n);
    },
    move: (px) => pullSaw.move(px),
    up: () => pullSaw.up(),
    step: () => (cutting === null ? begin(goal()) : pullSaw.step()),
    targets() {
      if (goal() === undefined) return [];
      if (cutting === null) return [{ id: goal(), ...ctx.project(spot(goal())) }];
      const p = ctx.project(spot(cutting));
      return [{ id: 'saw', ...p, to: { x: p.x + Math.min(110, ctx.size().width * 0.12), y: p.y } }];
    },
    state: () => ({ done, cutting, deep }),
    tick(dt, clock) {
      const go = pullSaw.tick(dt);
      shake = Math.max(0, shake - dt * 3);
      blade.visible = cutting !== null;
      if (cutting !== null)
        blade.position.set(placeOf(cutting) + go * 0.8, HIGH + R + 0.18 - (deep / home.strokes) * R * 1.7, Z + 0.25 + go * 0.45);
      lines.forEach(({ n, g, plate, stem: under }) => {
        const past = home.cuts.slice(0, done).includes(n) || done === home.cuts.length;
        g.visible = !past && (named ? n === cutting : ctx.active());
        if (plate) {
          plate.visible = !past;
          plate.position.y = plateHigh(n);
          plate.scale.setScalar(narrow() ? 0.56 : 0.36);
          under.visible = !past && narrow() && n % 2 === 0;
        }
        g.scale.setScalar(named || ctx.reduced ? 1 : 1 + Math.sin(clock * 5) * 0.05);
      });
      const clear = done === home.cuts.length;
      if (clear) aside = near(aside, 1, 2.6, dt);
      logs.forEach(({ g, home: at, i }) => {
        const cutLeft = i > 0 && home.cuts.indexOf(joints[i]) < done,
          cutRight = i < logs.length - 1 && home.cuts.indexOf(joints[i + 1]) < done;
        g.position.set(
          at.x + ((cutLeft ? 0.07 : 0) - (cutRight ? 0.07 : 0)),
          at.y + Math.sin(shake * Math.PI) * 0.08,
          at.z + aside * 3.1,
        );
        g.rotation.x = aside * 6;
      });
      if (pet?.parent && pet.parent.parent === blade.parent && !clear) {
        pet.position.y = HIGH + 1.55 + (ctx.reduced ? 0 : Math.abs(Math.sin(clock * 2.4)) * 0.1);
        ctx.swing(pet, 1, false);
      }
    },
  };
}
