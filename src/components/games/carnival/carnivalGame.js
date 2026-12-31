import { rewardClaimToken } from '../../../data/playerRewards.js';
import { earnPatternBadge } from '../../../data/patternAdventureProgress.js';
import { SONGS, midiOf, notesFor } from '../tunes/tunesPlan.js';
import { STOPS, newShow, placeOf, planShow, readShow, writeShow } from './carnivalPlan.js';
import { SAY } from './carnivalWords.js';
import { luckOf } from '../../../data/luck.js';

const GAME = 'pattern';
export const showStart = () => ({ phase: 'march', stop: 0, show: 1, kind: null, n: 0, slips: 0 });

// What happens in a carnival. `show` is given each new state of the buttons.
export function carnivalGame({ playerId, big, world, talk, music, out, show: tell }) {
  let save = readShow(playerId);
  const luck = luckOf(playerId, 'carnival', save.stop > 0 || save.there);
  let plans = planShow(save.show, big, luck),
    state = showStart(),
    slips = 0,
    helps = 0,
    song = null,
    at = 0, // where in the song he is, in beats
    beats = 0,
    marched = save.stop > 0 || save.there;
  const { say, soon, stop: hush } = talk,
    sfx = (name) => out.current.playSfx?.(name),
    event = (name, more) => out.current.onGameEvent?.(GAME, name, { level: save.show, ...more }),
    show = (patch) => {
      state = { ...state, ...patch };
      tell(state);
    },
    store = (next) => {
      save = next;
      writeShow(playerId, next);
    },
    play = (who, note, wait = 0) => music.current?.play(who, note, music.current.now() + wait);

  // ---- marching: every beat of the drum plays the next notes of the song --------------------------------------
  function beat() {
    const speed = 60 / song.speed;
    play('drums', beats % 2 ? 1 : 0);
    if (beats % 4 === 3) play('drums', 2, speed / 2);
    beats += 1;
    let t = 0;
    const notes = notesFor(song, true),
      long = notes.reduce((n, one) => n + one.beats, 0);
    notes.forEach(({ key, beats: b }) => {
      if (t >= at - 0.001 && t < at + 1 - 0.001) play('trumpet', midiOf(key, song), (t - at) * speed);
      t += b;
    });
    at = at + 1 >= long - 0.001 ? 0 : at + 1;
  }
  const drum = () => {
    if (state.phase !== 'march' && state.phase !== 'fair') return;
    if (!world.step()) return;
    if (!marched) {
      marched = true;
      hush();
    }
    beat();
    show({ n: state.n + 1 });
  };
  const open = () => {
    plans = planShow(save.show, big, luck);
    song = SONGS[(save.show + luck - 1) % SONGS.length];
    at = beats = 0;
    world.open({ plan: plans, place: placeOf(save.show, luck), stop: save.stop, there: save.there, own: save.own, amari: big });
    show({ ...showStart(), show: save.show, stop: save.stop, kind: plans[save.stop]?.kind ?? null });
    if (save.there) arrived(true);
  };
  const again = () => {
    if (state.phase === 'act') say(...world.ask());
    else say(state.phase === 'fair' ? SAY.fair : SAY.march);
  };
  function arrived(quiet = false) {
    slips = helps = 0;
    if (!save.there) store({ ...save, there: true });
    if (save.stop >= STOPS) {
      show({ phase: 'fair', kind: null, slips: 0 });
      sfx('levelup-big');
      say(SAY.fair);
      if (quiet) return;
      event('round_completed');
      event('level_completed');
      earnPatternBadge(playerId, save.show);
      out.current.onCelebrate?.('What a carnival!', 2, 0, GAME, {
        quiet: true,
        rewardToken: rewardClaimToken(GAME, `carnival-${save.show}`),
      });
      return;
    }
    show({ phase: 'act', kind: plans[save.stop].kind, slips: 0 });
    say(...world.ask());
  }

  // ---- what the acts tell --------------------------------------------------------------------------------------
  const heard = (name, what) => {
    if (name === 'play') play(what.who, what.note, what.wait);
    else if (name === 'sfx') sfx(what);
    else if (name === 'say') say(...what);
    else if (name === 'arrived') arrived();
    else if (name === 'missed') {
      slips += 1;
      helps = 0;
      event('answer_wrong', { correct: false, item: plans[save.stop]?.kind });
      show({ slips });
      say(what);
    } else if (name === 'finished') {
      const own = what.keep ? { ...save.own, [save.stop]: what.keep } : save.own;
      event('answer_correct', { correct: true, firstAttempt: slips < 1, item: plans[save.stop].kind });
      // It is kept at once, whatever he does next.
      store({ ...save, own, stop: save.stop + 1, there: false });
      show({ phase: 'busy', slips: 0 });
      sfx('levelup');
      say(what.line, SAY.join);
      soon(700, () => {
        world.finish(what.keep);
        show({ stop: save.stop, kind: plans[save.stop]?.kind ?? null, n: 0 });
        soon(1300, () => show({ phase: 'march' }));
      });
    }
  };
  const sky = (x, y) => {
    if (state.phase !== 'fair') return;
    world.firework(x, y);
    sfx('sparkle');
    play('bells', [72, 76, 79, 84][Math.floor(Math.random() * 4)]);
  };
  const next = () => {
    if (state.phase !== 'fair') return;
    hush();
    sfx('whoosh');
    store(newShow(save.show + 1));
    marched = false;
    open();
    say(SAY.hello);
  };
  // After a long wait: first he hears it again, and only then a hand points.
  const help = () => {
    helps += 1;
    if (state.phase === 'march') return { drum: true };
    if (state.phase !== 'act') return null;
    if (helps === 1 && slips < 2) {
      say(...world.ask());
      return null;
    }
    return world.targets()[0] ?? null;
  };

  queueMicrotask(() => {
    open();
    if (!save.there) say(marched ? SAY.back : SAY.hello);
  });
  return { drum, again, sky, next, help, heard, touched: () => (helps = 0) };
}
