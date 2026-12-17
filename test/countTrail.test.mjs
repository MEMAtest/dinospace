import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCountTheStarsRun } from '../src/data/countTheStarsBatch3.js';
import { readCountTrail, saveCountTrail } from '../src/data/countTrail.js';
test('count bookmark restores a stable question, counted objects and supported practice without crossing players', (t) => {
  const map = new Map();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (k) => map.get(k),
      setItem: (k, v) => map.set(k, v),
      removeItem: (k) => map.delete(k),
    },
  });
  t.after(() => delete globalThis.localStorage);
  for (let level = 0; level < 3; level++) {
    const run = createCountTheStarsRun(level, 77, []);
    const id = run.rounds[3].objects[0].id;
    const history = run.rounds.map((q) => q.id);
    const progress = { unlockedEpisode: level, recentQuestionIds: { [level]: history } };
    const saved = {
      level,
      seed: 77,
      round: 3,
      recent: [],
      history,
      taps: [id],
      mistakes: 1,
      mistake: true,
      hint: true,
      hints: 2,
    };
    saveCountTrail('a', saved);
    const result = readCountTrail('a', progress);
    assert.equal(result.run.rounds[3].id, history[3]);
    assert.deepEqual(result.taps, [id]);
    assert.ok(result.mistake && result.hint);
    assert.equal(readCountTrail('b', progress), null);
    for (const bad of [
      { taps: [id, id] },
      { history: [] },
      { taps: ['x'] },
      { round: 6 },
      { hints: 0 },
      { level: 4 },
    ]) {
      saveCountTrail('a', { ...saved, ...bad });
      assert.equal(readCountTrail('a', progress), null);
    }
    saveCountTrail('a', null);
    assert.equal(readCountTrail('a', progress), null);
  }
});
