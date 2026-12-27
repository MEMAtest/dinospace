// The drum kit. `level` makes the same drums softer for the backing beat.
import { voice } from './synth.js';

export const DRUMS = Object.freeze(['kick', 'snare', 'tick', 'clap', 'low', 'high', 'crash', 'bell']);
const skin = (from, to, long, level) => (ctx, out, time, loud) => {
  const v = voice(ctx, out, time, long + 0.05);
  v.osc('sine', from, v.env(level * loud, 0.003, long)).frequency.exponentialRampToValueAtTime(to, time + long * 0.5);
  v.hiss(v.filter('bandpass', from * 7, v.env(0.22 * loud, 0.001, 0.04)), 0.06);
  return v.end();
};
export const KIT = Object.freeze({
  kick: skin(150, 48, 0.3, 1),
  low: skin(170, 85, 0.42, 0.9),
  high: skin(300, 160, 0.32, 0.85),
  stomp: skin(95, 34, 0.6, 1.3),
  snare(ctx, out, time, loud) {
    const v = voice(ctx, out, time, 0.26);
    v.osc('triangle', 205, v.env(0.5 * loud, 0.002, 0.1)).frequency.exponentialRampToValueAtTime(150, time + 0.08);
    v.hiss(v.filter('highpass', 1700, v.env(0.62 * loud, 0.001, 0.19)), 0.22);
    return v.end();
  },
  tick(ctx, out, time, loud) {
    const v = voice(ctx, out, time, 0.09);
    v.hiss(v.filter('highpass', 7200, v.env(0.7 * loud, 0.001, 0.06)), 0.08);
    return v.end();
  },
  clap(ctx, out, time, loud) {
    const v = voice(ctx, out, time, 0.28),
      level = v.gain(0),
      tone = v.filter('bandpass', 1350, level, 1.1);
    level.gain.setValueAtTime(0, time);
    // Three hands, not quite together.
    for (const t of [0, 0.013, 0.027]) {
      level.gain.setValueAtTime(1.3 * loud, time + t);
      level.gain.exponentialRampToValueAtTime(0.2 * loud, time + t + 0.011);
    }
    level.gain.setValueAtTime(1.1 * loud, time + 0.04);
    level.gain.exponentialRampToValueAtTime(0.001, time + 0.25);
    v.hiss(tone);
    return v.end();
  },
  crash(ctx, out, time, loud) {
    const v = voice(ctx, out, time, 0.5);
    v.hiss(v.filter('highpass', 4300, v.env(0.5 * loud, 0.002, 0.46)));
    for (const f of [3170, 4410, 5870]) v.osc('square', f, v.env(0.03 * loud, 0.002, 0.4));
    return v.end();
  },
  bell(ctx, out, time, loud) {
    const v = voice(ctx, out, time, 0.32),
      tone = v.filter('bandpass', 1100, v.env(0.75 * loud, 0.001, 0.28), 1.2);
    v.osc('square', 562, tone);
    v.osc('square', 845, tone);
    return v.end();
  },
  wood(ctx, out, time, loud) {
    const v = voice(ctx, out, time, 0.12);
    v.osc('sine', 820, v.env(0.7 * loud, 0.001, 0.09)).frequency.exponentialRampToValueAtTime(640, time + 0.05);
    return v.end();
  },
  shake(ctx, out, time, loud) {
    const v = voice(ctx, out, time, 0.13);
    v.hiss(v.filter('highpass', 5200, v.env(0.55 * loud, 0.03, 0.08)));
    return v.end();
  },
});
