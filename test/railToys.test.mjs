import assert from 'node:assert/strict';
import test from 'node:test';
import { toySpots } from '../src/components/games/railway/railToys.js';
import { clearOf } from '../src/components/games/railway/railLand.js';

test('toys stand beside the railway, never on a line, and somewhere else every time', () => {
  const where = new Set();
  for (let seed = 1; seed < 25; seed += 1) {
    const list = toySpots(seed, [[0, 0, 5]]);
    assert.ok(list.length >= 8, `only ${list.length}`);
    for (const one of list) {
      assert.ok(clearOf(one.x, one.z) >= 4.4);
      assert.ok(Math.hypot(one.x, one.z) >= 7.4);
      where.add(`${Math.round(one.x)},${Math.round(one.z)}`);
    }
  }
  assert.ok(where.size > 60);
});
