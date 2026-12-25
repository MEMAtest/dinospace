// A soft engine note that rises as the kart goes faster.
export function createHum({ Context = globalThis.AudioContext || globalThis.webkitAudioContext } = {}) {
  let ctx = null, low = null, high = null, gain = null, on = true;
  const make = () => {
    if (ctx || !Context) return; try {
      ctx = new Context(); gain = ctx.createGain(); gain.gain.value = 0; const soft = ctx.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 420;
      low = ctx.createOscillator(); low.type = 'sawtooth'; high = ctx.createOscillator(); high.type = 'triangle'; low.connect(soft); high.connect(soft); soft.connect(gain); gain.connect(ctx.destination); low.start(); high.start();
    } catch { ctx = null; }
  };
  return {
    wake() { if (!on) return; make(); if (ctx?.state === 'suspended') ctx.resume().catch(() => {}); },
    set(speed) { if (!ctx || !gain) return; const now = ctx.currentTime, pitch = 44 + speed * 3.4; low.frequency.setTargetAtTime(pitch, now, 0.12); high.frequency.setTargetAtTime(pitch * 2.01, now, 0.12); gain.gain.setTargetAtTime(on && speed > 0.5 && !globalThis.document?.hidden ? 0.022 : 0, now, 0.1); },
    setOn(next) { on = Boolean(next); if (!on && gain) gain.gain.setTargetAtTime(0, ctx.currentTime, 0.02); },
    dispose() { if (ctx && ctx.state !== 'closed') ctx.close().catch(() => {}); ctx = null; gain = null; },
  };
}
