// Makes the store of Solitaire deals that can be won. node scripts/make-card-bank.mjs [many]
import { writeFileSync } from 'node:fs';
import { KINDS, deal } from '../src/components/games/solitaire/cardRules.js';
import { solveCards } from '../src/components/games/solitaire/cardSolve.js';

const MANY = Number(process.argv[2] ?? 400),
  store = KINDS.map((_, kind) => {
    const good = [];
    for (let seed = 1; good.length < MANY; seed += 1) if (solveCards(kind, deal(kind, seed), 6000).won) good.push(seed);
    return good;
  });
const lines = (list) => {
  const out = [];
  for (let i = 0; i < list.length; i += 24) out.push(`    ${list.slice(i, i + 24).join(', ')},`);
  return out.join('\n');
};
writeFileSync(
  new URL('../src/components/games/solitaire/cardBank.js', import.meta.url),
  `// Made by scripts/make-card-bank.mjs: the numbers of the deals that can be won, for each kind of game.\n// prettier-ignore\nexport const DEALS = Object.freeze([\n${store.map((one) => `  [\n${lines(one)}\n  ],`).join('\n')}\n]);\n`,
);
console.log(store.map((one) => [one.length, one.at(-1)]));
