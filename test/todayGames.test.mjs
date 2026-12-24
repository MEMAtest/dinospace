import test from 'node:test';
import assert from 'node:assert/strict';
import { playedToday } from '../src/data/todayGames.js';
import { addToPlayLog } from '../src/data/playLog.js';
import { LEARNING_WORLDS } from '../src/data/learningWorlds.js';

const memory = () => { const map = new Map(); return { getItem: (key) => map.get(key) ?? null, setItem: (key, value) => map.set(key, String(value)) }; };
const noon = new Date(2026, 11, 24, 12), yesterday = new Date(2026, 11, 23, 12);

test('a picture is ticked once its games have really been played today', () => {
  const store = memory();
  addToPlayLog('amari', 'memory', { n: 1, s: 15 }, store, noon);
  assert.equal(playedToday('amari', store, noon).has('memory'), false, 'a quick look does not count');
  addToPlayLog('amari', 'memory', { s: 30 }, store, noon);
  assert.equal(playedToday('amari', store, noon).has('memory'), true);
  assert.equal(playedToday('askia', store, noon).size, 0, 'one boy does not tick for the other');
});

test('games behind one picture add up, and yesterday does not count', () => {
  const store = memory();
  addToPlayLog('amari', 'addition', { s: 30 }, store, noon);
  addToPlayLog('amari', 'counting', { s: 30 }, store, noon);
  addToPlayLog('amari', 'pattern', { s: 300 }, store, yesterday);
  assert.deepEqual([...playedToday('amari', store, noon)], ['numbertown']);
});

test('every island has a short name and a line to say', () => {
  for (const world of LEARNING_WORLDS) assert.ok(world.short.length <= 8 && world.say.length < 40, world.id);
});
