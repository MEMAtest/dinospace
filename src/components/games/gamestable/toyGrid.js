// The toy puzzle: each toy stands once in every row, every column and every box.
// From a small grid with a few gaps to a big one with many.
export const GRIDS = Object.freeze([
  { size: 4, tall: 2, wide: 2, gaps: 4 },
  { size: 4, tall: 2, wide: 2, gaps: 6 },
  { size: 4, tall: 2, wide: 2, gaps: 9 },
  { size: 6, tall: 2, wide: 3, gaps: 10 },
  { size: 6, tall: 2, wide: 3, gaps: 14 },
  { size: 6, tall: 2, wide: 3, gaps: 19 },
]);
const mix = (list, random) => {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};
const range = (n) => Array.from({ length: n }, (_, i) => i);

// The places that must not hold the same toy as place `i`.
export function lineOf({ size, tall, wide }, i) {
  const r = Math.floor(i / size),
    c = i % size;
  return range(size * size).filter((j) => {
    if (j === i) return false;
    const y = Math.floor(j / size),
      x = j % size;
    return y === r || x === c || (Math.floor(y / tall) === Math.floor(r / tall) && Math.floor(x / wide) === Math.floor(c / wide));
  });
}
export const clashes = (shape, cells, i, toy) => lineOf(shape, i).filter((j) => cells[j] === toy);

function answers(shape, cells, most = 2) {
  const at = cells.indexOf(0);
  if (at < 0) return 1;
  let n = 0;
  for (let toy = 1; toy <= shape.size && n < most; toy += 1) {
    if (clashes(shape, cells, at, toy).length) continue;
    cells[at] = toy;
    n += answers(shape, cells, most - n);
    cells[at] = 0;
  }
  return n;
}
export const onlyOne = (shape, cells) => answers(shape, [...cells]) === 1;
// The toys that nothing speaks against at place `i`.
export const fits = (shape, cells, i) => range(shape.size).filter((n) => !clashes(shape, cells, i, n + 1).length);
// Can all of it be found one place after another, each time by looking at one place only?
export function simple(shape, cells) {
  const now = [...cells];
  for (let i = nextGap(now); i !== null; i = nextGap(now)) {
    const at = now.findIndex((v, j) => !v && fits(shape, now, j).length === 1);
    if (at < 0) return false;
    now[at] = fits(shape, now, at)[0] + 1;
  }
  return true;
}
// A puzzle with one answer only, that never needs a guess.
export function makeGrid(level, random = Math.random) {
  const shape = GRIDS[level],
    { size, tall, wide, gaps } = shape,
    toys = mix(range(size), random),
    // Whole bands may change places, and so may the lines inside a band.
    lines = (band) => mix(range(size / band), random).flatMap((b) => mix(range(band), random).map((i) => b * band + i)),
    rows = lines(tall),
    cols = lines(wide),
    full = rows.flatMap((r) => cols.map((c) => toys[(wide * (r % tall) + Math.floor(r / tall) + c) % size] + 1)),
    cells = [...full];
  let left = gaps;
  for (const i of mix(range(size * size), random)) {
    if (!left) break;
    const was = cells[i];
    cells[i] = 0;
    if (simple(shape, cells)) left -= 1;
    else cells[i] = was;
  }
  return { level, full, cells };
}
// The next empty place after `i`, going round.
export function nextGap(cells, i = -1) {
  for (let n = 1; n <= cells.length; n += 1)
    if (!cells[(i + n + cells.length) % cells.length]) return (i + n + cells.length) % cells.length;
  return null;
}
// The next empty place where only one toy can be; he can always find that one.
export function easyGap(shape, cells, i = -1) {
  for (let at = nextGap(cells, i), n = 0; at !== null && n < cells.length; at = nextGap(cells, at), n += 1)
    if (fits(shape, cells, at).length === 1) return at;
  return nextGap(cells, i);
}
// ---- the other missions ------------------------------------------------------------------------
// Some of the toys that are there already are hiding.
export function hideSome({ cells }, many, random = Math.random) {
  return mix(
    cells.flatMap((v, i) => (v ? [i] : [])),
    random,
  )
    .slice(0, many)
    .sort((a, b) => a - b);
}
export const wrongPlaces = (full, cells) => cells.flatMap((v, i) => (v && v !== full[i] ? [i] : []));
// A full grid where a few toys are wrong. Only a wrong one stands in two rows where its twin is too, so it can always be told.
export function makeWrong(level, many, random = Math.random) {
  const shape = GRIDS[level],
    { full } = makeGrid(level, random);
  let cells = [...full];
  const bad = [];
  for (const i of mix(range(full.length), random)) {
    if (bad.length === many) break;
    if (bad.some((j) => lineOf(shape, i).includes(j))) continue;
    for (const toy of mix(range(shape.size), random).map((n) => n + 1)) {
      if (toy === full[i]) continue;
      const next = cells.map((v, j) => (j === i ? toy : v)),
        now = [...bad, i];
      if (next.every((v, j) => now.includes(j) || clashes(shape, next, j, v).length <= 1)) {
        cells = next;
        bad.push(i);
        break;
      }
    }
  }
  return { level, full, cells };
}
