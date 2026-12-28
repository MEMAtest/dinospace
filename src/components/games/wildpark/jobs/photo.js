import { JOB_SAY, askPhoto } from '../parkWords.js';
import { V } from '../../carnival/acts/actTools.js';
import { onTop } from '../parkSpots.js';

// How a group stands, like the dots on a dice.
const DOTS = {
  1: [[0, 0]],
  2: [
    [-0.8, -0.4],
    [0.8, 0.4],
  ],
  3: [
    [-0.9, 0.8],
    [0, -1],
    [0.9, 0.8],
  ],
  4: [
    [-0.78, -0.75],
    [0.78, -0.75],
    [-0.78, 0.85],
    [0.78, 0.85],
  ],
  5: [
    [-0.98, -0.95],
    [0.98, -0.95],
    [0, 0.08],
    [-0.98, 1.1],
    [0.98, 1.1],
  ],
};
const HALF = 2,
  MATS = ['#ffe08a', '#a9dcff', '#ffc3dc']; // half of the camera's frame

// The animals stand in groups. He takes a picture of the group with just so many.
export function photoJob(ctx, plan, { y, herd, animal, sway, camera }, kept) {
  const { groups, asks } = plan,
    spots = ctx.tall
      ? [
          [-2.05, -2.3],
          [2.05, -2.3],
          [0, 2.1],
        ]
      : [
          [-3.9, 0.2],
          [0, 0.2],
          [3.9, 0.2],
        ];
  const herds = groups.map((n, i) => {
    const [x, z] = spots[i];
    // A mat for every group, so that he sees which ones belong together.
    ctx.put((k, g) => (k.drum(g, 1.88, 1.88, 0.06, MATS[i], 0, 0, 0, 40).castShadow = false), x, y + 0.03, z);
    const list = DOTS[n].map(([dx, dz], j) =>
      animal(ctx, herd[(i + j) % herd.length], [x + dx, y, z + dz], 1.08, 1.08, -0.8 + (j % 2) * 0.3),
    );
    return { n, i, x, z, list, at: V(x, y + 0.7, z) };
  });
  const frame = ctx.loose((k, g) => {
    const c = k.paint('#ffd21f', true);
    for (const sx of [-1, 1])
      for (const sy of [-1, 1]) {
        k.box(g, 0.9, 0.16, 0.12, c, sx * (HALF - 0.45), sy * HALF, 0, 0.05);
        k.box(g, 0.16, 0.9, 0.12, c, sx * HALF, sy * (HALF - 0.45), 0, 0.05);
      }
    k.ball(g, 0.12, k.paint('#ff3d5a', true), HALF - 0.35, HALF - 0.35, 0.05);
  });
  frame.rotation.x = -0.5;
  onTop(frame, 5);
  let turn = kept ?? 0,
    over = false,
    held = false,
    seen = false, // the frame comes with his finger: before that it would look like the answer
    wait = false,
    want = V(...[spots[1][0], y + 1, spots[1][1] + 0.9]);
  frame.position.copy(want);
  const put = (one) => {
    if (!seen) frame.position.set(one.x, y + 0.85, one.z + 0.9);
    seen = true;
    want = V(one.x, y + 0.85, one.z + 0.9);
  };
  const near = (px, py) => {
    const p = ctx.reach(px, py, { y: y + 0.7 });
    if (!p) return null;
    const one = herds.map((group) => ({ group, far: Math.hypot(group.x - p.x, group.z - p.z) })).sort((a, b) => a.far - b.far)[0];
    return one.far < 2.7 ? one.group : null;
  };
  const ask = () => (over ? [] : [askPhoto(asks[turn])]);
  function shoot(one) {
    if (over || wait) return;
    put(one);
    if (one.n !== asks[turn].n) {
      ctx.sfx('boing');
      one.list.forEach((g) => ctx.hop(g, 0.3));
      ctx.missed(JOB_SAY.photoNo);
      ctx.later(0.7, () => (seen = held));
      return;
    }
    wait = true;
    ctx.later(0.22, () => {
      ctx.sfx('click');
      camera({ at: V(one.x, y + 0.7, one.z), half: HALF });
      ctx.burst(V(one.x, y + 2, one.z + 1), 16, { speed: 4, colours: ['#ffffff', '#fff3b0'] });
      one.list.forEach((g, i) => ctx.later(0.1 + i * 0.08, () => ctx.hop(g, 0.5)));
      turn += 1;
      if (turn === asks.length) {
        over = true;
        ctx.closing = true;
        ctx.later(1.5, () => ctx.finish(JOB_SAY.photoDone));
      } else
        ctx.later(0.8, () => {
          wait = seen = false;
          ctx.say(...ask());
        });
    });
  }
  const next = () => (over || wait ? null : herds.find((one) => one.n === asks[turn].n));
  return {
    look: ctx.tall ? { x0: -4, x1: 4, y1: y + 1.9, z: 4.1, back: -3 } : { x0: -5.8, x1: 5.8, y1: y + 2.3, z: 2.4, back: -1.4 },
    ask,
    down(px, py) {
      const one = near(px, py);
      held = Boolean(one);
      if (one && !wait) put(one);
      return held;
    },
    move(px, py) {
      const one = held && !wait && near(px, py);
      if (one) put(one);
    },
    up(px, py) {
      if (!held) return;
      held = false;
      const one = herds.find((group) => group.x === want.x && Math.abs(group.z + 0.9 - want.z) < 0.01) ?? near(px, py);
      if (one) shoot(one);
    },
    step: () => next() && shoot(next()),
    targets: () => (next() ? [ctx.project(next().at)] : []),
    keep: () => turn,
    state: () => ({ turn, over }),
    tick(dt, clock) {
      frame.position.lerp(want, ctx.reduced ? 1 : Math.min(1, dt * 14));
      frame.visible = seen && !over;
      herds.forEach(({ list }, i) => list.forEach((g, j) => sway(g, clock + i + j * 0.7, false)));
    },
  };
}
