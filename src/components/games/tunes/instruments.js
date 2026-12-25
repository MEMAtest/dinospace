// Real-sounding instruments, all made with Web Audio. `note` is a midi number.
import { VOICES, fill, kept, pluck, voice } from '../../little/games/band/synth.js';

export const hz = (note) => 440 * 2 ** ((note - 69) / 12);
const string = (ctx, out, time, note, { freq, long, level, tone }) => {
  const v = voice(ctx, out, time, long), soft = v.filter('lowpass', tone, v.gain(level)), one = ctx.createBufferSource();
  one.buffer = kept(ctx, `string-${freq.toFixed(1)}`, () => fill(ctx, pluck(freq, ctx.sampleRate, long, 11))); v.start(one, soft); return v.end();
};
export const TUNE_VOICES = Object.freeze({
  // A struck string: high parts fade first, with a soft knock at the start.
  piano(ctx, out, time, note) {
    const f = hz(note), v = voice(ctx, out, time, 1.9), tone = v.filter('lowpass', Math.min(7000, f * 9), v.gain(0.62));
    [[1, 0.6, 1.7], [2, 0.3, 1.2], [3, 0.16, 0.8], [4, 0.09, 0.5], [5, 0.05, 0.32], [6.02, 0.03, 0.2]].forEach(([n, level, fade]) => { v.osc('sine', f * n * (1 + n * n * 0.00012), v.env(level, 0.004, fade, tone), fade + 0.05); });
    v.osc('triangle', f * 1.0015, v.env(0.12, 0.004, 1.1, tone), 1.2); v.hiss(v.filter('lowpass', 900, v.env(0.14, 0.001, 0.035)), 0.05);
    return v.end();
  },
  guitar: (ctx, out, time, note) => string(ctx, out, time, note, { freq: hz(note - 12), long: 1.9, level: 1.05, tone: 3400 }),
  bells(ctx, out, time, note) {
    const f = hz(note + 12), v = voice(ctx, out, time, 1.6);
    [[1, 0.42, 1.5], [2.76, 0.16, 0.7], [5.4, 0.06, 0.25]].forEach(([n, level, fade]) => v.osc('sine', f * n, v.env(level, 0.002, fade), fade + 0.05));
    return v.end();
  },
  // Miaow: a buzzy voice whose mouth opens and closes.
  cat(ctx, out, time, note) {
    const f = hz(note), v = voice(ctx, out, time, 0.62), level = v.gain(0);
    level.gain.setValueAtTime(0, time); level.gain.linearRampToValueAtTime(0.75, time + 0.07); level.gain.setTargetAtTime(0.5, time + 0.12, 0.12); level.gain.setTargetAtTime(0, time + 0.42, 0.05);
    const mouth = v.filter('bandpass', 700, level, 3.2); mouth.frequency.setValueAtTime(650, time); mouth.frequency.linearRampToValueAtTime(2100, time + 0.14); mouth.frequency.linearRampToValueAtTime(900, time + 0.5);
    const throat = v.osc('sawtooth', f, mouth); throat.frequency.setValueAtTime(f * 0.94, time); throat.frequency.linearRampToValueAtTime(f, time + 0.05); throat.frequency.setValueAtTime(f, time + 0.36); throat.frequency.linearRampToValueAtTime(f * 0.92, time + 0.56);
    v.osc('triangle', f, v.gain(0.3, level));
    return v.end();
  },
  robot(ctx, out, time, note) {
    const f = hz(note), v = voice(ctx, out, time, 0.4), tone = v.filter('lowpass', f * 6, v.env(0.3, 0.004, 0.36), 6);
    tone.frequency.setValueAtTime(f * 8, time); tone.frequency.exponentialRampToValueAtTime(f * 2, time + 0.25); v.osc('square', f, tone); v.osc('square', f * 2.005, v.gain(0.3, tone));
    return v.end();
  },
  kick: VOICES.kick, tick: VOICES.tick,
});
