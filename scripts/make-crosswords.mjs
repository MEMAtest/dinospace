// Makes the store of crosswords out of the clue book. node scripts/make-crosswords.mjs [many] [seconds]
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CLUES } from '../src/components/games/crossword/clueBook.js';
import { slotsOf } from '../src/components/games/crossword/gridRules.js';

const SIZES = [7, 9, 13],
  LONGEST = [7, 9, 9],
  me = fileURLToPath(import.meta.url),
  [MANY, SECONDS, ONE] = [Number(process.argv[2] ?? 60), Number(process.argv[3] ?? 50), process.argv[4]];

if (ONE === undefined) {
  // Every size by itself, all at once.
  const made = await Promise.all(
    SIZES.map(
      (_, i) =>
        new Promise((done) => {
          let text = '';
          const job = spawn(process.execPath, [me, String(MANY), String(SECONDS), String(i)], {
            stdio: ['ignore', 'pipe', 'inherit'],
          });
          job.stdout.on('data', (part) => (text += part));
          job.on('close', () => done(JSON.parse(text)));
        }),
    ),
  );
  writeFileSync(
    new URL('../src/components/games/crossword/gridBank.js', import.meta.url),
    `// Made by scripts/make-crosswords.mjs: small, medium and large. A dot is a dark square; the clues are in clueBook.js.\n// prettier-ignore\nexport const GRIDS = Object.freeze([\n${made
      .map((list) => `  [\n${list.map((g) => `    '${g}',`).join('\n')}\n  ],`)
      .join('\n')}\n]);\n`,
  );
  made.forEach((list, i) => {
    const words = list.flatMap((g) => slotsOf(g).map(({ word }) => word)),
      uses = {};
    words.forEach((w) => (uses[w] = (uses[w] ?? 0) + 1));
    console.log(
      SIZES[i],
      list.length,
      'grids,',
      (words.length / list.length).toFixed(1),
      'words each,',
      Object.keys(uses).length,
      'different, most used',
      Math.max(...Object.values(uses)),
    );
  });
} else {
  const N = SIZES[ONE],
    OFTEN = [4, 5, 6][ONE], // no word comes more often than this
    MAX = LONGEST[ONE],
    end = Date.now() + SECONDS * 1000,
    used = {},
    good = [],
    by = {},
    at = {};
  for (const word of Object.keys(CLUES)) {
    if (word.length > MAX) continue;
    (by[word.length] ??= []).push(word);
    [...word].forEach((ch, i) => (at[`${word.length}${i}${ch}`] ??= new Set()).add(word));
  }
  const rnd = (n) => Math.floor(Math.random() * n);
  const pattern = () => {
    const cells = Array.from({ length: N * N }, (_, i) => (Math.floor(i / N) % 2 && (i % N) % 2 ? '.' : 'A')),
      cuts = N === 7 ? 2 + rnd(3) : N === 9 ? 4 + rnd(5) : 14 + rnd(9);
    for (let n = 0; n < cuts; n += 1) {
      const i = rnd(N * N);
      cells[i] = cells[N * N - 1 - i] = '.';
    }
    const text = cells.join(''),
      slots = slotsOf(text),
      covered = new Set(slots.flatMap((s) => s.cells)),
      white = cells.flatMap((v, i) => (v === '.' ? [] : [i]));
    if (slots.some((s) => s.cells.length > MAX) || white.some((i) => !covered.has(i))) return null;
    if (white.length < N * N * (N === 7 ? 0.6 : 0.58)) return null;
    // All of it hangs together, and every word crosses two others.
    const owner = {};
    slots.forEach((s, k) => s.cells.forEach((i) => (owner[i] ??= []).push(k)));
    const seen = new Set([0]),
      queue = [0];
    while (queue.length)
      for (const i of slots[queue.pop()].cells) for (const k of owner[i]) if (!seen.has(k)) (seen.add(k), queue.push(k));
    if (seen.size < slots.length || slots.some((s) => s.cells.filter((i) => owner[i].length === 2).length < 2)) return null;
    // Not a great many short ones.
    if (slots.filter((s) => s.cells.length === 3).length > slots.length * (N === 7 ? 0.6 : 0.34)) return null;
    return slots;
  };
  const fill = (slots) => {
    const cells = Array(N * N).fill(''),
      crosses = slots.map((s) =>
        slots.map((o, k) => (o === s ? -1 : k)).filter((k) => k >= 0 && slots[k].cells.some((i) => s.cells.includes(i))),
      ),
      done = Array(slots.length).fill(null),
      fits = (k) => {
        const s = slots[k],
          sets = s.cells.flatMap((i, n) => (cells[i] ? [at[`${s.cells.length}${n}${cells[i]}`] ?? new Set()] : []));
        if (!sets.length) return by[s.cells.length] ?? [];
        sets.sort((a, b) => a.size - b.size);
        return [...sets[0]].filter((w) => sets.every((set) => set.has(w)));
      };
    let steps = 0;
    const go = () => {
      let best = -1,
        list = null;
      for (let k = 0; k < slots.length; k += 1) {
        if (done[k]) continue;
        const now = fits(k).filter((w) => !done.includes(w) && (used[w] ?? 0) < OFTEN);
        if (!now.length) return false;
        if (!list || now.length < list.length) [best, list] = [k, now];
      }
      if (best < 0) return true;
      if ((steps += 1) > 1500) return false;
      // The words that were seldom used come first.
      const order = list.map((w) => [(used[w] ?? 0) * 1.5 + Math.random(), w]).sort((a, b) => a[0] - b[0]);
      for (const [, w] of order.slice(0, 14)) {
        const was = slots[best].cells.map((i) => cells[i]);
        slots[best].cells.forEach((i, n) => (cells[i] = w[n]));
        done[best] = w;
        if (crosses[best].every((k) => done[k] || fits(k).length) && go()) return true;
        slots[best].cells.forEach((i, n) => (cells[i] = was[n]));
        done[best] = null;
        if (steps > 1500) return false;
      }
      return false;
    };
    if (!go()) return null;
    done.forEach((w) => (used[w] = (used[w] ?? 0) + 1));
    return cells.map((v) => v || '.').join('');
  };
  while (good.length < MANY && Date.now() < end) {
    const slots = pattern(),
      grid = slots && fill(slots);
    if (grid) good.push(grid);
  }
  process.stdout.write(JSON.stringify(good));
}
