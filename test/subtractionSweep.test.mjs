import test from 'node:test';
import assert from 'node:assert/strict';
import { sweepToys, crossedToys } from '../src/components/games/subtractionSweep.js';
const box = { left: 15, top: 55, width: 360, height: 240 };
test('fast sweeps cover all crossed cells including both edges, never empty tray space', () => {
  assert.deepEqual(crossedToys({ x: 14, y: 80 }, { x: 375, y: 80 }, box, 4, 3, 10), [0, 1, 2, 3]);
  assert.deepEqual(crossedToys({ x: 375, y: 270 }, { x: 15, y: 270 }, box, 4, 3, 10), [9, 8]);
  assert.deepEqual(crossedToys({ x: 380, y: 55 }, { x: 380, y: 295 }, box, 4, 3, 10), []);
});
test('returning, crossing a toy twice and over-counting keep the correct order', () => {
  const before = [2, 1];
  assert.deepEqual(sweepToys(before, [0, 1, 2, 3, 4], false, 4), [2, 1, 0, 3]);
  assert.deepEqual(sweepToys(before, [3, 1, 1, 1], true, 4), [2]);
  assert.equal(sweepToys(before, [2, 1], false, 4), before);
  assert.deepEqual(sweepToys([], [0], false, 0), []);
});
test('matching pairs stay together, singles count once and can be undone', () => {
  for (let a = 0; a <= 20; a++)
    for (let b = 0; b <= 20; b++) {
      const targets = Array.from({ length: Math.max(a, b) }, (_, i) => i);
      const hit = sweepToys([], targets, false, Math.abs(a - b), Math.min(a, b));
      assert.deepEqual(hit, targets.slice(Math.min(a, b)));
      assert.deepEqual(sweepToys(hit, targets, true, Math.abs(a - b), Math.min(a, b)), []);
    }
});
