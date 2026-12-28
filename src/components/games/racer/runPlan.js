import { BANK, COLOURS, mix, openKarts, say, TRACK_IDS } from './racePlan.js';

// Star Racers: the other drives, between the races. What he has to do, and what stands on the road. Pure.
// race: the questions at the gates. load: fetch things. balloon: only one colour. word: the letters of a word.
// count: numbers in order. course: round the blocks and over the logs.
export const DRIVES = Object.freeze({
  big: ['race', 'load', 'course', 'word', 'race', 'count'],
  little: ['race', 'load', 'course', 'balloon', 'race', 'count'],
});
export const drivesFor = (big) => (big ? DRIVES.big : DRIVES.little);
export const driveAt = (n, big) => drivesFor(big)[n % 6];
// How hard: a step for every time round, and for how well he does in the races.
export const tierOf = ({ races, level }) => Math.min(5, Math.floor(races / 6) + Math.floor(level / 3));

export const GOODS = Object.freeze({
  apple: 'apples',
  banana: 'bananas',
  carrot: 'carrots',
  fish: 'fish',
  cake: 'cakes',
  bone: 'bones',
  egg: 'eggs',
});
export const MOST = 6; // of one thing
const HUES = ['red', 'blue', 'yellow', 'green', 'purple'];
export const BALLOONS = Object.freeze(HUES.map((hue) => `balloon-${hue}`));
const ALIKE = { blue: ['purple'], purple: ['blue', 'red'], red: ['purple'] };
export const loadLine = (id, n) => {
  const [what, colour] = id.split('-');
  return `Get ${say(n)} ${colour ? `${colour} balloons` : GOODS[what]}!`;
};
export const wordLine = (word) => `Let’s make the word ${word}!`;
export const numberLine = (n) => {
  const text = say(+n);
  return `${text[0].toUpperCase()}${text.slice(1)}!`;
};
export const TRAILS = Object.freeze({
  little: [
    { line: 'Get the numbers in order!', list: [1, 2, 3, 4] },
    { line: 'Get the numbers in order!', list: [1, 2, 3, 4, 5] },
    { line: 'Count back to one!', list: [4, 3, 2, 1] },
    { line: 'Get the numbers in order!', list: [3, 4, 5, 6, 7] },
    { line: 'Count back to one!', list: [5, 4, 3, 2, 1] },
    { line: 'Get the numbers in order!', list: [6, 7, 8, 9, 10] },
  ],
  big: [
    { line: 'Count in twos!', list: [2, 4, 6, 8, 10] },
    { line: 'Count backwards!', list: [10, 9, 8, 7, 6] },
    { line: 'Count in tens!', list: [10, 20, 30, 40, 50] },
    { line: 'Get the numbers in order!', list: [11, 12, 13, 14, 15, 16] },
    { line: 'Count in fives!', list: [5, 10, 15, 20] },
    { line: 'Count backwards!', list: [20, 19, 18, 17, 16, 15] },
  ],
});
export const WORDS = Object.freeze([...BANK.word1, ...BANK.word2]);
export const RUN_LINES = Object.freeze([
  ...Object.keys(GOODS).flatMap((id) => Array.from({ length: MOST - 1 }, (_, i) => loadLine(id, i + 2))),
  ...BALLOONS.flatMap((id) => [3, 4, 5].map((n) => loadLine(id, n))),
  ...WORDS.flatMap((word) => [wordLine(word), `${word[0].toUpperCase()}${word.slice(1)}!`]),
  ...Object.values(TRAILS)
    .flat()
    .flatMap(({ line, list }) => [line, ...list.map(numberLine)]),
  ...Array.from({ length: 10 }, (_, i) => numberLine(i + 1)),
]);

// ---- what he has to do ---------------------------------------------------------------------------------------------
// `need` is what is still missing. In order: only the first counts. Otherwise any of them does.
export function makeRun(kind, { tier = 0, turn = 0, big }, random = Math.random) {
  const pick = (list) => list[Math.min(list.length - 1, Math.floor(random() * list.length))],
    base = { kind, tier, big: Boolean(big), slips: 0, missed: 0, got: [] };
  if (kind === 'course') return { ...base, rows: makeCourse({ tier, big }, random), need: [], lines: [] };
  if (kind === 'load') {
    const [a, b, c] = mix(Object.keys(GOODS), random),
      counts = big
        ? [
            [3, 2],
            [4, 2],
            [3, 4],
            [5, 3],
            [4, 4],
            [6, 2],
          ][tier]
        : [[3], [4], [5], [2, 2], [3, 2], [3, 3]][tier],
      want = counts.map((n, i) => ({ id: [a, b][i], n }));
    return {
      ...base,
      want,
      need: want.flatMap(({ id, n }) => Array(n).fill(id)),
      others: counts.length > 1 ? [c] : [b, c].slice(0, tier ? 2 : 1),
      lines: want.map(({ id, n }) => loadLine(id, n)),
    };
  }
  if (kind === 'balloon') {
    const colour = pick(HUES),
      n = Math.min(5, 3 + Math.floor(tier / 2)),
      id = `balloon-${colour}`;
    return {
      ...base,
      want: [{ id, n }],
      need: Array(n).fill(id),
      others: HUES.filter((c) => c !== colour && !(ALIKE[colour] ?? []).includes(c)).map((c) => `balloon-${c}`),
      lines: [loadLine(id, n)],
    };
  }
  if (kind === 'word') {
    const word = (tier < 2 ? BANK.word1 : BANK.word2)[turn % 10];
    return {
      ...base,
      word,
      inOrder: true,
      list: [...word],
      need: [...word],
      others: [...'aeioubcdfgmnprst'].filter((c) => !word.includes(c)),
      lines: [wordLine(word)],
    };
  }
  const all = TRAILS[big ? 'big' : 'little'],
    { line, list } = all[turn % all.length];
  return {
    ...base,
    inOrder: true,
    list: list.map(String),
    need: list.map(String),
    others: near(list),
    lines: [line],
  };
}
// Numbers that could be mistaken for the next one, but are not in the row.
const near = (list) =>
  [...new Set(list.flatMap((n) => (list.every((m) => m % 10 === 0) ? [n + 5, n - 5] : [n + 1, n - 1])))]
    .filter((n) => n > 0 && n <= 20 && !list.includes(n))
    .concat(list.every((m) => m % 10 === 0) ? [60, 70] : [])
    .map(String);
