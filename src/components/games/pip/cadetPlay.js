// One mission being played: what is on the cards, Run and Step, and what is said. The screen shows `ui`; the
// world shows Pip. Nothing moves until Run or Step is pressed, and nothing is ever done for him.
import { WORDS, cardAt, emptyBox, put, putBox, samePlace, take, times, isBox } from './cadetProgram.js';
import { STOPS, begin, culprit, holeIn, simulate } from './cadetRun.js';
import { hint } from './cadetHint.js';
import { IDEA, SAY, TURN, WON } from './pipWords.js';

const NOTE = { up: 'bell5', right: 'bell4', down: 'bell2', left: 'bell3', fwd: 'bell5', tl: 'bell3', tr: 'bell4' };
const SAID = { fwd: TURN.step, tl: TURN.lt, tr: TURN.rt };
export const LONG = Object.freeze({
  drive: 620,
  turn: 460,
  light: 620,
  scan: 950,
  edge: 850,
  rock: 850,
  pool: 1300,
  friend: 850,
  dark: 850,
  work: 1700,
  gate: 850,
  machine: 850,
});
const PAST = 60;

// The short words on the screen when he stops. Never only "failed".
export const WHY = Object.freeze({
  rock: 'A rock is in the way.',
  edge: 'That is the edge.',
  pool: 'Splash! A pool.',
  friend: 'Somebody is there!',
  dark: 'It is dark in there.',
  gate: 'The gate is shut.',
  machine: 'The machine is there!',
  short: 'Not at the star yet.',
  left: 'Somebody is hiding!',
  gem: 'Get the battery first.',
  plug: 'Not at the plug yet.',
});
const ORDER = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh'];

export function ideaLines(mission) {
  const { mode, extra, tasks, little, theirs } = mission;
  if (mode === 'fix') return { say: SAY.fix, words: 'One card is wrong. Find it!' };
  if (mode === 'repeat') return { say: IDEA.loop, words: 'One command can repeat!' };
  if (mode === 'maze')
    return theirs ? { say: SAY.mazeOther, words: 'Your brother made this!' } : { say: SAY.mazeTry, words: 'Show Pip your maze!' };
  if (extra === 'turns') return { say: IDEA.turns, words: 'Turn, then go forward!' };
  if (mode === 'make') {
    if (tasks.gate) return { say: SAY.star, more: SAY.go, words: 'Turn the machine on!' };
    const words = tasks.friend ? 'Use the sensor too!' : tasks.tunnel ? 'Lights on in the dark!' : 'Drive to the star!';
    return { say: SAY.star, more: tasks.friend ? SAY.hiding : tasks.tunnel ? SAY.night : null, words };
  }
  if (extra === 'gem') return { say: little ? IDEA.cardfetch : IDEA.fetch, words: 'Battery first, then the plug!' };
  return { say: IDEA.arrows, words: 'Show Pip the way!' };
}

