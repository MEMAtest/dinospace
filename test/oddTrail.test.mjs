import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ODD_ONE_OUT_ROUNDS, ODD_ONE_OUT_CHAPTERS, seededOddOneOutRun } from '../src/data/oddOneOutAdventure.js';
import { sortingLabels, oddTrailKey, reasonIndex, resumeOddTrail } from '../src/data/oddTrail.js';

test('each illustrated comparison has three distinct reasons even after shuffle', () => {
  assert.equal(ODD_ONE_OUT_ROUNDS.length, 18);
  for (const chapter of ODD_ONE_OUT_CHAPTERS) {
    for (const round of seededOddOneOutRun(chapter.id, 472)) {
      const [group, ...labels] = sortingLabels[round.id];
      assert.ok(group);
      assert.equal(new Set(labels).size, 3);
      for (const option of round.choices) {
        const index = reasonIndex(option.id);
        assert.ok(labels[index - 1]);
        assert.equal(index === 1, option.correct);
      }
    }
  }
});

const chapterId = ODD_ONE_OUT_CHAPTERS[0].id,
  seed = 357,
  recent = ['semantic-tools'];
const run = seededOddOneOutRun(chapterId, seed, recent);
const progress = { unlockedChapter: chapterId, completedRoundIds: run.slice(0, 2).map((r) => r.id) };
const saved = { chapterId, seed, recent, index: 2, picked: true, clue: true, mistake: true, roundId: run[2].id };
test('returning at the reason step preserves the order, hint and earlier attempts', () => {
  const actual = resumeOddTrail(JSON.parse(JSON.stringify(saved)), progress);
  const { roundId, ...trail } = saved;
  assert.equal(actual.run[actual.index].id, roundId);
  assert.deepEqual(actual, { ...trail, run });
  assert.notEqual(oddTrailKey('first'), oddTrailKey('second'));
});
test('a bookmark cannot skip rounds or authorise a locked chapter', () => {
  for (const change of [
    { index: 3, roundId: run[3].id },
    { index: -1 },
    { seed: 0 },
    { clue: 'false' },
    { recent: null },
    { roundId: 'none' },
    {
      chapterId: ODD_ONE_OUT_CHAPTERS[1].id,
      index: 0,
      roundId: seededOddOneOutRun(ODD_ONE_OUT_CHAPTERS[1].id, seed, recent)[0].id,
    },
  ]) {
    assert.equal(resumeOddTrail({ ...saved, ...change }, progress), null);
  }
  assert.equal(resumeOddTrail(saved, { ...progress, completedRoundIds: [] }), null);
});
