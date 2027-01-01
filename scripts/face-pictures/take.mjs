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
await p.waitForFunction(() => window.ready, null, { timeout: 25000 });
await mkdir(out, { recursive: true });
let n = 0;
const save = async (name, run, ...args) => {
  const link = await p.evaluate(run, args);
  await writeFile(new URL(`${name}.webp`, out), Buffer.from(link.split(',')[1], 'base64'));
  n += 1;
};
const who = await p.evaluate(() => Object.values(window.WHO)),
  only = process.argv[5]?.split(',');
const wanted = (id) => !only || only.includes(id);
for (const { id, kind } of who.filter(({ id }) => wanted(id)))
  await save(`who-${id}`, ([i, silly]) => (silly ? window.silly(i, 200) : window.toy(i, {}, 200)), id, kind === 'silly');
const LOOKS = {
  roar: { mouth: 1, smile: 0.3 },
  smile: { smile: 1 },
  wow: { brow: 1, mouth: 0.35, smile: 0 },
  sleep: { shut: 1 },
  left: { yaw: -0.65 },
  right: { yaw: 0.65 },
  lean: { roll: 0.42 },
};
for (const [look, mood] of Object.entries(LOOKS).filter(([id]) => wanted(id)))
  await save(`do-${look}`, ([m]) => window.toy('tiger', m, 340), mood);
for (const id of [
  'meat',
  'carrot',
  'fish',
  'leaf',
  'banana',
  'bamboo',
  'bone',
  'berries',
  'worm',
  'fly',
  'apple',
  'biscuit',
].filter(wanted))
  await save(`food-${id}`, ([i]) => window.food(i, 130), id);
await b.close();
console.log(n, 'pictures');
