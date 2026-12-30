// Makes the store of big Sudokus, graded by the steps that a person needs. node scripts/make-sudoku-bank.mjs [many] [seconds]
import { writeFileSync } from 'node:fs';
import { gradeOf, solve } from '../src/components/games/sudoku/sudokuSolve.js';

const [MANY, SECONDS] = [Number(process.argv[2] ?? 60), Number(process.argv[3] ?? 50)],
  mix = (list) =>
    list
      .map((v) => [Math.random(), v])
      .sort((a, b) => a[0] - b[0])
      .map(([, v]) => v),
  store = [[], [], [], []],
  // So many numbers are there at the start: fewer when it is harder.
  LEAST = [38, 31, 24, 22],
  end = Date.now() + SECONDS * 1000;
let tries = 0;
while (store.some((one) => one.length < MANY) && Date.now() < end) {
  tries += 1;
  const { first } = solve(Array(81).fill(0), 1, mix),
    cells = [...first],
    want = store.findIndex((one) => one.length < MANY && (tries + store.indexOf(one)) % 4 !== 3),
    least = LEAST[want < 0 ? 3 : want];
  // Numbers go two by two, opposite each other, so that it looks nice.
  for (const i of mix([...Array(41).keys()])) {
    if (cells.filter(Boolean).length <= least) break;
    const was = [cells[i], cells[80 - i]];
    cells[i] = cells[80 - i] = 0;
    if (solve(cells, 2).found !== 1) [cells[i], cells[80 - i]] = was;
  }
  const { rank, hard } = gradeOf(cells);
  if (rank > 4 || (rank === 3 && hard < 2)) continue;
  const text = cells.map((v) => v || '.').join('');
  if (store[rank - 1].length < MANY) store[rank - 1].push(text);
}
console.log(
  tries,
  store.map((one) => one.length),
  store.map((one) => (one.reduce((n, t) => n + t.replaceAll('.', '').length, 0) / one.length).toFixed(1)),
);
writeFileSync(
  new URL('../src/components/games/sudoku/sudokuBank.js', import.meta.url),
  `// Made by scripts/make-sudoku-bank.mjs: easy, medium, hard and expert. Each has one answer, and can be solved step by step.\nexport const BANK = Object.freeze([\n${store
    .map((one) => `  [\n${one.map((t) => `    '${t}',`).join('\n')}\n  ],`)
    .join('\n')}\n]);\n`,
);
