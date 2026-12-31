// Takes the photographs. node scripts/room-photos/take.mjs [out folder] [pictures laid over each other] [names, such as chess:card king-red]
// The dev server has to run, PLAYWRIGHT is the folder of playwright, and CHROME the browser.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
const { chromium } = createRequire('/x/')(process.env.PLAYWRIGHT),
  [out, many, ...names] = process.argv.slice(2),
  browser = await chromium.launch({
    executablePath: process.env.CHROME,
    args: ['--use-angle=metal', '--enable-gpu', '--mute-audio'],
  }),
  page = await browser.newPage();
page.on('pageerror', (error) => console.log('!', error.message));
page.on('console', (m) => m.type() === 'error' && console.log('!', m.text()));
mkdirSync(out, { recursive: true });
await page.goto(`${process.env.URL ?? 'http://localhost:5310'}/scripts/room-photos/index.html`);
await page.waitForFunction('window.READY', null, { timeout: 30000 });
for (const one of names) {
  const [name, how = 'card'] = one.split(':'),
    t = Date.now(),
    data = await page.evaluate(([a, b, n]) => window.shoot(a, b, n), [name, how, Number(many)]);
  writeFileSync(`${out}/${name}${name.includes('-') ? '' : `-${how}`}.png`, Buffer.from(data.split(',')[1], 'base64'));
  console.log(name, how, `${((Date.now() - t) / 1000).toFixed(1)}s`);
}
await browser.close();
