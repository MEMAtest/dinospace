import { createAdditionRun, isCanonicalArithmeticId } from './arithmeticAdventure.js';
import { isLittleExplorer } from './players.js';

export const journeyKey = (player) => (player || 'amari') + '_addition_journey_v1';

// Never load questions or rewards from a bookmark. The saved history must
// match the exact queue we regenerate for the currently unlocked chapter.
export function resumeJourney(saved, progress, little = false) {
  if (!saved || !progress) return null;
  const { chapter, seed, recent, results, joined, hint, mistake } = saved;
  if (
    !Number.isInteger(chapter) ||
    chapter < 0 ||
    chapter > progress.unlockedChapter ||
    !Number.isSafeInteger(seed) ||
    seed < 1 ||
    seed > 0xffffffff ||
    !Array.isArray(recent) ||
    recent.length > 8 ||
    recent.some((id) => !isCanonicalArithmeticId(id, 'addition', chapter)) ||
    !Array.isArray(results) ||
    results.length >= 6 ||
    [joined, hint, mistake].some((b) => typeof b !== 'boolean')
  )
    return null;
  const rounds = createAdditionRun({ chapter, seed, recentIds: recent, little });
  const ids = progress.recentQuestionIds[chapter]?.slice(-6);
  if (!ids || ids.length !== 6 || !rounds.every((q, i) => q.id === ids[i])) return null;
  const completed = [];
  for (const [i, r] of results.entries()) {
    if (
      !r ||
      r.id !== rounds[i].id ||
      r.value !== rounds[i].answer ||
      typeof r.priorWrong !== 'boolean' ||
      ![0, 1].includes(r.hintCount)
    )
      return null;
    completed.push({
      id: r.id,
      value: r.value,
      correct: true,
      firstAttempt: !r.priorWrong,
      priorWrong: r.priorWrong,
      hintCount: r.hintCount,
    });
  }
  return { chapter, seed, recent, rounds, completed, joined, hint, mistake };
}

export function saveJourney(player, data) {
  try {
    if (data) localStorage.setItem(journeyKey(player), JSON.stringify(data));
    else localStorage.removeItem(journeyKey(player));
    return true;
  } catch {
    return false;
  }
}

export function readJourney(player, progress) {
  try {
    return resumeJourney(JSON.parse(localStorage.getItem(journeyKey(player))), progress, isLittleExplorer(player));
  } catch {
    return null;
  }
}
