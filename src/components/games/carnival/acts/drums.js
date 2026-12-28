import { DRUMS, curtain, drum, stageBox } from '../carnivalModels.js';
import { ASK, DONE, WRONG } from '../carnivalWords.js';
import { V, row } from './actTools.js';

const PACE = 0.58;

// The bear plays, and he plays it back. Every round has one beat more.
export function drumsAct(ctx, plan) {
  const { beat, first } = plan,
    kinds = DRUMS.slice(0, plan.drums),
    xs = row(kinds.length, 2.9);
  ctx.put(stageBox('#ff8a2a', 8), 0, 0, -1.4);
  ctx.put(curtain('#7cc6ff', '#4a9df0', 8.6, 3.9), 0, 0, -2.85);
  const bear = ctx.friend('bear', 0, 0.44, -1.3, 1.35),
    drums = kinds.map(({ colour, r, h }, i) => ctx.put(drum(colour, r * 1.12, h), xs[i], 0, 1.7)),
    hits = drums.map(() => 0),
    lamps = beat.map((_, i) => {
      let mesh = null;
      ctx.loose((k, g) => (mesh = k.ball(g, 0.24, k.paint('#ffffff', true), 0, 0, 0)), row(beat.length, 0.8)[i], 3.35, -2.6);
      return mesh;
    });
  let n = first,
    phase = 'wait', // wait for the bear to be touched, show, mine, over
    at = 0;
  const light = (i, on) => ctx.colour(lamps[i], on ?? '#ffffff', true),
    dark = () =>
      lamps.forEach((lamp, i) => {
        lamp.visible = i < n;
        lamp.parent.position.x = (i - (n - 1) / 2) * 0.8;
        light(i);
      }),
    hit = (i, wait = 0) => {
      hits[i] = 1;
      ctx.play('drums', kinds[i].note, wait);
    };
  dark();
  function show(pause = 0.25) {
    ctx.calm();
    phase = 'show';
    dark();
    beat.slice(0, n).forEach((i, j) =>
      ctx.later(pause + j * PACE, () => {
        hit(i);
        ctx.hop(bear, 0.35, 0.3);
        light(j, kinds[i].colour);
      }),
    );
    ctx.later(pause + n * PACE + 0.1, () => {
      phase = 'mine';
      at = 0;
      dark();
      ctx.say(ASK.mine);
    });
  }
  function play(i) {
    hit(i);
    if (phase === 'wait') show(0.9); // any drum begins it
    if (phase !== 'mine') return;
    if (beat[at] !== i) {
      phase = 'show';
      ctx.later(0.35, () => {
        ctx.sfx('boing');
        ctx.missed(WRONG.drums);
      });
      ctx.later(1.7, () => show());
      return;
    }
    light(at, kinds[i].colour);
    at += 1;
    if (at < n) return;
    phase = 'over';
    ctx.later(0.4, () => {
      ctx.sfx('success');
      ctx.burst(V(0, 3, -1), 18, { speed: 4 });
    });
    if (n < beat.length) {
      n += 1;
      ctx.later(1.4, () => show());
    } else {
      beat.forEach((d, j) =>
        ctx.later(1 + j * 0.3, () => {
          hit(d);
          ctx.chime(j);
          ctx.hop(bear, 0.6, 0.28);
        }),
      );
      ctx.later(1.4 + beat.length * 0.3, () => ctx.finish(DONE.drums));
    }
  }
  const things = [{ id: 'bear', at: V(0, 1.7, -1.1) }, ...drums.map((g, i) => ({ id: i, at: V(xs[i], kinds[i].h * 0.9, 1.9) }))];
  const touch = (id) => {
    if (id !== 'bear') play(id);
    else if (phase === 'wait' || phase === 'mine') show();
  };
  const next = () => (phase === 'wait' ? things[0] : phase === 'mine' ? things[1 + beat[at]] : null);
  return {
    look: { wide: 9.4, high: 4.1, near: 3.4 },
    ask: () => [phase === 'mine' ? ASK.mine : ASK.drums],
    // Drumming begins with the finger, not when it is lifted.
    down(px, py) {
      const one = ctx.pick(px, py, things, 0.15);
      if (one) touch(one.id);
      return Boolean(one);
    },
    step: () => next() && touch(next().id),
    targets: () => (next() ? [{ id: next().id, ...ctx.project(next().at) }] : []),
    state: () => ({ phase, n, at }),
    tick(dt, clock) {
      ctx.swing(bear, clock, 1, phase === 'show' || phase === 'over');
      drums.forEach((g, i) => {
        hits[i] = Math.max(0, hits[i] - dt * 4.5);
        g.scale.set(1 + hits[i] * 0.1, 1 - hits[i] * 0.2, 1 + hits[i] * 0.1);
      });
    },
  };
}
