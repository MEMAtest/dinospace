// Every instrument is made with Web Audio. No sound files.
import { freqOf } from './bandPlan.js';

// A plucked string (Karplus-Strong): a burst of noise going round a short
// loop, a little duller each time.
export function pluck(freq, rate, seconds = 1.1, seed = 7) {
  const out = new Float32Array(Math.floor(rate * seconds)), size = Math.max(2, Math.round(rate / freq));
  const loop = new Float32Array(size);
  let state = seed, soft = 0;
  for (let i = 0; i < size; i += 1) {
    state = (state * 16807) % 2147483647;
    soft = soft * 0.45 + (state / 2147483647 * 2 - 1) * 0.55;
    loop[i] = soft;
  }
  const mean = loop.reduce((sum, v) => sum + v, 0) / size;
  let peak = 0;
  for (let i = 0; i < size; i += 1) { loop[i] -= mean; peak = Math.max(peak, Math.abs(loop[i])); }
  for (let i = 0; i < size; i += 1) loop[i] /= peak || 1;
  for (let i = 0, at = 0; i < out.length; i += 1, at = (at + 1) % size) {
    const next = (at + 1) % size, fade = Math.min(1, (out.length - i) / (rate * 0.05));
    out[i] = loop[at] * fade;
    loop[at] = (loop[at] + loop[next]) * 0.5 * 0.996;
  }
  return out;
}

const caches = new WeakMap();
const cacheOf = (ctx) => { let c = caches.get(ctx); if (!c) { c = new Map(); caches.set(ctx, c); } return c; };
export const kept = (ctx, id, make) => { const c = cacheOf(ctx); if (!c.has(id)) c.set(id, make()); return c.get(id); };
export const fill = (ctx, data) => { const buffer = ctx.createBuffer(1, data.length, ctx.sampleRate); buffer.getChannelData(0).set(data); return buffer; };
const noise = (ctx) => kept(ctx, 'noise', () => {
  let state = 12345;
  return fill(ctx, Float32Array.from({ length: Math.floor(ctx.sampleRate * 0.5) }, () => { state = (state * 16807) % 2147483647; return state / 2147483647 * 2 - 1; }));
});

// The master: everything is squeezed gently and then capped, so no pile of
// sounds can ever get loud enough to hurt.
export const CEILING = 0.8;
export function softCap(samples = 2049) {
  const knee = 0.55;
  return Float32Array.from({ length: samples }, (_, i) => {
    const x = i / (samples - 1) * 2 - 1, a = Math.abs(x);
    return Math.sign(x) * (a <= knee ? a : knee + (CEILING - knee) * Math.tanh((a - knee) / (CEILING - knee)));
  });
}
export function makeMaster(ctx) {
  const input = ctx.createGain(), press = ctx.createDynamicsCompressor(), cap = ctx.createWaveShaper(), out = ctx.createGain();
  input.gain.value = 0.55;
  press.threshold.value = -20; press.knee.value = 14; press.ratio.value = 12; press.attack.value = 0.003; press.release.value = 0.25;
  cap.curve = softCap();
  input.connect(press); press.connect(cap); cap.connect(out); out.connect(ctx.destination);
  return { input, out };
}

// Each voice plays into `out` and hands back what is needed to stop it early.
export function voice(ctx, out, time, length) {
  const bus = ctx.createGain(), sources = [], nodes = [bus];
  bus.connect(out);
  const gain = (value = 0, to = bus) => { const g = ctx.createGain(); g.gain.value = value; g.connect(to); nodes.push(g); return g; };
  const env = (peak, attack, decay, to = bus) => {
    const g = gain(0, to);
    g.gain.setValueAtTime(0, time);
    g.gain.linearRampToValueAtTime(peak, time + attack);
    g.gain.exponentialRampToValueAtTime(0.001, time + attack + decay);
    return g;
  };
  const start = (source, to, stop = length) => { source.connect(to); source.start(time); source.stop(time + stop); sources.push(source); nodes.push(source); return source; };
  const osc = (type, freq, to, stop) => { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, time); return start(o, to, stop); };
  const filter = (type, freq, to, q = 0.8) => { const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; f.connect(to); nodes.push(f); return f; };
  const hiss = (to, stop) => { const s = ctx.createBufferSource(); s.buffer = noise(ctx); return start(s, to, stop); };
  const end = () => {
    let left = sources.length;
    sources.forEach((s) => { s.onended = () => { left -= 1; if (!left) nodes.forEach((n) => n.disconnect()); }; });
    return {
      ends: time + length,
      stop(at = ctx.currentTime) {
        bus.gain.cancelScheduledValues(at);
        bus.gain.setTargetAtTime(0, at, 0.012);
        sources.forEach((s) => { try { s.stop(at + 0.06); } catch { /* already stopped */ } });
      },
    };
  };
  return { gain, env, osc, filter, hiss, start, end, sources };
}

