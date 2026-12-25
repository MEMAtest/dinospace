// One audio context for the game, made and woken by the child's own touch.
import { VOICES, makeMaster } from './synth.js';

export const MAX_VOICES = 16;

export function createBandSound({ Context = globalThis.AudioContext || globalThis.webkitAudioContext, on = true, instruments = VOICES } = {}) {
  let ctx = null, master = null, voices = [], loud = on, gone = false;

  const hush = () => { voices.forEach((v) => v.stop()); voices = []; };
  const make = () => {
    if (ctx || gone || !Context) return ctx;
    try {
      ctx = new Context({ latencyHint: 'interactive' });
      master = makeMaster(ctx);
      master.out.gain.value = loud ? 1 : 0;
    } catch { ctx = null; }
    return ctx;
  };
  return {
    // Call from a touch: tablets only let sound start that way.
    wake() {
      if (!make()) return;
      if (ctx.state !== 'running') ctx.resume().catch(() => {});
    },
    sleep() { if (ctx?.state === 'running') { hush(); ctx.suspend().catch(() => {}); } },
    setOn(next) {
      loud = Boolean(next);
      if (!master) return;
      master.out.gain.cancelScheduledValues(ctx.currentTime);
      master.out.gain.value = loud ? 1 : 0;
      if (!loud) hush();
    },
    now: () => (ctx ? ctx.currentTime : performance.now() / 1000),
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
      ctx = null; master = null;
    },
  };
}
