// Chance that can be repeated: the same seed always throws the same numbers.
export function dice(seed) {
  let a = (seed >>> 0) + 0x6d2b79f5;
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const below = (n) => Math.floor(next() * n);
  return {
    next,
    below,
    one: (list) => list[below(list.length)],
    mix(list) {
      const out = [...list];
      for (let i = out.length - 1; i > 0; i -= 1) {
        const j = below(i + 1);
        [out[i], out[j]] = [out[j], out[i]];
      }
      return out;
    },
  };
}

// Games with many kinds of job: which kinds come in round `n`, `each` of them at a time?
// They come out of a bag. When it is empty all of them go back in, shaken, so that each
// kind comes round again soon, but never twice in one round.
export function bagOf(kinds, each, n, seed) {
  const roll = dice(seed);
  let line = [...kinds];
  while (line.length < n * each) {
    const last = line.slice(-(line.length % each || each)),
      rest = each - (line.length % each || each),
      bag = roll.mix([...kinds]),
      fresh = bag.filter((kind) => !last.includes(kind)).slice(0, rest);
    line = [...line, ...fresh, ...bag.filter((kind) => !fresh.includes(kind))];
  }
  return line.slice((n - 1) * each, n * each);
}
