// The big Sudoku as a person solves it: one step after another, and each step can be explained. No pictures here.
// A board is 81 numbers, 0 is empty. Notes are bits: bit n-1 says that n may still go there.
const range = (n) => Array.from({ length: n }, (_, i) => i),
  ALL = 511;
export const bit = (n) => 1 << (n - 1);
export const numbersIn = (mask) => range(9).flatMap((i) => (mask & (1 << i) ? [i + 1] : []));
const many = (mask) => numbersIn(mask).length;
export const rowOf = (i) => Math.floor(i / 9);
export const colOf = (i) => i % 9;
export const boxOf = (i) => Math.floor(i / 27) * 3 + Math.floor((i % 9) / 3);
// The 27 groups: nine rows, nine columns, nine boxes.
export const GROUPS = [
  ...range(9).map((r) => range(9).map((c) => r * 9 + c)),
  ...range(9).map((c) => range(9).map((r) => r * 9 + c)),
  ...range(9).map((b) => range(9).map((k) => (Math.floor(b / 3) * 3 + Math.floor(k / 3)) * 9 + (b % 3) * 3 + (k % 3))),
];
const NAMES = ['row', 'column', 'box'],
  nameOf = (g) => NAMES[Math.floor(g / 9)];
export const SEES = range(81).map((i) => [...new Set(GROUPS.filter((g) => g.includes(i)).flat())].filter((j) => j !== i));

// What may still go in every empty square.
export function notesFor(cells, out = null) {
  return cells.map((v, i) => {
    if (v) return 0;
    let mask = ALL;
    for (const j of SEES[i]) if (cells[j]) mask &= ~bit(cells[j]);
    return out ? mask & ~out[i] : mask;
  });
}
// Two of the same in one row, column or box.
export const clashesIn = (cells) => new Set(cells.flatMap((v, i) => (v && SEES[i].some((j) => cells[j] === v) ? [i] : [])));

// All the answers there are, up to `most`; the first one is kept. The square with the fewest choices comes first.
export function solve(cells, most = 2, pick = (list) => list) {
  const now = [...cells],
    used = Array(27).fill(0);
  let found = 0,
    first = null;
  const homes = range(81).map((i) => [rowOf(i), 9 + colOf(i), 18 + boxOf(i)]);
  for (let i = 0; i < 81; i += 1)
    if (now[i]) {
      if (homes[i].some((g) => used[g] & bit(now[i]))) return { found: 0, first };
      homes[i].forEach((g) => (used[g] |= bit(now[i])));
    }
  const go = () => {
    let at = -1,
      best = 10,
      free = 0;
    for (let i = 0; i < 81 && best > 1; i += 1) {
      if (now[i]) continue;
      const [a, b, c] = homes[i],
        mask = ALL & ~(used[a] | used[b] | used[c]);
      let n = 0;
      for (let m = mask; m; m &= m - 1) n += 1;
      if (n < best) [at, best, free] = [i, n, mask];
      if (!n) return;
    }
    if (at < 0) {
      found += 1;
      first ??= [...now];
      return;
    }
    for (const n of pick(numbersIn(free))) {
      now[at] = n;
      homes[at].forEach((g) => (used[g] |= bit(n)));
      go();
      homes[at].forEach((g) => (used[g] &= ~bit(n)));
      now[at] = 0;
      if (found >= most) return;
    }
  };
  go();
  return { found, first };
}

// ---- one step ----------------------------------------------------------------------------------
// { rank, look: squares to look at, at: the squares it is about, put: { i, n } or drop: [[i, mask]], words }
const list = (mask) => {
  const all = numbersIn(mask);
  return all.length < 3 ? all.join(' and ') : `${all.slice(0, -1).join(', ')} and ${all.at(-1)}`;
};
const drops = (notes, squares, mask) => squares.flatMap((i) => (notes[i] & mask ? [[i, notes[i] & mask]] : []));

