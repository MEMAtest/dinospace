import { rewardClaimToken } from '../../../data/playerRewards.js';
import {
  PLACES,
  STOPS,
  endStop,
  emptyEagle,
  isOpen,
  openPlaces,
  readEagle,
  startTrip,
  stopNow,
  writeEagle,
} from './eaglePlan.js';
import { ARRIVE, FIND, FOUND, PRAISE, SAY, WITH } from './eagleWords.js';
import { luckOf } from '../../../data/luck.js';

const GAME = 'eagleeyes',
  LOOK_FIRST = new Set(['changed', 'gone', 'shuffle', 'peek']),
  REST = {
    open: null, // the place he is in
    phase: 'map', // map, look (he must touch the eye), busy, find, end, party
    kind: null,
    ask: null, // { ids, balloon, shadow }: what the eagle is thinking of
    options: [],
    shots: 0,
    found: [], // who has come out already, when several are hiding
    need: 1,
    shut: false, // the eagle's eyes are shut
    before: false, // he is looking at how it was
    n: 0,
  };
export const eagleStart = () => ({ ...REST, round: 0, at: 0, photos: [], save: emptyEagle() });

// What happens on a trip. `show` is given each new state of the buttons; `out` holds what the app wants to hear.
export function eagleGame({ playerId, little, world, talk, out, show: tell }) {
  let save = readEagle(playerId),
    state = eagleStart(),
    stop = null,
    slips = 0,
    helps = 0,
    done = new Set(), // the slots that he has found here
    got = []; // the animals of this trip
  const luck = luckOf(playerId, 'eagle', Boolean(save.now));
  const { say, then, soon, stop: hush } = talk,
    sfx = (name) => out.current.playSfx?.(name),
    event = (name, more) => out.current.onGameEvent?.(GAME, name, more),
    show = (patch) => {
      state = { ...state, ...patch };
      tell(state);
    },
    store = (next) => {
      save = next;
      writeEagle(playerId, next);
      show({ save: next });
    };

  // ---- the postcards ------------------------------------------------------------------------------------------
  const map = () => {
    hush();
    stop = null;
    world.rest();
    show({ ...REST, round: state.round + 1, photos: [], at: 0 });
  };
  const open = (place) => {
    hush();
    if (!isOpen(save, place)) {
      sfx('wrong');
      say(SAY.closed);
      return;
    }
    sfx('whoosh');
    store(startTrip(save, place));
    got = [...save.now.got];
    world.go(place);
    show({ photos: [] });
    begin(ARRIVE[place]);
  };
  const close = () => {
    sfx('tap');
    map();
    say(SAY.hello);
  };

  // ---- one stop ---------------------------------------------------------------------------------------------------
  const task = () => {
    const { kind, id, balloon, all } = stop;
    if (kind === 'hide') return all ? [SAY.hideAll] : [SAY.hide, FIND[id]];
    if (kind === 'clue') return [FIND[id], balloon && WITH[balloon]];
    if (kind === 'odd') return [SAY.odd];
    if (kind === 'peek') return state.phase === 'look' ? [FIND[id], SAY.peek] : [FIND[id]];
    if (state.phase === 'look') return [kind === 'shuffle' ? SAY.shuffle : SAY.look];
    return [kind === 'shuffle' ? SAY.where : SAY[kind]];
  };
  const begin = (hello) => {
    stop = stopNow(save, little, luck);
    slips = helps = 0;
    done = new Set();
    const { kind, id, balloon = null, all, cast, options = [], need } = stop,
      thinks = { hide: all ? cast.map((one) => one.id) : [id], clue: [id], peek: [id], shuffle: [id] }[kind];
    world.lay(stop, save.now.stop);
    show({
      ...REST,
      open: save.now.place,
      round: state.round + 1,
      at: save.now.stop,
      phase: LOOK_FIRST.has(kind) ? 'look' : 'find',
      kind,
      // Later on he is shown only a shadow.
      ask: thinks
        ? { ids: thinks, balloon, shadow: !little && save.now.level >= 2 && (kind === 'hide' || kind === 'clue') }
        : null,
      options,
      need,
      n: stop.n,
    });
    say(hello, ...task());
  };
  const ask = () => {
    if (!stop) {
      say(SAY.hello);
      return;
    }
    if (state.phase === 'look' || state.phase === 'find') say(...task());
  };

  // The eye: now it begins.
  const blink = (run, after) => {
    show({ shut: true, phase: 'busy' });
    sfx('whoosh');
    soon(620, run);
    soon(1150, () => {
      show({ shut: false });
      after();
    });
  };
  const eye = () => {
    const { phase, kind } = state;
    if (phase === 'find' && (kind === 'changed' || kind === 'gone')) {
      // How was it before? Only while the eagle remembers.
      const slot = stop.answers[0];
      blink(
        () => {
          world.alter(false, slot);
          show({ before: true });
        },
        () =>
          soon(2400, () =>
            blink(
              () => {
                world.alter(true, slot);
                show({ before: false });
              },
              () => show({ phase: 'find' }),
            ),
          ),
      );
      return;
    }
    if (phase !== 'look') return;
    hush();
    helps = 0;
    if (kind === 'changed' || kind === 'gone') {
      blink(
        () => world.alter(true, stop.answers[0]),
        () => {
          show({ phase: 'find' });
          say(SAY[kind]);
        },
      );
    }
    if (kind === 'shuffle') {
      show({ phase: 'busy' });
      sfx('pop');
      world.cover();
      let wait = 750;
      for (const [a, b] of stop.swaps) {
        soon(wait, () => {
          sfx('whoosh');
          world.swap(a, b, stop.pace);
        });
        wait += stop.pace * 1000 + 160;
      }
      soon(wait + 200, () => {
        show({ phase: 'find' });
        say(SAY.where);
      });
    }
    if (kind === 'peek') {
      show({ phase: 'find' });
      say(SAY.quick);
      turns = 0;
      soon(700, peep);
    }
  };
  // Somebody pops up, and goes away again.
  let turns = 0;
  const peep = () => {
    if (state.kind !== 'peek' || state.phase !== 'find') return;
    const next = stop.order[turns % stop.order.length],
      mine = (turns += 1);
    world.pop(next);
    sfx('pop');
    soon(stop.pace * 1000, () => {
      if (mine !== turns || state.phase !== 'find') return;
      world.pop(null);
      soon(450, peep);
    });
  };

  // ---- found, or not ---------------------------------------------------------------------------------------------
  const wrong = (line, much = 1) => {
    slips += much;
    helps = 0;
    sfx('wrong');
    if (much === 1) event('answer_wrong', { correct: false });
    say(line);
    show({ slips });
  };
  const snap = (id, slot, wait, last) =>
    soon(wait, () => {
      sfx('clack');
      const src = world.photo(slot);
      show({
        photos: [...state.photos, { id, src, key: `${state.round}-${slot}-${state.photos.length}` }],
        flash: state.photos.length,
      });
      last?.();
    });
  // Everything here has been found. It is kept at once, and the photo comes after.
  const won = (ids) => {
    got = [...new Set([...got, ...ids])];
    const { place } = save.now,
      { flown } = save,
      was = openPlaces(save);
    event('answer_correct', { firstAttempt: slips < 1, correct: true });
    store(endStop(save, ids, slips >= 1));
    if (save.now) return;
    event('round_completed', { level: save.flown });
    event('level_completed', { level: save.flown });
    out.current.onCelebrate?.('What a great trip!', 2, 0, GAME, {
      quiet: true,
      rewardToken: rewardClaimToken(GAME, `trip-${place}-${flown}`),
    });
    fresh = openPlaces(save) > was;
  };
  let fresh = false; // a new place has opened
  const end = () => show({ phase: 'end' });
  const praise = (id) => [PRAISE[save.flown % PRAISE.length], FOUND[id]][(state.at + save.flown) % 2];
  const touch = (slot) => {
    if (state.phase !== 'find' || !stop || slot === null) return;
    const { kind, cast, answers, id } = stop,
      right = answers.includes(slot),
      there = cast.find((one) => one.slot === slot);
    if (kind === 'gone') {
      world.no(slot);
      sfx('pop');
      return;
    }
    if (kind === 'peek') {
      const { out: up } = world.state();
      if (!up || up.slot !== slot) return;
      if (up.id !== id) {
        world.no(slot);
        wrong(SAY.notMe);
        return;
      }
      const shots = state.shots + 1;
      turns += 1;
      world.joy(slot);
      show({ shots, phase: shots === state.need ? 'busy' : 'find' });
      sfx('sparkle');
      if (shots === state.need) {
        won([id]);
        snap(id, slot, 260, () => {
          say(praise(id));
          soon(900, end);
        });
      } else {
        soon(120, () => {
          sfx('clack');
          show({ flash: `s${shots}` });
        });
        soon(700, () => {
          world.pop(null);
          soon(380, peep);
        });
      }
      return;
    }
    if (done.has(slot)) return;
    if (!right) {
      if (kind === 'shuffle') {
        world.raise(slot);
        done.add(slot);
      }
      world.no(slot);
      if (kind === 'hide' && !there) wrong(SAY.empty, 0.4);
      else wrong(kind === 'shuffle' ? SAY.empty : kind === 'hide' ? SAY.notMe : SAY.again);
      return;
    }
    done.add(slot);
    helps = 0;
    sfx('sparkle');
    if (kind === 'shuffle') world.raise(slot);
    world.joy(slot);
    const who = kind === 'changed' ? stop.change.id : (there?.id ?? id),
      wait = kind === 'hide' || kind === 'shuffle' ? 800 : 420;
    if (kind === 'hide' && stop.all && answers.some((one) => !done.has(one))) {
      snap(who, slot, wait);
      say(FOUND[who], SAY.more);
      show({ shots: done.size, found: [...state.found, who] });
      return;
    }
    show({ phase: 'busy', shots: done.size, found: [...state.found, who] });
    won(stop.all ? cast.map((one) => one.id) : [...new Set([id, who])]);
    snap(who, slot, wait, () => {
      say(kind === 'odd' && who !== id ? FOUND[who] : praise(who));
      soon(900, end);
    });
  };
  // Who has gone? He chooses a picture.
  const pick = (id) => {
    if (state.phase !== 'find' || state.kind !== 'gone') return;
    const slot = stop.answers[0];
    if (id !== stop.id) {
      const still = stop.cast.find((one) => one.id === id);
      // That one is still there: look, here it is!
      world.no(still.slot);
      wrong(SAY.again);
      show({ options: state.options.filter((one) => one !== id || state.options.length <= 2) });
      return;
    }
    sfx('sparkle');
    show({ phase: 'busy' });
    won([id]);
    world.alter(false, slot);
    world.joy(slot);
    snap(id, slot, 700, () => {
      say(FOUND[id]);
      soon(900, end);
    });
  };

  const next = () => {
    hush();
    sfx('whoosh');
    if (state.phase === 'party') {
      map();
      say(fresh ? SAY.place : SAY.hello);
      fresh = false;
      return;
    }
    if (save.now) {
      begin();
      return;
    }
    // Everybody together for the last picture.
    world.together(got.slice(0, 8));
    sfx('levelup-big');
    show({ ...REST, open: state.open, at: STOPS, phase: 'party', round: state.round + 1 });
    soon(1300, world.confetti);
    say(SAY.end);
  };

  // ---- the album ---------------------------------------------------------------------------------------------------
  const album = (on) => {
    hush();
    sfx(on ? 'pop' : 'tap');
    show({ phase: on ? 'album' : 'map', round: state.round + 1 });
    say(on ? SAY.album : SAY.hello);
  };
  const meet = (id) => {
    sfx(save.seen[id] ? 'pop' : 'tap');
    say(save.seen[id] ? FOUND[id] : SAY.missing);
  };

  // If he waits a long time: first somebody moves a little, and only then a hand points.
  const help = () => {
    const { phase, kind } = state;
    if (phase === 'look') return { eye: true };
    if (phase !== 'find' || kind === 'peek') return null;
    helps += 1;
    const slot = stop.answers.find((one) => !done.has(one));
    if (kind === 'gone') return helps > 1 ? { option: stop.id } : { eye: true };
    if (helps === 1) {
      world.hint(slot);
      return null;
    }
    return { slot };
  };

  show({ save });
  world.go(save.now?.place ?? Object.keys(PLACES)[(openPlaces(save) + save.flown) % openPlaces(save)]);
  then(SAY.hello);
  return { open, close, ask, eye, touch, pick, next, album, meet, help };
}
