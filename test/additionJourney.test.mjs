import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resumeJourney, journeyKey } from '../src/data/additionJourney.js';
import { createAdditionRun } from '../src/data/arithmeticAdventure.js';

for (const chapter of [0, 1, 2])
  test('Addition restores only the saved board in chapter ' + chapter, () => {
    const recent = createAdditionRun({ chapter, seed: 77 }).map((q) => q.id);
    const rounds = createAdditionRun({ chapter, seed: 80, recentIds: recent });
    const progress = {
      unlockedChapter: chapter,
      recentQuestionIds: { [chapter]: [...recent.slice(-2), ...rounds.map((q) => q.id)] },
    };
    const results = rounds
      .slice(0, 3)
      .map(({ id, answer }, i) => ({ id, value: answer, hintCount: Number(i === 0), priorWrong: i === 1 }));
    const trail = { chapter, seed: 80, recent, results, hint: true, mistake: true, joined: true };
    const state = resumeJourney(trail, progress);
    assert.deepEqual(state.rounds, rounds);
    assert.equal(state.completed.length, 3);
    assert.equal(state.completed[0].hintCount, 1);
    assert.equal(state.completed[1].firstAttempt, false);
    assert.equal(state.mistake, true);
    assert.equal(state.joined, true);
    assert.equal(state.hint, true);
    for (const update of [
      { results: [results[1]] },
      { results: [{ ...results[0], value: 100 }] },
      { results: [...results, ...results] },
      { chapter: chapter + 1 },
      { seed: 75 },
      { recent: null },
      { hint: 'true' },
    ])
      assert.equal(resumeJourney({ ...trail, ...update }, progress), null);
    assert.equal(resumeJourney(trail, { ...progress, recentQuestionIds: {} }), null);
    assert.notEqual(journeyKey('first'), journeyKey('second'));
  });