function single(cells, notes) {
  for (const [g, group] of GROUPS.entries()) {
    const gaps = group.filter((i) => !cells[i]);
    if (gaps.length !== 1 || many(notes[gaps[0]]) !== 1) continue;
    const [n] = numbersIn(notes[gaps[0]]);
    return {
      rank: 1,
      where: nameOf(g),
      look: group,
      at: gaps,
      put: { i: gaps[0], n },
      words: `This ${nameOf(g)} has one empty square left. The ${n} is missing.`,
    };
  }
  // Boxes are the easiest to see, then rows and columns.
  for (const g of [...range(9).map((b) => 18 + b), ...range(18)])
    for (let n = 1; n <= 9; n += 1) {
      const places = GROUPS[g].filter((i) => notes[i] & bit(n));
      if (places.length === 1 && !GROUPS[g].some((i) => cells[i] === n))
        return {
          rank: g >= 18 ? 1 : 2,
          where: nameOf(g),
          look: GROUPS[g],
          at: places,
          put: { i: places[0], n },
          words: `In this ${nameOf(g)}, the ${n} can only go here.`,
        };
    }
  const i = notes.findIndex((mask) => mask && many(mask) === 1);
  if (i < 0) return null;
  const [n] = numbersIn(notes[i]);
  return {
    rank: 2,
    look: SEES[i].filter((j) => cells[j]),
    at: [i],
    put: { i, n },
    words: `Only ${n} fits here. The row, the column and the box have all the others.`,
  };
}
// A number that is in one row of a box can go from the rest of that row, and the other way round.
function locked(cells, notes) {
  for (const [g, group] of GROUPS.entries())
    for (let n = 1; n <= 9; n += 1) {
      const places = group.filter((i) => notes[i] & bit(n));
      if (places.length < 2 || places.length > 3) continue;
      for (const [h, other] of GROUPS.entries()) {
        if (h === g || (g < 18 && h < 18) || !places.every((i) => other.includes(i))) continue;
        const drop = drops(
          notes,
          other.filter((i) => !group.includes(i)),
          bit(n),
        );
        if (drop.length)
          return {
            rank: 3,
            look: group,
            at: places,
            drop,
            words: `In this ${nameOf(g)}, the ${n} must be in one of these squares. So it cannot be anywhere else in the ${nameOf(h)}.`,
          };
      }
    }
  return null;
}
const pick = (all, n, from = 0) =>
  n === 0 ? [[]] : all.slice(from).flatMap((one, k) => pick(all, n - 1, from + k + 1).map((rest) => [one, ...rest]));
