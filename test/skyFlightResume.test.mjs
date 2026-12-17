import test from 'node:test';
import assert from 'node:assert/strict';
import { readFlight, writeFlight } from '../src/components/games/skyFlightResume.js';

test('sky route resumes within the unlocked chapter without replaying an awarded mission', (t) => {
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
  const flight = {
    episodeIndex: 0,
    ids: ['sky-circle', 'sky-square'],
    round: 0,
    seed: 123,
    part: 0,
    cursor: 8,
    moves: 6,
    precision: 4,
    misses: 1,
    hint: true,
  };
  const progress = { unlockedEpisode: 0, completedMissionIds: [], rewardReceipts: [] };
  for (const invalid of [
    { episodeIndex: 1 },
    { round: 1 },
    { part: 2 },
    { cursor: 5000 },
    { moves: -1 },
    { ids: ['sky-circle', 'sky-circle'] },
    { ids: ['sky-rocket'] },
  ]) {
    writeFlight('pilot', { ...flight, ...invalid });
    assert.equal(readFlight('pilot', progress), null);
  }
  writeFlight('pilot', flight);
  assert.equal(readFlight('second', progress), null);
  const restored = readFlight('pilot', progress);
  assert.equal(restored.cursor, 8);
  assert.equal(restored.hint, true);
  assert.equal(restored.queue[0].id, 'sky-circle');
  progress.rewardReceipts.push({ seed: 123, kind: 'mission', missionId: 'sky-circle' });
  assert.equal(readFlight('pilot', progress).round, 1);
  writeFlight('pilot', null);
  assert.equal(readFlight('pilot', progress), null);
});
