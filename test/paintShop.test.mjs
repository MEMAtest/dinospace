import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LEVELS,
  ROUND,
  TOY_IDS,
  fits,
  jobOf,
  made,
  mendShop,
  needed,
  readShop,
  withToy,
  writeShop,
} from '../src/components/games/paint/paintPlan.js';
import { PAINT_SHOP_LINES, askFor, named } from '../src/components/games/paint/paintWords.js';
import { recipeFor } from '../src/components/games/art/paintMixer.js';
import { getOfflineVoiceClip } from '../src/data/offlineVoice.js';

test('every wish can be mixed from the pots on the table, and says its own name', () => {
  for (const big of [false, true])
    for (const luck of [0, 7, 311, 900])
      for (let n = 0; n < 60; n += 1) {
        const job = jobOf(n, big, luck);
        assert.ok(TOY_IDS.includes(job.toy));
        assert.equal(new Set(job.pots).size, job.pots.length);
        assert.ok(job.pots.length >= 3 && job.pots.length <= 8, `${job.pots}`);
        if (job.free) {
          assert.equal(n % ROUND, ROUND - 1);
          assert.equal(job.hex, null);
        } else {
          const [a, b] = recipeFor(job.want);
          assert.ok(job.pots.includes(a) && job.pots.includes(b), `${job.want} from ${job.pots}`);
          assert.ok(fits(job, made(b, a).name));
          assert.match(job.hex, /^#[0-9a-f]{6}$/);
          assert.equal(needed(job, []), a);
          assert.equal(needed(job, [b]), a);
          assert.equal(needed(job, [a]), b);
          for (const pot of job.pots) if (pot !== a && pot !== b) assert.equal(needed(job, [pot]), null, 'a wrong paint');
        }
        // Whatever two pots he chooses, something comes out, and it can be said.
        for (const x of job.pots)
          for (const y of job.pots) {
            assert.ok(made(x, y)?.hex, `${x} and ${y}`);
            assert.ok(getOfflineVoiceClip(named(made(x, y).name), 'en-US'), made(x, y).name);
          }
      }
});
test('a toy does not come back soon, two boys get different ones, and a colour is never asked twice running', () => {
  const line = (luck, big) => Array.from({ length: 24 }, (_, n) => jobOf(n, big, luck));
  for (const luck of [0, 40, 512]) {
    const jobs = line(luck, true);
    for (let i = 0; i < 20; i += 1) assert.equal(new Set(jobs.slice(i, i + 4).map(({ toy }) => toy)).size, 4);
    const asked = jobs.filter(({ free }) => !free).map(({ want }) => want);
    assert.ok(
      asked.every((want, i) => i % 4 === 0 || want !== asked[i - 1]),
      asked.join(),
    );
  }
  assert.notDeepEqual(
    line(3, true).map(({ toy }) => toy),
    line(600, true).map(({ toy }) => toy),
  );
});
test('the smallest gets three pots, and it grows slowly for both', () => {
  for (let n = 0; n < 40; n += 1) if (!jobOf(n, false).free) assert.equal(jobOf(n, false).pots.length, 3);
  assert.deepEqual(LEVELS.little[0], ['Orange', 'Green', 'Purple']);
  assert.ok(LEVELS.big.flat().length > LEVELS.little.flat().length);
});
test('painted toys are kept, and damaged saves never stop the shop', () => {
  const kept = new Map(),
    storage = { getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => kept.set(key, value) };
  let shop = readShop('amari', storage);
  assert.deepEqual(shop, { version: 1, n: 0, shelf: [] });
  for (let i = 0; i < 12; i += 1) shop = withToy(shop, TOY_IDS[i], '#ed833c');
  assert.ok(writeShop('amari', shop, storage));
  assert.deepEqual(readShop('amari', storage), shop);
  assert.equal(shop.n, 12);
  assert.equal(shop.shelf.length, 8);
  assert.equal(readShop('askia', storage).n, 0);
  for (const bad of [
    '{',
    '[]',
    'null',
    '7',
    '{"n":-3}',
    '{"n":"x","shelf":5}',
    '{"n":4,"shelf":[["nobody","#fff"],null,["cat","red"]]}',
  ]) {
    kept.set('amari_paint_shop_v1', bad);
    const one = readShop('amari', storage);
    assert.ok(one.n >= 0 && Array.isArray(one.shelf) && one.shelf.length === 0, bad);
    assert.ok(jobOf(one.n, true, 1).toy);
  }
  assert.deepEqual(mendShop({ n: 2, shelf: [['cat', '#ed833c']] }).shelf, [['cat', '#ed833c']]);
  assert.equal(writeShop('amari', shop, { setItem: () => assert.fail('full') }), false);
});
test('everything it says was recorded', () => {
  for (const line of PAINT_SHOP_LINES) assert.ok(getOfflineVoiceClip(line, 'en-US'), line);
  for (let n = 0; n < 30; n += 1) for (const line of askFor(jobOf(n, true, 5))) assert.ok(PAINT_SHOP_LINES.includes(line), line);
});

test('white on a white toy is no colour, even when he may choose', () => {
  for (const big of [false, true]) {
    const job = jobOf(ROUND - 1, big);
    assert.ok(job.free && job.pots.includes('White'));
    assert.equal(fits(job, made('White', 'White').name), false);
    for (const pot of job.pots)
      if (pot !== 'White') assert.ok(fits(job, made('White', pot).name) && fits(job, made(pot, pot).name));
  }
});
