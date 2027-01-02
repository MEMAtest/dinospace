// Which animals can be seen in which game? Reads the code of every game, and of everything that it imports, and looks for
// their names. It may find one too many (the crane of the town is no bird), but never one too few.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const src = resolve(import.meta.dirname, '../../src');
// The models that hold every animal of the world, and what only talks about them.
const SKIP =
  /worldquest\/(questModels|animals|animalShelf|sculpted\/.*)\.js$|\.data\.js$|(dinoData|faceMap)\.js$|shared\/snap\.js$|games\/shop\/\w+\.js$|data\/offlineVoice/;
const code = new Map(),
  read = (file) => {
    if (!code.has(file)) code.set(file, readFileSync(file, 'utf8'));
    return code.get(file);
  };
export const filesOf = (entry) => {
  const seen = new Set(),
    go = (file) => {
      if (seen.has(file) || SKIP.test(file) || !/\.jsx?$/.test(file) || !existsSync(file)) return;
      seen.add(file);
      for (const [, a, b] of read(file).matchAll(/(?:from|import)\s*'(\.[^']+)'|import\(\s*'(\.[^']+)'/g))
        go(resolve(dirname(file), a ?? b));
    };
  go(resolve(src, entry));
  return [...seen];
};
// The names in short strings: 'lion', or 'lion bear fox', but not in a sentence. And in tables that run over several
// lines, with | between the cells.
const inTables = (text) =>
  [...text.matchAll(/`([^`$]*\n[^`$]*)`/g)].flatMap(([, table]) =>
    table.split(/[|\n]/).flatMap((cell) => (/^[\w -]+$/.test(cell.trim()) ? cell.trim().split(' ') : [])),
  );
export const namesIn = (files) =>
  new Set(
    files.flatMap((file) => [
      ...inTables(read(file)),
      ...[...read(file).matchAll(/'([\w ]+)'|"([\w ]+)"|`([\w ]+)`/g)].flatMap(([, a, b, c]) => {
        const text = a ?? b ?? c;
        return /[A-Z].* /.test(text) ? [] : text.split(' ');
      }),
    ]),
  );

// Writes src/data/animalNeeds.js: node scripts/animals/needs.mjs
const { CRITTERS } = await import('../../src/components/games/critters/critters.js'),
  { GOODS } = await import('../../src/components/games/critters/things.js'),
  { ANIMAL_IDS } = await import('../../src/components/games/worldquest/animals.js');
// Models with an animal inside, or whose name is said in another way.
const ALSO = {
  hermit: ['crab'],
  tadpole: ['taddy'],
  huddle: ['emperor', 'chick'],
  slothhome: ['slothhang'],
  bathone: ['monkeysit'],
  bathtime: ['monkeysit'],
  bigroo: ['joey'],
  koalahome: ['koala'],
  platyswim: ['platypus'],
};
// Named there, but never built: animals in word lists, and the folk of Build the Town whose houses stand in other games.
const ONLY = {
  StoryStudio: [], // its parts ask for their own
  GamesTable: ['emperor'],
  TrainBuilder: [],
  BlockBuilder: [],
  CodeCadets: ['zebra', 'elephant', 'lion', 'giraffe'], // on its islands; crab, seal and deer of the builds are toy blocks
  CarGames: ['zebra', 'cub', 'ostrich', 'turtle', 'crab'],
};
const nameOf = (entry) => entry.split('/').pop().replace('.jsx', '');
const shows = (file) => /from '[^']*(worldquest\/|\.\/)questModels\.js'/.test(read(file));
export function needsOf(entry) {
  const only = ONLY[nameOf(entry)];
  if (only) return only;
  const files = filesOf(entry);
  if (!files.some(shows)) return [];
  const all = namesIn(files),
    exact = namesIn(files.filter(shows)),
    whole = files.some((file) => /worldquest\/questWorld|wildpark\/parkWorld/.test(file)),
    // Cats, pigs and other toy animals have a model of their own, unless the world's own one is asked for by name.
    want = (id) => (whole || !(CRITTERS[id] || GOODS.has(id)) ? all.has(id) : exact.has(id));
  const more = Object.entries(ALSO).flatMap(([model, ids]) => (all.has(model) ? ids : []));
  return ANIMAL_IDS.filter((id) => want(id) || more.includes(id));
}
// Every game of the catalogue, and the parts of a game that come later.
export const entries = () =>
  ['gameCatalog.jsx', 'components/games/story/StoryStudio.jsx'].flatMap((list) =>
    [...read(resolve(src, list)).matchAll(/import\('(\.[^']+\.jsx)'\)/g)].map(([, path]) =>
      resolve(dirname(resolve(src, list)), path).slice(src.length + 1),
    ),
  );
export function needsFile() {
  const lines = entries()
    .map((entry) => [nameOf(entry), needsOf(entry)])
    .filter(([, ids]) => ids.length)
    .map(([name, ids]) => `  ${name}:\n    '${ids.join(' ')}',`);
  return `// Made by \`node scripts/animals/needs.mjs\`. Do not edit by hand.\n// The sculpted animals that can be seen in each game. They are fetched before the game opens.\nexport const ANIMALS_IN = Object.freeze({\n${lines.join('\n')}\n});\n`;
}
if (process.argv[1] === import.meta.filename) writeFileSync(resolve(src, 'data/animalNeeds.js'), needsFile());
