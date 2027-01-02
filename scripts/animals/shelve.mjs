// Every animal gets a file of its own, so that a game only fetches the animals that live in it.
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const home = resolve(import.meta.dirname, '../../src/components/games/worldquest');
const NOTE = '// Made by `npm run animals` from scripts/animals. Do not edit by hand.\n';
export const animalFile = (id) => resolve(home, 'sculpted', `${id}.data.js`);

export async function shelve(all, names) {
  await mkdir(resolve(home, 'sculpted'), { recursive: true });
  await Promise.all(names.map((id) => writeFile(animalFile(id), `${NOTE}export default ${JSON.stringify(all[id])};\n`)));
  const lines = names.map((id) => `  ${id}: () => import('./sculpted/${id}.data.js'),`);
  await writeFile(resolve(home, 'animalShelf.js'), `${NOTE}export const SHELF = Object.freeze({\n${lines.join('\n')}\n});\n`);
}
