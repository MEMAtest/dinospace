import { buildSegmentChoices, buildSoundSafariRun } from './soundSafariAdventure.js';

// Rebuild all prompts and tiles from the original run, never from stored text.
export function readSafariBookmark(player, progress, taughtGraphemes, supportedKeys, storage) {
  try {
    const draft = JSON.parse((storage ?? localStorage).getItem(player + '_phonics_bookmark_v1'));
    const { level, seed, round, ids, blendStep, selectedSounds, wrong, usedClue, visualPractice } = draft;
    const valid = (n, max) => Number.isSafeInteger(n) && n >= 0 && n <= max;
    if (!valid(level, progress.unlockedChapter) || !valid(seed, 4294967295) || !valid(round, 5)
      || !Array.isArray(ids) || ids.length !== 6 || !Array.isArray(selectedSounds)
      || ![wrong, usedClue, visualPractice].every(v => typeof v === 'boolean')) return null;
    const snapshot = buildSoundSafariRun({ taughtGraphemes, supportedKeys, seed, recentIds: progress.recentRoundIds });
    const chapter = snapshot.chapters[level];
    if (!chapter || !chapter.rounds.every((item, i) => item.id === ids[i])) return null;
    const word = chapter.rounds[round].word;
    if (!valid(blendStep, chapter.id === 'blend' ? word.phonemes.length : 0)
      || !valid(selectedSounds.length, chapter.id === 'segment' ? word.phonemes.length : 0)
      || new Set(selectedSounds).size !== selectedSounds.length) return null;
    if (selectedSounds.length) {
      const choices = buildSegmentChoices(word, seed * 89 + round, taughtGraphemes, supportedKeys);
      if (!selectedSounds.every(id => choices.some(choice => choice.id === id))) return null;
    }
    return { level, seed, round, blendStep, selectedSounds, wrong, usedClue, visualPractice };
  } catch { return null; }
}
