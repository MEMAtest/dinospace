import { FRIENDS, at } from './carnivalPlan.js';
import { COLOUR, DRUMS, MOVE_COLOUR, SHAPE_COLOUR, block, drum, lily, podium, wagon } from './carnivalModels.js';
import { row } from './acts/actTools.js';

const TOP = 1.1; // the floor of a wagon
const TINT = {
  line: '#8d5cf6',
  drums: '#ff8a2a',
  paint: '#2f8cff',
  tower: '#46c04d',
  dance: '#ff5fae',
  lights: '#33407c',
  stones: '#19b5a5',
  own: '#ffb01f',
};

// What he made at a stop, small enough to ride along. Always made from the plan, so that it is there again tomorrow.
const LOAD = {
  line({ unit }, t) {
    row(unit.length, Math.min(1.15, 4.2 / unit.length)).forEach((x, i) => t.friend(unit[i], x, TOP, 0, 0.78));
  },
  drums(plan, t) {
    t.friend('bear', 0, TOP, -0.35, 1);
    DRUMS.slice(0, plan.drums).forEach(({ colour, r, h }, i) =>
      t.put(drum(colour, r * 0.55, h * 0.6), row(plan.drums, 1.45)[i], TOP, 0.45),
    );
  },
  paint({ unit, long }, t) {
    t.put(
      (k, g) => {
        k.box(g, 4.4, 1.8, 0.4, '#c98a4b', 0, 0.9, 0, 0.06);
        const w = 4.2 / long;
        row(long, w).forEach((x, i) => k.box(g, w - 0.03, 1.55, 0.5, COLOUR[at(unit, i)], x, 0.9, 0, 0.03));
        k.box(g, 4.6, 0.2, 0.7, '#ffd23c', 0, 1.86, 0, 0.06);
      },
      0,
      TOP,
      0.2,
    );
  },
  tower({ steps, need }, t) {
    [...steps, need].forEach((n, i) => {
      for (let j = 0; j < n; j += 1)
        t.put(block(Object.values(COLOUR)[[0, 1, 2, 3][i]]), row(4, 1.1)[i], TOP + j * 0.33, 0, 0, 0.78);
    });
  },
  dance({ unit }, t) {
    t.put(podium('#ffd23c'), 0, TOP, 0, 0, 0.7);
    t.friend({ jump: 'bunny', spin: 'cat', wave: 'panda' }[unit[0]], 0, TOP + 0.3, 0, 1);
    row(unit.length, 0.92).forEach((x, i) => t.sign(unit[i], MOVE_COLOUR[unit[i]], x, 0.72, 1.12, 0.36));
  },
  lights({ unit, long }, t) {
    t.put(
      (k, g) => {
        const n = Math.min(9, long);
        for (const s of [-1, 1]) k.drum(g, 0.08, 0.1, 2, '#ffffff', s * 2, 1, 0);
        for (let i = 0; i < n; i += 1) {
          const a = Math.PI - (i / (n - 1)) * Math.PI;
          k.ball(g, 0.27, k.paint(COLOUR[at(unit, i)], true), Math.cos(a) * 2, 1.9 + Math.sin(a) * 1, 0);
        }
      },
      0,
      TOP,
      0,
    );
    t.friend('mouse', 0, TOP, 0, 1);
  },
  stones({ unit }, t) {
    t.put(lily, 0, TOP, -0.1, 0, 1.2);
    t.friend('frog', 0, TOP + 0.2, -0.1, 1);
    row(unit.length, 0.92).forEach((x, i) => t.sign(unit[i], SHAPE_COLOUR[unit[i]], x, 0.72, 1.12, 0.36));
  },
  own(plan, t, own) {
    const three = own ?? FRIENDS.slice(0, 3);
    row(3, 1.35).forEach((x, i) => t.friend(three[i], x, TOP, 0, 0.92));
  },
};

export function buildFloat(tools, parent, plan, own) {
  const t = tools.forAct(parent, 0);
  t.put(wagon(TINT[plan.kind]), 0, 0, 0);
  LOAD[plan.kind](plan, t, own);
  return t.box;
}
