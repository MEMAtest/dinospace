import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_LENGTH, LAST_GO_FOR, readPlayLength, readSitting, restState, savePlayLength, saveSitting } from '../src/data/playTime.js';
import { TOGETHER, tryTogether } from '../src/data/tryTogether.js';
const makeStorage = () => { const map = new Map(); return { getItem: (key) => map.get(key) ?? null, setItem: (key, value) => map.set(key, value) }; };

test('a rest waits for the end of the round, but not for ever', () => {
  const at = (seconds, between = false, more = 0) => restState({ seconds, minutes: 30, between, more });
  assert.equal(at(1799, true), 'play');
  assert.equal(at(1800), 'last');
  assert.equal(at(1800, true), 'rest');
  assert.equal(at(1800 + LAST_GO_FOR), 'rest');
  assert.equal(at(1900, true, 400), 'play');
  assert.equal(restState({ seconds: 99999, minutes: 0, between: true }), 'play');
});
test('time played survives a reload and starts again after a break', () => {
  const storage = makeStorage(), now = 1e12;
  saveSitting({ s: 900, more: 0 }, now, storage);
  assert.equal(readSitting(now + 60000, storage).s, 900);
  assert.equal(readSitting(now + 21 * 60000, storage).s, 0);
  assert.equal(readPlayLength(storage), DEFAULT_LENGTH);
  savePlayLength(0, storage);
  assert.equal(readPlayLength(storage), 0);
});
test('there is always something to try, and a tricky game comes first', () => {
  assert.equal(tryTogether('amari', [{ id: 'timeteller' }]), TOGETHER.timeteller);
  for (const child of ['amari', 'askia', 'guest']) for (let day = 0; day < 40; day += 1) assert.ok(tryTogether(child, [], day));
});
