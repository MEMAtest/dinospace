// The clock that keeps the band in time. Sounds are booked a little early on
// the audio clock, and pictures move when the clock reaches them.
export const AHEAD = 0.14;
export function createClock({ now, every, sound, look }) {
  let next = null,
    waiting = [],
    mark = null;
  return {
    start(step, time) {
      next = { step, time };
      mark = { step, time };
      waiting = [];
    },
    tick() {
      if (!next) return;
      const t = now();
      // After a stall, carry on from now instead of rushing to catch up.
      if (next.time < t - 0.3 || next.time > t + 1) {
        next.time = t;
        waiting = [];
      }
      while (next && next.time < t + AHEAD) {
        const one = { ...next };
        mark = one;
        next = { step: one.step + 1, time: one.time + every };
        waiting.push(one);
        sound(one);
      }
    },
    frame() {
      const t = now();
      while (waiting.length && waiting[0].time <= t) look(waiting.shift());
    },
    // Where the song is at this moment, between the steps too.
    at: (time = now()) => (mark ? mark.step + (time - mark.time) / every : null),
    stop() {
      next = null;
      mark = null;
      waiting = [];
    },
    busy: () => Boolean(next),
  };
}