export function createCadetPlay({ mission, program, world, talk, sfx, show: tell, onChange, onWon, onWrong }) {
  const { board, little } = mission,
    idea = ideaLines(mission),
    slow = little ? 1.18 : 1;
  let state = {
      program,
      pick: null, // the card that the next arrow changes
      open: emptyBox(program), // the repeat box that is waiting for its command
      before: null, // a hole in front of this card, for something that is missing there
      past: [],
      status: 'edit', // edit, running, stepping, stopped, won
      lit: null, // the card being done
      checked: [], // cards that have been done
      bad: null, // the card that needs changing, or 'end'
      why: null,
      bubble: null,
      hint: null,
      note: null,
      slips: 0,
    },
    run = null, // { list, end, at }
    heard = null, // what was said when he stopped
    moving = false;
  const show = (patch) => {
    state = { ...state, ...patch };
    // An empty box always waits for its arrow.
    if (state.open === null && !state.pick && state.before === null) state.open = emptyBox(state.program);
    tell(state);
  };
  // A run that is going is called off; what is being said is only cut short then.
  const resting = () => {
    if (run) talk.stop();
    run = null;
    moving = false;
    world.home();
  };
  // Any change to the cards puts Pip back at the beginning.
  const change = (next, patch = {}) => {
    const past = [...state.past, state.program].slice(-PAST);
    resting();
    show({
      program: next,
      past,
      status: 'edit',
      lit: null,
      checked: [],
      bad: null,
      why: null,
      bubble: null,
      hint: null,
      note: null,
      pick: null,
      open: null,
      before: null,
      ...patch,
    });
    onChange?.(next);
  };
  const at = () => ({ pick: state.pick, open: state.open, before: state.before });
  const locked = () => state.status === 'running' || state.status === 'won' || moving;
  const refuse = (line, note) => {
    sfx('wrong');
    if (line) talk.say(line);
    show({ note, hint: null });
  };

  // ---- the cards --------------------------------------------------------------------------------------------
  const press = (command) => {
    if (locked()) return;
    const made = put(state.program, command, { ...at(), slots: mission.slots, cap: mission.cap });
    if (!made) {
      refuse(SAY.full, 'No room. Change a card.');
      return;
    }
    sfx(NOTE[command] ?? 'pop');
    change(made.program, { open: made.open });
    if (SAID[command]) talk.say(SAID[command]);
  };
  const box = () => {
    if (locked()) return;
    // Pressed again: the box that is open is finished with.
    if (state.open !== null && state.program[state.open]?.body.length) {
      sfx('tap');
      show({ open: null, hint: null });
      return;
    }
    if (state.open !== null) {
      refuse(null, 'Put an arrow in the box.');
      return;
    }
    const made = putBox(state.program, mission.slots);
    if (!made) {
      refuse(SAY.full, 'No room. Change a card.');
      return;
    }
    sfx('whoosh');
    change(made.program, { open: made.open });
  };
  const repeat = (i, by) => {
    if (locked()) return;
    const next = times(state.program, i, by);
    if (next === state.program) {
      sfx('wrong');
      return;
    }
    sfx(`bell${next[i].n}`);
    change(next, { open: state.open });
  };
  // Touching a card picks it. Touching it again lets it go.
  const select = (place) => {
    if (locked()) return;
    const same = samePlace(state.pick, place),
      card = cardAt(state.program, place);
    if (!card) return;
    if (state.status !== 'edit') {
      resting();
      show({ status: 'edit', lit: null, checked: [], bubble: null });
    }
    sfx('tap');
    const waits = !same && isBox(card) && card.body.length < mission.cap ? place[0] : null;
    show({ pick: same ? null : place, open: waits, before: null, hint: null, note: null });
  };
  const remove = () => {
    if (locked() || !state.pick) return;
    sfx('swish');
    change(take(state.program, state.pick), { open: null });
  };
  // Delete can also be pressed with nothing picked: then the last card goes.
  const undo = () => {
    if (locked() || !state.past.length) return;
    const past = state.past.slice(0, -1),
      next = state.past.at(-1);
    sfx('swish');
    resting();
    show({
      program: next,
      past,
      status: 'edit',
      pick: null,
      open: null,
      before: null,
      lit: null,
      checked: [],
      bad: null,
      why: null,
      bubble: null,
      hint: null,
      note: null,
    });
    onChange?.(next);
  };

  // ---- run and step -------------------------------------------------------------------------------------------
  const win = () => {
    sfx('success');
    world.cheer();
    show({ status: 'won', lit: null, bad: null, why: null, bubble: null, pick: null, open: null, before: null });
    onWon?.({ slips: state.slips, say: WON[(mission.seed ?? 0) % WON.length] });
  };
  const stopped = () => {
    const { end, list } = run,
      last = list.at(-1),
      bump = STOPS.has(end),
      fault = mission.mode === 'fix' ? culprit(board, state.program) : null,
      // The moves are right: the lights, or the start of the machine, are missing in front of one of them.
      hole = state.program.length < mission.slots ? holeIn(board, run) : null,
      far = end === 'short' || end === 'left',
      tooFar = end === 'gate' && list.some((one) => one.how === 'work'),
      bad = hole === null ? (fault?.place ?? (bump ? last.place : 'end')) : null,
      why = far && board.gem !== null ? (last.state.gem ? 'plug' : 'gem') : end,
      line =
        end === 'pool'
          ? SAY.splash
          : end === 'dark'
            ? SAY.night
            : why === 'left'
              ? SAY.hiding
              : why === 'gem'
                ? SAY.empty
                : bump
                  ? SAY.bonk
                  : SAY.short;
    heard = line;
    talk.say(line);
    const first = bad && bad !== 'end' && bad.length === 1 ? ORDER[bad[0]] : null;
    show({
      status: 'stopped',
      lit: null,
      bad,
      why,
      bubble: {
        cell: bump ? (last.to ?? last.at) : last.at,
        from: last.at,
        dir: last.state.dir,
        text: WHY[why],
        off: last.how === 'edge',
      },
      // The next arrow changes just that card.
      pick: bad === 'end' || (hole === null && fault?.times) ? null : bad,
      open: null,
      before: hole,
      note:
        hole !== null
          ? end === 'gate'
            ? tooFar
              ? 'Turn it on from beside it.'
              : 'Turn the machine on first.'
            : 'Lights on first, then try again.'
          : bad === 'end'
            ? 'Add more moves, then try again.'
            : fault?.times
              ? 'Change the number, then try again.'
              : end === 'gate' && !last.state.open
                ? 'Turn the machine on first.'
                : first
                  ? `Change the ${first} command, then try again.`
                  : 'Change the orange command, then try again.',
      slips: state.slips + 1,
    });
    world.stopped(state.bubble);
    onWrong?.();
  };
  // One command, and afterwards `then`.
  const go = (then) => {
    const event = run.list[run.at],
      ms = Math.round((LONG[event.how] ?? 600) * slow);
    moving = true;
    show({ lit: event.place, checked: run.list.slice(0, run.at).map((one) => one.place), bubble: null, hint: null });
    world.play(event, ms);
    if (event.how === 'drive') sfx(NOTE[['up', 'right', 'down', 'left'][event.state.dir]]);
    else if (event.how === 'turn') sfx('clack');
    else if (event.how === 'light') sfx('sparkle');
    else if (event.how === 'work') {
      sfx('clank');
      if (event.got) talk.soon(ms * 0.25, () => sfx('launch'));
      if (event.got) talk.say(SAY.power);
    } else if (event.how === 'scan') sfx(event.got ? 'sparkle' : 'whoosh');
    else talk.soon(ms * 0.35, () => sfx(event.how === 'pool' ? 'splash' : 'clank'));
    if (event.got === 'gem') talk.soon(ms * 0.7, () => sfx('sparkle'));
    talk.soon(ms, () => {
      moving = false;
      run.at += 1;
      then();
    });
  };
  const finishIfDone = () => {
    if (run.at < run.list.length) return false;
    if (run.end === 'home') win();
    else stopped();
    return true;
  };
  // A new run from the beginning, unless he is stepping through this one.
  const ready = () => {
    if (run && state.status === 'stepping') return true;
    const made = simulate(board, state.program);
    if (made.end === 'empty') {
      refuse(SAY.first, state.open === null ? 'Put down a card first!' : 'Put an arrow in the box.');
      return false;
    }
    talk.stop();
    world.home();
    run = { ...made, at: 0 };
    show({ pick: null, open: null, before: null, bad: null, why: null, note: null, checked: [], bubble: null, hint: null });
    return true;
  };
  const runAll = () => {
    if (locked() || !ready()) return;
    sfx('launch');
    show({ status: 'running' });
    const on = () => {
      if (!finishIfDone()) go(on);
    };
    on();
  };
  const step = () => {
    if (locked() || !ready()) return;
    show({ status: 'stepping' });
    go(() => {
      if (!finishIfDone()) show({ lit: run.list[run.at - 1].place, checked: run.list.slice(0, run.at).map((one) => one.place) });
    });
  };

  // ---- help ---------------------------------------------------------------------------------------------------
  const help = () => {
    if (locked()) return;
    const found = hint(mission, state.program, at());
    if (state.status === 'stepping') return;
    if (found.ghost) world.ghost(found.state, found.ghost);
    sfx('pop');
    show({ hint: found });
  };
  // Only the pointing hand, when he has waited for a while.
  const point = () => {
    if (locked() || state.status === 'stepping') return;
    show({ hint: hint(mission, state.program, at()) });
  };
  const quiet = () => {
    if (state.hint) show({ hint: null });
  };
  const ask = () => {
    if (state.status === 'won') return;
    if (state.status === 'stopped' && state.why) {
      talk.say(heard);
    } else talk.say(idea.say, idea.more);
  };
  const start = () => {
    world.lay(mission);
    tell(state);
    talk.say(idea.say, idea.more);
  };
  return {
    start,
    press,
    box,
    repeat,
    select,
    remove,
    undo,
    run: runAll,
    step,
    help,
    point,
    quiet,
    ask,
    words: WORDS,
    state: () => state,
    begin: () => begin(board),
  };
}
