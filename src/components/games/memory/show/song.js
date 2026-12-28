import { V, row } from '../../carnival/acts/actTools.js';
import { SINGERS } from './showPlan.js';
import { cheer, makeRounds } from './showBits.js';
import { SHOW_SAY } from './showWords.js';

const NOTES = ['bell1', 'bell3', 'bell5', 'bell6', 'bell7'],
  COLOURS = ['#22b573', '#ff9d3c', '#ff7ab0', '#a9713d', '#7d68e8'],
  PACE = { little: [0.8, 0.72, 0.66], big: [0.62, 0.54, 0.46] };

// They sing one after the other, and he sings the same song. In every round it is one note longer.
export function songTrick(ctx, plan, _house, kept = 0) {
  const { little, level } = plan,
    { many } = plan.rounds[0],
    pace = PACE[little ? 'little' : 'big'][level],
    // On an upright screen four of them stand two by two.
    two = ctx.tall && many > 3,
    front = two ? Math.ceil(many / 2) : many,
    gap = two ? 2.5 : 2.3,
    spots = [...row(front, gap).map((x) => [x, 0, 0.4]), ...row(many - front, gap).map((x) => [x, 1.5, -1.9])];
  if (two) ctx.put((k, g) => k.box(g, front * gap + 0.4, 1.5, 2, '#8e6bd8', 0, 0.75, -1.9, 0.1));
  const all = spots.map(([x, y, z], i) => {
    const disc = ctx.loose(
      (k, g) => {
        k.drum(g, 1, 1.08, 0.36, COLOURS[i], 0, 0.18, 0, 34);
        k.drum(g, 0.9, 0.9, 0.06, '#fffaf0', 0, 0.38, 0, 34);
      },
      x,
      y,
      z,
    );
    return { i, x, y, z, disc, g: ctx.friend(SINGERS[i], x, y + 0.4, z, 1.1), light: 0, at: V(x, y + 1.2, z + 0.4) };
  });
  let round = null,
    phase = 'bell', // bell, song (or again: he hears it once more), ask, wait
    done = 0;
  const show = makeRounds(ctx, plan, {
    at: [0, 3.5],
    kept,
    more: SHOW_SAY.songMore,
    begin(one) {
      round = one;
      phase = 'bell';
      done = 0;
    },
    rung: () => sing(),
  });
  function voice(one) {
    one.light = 1;
    ctx.sfx(NOTES[one.i]);
    ctx.hop(one.g, 0.55, 0.32);
    ctx.burst(V(one.x, one.y + 2.3, one.z), 5, { speed: 2.4, colours: [COLOURS[one.i], '#ffffff'], fall: 2 });
  }
  function sing(name = 'song') {
    phase = name;
    done = 0;
    round.notes.forEach((n, i) => ctx.later(0.35 + i * pace, () => voice(all[n])));
    ctx.later(0.6 + round.notes.length * pace, () => {
      phase = 'ask';
      ctx.say(SHOW_SAY.songGo);
    });
  }
  function choose(one) {
    if (phase !== 'ask') return;
    if (round.notes[done] !== one.i) {
      phase = 'wait';
      ctx.sfx('boing');
      ctx.missed(SHOW_SAY.songNo);
      ctx.later(2, () => sing());
      return;
    }
    voice(one);
    done += 1;
    if (done < round.notes.length) return;
    phase = 'wait';
    ctx.later(0.7, () => {
      ctx.sfx('success');
      all.forEach(({ g }) => cheer(ctx, g, 2));
    });
    show.won(2);
  }
  show.put(true);
  const edge = Math.max(...spots.map(([x]) => x)) + 1.25;
  return {
    look: { x0: -edge, x1: edge, y1: two ? 4 : 2.7, z: 4.2, back: two ? -1.9 : 0.4, lean: 0.34 },
    ask: () => [show.waits() ? (show.n() ? SHOW_SAY.songMore : SHOW_SAY.song) : SHOW_SAY.songGo],
    down(px, py) {
      if (show.waits()) return ctx.pick(px, py, [{ at: show.bellAt }], 0.17) ? show.ring() : undefined;
      const one = ctx.pick(px, py, all, 0.17);
      if (one) choose(one);
      return Boolean(one);
    },
    step: () => (show.waits() ? show.ring() : phase === 'ask' && choose(all[round.notes[done]])),
    targets: () => (show.waits() ? [ctx.project(show.bellAt)] : phase === 'ask' ? [ctx.project(all[round.notes[done]].at)] : []),
    // Once more from the start: the song itself, and not only the words.
    again() {
      if (phase !== 'ask') return this.ask();
      sing('again');
      return [];
    },
    keep: () => show.n(),
    state: () => ({ phase, round: show.n() + (show.over() ? 1 : 0), over: show.over(), done, notes: round.notes }),
    tick(dt, clock) {
      show.tick(dt, clock);
      all.forEach((one, i) => {
        one.light = Math.max(0, one.light - dt * 2.2);
        one.disc.scale.set(1 + one.light * 0.22, 1, 1 + one.light * 0.22);
        ctx.swing(one.g, clock + i, 1, one.light > 0.2 || show.over());
      });
    },
  };
}