export const VOICES = {
  drum(ctx, out, time) {
    const v = voice(ctx, out, time, 0.4);
    const skin = v.osc('sine', 190, v.env(0.95, 0.004, 0.32));
    skin.frequency.exponentialRampToValueAtTime(70, time + 0.16);
    v.hiss(v.filter('bandpass', 1500, v.env(0.45, 0.002, 0.09)), 0.15);
    return v.end();
  },
  xylo(ctx, out, time, note) {
    const f = freqOf('xylo', note), v = voice(ctx, out, time, 0.7);
    v.osc('sine', f, v.env(0.55, 0.003, 0.6));
    v.osc('sine', f * 3, v.env(0.2, 0.002, 0.16));
    v.osc('sine', f * 6.2, v.env(0.08, 0.001, 0.05), 0.1);
    return v.end();
  },
  trumpet(ctx, out, time, note) {
    const f = freqOf('trumpet', note), v = voice(ctx, out, time, 0.55);
    const body = v.gain(0);
    body.gain.setValueAtTime(0, time);
    body.gain.linearRampToValueAtTime(0.34, time + 0.04);
    body.gain.setTargetAtTime(0.25, time + 0.05, 0.08);
    body.gain.setTargetAtTime(0, time + 0.36, 0.05);
    const tone = v.filter('lowpass', f * 1.5, body, 2);
    tone.frequency.setValueAtTime(f * 1.5, time);
    tone.frequency.linearRampToValueAtTime(f * 5, time + 0.07);
    tone.frequency.setTargetAtTime(f * 3, time + 0.1, 0.1);
    const brass = v.osc('sawtooth', f, tone), wobble = ctx.createGain();
    wobble.gain.setValueAtTime(0, time);
    wobble.gain.linearRampToValueAtTime(f * 0.012, time + 0.3);
    wobble.connect(brass.frequency);
    v.osc('sine', 5.6, wobble);
    return v.end();
  },
  uke(ctx, out, time, note) {
    const f = freqOf('uke', note), v = voice(ctx, out, time, 1.1);
    const string = ctx.createBufferSource();
    string.buffer = kept(ctx, `uke-${note}`, () => fill(ctx, pluck(f, ctx.sampleRate)));
    v.start(string, v.gain(0.8));
    return v.end();
  },
  shaker(ctx, out, time) {
    const v = voice(ctx, out, time, 0.3), level = v.gain(0), high = v.filter('highpass', 5200, level);
    level.gain.setValueAtTime(0, time);
    [[0.02, 0.42], [0.075, 0.04], [0.13, 0.34], [0.24, 0.001]].forEach(([t, g]) => level.gain.linearRampToValueAtTime(g, time + t));
    v.hiss(high);
    return v.end();
  },
  // The backing beat is quieter than the band.
  kick(ctx, out, time) {
    const v = voice(ctx, out, time, 0.25);
    v.osc('sine', 120, v.env(0.32, 0.005, 0.2)).frequency.exponentialRampToValueAtTime(55, time + 0.12);
    return v.end();
  },
  tick(ctx, out, time) {
    const v = voice(ctx, out, time, 0.08);
    v.hiss(v.filter('highpass', 7000, v.env(0.1, 0.001, 0.05)), 0.07);
    return v.end();
  },
};
