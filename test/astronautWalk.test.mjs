import test from 'node:test';
import assert from 'node:assert/strict';
import { advance, nearest, targets, jobs, sequence } from '../src/components/games/astronautWalk.js';
test('every job can be flown to, including narrow and landscape scenes', () => {
  assert.equal(jobs.length, 3);
  for (const index of jobs.keys())
    for (const [width, height] of [
      [320, 400],
      [820, 930],
      [1440, 630],
      [690, 192],
    ]) {
      const points = targets(index);
      let pos = { x: 0.5, y: 0.74 };
      assert.equal(nearest(points, pos, width, height), undefined);
      for (const id of sequence) {
        const destination = points[id];
        for (let i = 0; i < 80 && pos !== destination; i++) {
          assert.equal(advance(pos, destination, 1), destination);
          pos = advance(pos, destination, 1 / 60);
        }
        assert.equal(pos, destination);
        assert.equal(nearest(points, pos, width, height), id);
        assert.equal(advance(pos, pos, 0), pos);
      }
    }
});
