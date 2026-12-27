// One audio context for the game, made and woken by the child's own touch.
import { TUNE_VOICES } from './instruments.js';
import { makeMaster } from './synth.js';

export const MAX_VOICES = 26;

export function createMusicSound({
  Context = globalThis.AudioContext || globalThis.webkitAudioContext,
  on = true,
  instruments = TUNE_VOICES,
} = {}) {
  let ctx = null,
    master = null,
    voices = [],
    loud = on,
    gone = false,
    seen = { audio: -1, real: 0 };

  const hush = () => {
    voices.forEach((v) => v.stop());
    voices = [];
  };
  const make = () => {
    if (ctx || gone || !Context) return ctx;
    try {
      ctx = new Context({ latencyHint: 'interactive' });
      master = makeMaster(ctx);
      master.out.gain.value = loud ? 1 : 0;
    } catch {
      ctx = null;
    }
    return ctx;
  };
  return {
    // Call from a touch: tablets only let sound start that way.
    wake() {
      if (!make()) return;
      if (ctx.state !== 'running') ctx.resume().catch(() => {});
    },
    sleep() {
      if (ctx?.state === 'running') {
        hush();
        ctx.suspend().catch(() => {});
      }
    },
    setOn(next) {
      loud = Boolean(next);
      if (!master) return;
      master.out.gain.cancelScheduledValues(ctx.currentTime);
      master.out.gain.value = loud ? 1 : 0;
      if (!loud) hush();
    },
    // Some tablets leave the audio clock standing still after an interruption.
    // The ordinary clock then carries on from the same place.
    now() {
      const real = performance.now() / 1000;
      if (!ctx) return real;
      if (ctx.currentTime !== seen.audio) seen = { audio: ctx.currentTime, real };
      return real - seen.real > 0.25 ? seen.audio + real - seen.real : seen.audio;
    },
    play(who, note = 0, when = 0) {
      if (!loud || !ctx || !instruments[who]) return;
      const time = Math.max(ctx.currentTime + 0.004, when);
      voices = voices.filter((v) => v.ends > ctx.currentTime);
      while (voices.length >= MAX_VOICES) voices.shift().stop();
      voices.push(instruments[who](ctx, master.input, time, note));
    },
    hush,
    voices: () => voices.length,
    dispose() {
      gone = true;
      hush();
      if (ctx && ctx.state !== 'closed') ctx.close().catch(() => {});
      ctx = null;
      master = null;
    },
  };
}
