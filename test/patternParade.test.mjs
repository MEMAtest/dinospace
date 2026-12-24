import test from 'node:test';
import assert from 'node:assert/strict';
import { createPatternRun, PATTERN_CHAPTERS } from '../src/data/patternAdventure.js';
import { completePatternChapter, readPatternProgress } from '../src/data/patternAdventureProgress.js';
import { canMarch, paradeFrom, readOwn, saveOwn } from '../src/components/games/parade/ownParade.js';

const store = () => { const values = new Map(); return { getItem: (k) => values.get(k) ?? null, setItem: (k, v) => values.set(k, String(v)) }; };

test('Askia only meets two things taking turns, with two to pick from, and can still earn the chapter', () => {
  for (let seed = 1; seed < 200; seed++) {
    const run = createPatternRun(PATTERN_CHAPTERS[0].id, seed, [], 6, { little: true });
    assert.equal(run.rounds.length, 6);
    for (const round of run.rounds) {
      assert.equal(round.cycle.length, 2);
      assert.deepEqual([...round.options].sort(), [...round.cycle].sort());
    }
  }
  const storage = store();
  const ids = createPatternRun(PATTERN_CHAPTERS[0].id, 3, [], 6, { little: true }).rounds.map(({ id }) => id);
  assert.equal(completePatternChapter('askia', PATTERN_CHAPTERS[0].id, ids, storage).newlyCompleted, true);
  assert.deepEqual(readPatternProgress('askia', storage).completedChapterIds, [PATTERN_CHAPTERS[0].id]);
});

test('A parade of the child’s own repeats their group and is kept for that child only', () => {
  assert.equal(canMarch(['sun']), false);
  assert.equal(canMarch(['sun', 'sun']), false);
  assert.equal(canMarch(['sun', 'sun', 'leaf']), true);
  assert.deepEqual(paradeFrom(['sun', 'leaf'], 2), ['sun', 'leaf', 'sun', 'leaf']);
  const storage = store();
  saveOwn('amari', ['sun', 'leaf', 'nothing', 'drum', 'gold'], storage);
  assert.deepEqual(readOwn('amari', storage), ['sun', 'leaf', 'drum']);
  assert.deepEqual(readOwn('askia', storage), []);
  storage.setItem('amari_parade_own_v1', '{broken');
  assert.deepEqual(readOwn('amari', storage), []);
});
