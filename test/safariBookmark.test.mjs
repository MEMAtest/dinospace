import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSoundSafariRun, buildSegmentChoices, SOUND_SAFARI_PHONEME_KEYS as keys } from '../src/data/soundSafariAdventure.js';
import { readSafariBookmark } from '../src/data/safariBookmark.js';

const progress = { unlockedChapter: 2, recentRoundIds: ['blend-ant', 'segment-tin'] };
const seed = 12;
const run = buildSoundSafariRun({ taughtGraphemes: keys, recentIds: progress.recentRoundIds, seed });
const read = (draft, state = progress) => readSafariBookmark('child', state, keys, keys, {
  getItem(key) { return key === 'child_phonics_bookmark_v1' ? JSON.stringify(draft) : null; },
});
const draftFor = level => {
  const chapter = run.chapters[level];
  const round = 3;
  return {
    level, round, seed, ids: chapter.rounds.map(item => item.id),
    wrong: true, usedClue: true, visualPractice: true,
    blendStep: level === 1 ? 2 : 0,
    selectedSounds: level === 2 ? [buildSegmentChoices(chapter.rounds[round].word, seed * 89 + round, keys)[0].id] : [],
  };
};
test('Safari restores each level, preserving partial input and assistance', () => {
  for (const level of [0, 1, 2]) {
    const draft = draftFor(level);
    const expected = { ...draft };
    delete expected.ids;
    assert.deepEqual(read({ ...draft, stars: 30, receipt: {} }), expected);
  }
});
test('Safari rejects stale, impossible or locked turns and invalid tile selections', () => {
  const draft = draftFor(2);
  assert.equal(read(draft, { ...progress, unlockedChapter: 1 }), null);
  for (const override of [
    { ids: [...draft.ids].reverse() }, { round: 6 }, { seed: -1 }, { wrong: 0 },
    { selectedSounds: ['unknown'] }, { selectedSounds: draft.selectedSounds.concat(draft.selectedSounds) },
    { blendStep: 1 },
  ]) assert.equal(read({ ...draft, ...override }), null);
  assert.equal(read({ ...draftFor(1), blendStep: 20 }), null);
  assert.equal(read(null), null);
});
