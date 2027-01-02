// npm run animals            sculpts every animal
// npm run animals zebra lion sculpts only these, and keeps the rest
// npm run animals dinos      sculpts every dinosaur (dinos trex: only that one)
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { deflateSync } from 'node:zlib';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { finish, pack, sculptor } from './sculpt.mjs';
import { DINOS } from './dinos.mjs';
import { animalFile, shelve } from './shelve.mjs';
import { SPECIES as BEASTS } from './species.mjs';

const dinos = isMainThread ? process.argv[2] === 'dinos' : workerData.dinos, SPECIES = dinos ? DINOS : BEASTS, named = dinos ? 'DINOS' : 'ANIMALS';
const file = resolve(import.meta.dirname, '../../src/components/games/dinos/dinoData.js');
const before = async (id) => JSON.parse((await readFile(animalFile(id), 'utf8')).replace(/^[^{]*/, '').replace(/;\s*$/, ''));
const kept = async () => (dinos ? readFile(file, 'utf8').then((t) => JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1))) : Object.fromEntries(await Promise.all(Object.keys(BEASTS).map(async (id) => [id, await before(id).catch(() => null)]))));
async function one(id) {
  const [kind, ...more] = SPECIES[id], s = sculptor(); kind.make(s, ...more); const made = await finish(s, kind), { bytes, about } = pack(made);
  return { id, coat: kind.coat, about, data: deflateSync(bytes, { level: 9 }).toString('base64'), full: made.full };
}
if (!isMainThread) { for (const id of workerData.ids) parentPort.postMessage(await one(id)); } else {
  const want = process.argv.slice(dinos ? 3 : 2), ids = want.length ? want : Object.keys(SPECIES), old = await kept().catch(() => ({})), all = want.length ? old : {}, lanes = Math.min(6, ids.length);
  await Promise.all(Array.from({ length: lanes }, (_, l) => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { dinos, ids: ids.filter((_, i) => i % lanes === l) } }); w.on('message', ({ id, full, ...rest }) => { all[id] = rest; console.log(id, full, '->', rest.about.t / 3, 'triangles', Math.round(rest.data.length / 1024) + 'k'); }); w.on('error', no); w.on('exit', ok); })));
  const names = Object.keys(SPECIES).filter((id) => all[id]);
  if (!dinos) await shelve(all, names);
  else await writeFile(file, `// Made by \`npm run animals\` from scripts/animals. Do not edit by hand.\nexport const ${named} = {\n${names.map((id) => `${JSON.stringify(id)}:${JSON.stringify(all[id])}`).join(',\n')}\n};\n`);
  console.log(names.length, named.toLowerCase(), Math.round(names.reduce((n, id) => n + all[id].data.length, 0) / 1024) + 'k');
}
