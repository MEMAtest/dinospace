import { rewardClaimToken } from '../../../data/playerRewards.js';
import { isSlip } from './dayMaths.js';
import {
  DAYS,
  STOPS,
  clockOf,
  dayTimes,
  emptyDays,
  endMoment,
  isOpen,
  momentNow,
  nextDay,
  offBy,
  openDays,
  readDays,
  sameTime,
  startDay,
  turnDay,
  writeDays,
} from './dayPlan.js';
import { DO, DONE, HELLO, LATER, PRAISE, SAY, WHEN, timeLine } from './dayWords.js';

const GAME = 'timeteller',
  TICK = 40,
  TWICE = 700, // a second tap on Play so soon is not a stop
  REST = {
    phase: 'map', // map, ask (the clock), run (the hands go round), busy, do, end, party
    kind: null,
    time: null, // the time that is asked for
    options: [],
    wrong: [],
    left: 0,
    glow: null,
    n: 0,
  };
export const dayStart = () => ({
  ...REST,
  open: null,
  id: null,
  day: 480,
  round: 0,
  at: 0,
  slips: 0,
  photos: [],
  save: emptyDays(),
});

// What happens in a day. `show` is given each new state of the clock and the buttons.
export function dayGame({ playerId, little, world, talk, out, show: tell }) {
  let save = readDays(playerId),
    state = dayStart(),
    moment = null,
    slips = 0,
    helps = 0,
    over = false, // this moment has been written down
    fresh = false, // a new day has opened
    late = false, // he let the clock run past the time
    met = false, // the hands have been explained
    running = null,
    since = 0,
    raw = 0;
  const { say, then, soon, stop: hush } = talk,
    sfx = (name) => out.current.playSfx?.(name),
    event = (name, more) => out.current.onGameEvent?.(GAME, name, { level: save.level, ...more }),
    show = (patch) => {
      state = { ...state, ...patch };
      tell(state);
    },
    store = (next) => {
      save = next;
      writeDays(playerId, next);
      show({ save: next });
    },
    halt = () => {
      clearInterval(running);
      running = null;
    },
    quiet = () => {
      halt();
      hush();
    };

  // ---- choosing a day --------------------------------------------------------------------------------------------------
  const live = (day, lived, seed, level, now) => world.live(day, dayTimes(day, level, seed, little), lived, playerId, now);
  const preview = () => {
    const day = nextDay(save),
      { seed, level, at } = save.now ?? { seed: 1, level: 0, at: 0 };
    live(day, at, seed, level, dayTimes(day, level, seed, little)[at]);
  };
  const map = () => {
    quiet();
    moment = null;
    preview();
    show({ ...REST, open: null, id: null, round: state.round + 1, photos: [], at: 0 });
  };
  const open = (day) => {
    quiet();
    if (!isOpen(save, day)) {
      sfx('wrong');
      say(SAY.closed);
      return;
    }
    sfx('whoosh');
    store(startDay(save, day));
    // Pictures of what he did before he left are gone; a small sign stands in for each.
    const { seed, level } = save.now,
      times = dayTimes(day, level, seed, little);
    show({ photos: DAYS[day].slice(0, save.now.at).map((id, i) => ({ id, time: times[i], key: `was-${i}` })), open: day });
    ask(HELLO[day], true);
  };
  const close = () => {
    sfx('tap');
    map();
    say(SAY.hello);
  };

  // ---- the clock ------------------------------------------------------------------------------------------------------
  const line = () => {
    const { kind, id, time, gone } = moment;
    if (kind === 'read') return [SAY.read];
    if (kind === 'later') return [LATER[gone]];
    if (kind === 'pick') return [WHEN[id], timeLine(time), SAY.pick];
    if (kind === 'catch') return [WHEN[id], timeLine(time), state.phase === 'run' ? SAY.stop : SAY.catch];
    return [WHEN[id], timeLine(time)];
  };
  const ask = (hello, build) => {
    moment = momentNow(save, little);
    const { day, seed, level, at } = save.now,
      { kind, time, before, id, options = [] } = moment,
      from = kind === 'catch' ? moment.start : kind === 'read' || kind === 'pick' ? time : before;
    slips = helps = 0;
    over = late = false;
    raw = kind === 'pick' ? before : from;
    if (build) live(day, at, seed, level, raw);
    else {
      world.clock(at);
      world.time(raw);
    }
    show({
      ...REST,
      open: day,
      id,
      kind,
      time,
      digital: moment.digital,
      gone: moment.gone,
      options,
      day: raw,
      at,
      round: state.round + 1,
      phase: 'ask',
      slips: 0,
    });
    // The first time, the two hands say what they are for.
    const teach = !met && kind === 'set';
    if (teach) {
      met = true;
      const glow = (name) => ({ run: () => show({ glow: name }) });
      say(hello, ...line(), glow('hour'), SAY.short, ...(little ? [] : [glow('minute'), SAY.long]), glow(null), SAY.set);
    } else say(hello, ...line(), kind === 'set' ? SAY.set : null);
  };
  const again = () => {
    if (state.phase === 'do') say(DO[moment.id]);
    else if (moment && (state.phase === 'ask' || state.phase === 'run')) say(...line());
    else if (state.phase === 'party') say(SAY.end);
    else say(SAY.hello);
  };
  const right = () => {
    halt();
    event('answer_correct', { firstAttempt: slips < 1, correct: true, item: moment.id, response: timeLine(moment.time) });
    show({ phase: 'busy', day: moment.time, glow: null });
    sfx('success');
    world.begin(moment.at);
    say(slips ? timeLine(moment.time) : PRAISE[(moment.at + save.lived) % PRAISE.length]);
    soon(1500, () => {
      show({ phase: 'do', left: moment.n, n: moment.n });
      say(DO[moment.id]);
    });
  };
  const wrong = (text, more) => {
    slips += 1;
    helps = 0;
    sfx('wrong');
    event('answer_wrong', { correct: false, item: moment.id });
    show({ slips, ...more });
    say(text);
  };
  // The hands follow the finger, and the day follows the hands.
  const turn = (next) => {
    if (state.phase === 'party') {
      show({ day: turnDay(state.day, next) });
      world.time(state.day);
      sfx('tock');
      return;
    }
    if (state.phase !== 'ask' || (state.kind !== 'set' && state.kind !== 'later')) return;
    show({ day: turnDay(state.day, next), glow: null });
    world.time(state.day);
    sfx('tock');
  };
  const letGo = (time, hand, moved = true) => {
    if (state.phase !== 'ask' || (state.kind !== 'set' && state.kind !== 'later')) return;
    if (!moved) {
      // A touch that turned nothing is not an answer.
      say(...line());
      return;
    }
    const want = clockOf(moment.time);
    if (sameTime(state.day, moment.time)) {
      right();
      return;
    }
    if (!isSlip(time, want, hand)) {
      // Half way there: one hand is right.
      sfx('pop');
      if (!little && slips) say(time.minute === want.minute ? SAY.hour : SAY.minute);
      return;
    }
    wrong(moment.kind === 'later' ? LATER[moment.gone] : timeLine(moment.time));
  };
  // The hands go round by themselves, but only after he has started them, and he stops them.
  const run = () => {
    if (state.kind !== 'catch' || (state.phase !== 'ask' && state.phase !== 'run')) return;
    if (state.phase === 'run') {
      if (performance.now() - since < TWICE) return;
      halt();
      const off = offBy(state.day, moment.time);
      if (off <= moment.near) {
        right();
        return;
      }
      const early = (((moment.time - state.day) % 720) + 720) % 720 < 360;
      show({ phase: 'ask' });
      // He need not wait for the hands to go all the way round again.
      late = !early;
      wrong(early ? SAY.early : SAY.late);
      return;
    }
    hush();
    sfx('tap');
    show({ phase: 'run' });
    raw = late ? moment.start : state.day;
    late = false;
    since = performance.now();
    let before = performance.now(),
      hour = Math.floor(raw / 60);
    running = setInterval(() => {
      const now = performance.now();
      // A tab that was asleep must not jump over the right time.
      raw += (Math.min(120, now - before) / 1000 / moment.pace) * 60;
      before = now;
      if (Math.floor(raw / 60) !== hour) {
        hour = Math.floor(raw / 60);
        sfx('tock');
      }
      show({ day: raw });
      world.time(raw);
    }, TICK);
  };
  const pick = (option) => {
    if (state.phase !== 'ask' || (state.kind !== 'pick' && state.kind !== 'read')) return;
    const time = option.time ?? option;
    if (state.wrong.includes(time)) return;
    if (sameTime(time, moment.time)) {
      right();
      return;
    }
    wrong(moment.kind === 'read' ? SAY.again : timeLine(moment.time), { wrong: [...state.wrong, time] });
  };

  // ---- living it --------------------------------------------------------------------------------------------------------
  const keep = () => {
    if (over) return;
    over = true;
    const { day } = save.now,
      { lived } = save,
      was = openDays(save);
    store(endMoment(save, slips));
    if (save.now) return;
    event('round_completed');
    event('level_completed');
    out.current.onCelebrate?.('What a lovely day!', 2, 0, GAME, {
      quiet: true,
      rewardToken: rewardClaimToken(GAME, `day-${day}-${lived}`),
    });
    fresh = openDays(save) > was;
  };
  const touch = (n) => {
    if (state.phase !== 'do' || n === null) return;
    const done = world.press(n);
    if (!done) return;
    helps = 0;
    sfx(done.left ? 'pop' : 'sparkle');
    show({ left: done.left });
    if (done.left) return;
    show({ phase: 'busy' });
    // It is kept at once, whatever he does next.
    keep();
    const { id, time, at } = moment;
    soon(850, () => {
      world.end();
      sfx('levelup');
      say(DONE[id]);
      soon(700, () => {
        const src = world.photo();
        sfx('clack');
        show({ photos: [...state.photos, { src, id, time, key: `${state.round}-${at}` }], flash: `${state.round}` });
      });
      soon(1500, () => {
        if (world.ride()) sfx('whoosh');
        show({ phase: 'end' });
      });
    });
  };
  const next = () => {
    if (state.phase !== 'end' && state.phase !== 'party') return;
    quiet();
    sfx('whoosh');
    if (state.phase === 'party') {
      map();
      say(fresh ? SAY.fresh : SAY.hello);
      fresh = false;
      return;
    }
    if (save.now) {
      ask();
      return;
    }
    // The whole day once more: he turns the hands, and sees it all.
    world.again();
    sfx('levelup-big');
    show({ ...REST, open: state.open, id: null, at: STOPS, phase: 'party', day: moment.time, round: state.round + 1 });
    soon(700, world.confetti);
    say(SAY.end);
  };
  const look = (time) => {
    if (state.phase !== 'party') return;
    sfx('tap');
    show({ day: time });
    world.time(time);
    say(timeLine(time));
  };

  // After a long wait: first he hears it again, and only then a hand points.
  const help = () => {
    helps += 1;
    if (state.phase === 'do') return helps > 1 ? { bit: world.waiting()[0] } : null;
    if (state.phase !== 'ask') return null;
    if (helps === 1 && !slips) {
      say(...line());
      return null;
    }
    if (moment.kind === 'catch') return { run: true };
    if (moment.kind === 'pick' || moment.kind === 'read')
      return { option: moment.options.findIndex((one) => sameTime(one.time ?? one, moment.time)) };
    const now = clockOf(state.day),
      want = clockOf(moment.time),
      hand = now.minute !== want.minute && !little ? 'minute' : 'hour';
    show({ glow: hand });
    return { hand, to: hand === 'minute' ? want.minute / 5 || 12 : want.hour };
  };

  show({ save });
  preview();
  then(SAY.hello);
  return { open, close, again, turn, letGo, run, pick, touch, next, look, help, halt };
}
