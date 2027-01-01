// node scripts/face-heads/bake.mjs [name ...]   Makes public/face/heads1/<name>.bin. Tablets keep these files for good:
// once they are live, a changed head needs a new folder (heads2) here and in headFile.js.
import { writeFile, readdir } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { pack } from './clay.mjs';
const here = new URL('./', import.meta.url),
  HEADS = {};
for (const file of (await readdir(here)).filter((name) => /^(cats|dogs|wild|scaly|hats|doll)\.mjs$/.test(name)))
  for (const [name, make] of Object.entries(await import(new URL(file, here))))
    if (typeof make === 'function' && make.length === 0) HEADS[name] = make;
const asked = process.argv.slice(2);
for (const name of asked.length ? asked : Object.keys(HEADS)) {
  const from = performance.now(),
    { parts, words } = HEADS[name](),
    file = gzipSync(pack(parts, words), { level: 9 });
  await writeFile(new URL(`../../public/face/heads1/${name}.bin`, here), file);
  console.log(
    name,
    Math.round(file.length / 1024),
    'KB',
    parts.map((one) => `${one.name}:${one.index.length / 3}`).join(' '),
    Math.round(performance.now() - from),
    'ms',
  );
}
