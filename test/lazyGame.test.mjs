import assert from 'node:assert/strict';
import test from 'node:test';
import { loadGame } from '../src/lazyGame.js';

const memory = () => { const data = new Map(); return { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) }; };
const pause = async () => {};
const broken = async () => { throw Error('gone'); };

test('a slip on the network is tried again before anything else happens', async () => {
  let tries = 0;
  const game = await loadGame(async () => { tries += 1; if (tries < 3) throw Error('slow'); return 'game'; }, { storage: memory(), pause, reload: () => assert.fail('reloaded') });
  assert.deepEqual([game, tries], ['game', 3]);
});

test('files gone after an update reload the page once, never in a loop', async () => {
  const storage = memory();
  let reloads = 0, clock = 1e6;
  const options = { storage, pause, now: () => clock, online: () => true, reload: () => { reloads += 1; } };
  loadGame(broken, options);
  await new Promise((done) => { setTimeout(done, 20); });
  assert.equal(reloads, 1);
  clock += 5000;
  await assert.rejects(loadGame(broken, options), /gone/);
  assert.equal(reloads, 1);
});

test('offline, or with no storage, the error screen shows instead of a reload', async () => {
  const reload = () => assert.fail('reloaded');
  await assert.rejects(loadGame(broken, { storage: memory(), pause, reload, online: () => false }));
  await assert.rejects(loadGame(broken, { storage: null, pause, reload, online: () => true }));
});
