// The song grid and the clock which plays it. Pure: no sound, no screen.
import { IDS, playerOf } from './bandPlan.js';

export const beatsFor = (big) => (big ? 16 : 8);
export const SLOTS = Object.freeze(['sun', 'moon', 'star']);
// Seconds for one box.
export const stepTime = (big) => (big ? 0.32 : 0.46);

export const emptySong = (big) => IDS.map(() => Array(beatsFor(big)).fill(0));
export const isEmpty = (song) => song.every((row) => row.every((cell) => !cell));
// Pitched boxes go off, then through the five colours; the others on and off.
export const topOf = (who) => (playerOf(who).pitched ? 5 : 1);
export const tapCell = (song, row, beat) => song.map((cells, r) => (r !== row ? cells : cells.map((value, b) => (b !== beat ? value : (value + 1) % (topOf(IDS[row]) + 1)))));
export const soundsAt = (song, beat) => song.flatMap((cells, r) => (cells[beat] ? [{ who: IDS[r], note: cells[beat] - 1 }] : []));

// How the grid fits a box. Tall narrow screens turn it on its side, so every
// box stays big enough for a small finger. Long songs are shown in two halves.
export function gridLayout(width, height, beats, { label = 60, head = 60 } = {}) {
  const turned = width < label + 8 * 52;
  if (!turned) {
    const perPage = (width - label) / beats >= 54 ? beats : 8;
    return { turned, perPage, cellW: Math.floor(Math.min(150, (width - label) / perPage)), cellH: Math.floor(Math.max(40, Math.min(112, height / 5))) };
  }
  const perPage = (height - head) / 8 >= 46 ? 8 : 4;
  return { turned, perPage, cellW: Math.floor(Math.min(120, width / 5)), cellH: Math.floor(Math.max(40, Math.min(92, (height - head) / perPage))) };
}

// The boxes which start before `until`, and where to carry on from.
export function due({ step, time }, until, every, beats) {
  const out = [];
  let at = step % beats, when = time;
  while (when < until) {
    out.push({ step: at, time: when });
    at = (at + 1) % beats;
    when += every;
  }
  return { out, next: { step: at, time: when } };
}

// A soft backing beat: a kick on one and three, a tick in between.
export const BEAT_STEP = 0.3;
export const BEAT_BAR = Object.freeze(['kick', null, 'tick', null, 'kick', 'tick', 'tick', null]);

export const songSource = ({ start, every, beats, read }) => {
  let next = { step: 0, time: start };
  return (until, now) => {
    // Coming back after a stall, carry on from now rather than rushing.
    if (next.time < now - 0.3) next = { ...next, time: now };
    const found = due(next, until, every, beats);
    next = found.next;
    return { events: found.out.map(({ step, time }) => ({ step, time, sounds: read(step) })), end: false };
  };
};
export const listSource = (events) => {
  let at = 0;
  return (until) => {
    const out = [];
    while (at < events.length && events[at].time < until) { out.push(events[at]); at += 1; }
    return { events: out, end: at >= events.length };
  };
};

export const AHEAD = 0.14;
// Sounds are booked a little early on the audio clock; pictures move when the
// clock reaches them.
export function createTransport({ now, sound, look }) {
  let source = null, waiting = [], ended = false, done = null;
  const stop = () => { source = null; waiting = []; ended = false; done = null; };
  return {
    play(next, { onEnd } = {}) { stop(); source = next; done = onEnd ?? null; },
    tick() {
      if (!source || ended) return;
      const t = now(), { events, end } = source(t + AHEAD, t);
      events.forEach((event) => { sound(event); waiting.push(event); });
      ended = end;
    },
    frame() {
      if (!source) return;
      const t = now();
      while (source && waiting.length && waiting[0].time <= t) look(waiting.shift());
      // A short tail lets the last sound finish before anything else happens.
      if (source && ended && !waiting.length) { const finish = done; stop(); finish?.(); }
    },
    stop,
    busy: () => Boolean(source),
  };
}
