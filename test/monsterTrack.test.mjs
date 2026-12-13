import test from 'node:test';
import assert from 'node:assert/strict';
import { monsterTrack } from '../src/components/games/monsterTrack.js';

test('Monster fits at both ends while the indicator visits each tick including 0 and 20', () => {
  for (const [w, h] of [
    [356, 445],
    [759, 605],
    [1205, 420],
    [352, 120],
  ]) {
    for (let length = 2; length <= 21; length++) {
      for (let index = 0; index < length; index++) {
        const { size, centre, tick } = monsterTrack(w, h, index, length);
        assert.ok(Math.abs(centre) + size * 1.15 < w / 2);
        assert.ok(Math.abs(((tick + w / 2) * length) / w - 0.5 - index) < 1e-8);
        assert.ok(size * 2.7 < h);
      }
    }
  }
});
