// Makes the small pictures of Funny Faces from its own models: node scripts/face-pictures/take.mjs <address of the dev server> <folder of playwright>
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
const [, , site = 'http://localhost:5310', tools = 'playwright', browser] = process.argv,
  { chromium } = createRequire(import.meta.url)(tools),
  out = new URL('../../src/assets/faces/', import.meta.url);
const b = await chromium.launch({ executablePath: browser, args: ['--use-angle=metal', '--enable-gpu'] }),
  p = await b.newPage({ viewport: { width: 640, height: 640 } });
p.on('pageerror', (e) => console.log('page:', e.message));
await p.goto(`${site}/scripts/face-pictures/`);
await p.waitForFunction(() => window.ready, null, { timeout: 90000 });
await mkdir(out, { recursive: true });
let n = 0;
const save = async (name, run, ...args) => {
  const link = await p.evaluate(run, args);
  await writeFile(new URL(`${name}.webp`, out), Buffer.from(link.split(',')[1], 'base64'));
  n += 1;
};
const { ids, parts } = await p.evaluate(() => ({ ids: Object.keys(window.ANIMAL), parts: window.PARTS }));
for (const id of ids) await save(`who-${id}`, ([i]) => window.toy(window.mixOf(i), {}, 190), id);
const LOOKS = {
  roar: { mouth: 1, smile: 0.3 },
  smile: { smile: 1 },
  wow: { brow: 1, mouth: 0.35, smile: 0 },
  sleep: { shut: 1 },
  left: { yaw: -0.65 },
  right: { yaw: 0.65 },
  lean: { roll: 0.42 },
};
for (const [look, mood] of Object.entries(LOOKS))
  await save(`do-${look}`, ([m]) => window.toy(window.mixOf('lion'), m, 340), mood);
for (const id of parts.top) await save(`top-${id}`, ([i]) => window.part('TOPS', i), id);
for (const id of parts.nose) await save(`nose-${id}`, ([i]) => window.part('NOSES', i), id);
for (const id of parts.extra.filter((one) => one !== 'none')) await save(`extra-${id}`, ([i]) => window.part('EXTRAS', i), id);
for (const id of parts.paint) await save(`paint-${id}`, ([i]) => window.paint(i), id);
for (const id of ['meat', 'carrot', 'fish', 'leaf', 'banana', 'bamboo', 'bone', 'berries', 'worm', 'fly', 'apple', 'biscuit'])
  await save(`food-${id}`, ([i]) => window.food(i, 130), id);
await b.close();
console.log(n, 'pictures');
