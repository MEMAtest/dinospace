// Real-sounding instruments, all made with Web Audio. `note` is a midi number.
import { fill, kept, pluck, voice } from './synth.js';
import { DRUMS, KIT } from './drumVoices.js';

export const hz = (note) => 440 * 2 ** ((note - 69) / 12);
// A little shake in the note, as players do on long ones.
const wobble = (ctx, v, note, time, far, fast) => {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, time);
  g.gain.linearRampToValueAtTime(far, time + 0.3);
  g.connect(note.frequency);
  v.osc('sine', fast, g);
};
const string = (ctx, out, time, note, { freq, long, level, tone }) => {
  const v = voice(ctx, out, time, long),
    soft = v.filter('lowpass', tone, v.gain(level)),
    one = ctx.createBufferSource();
  one.buffer = kept(ctx, `string-${freq.toFixed(1)}`, () => fill(ctx, pluck(freq, ctx.sampleRate, long, 11)));
  v.start(one, soft);
  return v.end();
};
export const TUNE_VOICES = Object.freeze({
  // A struck string: high parts fade first, with a soft knock at the start.
  piano(ctx, out, time, note) {
    const f = hz(note),
      v = voice(ctx, out, time, 1.9),
      tone = v.filter('lowpass', Math.min(7000, f * 9), v.gain(0.62));
    [
      [1, 0.6, 1.7],
      [2, 0.3, 1.2],
      [3, 0.16, 0.8],
      [4, 0.09, 0.5],
      [5, 0.05, 0.32],
      [6.02, 0.03, 0.2],
    ].forEach(([n, level, fade]) => {
      v.osc('sine', f * n * (1 + n * n * 0.00012), v.env(level, 0.004, fade, tone), fade + 0.05);
    });
    v.osc('triangle', f * 1.0015, v.env(0.12, 0.004, 1.1, tone), 1.2);
    v.hiss(v.filter('lowpass', 900, v.env(0.14, 0.001, 0.035)), 0.05);
    return v.end();
  },
  guitar: (ctx, out, time, note) => string(ctx, out, time, note, { freq: hz(note - 12), long: 1.9, level: 1.05, tone: 3400 }),
  bells(ctx, out, time, note) {
    const f = hz(note + 12),
      v = voice(ctx, out, time, 1.6);
    [
      [1, 0.42, 1.5],
      [2.76, 0.16, 0.7],
      [5.4, 0.06, 0.25],
    ].forEach(([n, level, fade]) => v.osc('sine', f * n, v.env(level, 0.002, fade), fade + 0.05));
    return v.end();
  },
  // Miaow: a buzzy voice whose mouth opens and closes.
  cat(ctx, out, time, note) {
    const f = hz(note),
      v = voice(ctx, out, time, 0.62),
      level = v.gain(0);
    level.gain.setValueAtTime(0, time);
    level.gain.linearRampToValueAtTime(0.75, time + 0.07);
    level.gain.setTargetAtTime(0.5, time + 0.12, 0.12);
    level.gain.setTargetAtTime(0, time + 0.42, 0.05);
    const mouth = v.filter('bandpass', 700, level, 3.2);
    mouth.frequency.setValueAtTime(650, time);
    mouth.frequency.linearRampToValueAtTime(2100, time + 0.14);
    mouth.frequency.linearRampToValueAtTime(900, time + 0.5);
    const throat = v.osc('sawtooth', f, mouth);
    throat.frequency.setValueAtTime(f * 0.94, time);
    throat.frequency.linearRampToValueAtTime(f, time + 0.05);
    throat.frequency.setValueAtTime(f, time + 0.36);
    throat.frequency.linearRampToValueAtTime(f * 0.92, time + 0.56);
    v.osc('triangle', f, v.gain(0.3, level));
    return v.end();
  },
  robot(ctx, out, time, note) {
    const f = hz(note),
      v = voice(ctx, out, time, 0.4),
      tone = v.filter('lowpass', f * 6, v.env(0.3, 0.004, 0.36), 6);
    tone.frequency.setValueAtTime(f * 8, time);
    tone.frequency.exponentialRampToValueAtTime(f * 2, time + 0.25);
    v.osc('square', f, tone);
    v.osc('square', f * 2.005, v.gain(0.3, tone));
    return v.end();
  },
  xylophone(ctx, out, time, note) {
    const f = hz(note + 12),
      v = voice(ctx, out, time, 0.7);
    v.osc('sine', f, v.env(0.55, 0.003, 0.6));
    v.osc('sine', f * 3, v.env(0.2, 0.002, 0.16));
    v.osc('sine', f * 6.2, v.env(0.08, 0.001, 0.05), 0.1);
    v.hiss(v.filter('bandpass', 2400, v.env(0.12, 0.001, 0.02)), 0.03);
    return v.end();
  },
  trumpet(ctx, out, time, note) {
    const f = hz(note),
      v = voice(ctx, out, time, 0.62),
      body = v.gain(0);
    body.gain.setValueAtTime(0, time);
    body.gain.linearRampToValueAtTime(0.34, time + 0.04);
    body.gain.setTargetAtTime(0.25, time + 0.05, 0.08);
    body.gain.setTargetAtTime(0, time + 0.42, 0.05);
    const tone = v.filter('lowpass', f * 1.5, body, 2);
    tone.frequency.setValueAtTime(f * 1.5, time);
    tone.frequency.linearRampToValueAtTime(f * 5, time + 0.07);
    tone.frequency.setTargetAtTime(f * 3, time + 0.1, 0.1);
    wobble(ctx, v, v.osc('sawtooth', f, tone), time, f * 0.012, 5.6);
    return v.end();
  },
  // A bow pulls the string: it swells, and then it shivers.
  violin(ctx, out, time, note) {
    const f = hz(note + 12),
      v = voice(ctx, out, time, 0.95),
      body = v.gain(0);
    body.gain.setValueAtTime(0, time);
    body.gain.linearRampToValueAtTime(0.21, time + 0.11);
    body.gain.setTargetAtTime(0.16, time + 0.2, 0.15);
    body.gain.setTargetAtTime(0, time + 0.68, 0.07);
    const top = v.filter('lowpass', Math.min(6500, f * 6), body, 0.7);
    for (const [centre, level] of [
      [480, 0.9],
      [1150, 0.7],
      [2900, 0.5],
    ])
      wobble(ctx, v, v.osc('sawtooth', f, v.filter('bandpass', centre, v.gain(level, top), 1.1)), time, f * 0.009, 5.9);
    v.osc('triangle', f, v.gain(0.5, top));
    v.hiss(v.filter('bandpass', 3400, v.gain(0.03, body), 0.6), 0.45);
    return v.end();
  },
  // Air across a pipe: nearly one pure sound, with breath in it.
  flute(ctx, out, time, note) {
    const f = hz(note + 12),
      v = voice(ctx, out, time, 0.85),
      body = v.gain(0);
    body.gain.setValueAtTime(0, time);
    body.gain.linearRampToValueAtTime(0.32, time + 0.07);
    body.gain.setTargetAtTime(0.25, time + 0.12, 0.12);
    body.gain.setTargetAtTime(0, time + 0.58, 0.07);
    wobble(ctx, v, v.osc('sine', f, body), time, f * 0.006, 5);
    v.osc('sine', f * 2, v.gain(0.16, body));
    v.osc('sine', f * 3, v.gain(0.05, body));
    v.hiss(v.filter('bandpass', f * 1.5, v.env(0.34, 0.01, 0.12), 1.4), 0.16);
    return v.end();
  },
  harp: (ctx, out, time, note) => string(ctx, out, time, note, { freq: hz(note), long: 2.4, level: 0.95, tone: 2300 }),
  steel(ctx, out, time, note) {
    const f = hz(note),
      v = voice(ctx, out, time, 1.1);
    [
      [1, 0.5, 0.95],
      [2, 0.3, 0.6],
      [3.01, 0.13, 0.3],
      [4.12, 0.07, 0.18],
    ].forEach(([n, level, fade], i) => {
      const o = v.osc('sine', f * n, v.env(level, 0.003 + i * 0.008, fade), fade + 0.06);
      o.frequency.setValueAtTime(f * n * 1.012, time);
      o.frequency.exponentialRampToValueAtTime(f * n, time + 0.05);
    });
    return v.end();
  },
  drums: (ctx, out, time, key) => KIT[DRUMS[key] ?? 'kick'](ctx, out, time, 1),
  // The backing beat is softer than the band.
  ...Object.fromEntries(
    ['kick', 'snare', 'tick', 'wood', 'shake', 'stomp'].map((who) => [who, (ctx, out, time) => KIT[who](ctx, out, time, 0.4)]),
  ),
  bass(ctx, out, time, note) {
    const f = hz(note),
      v = voice(ctx, out, time, 0.5),
      tone = v.filter('lowpass', 700, v.env(0.34, 0.008, 0.42));
    v.osc('triangle', f, tone);
    v.osc('sine', f, v.gain(0.6, tone));
    v.osc('square', f * 2, v.gain(0.09, tone));
    return v.end();
  },
});