export const showOf = (kind) => (kind === 'word' ? 'letter' : kind === 'count' ? 'number' : 'good');

// ---- what stands on the road ---------------------------------------------------------------------------------------
export const ROWS = 11,
  FIRST_ROW = 68,
  ROW_GAP = 52;
export const rowAt = (i) => FIRST_ROW + i * ROW_GAP;

// One row, made when he can just see it. What he needs is never in the lane he is already in, so he always has to steer.
export function nextRow(run, i, lane, random = Math.random) {
  if (run.kind === 'course') return run.rows[i] ? courseRow(run.rows[i], lane, random) : null;
  if (!run.need.length) return null;
  const free = [0, 1, 2].filter((n) => n !== lane),
    spot = free[Math.min(1, Math.floor(random() * 2))],
    wanted = run.inOrder ? run.need[0] : run.need[Math.min(run.need.length - 1, Math.floor(random() * run.need.length))],
    last = ROWS - i <= run.need.length, // no more rows to spare
    helped = run.missed >= 2,
    cells = [null, null, null];
  cells[spot] = { id: wanted, right: true, glow: helped || last };
  const wrong = mix(
    run.inOrder ? [...new Set([...run.need.slice(1).filter((id) => id !== wanted), ...run.others])] : run.others,
    random,
  );
  [0, 1, 2]
    .filter((n) => n !== spot)
    .forEach((n, j) => {
      if (last) cells[n] = { block: true };
      else if (!helped && wrong.length && (n === lane || run.tier > 1 || run.big))
        cells[n] = { id: wrong[j % wrong.length], right: false };
    });
  return cells;
}
// He drove into something. The new state of the run, and whether it was right.
export function take(run, id) {
  const at = run.inOrder ? (run.need[0] === id ? 0 : -1) : run.need.indexOf(id);
  if (at < 0) return { ok: false, run: { ...run, slips: run.slips + 1, missed: run.missed + 1 } };
  const need = run.need.filter((_, i) => i !== at);
  return { ok: true, done: !need.length, run: { ...run, need, missed: 0, got: [...run.got, id] } };
}
export const passed = (run) => ({ ...run, missed: run.missed + 1 });

// The course: `one` block in his way, a `gap` between two blocks, or a `log` over the whole road.
export function makeCourse({ tier = 0, big }, random = Math.random) {
  const kinds = big
      ? tier < 1
        ? ['one', 'log', 'gap']
        : ['gap', 'log', 'gap']
      : tier < 2
        ? ['one', 'log']
        : ['one', 'log', 'gap'],
    out = [];
  for (let i = 0; i < Math.min(ROWS, 7 + tier); i += 1) {
    const list = kinds.filter((kind) => kind !== out.at(-1));
    out.push(i === 0 ? kinds[0] : i === 1 ? 'log' : list[Math.min(list.length - 1, Math.floor(random() * list.length))]);
  }
  return out;
}
function courseRow(kind, lane, random) {
  if (kind === 'log') return [{ log: true }, { log: true }, { log: true }];
  const free = [0, 1, 2].filter((n) => n !== lane),
    open = free[Math.min(1, Math.floor(random() * 2))];
  return [0, 1, 2].map((n) => ((kind === 'gap' ? n !== open : n === lane) ? { block: true } : null));
}
// Which way to the nearest open lane: -1 left, 1 right, 0 he is in it already.
export function wayRound(cells, lane) {
  const open = [0, 1, 2].filter((n) => !cells[n]?.block);
  if (open.includes(lane)) return 0;
  return Math.sign(open.sort((a, b) => Math.abs(a - lane) - Math.abs(b - lane))[0] - lane);
}

// ---- the end ---------------------------------------------------------------------------------------------------------
export const starsFor = (slips) => (slips <= 1 ? 3 : slips <= 4 ? 2 : 1);
export function finishRun(save, slips) {
  const races = save.races + 1;
  return {
    stars: starsFor(slips),
    fresh: openKarts(races).length > openKarts(save.races).length ? openKarts(races).at(-1) : null,
    save: { ...save, races, track: TRACK_IDS[(TRACK_IDS.indexOf(save.track) + 1) % TRACK_IDS.length] },
  };
}
export const balloonColour = (id) => COLOURS[id.split('-')[1]];