const COUNT = { 2: 'two', 3: 'three' };
// Two squares that share two numbers (or three and three).
function naked(cells, notes, size) {
  for (const [g, group] of GROUPS.entries()) {
    const able = group.filter((i) => notes[i] && many(notes[i]) <= size);
    for (const some of pick(able, size)) {
      const mask = some.reduce((sum, i) => sum | notes[i], 0);
      if (many(mask) !== size) continue;
      const drop = drops(
        notes,
        group.filter((i) => !some.includes(i)),
        mask,
      );
      if (drop.length)
        return {
          rank: size + 1,
          look: group,
          at: some,
          drop,
          words: `These ${COUNT[size]} squares take ${list(mask)}. So no other square in this ${nameOf(g)} can have them.`,
        };
    }
  }
  return null;
}
function hidden(cells, notes, size) {
  for (const [g, group] of GROUPS.entries()) {
    const able = range(9)
      .map((i) => i + 1)
      .filter((n) => {
        const places = group.filter((i) => notes[i] & bit(n)).length;
        return places > 1 && places <= size;
      });
    for (const some of pick(able, size)) {
      const mask = some.reduce((sum, n) => sum | bit(n), 0),
        places = group.filter((i) => notes[i] & mask);
      if (places.length !== size) continue;
      const drop = drops(notes, places, ALL & ~mask);
      if (drop.length)
        return {
          rank: size + 1,
          look: group,
          at: places,
          drop,
          words: `In this ${nameOf(g)}, ${list(mask)} only fit in these ${COUNT[size]} squares. So nothing else can go there.`,
        };
    }
  }
  return null;
}
// A number that is in the same two columns in two rows.
function wing(cells, notes) {
  for (const [from, across, down] of [
    [0, colOf, 9],
    [9, rowOf, 0],
  ])
    for (let n = 1; n <= 9; n += 1) {
      const lines = range(9)
        .map((k) => GROUPS[from + k].filter((i) => notes[i] & bit(n)))
        .filter((places) => places.length === 2);
      for (const [a, b] of pick(lines, 2)) {
        if (across(a[0]) !== across(b[0]) || across(a[1]) !== across(b[1])) continue;
        const four = [...a, ...b],
          drop = drops(
            notes,
            a.flatMap((i) => GROUPS[down + across(i)]).filter((i) => !four.includes(i)),
            bit(n),
          );
        const [one, two] = from ? ['columns', 'rows'] : ['rows', 'columns'];
        if (drop.length)
          return {
            rank: 4,
            look: four.flatMap((i) => GROUPS[down + across(i)]),
            at: four,
            drop,
            words: `In two ${one}, the ${n} is in the same two ${two}. So it cannot be anywhere else in those ${two}.`,
          };
      }
    }
  return null;
}
// Three squares with two numbers each: whatever the first one is, one of the others is always the same number.
function bent(cells, notes) {
  const twos = range(81).filter((i) => many(notes[i]) === 2);
  for (const i of twos)
    for (const [a, b] of pick(
      twos.filter((j) => SEES[i].includes(j) && many(notes[j] & notes[i]) === 1),
      2,
    )) {
      const last = notes[a] & notes[b] & ~notes[i];
      if (many(last) !== 1 || (notes[a] | notes[b]) !== (notes[i] | last) || (notes[a] & notes[i]) === (notes[b] & notes[i]))
        continue;
      const drop = drops(
        notes,
        SEES[a].filter((j) => SEES[b].includes(j) && j !== i),
        last,
      );
      if (drop.length)
        return {
          rank: 4,
          look: [a, b],
          at: [i, a, b],
          drop,
          words: `One of these squares must be ${numbersIn(last)[0]}, whatever the first one is. So a square that both of them see cannot be ${numbersIn(last)[0]}.`,
        };
    }
  return null;
}
// The easiest step that there is now.
export function nextStep(cells, notes = notesFor(cells)) {
  return (
    single(cells, notes) ??
    locked(cells, notes) ??
    naked(cells, notes, 2) ??
    hidden(cells, notes, 2) ??
    naked(cells, notes, 3) ??
    hidden(cells, notes, 3) ??
    wing(cells, notes) ??
    bent(cells, notes)
  );
}
export function takeStep(cells, notes, { put, drop }) {
  if (!put) {
    const less = [...notes];
    drop.forEach(([i, mask]) => (less[i] &= ~mask));
    return { cells, notes: less };
  }
  const next = [...cells],
    left = [...notes];
  next[put.i] = put.n;
  left[put.i] = 0;
  SEES[put.i].forEach((j) => (left[j] &= ~bit(put.n)));
  return { cells: next, notes: left };
}
// How hard it is for a person: the hardest step that it needs, 1 to 4. 5 when steps like these are not enough.
export function gradeOf(puzzle) {
  let cells = [...puzzle],
    notes = notesFor(cells),
    rank = 1,
    steps = 0;
  while (cells.includes(0)) {
    const step = nextStep(cells, notes);
    if (!step) return { rank: 5, steps, hard: 0 };
    rank = Math.max(rank, step.rank);
    steps += step.rank > 2 ? 1 : 0;
    ({ cells, notes } = takeStep(cells, notes, step));
  }
  return { rank, hard: steps };
}
