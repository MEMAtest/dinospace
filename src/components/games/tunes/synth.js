// Every instrument is made with Web Audio. No sound files.
// A plucked string (Karplus-Strong): a burst of noise going round a short
// loop, a little duller each time.
export function pluck(freq, rate, seconds = 1.1, seed = 7) {
  const out = new Float32Array(Math.floor(rate * seconds)),
    size = Math.max(2, Math.round(rate / freq));
  const loop = new Float32Array(size);
  let state = seed,
    soft = 0;
  for (let i = 0; i < size; i += 1) {
    state = (state * 16807) % 2147483647;
    soft = soft * 0.45 + ((state / 2147483647) * 2 - 1) * 0.55;
    loop[i] = soft;
  }
  const mean = loop.reduce((sum, v) => sum + v, 0) / size;
  let peak = 0;
  for (let i = 0; i < size; i += 1) {
    loop[i] -= mean;
    peak = Math.max(peak, Math.abs(loop[i]));
  }
  for (let i = 0; i < size; i += 1) loop[i] /= peak || 1;
  for (let i = 0, at = 0; i < out.length; i += 1, at = (at + 1) % size) {
    const next = (at + 1) % size,
      fade = Math.min(1, (out.length - i) / (rate * 0.05));
    out[i] = loop[at] * fade;
    loop[at] = (loop[at] + loop[next]) * 0.5 * 0.996;
  }
  return out;
}

const caches = new WeakMap();
const cacheOf = (ctx) => {
  let c = caches.get(ctx);
  if (!c) {
    c = new Map();
    caches.set(ctx, c);
  }
  return c;
};
export const kept = (ctx, id, make) => {
  const c = cacheOf(ctx);
  if (!c.has(id)) c.set(id, make());
  return c.get(id);
};
export const fill = (ctx, data) => {
  const buffer = ctx.createBuffer(1, data.length, ctx.sampleRate);
  buffer.getChannelData(0).set(data);
  return buffer;
};
const noise = (ctx) =>
  kept(ctx, 'noise', () => {
    let state = 12345;
    return fill(
      ctx,
      Float32Array.from({ length: Math.floor(ctx.sampleRate * 0.5) }, () => {
        state = (state * 16807) % 2147483647;
        return (state / 2147483647) * 2 - 1;
      }),
    );
  });

// The master: everything is squeezed gently and then capped, so no pile of
// sounds can ever get loud enough to hurt.
export const CEILING = 0.8;
export function softCap(samples = 2049) {
  const knee = 0.55;
  return Float32Array.from({ length: samples }, (_, i) => {
    const x = (i / (samples - 1)) * 2 - 1,
      a = Math.abs(x);
    return Math.sign(x) * (a <= knee ? a : knee + (CEILING - knee) * Math.tanh((a - knee) / (CEILING - knee)));
  });
}
export function makeMaster(ctx) {
  const input = ctx.createGain(),
    press = ctx.createDynamicsCompressor(),
    cap = ctx.createWaveShaper(),
    out = ctx.createGain();
  input.gain.value = 0.55;
  press.threshold.value = -20;
  press.knee.value = 14;
  press.ratio.value = 12;
  press.attack.value = 0.003;
  press.release.value = 0.25;
  cap.curve = softCap();
  input.connect(press);
  press.connect(cap);
  cap.connect(out);
  out.connect(ctx.destination);
  return { input, out };
}

// Each voice plays into `out` and hands back what is needed to stop it early.
export function voice(ctx, out, time, length) {
  const bus = ctx.createGain(),
    sources = [],
    nodes = [bus];
  bus.connect(out);
  const gain = (value = 0, to = bus) => {
    const g = ctx.createGain();
    g.gain.value = value;
    g.connect(to);
    nodes.push(g);
    return g;
  };
  const env = (peak, attack, decay, to = bus) => {
    const g = gain(0, to);
    g.gain.setValueAtTime(0, time);
    g.gain.linearRampToValueAtTime(peak, time + attack);
    g.gain.exponentialRampToValueAtTime(0.001, time + attack + decay);
    return g;
  };
  const start = (source, to, stop = length) => {
    source.connect(to);
    source.start(time);
    source.stop(time + stop);
    sources.push(source);
    nodes.push(source);
    return source;
  };
  const osc = (type, freq, to, stop) => {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, time);
    return start(o, to, stop);
  };
  const filter = (type, freq, to, q = 0.8) => {
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    f.connect(to);
    nodes.push(f);
    return f;
  };
  const hiss = (to, stop) => {
    const s = ctx.createBufferSource();
    s.buffer = noise(ctx);
    return start(s, to, stop);
  };
  const end = () => {
    let left = sources.length;
    sources.forEach((s) => {
      s.onended = () => {
        left -= 1;
        if (!left) nodes.forEach((n) => n.disconnect());
      };
    });
    return {
      ends: time + length,
      stop(at = ctx.currentTime) {
        bus.gain.cancelScheduledValues(at);
        bus.gain.setTargetAtTime(0, at, 0.012);
        sources.forEach((s) => {
          try {
            s.stop(at + 0.06);
          } catch {
            /* already stopped */
          }
        });
      },
    };
  };
  return { gain, env, osc, filter, hiss, start, end, sources };
}
