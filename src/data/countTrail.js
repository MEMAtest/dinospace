import { createCountTheStarsRun, COUNT_THE_STARS_EPISODES } from './countTheStarsBatch3.js';
const key = (id) => 'survey_trail_v1:' + id;

export function saveCountTrail(id, value) {
  try {
    if (value) localStorage.setItem(key(id), JSON.stringify(value));
    else localStorage.removeItem(key(id));
    return true;
  } catch {
    return false;
  }
}

export function readCountTrail(id, progress) {
  try {
    const value = JSON.parse(localStorage.getItem(key(id)));
    if (!value) return null;
    const { level, seed, recent, round, taps, mistakes, hints, mistake, hint, history } = value;
    if (
      ![level, seed, round, mistakes, hints].every((n) => Number.isSafeInteger(n) && n >= 0) ||
      !COUNT_THE_STARS_EPISODES[level] ||
      level > progress.unlockedEpisode ||
      !Array.isArray(recent) ||
      recent.length > 8 ||
      recent.some((x) => typeof x !== 'string') ||
      !Array.isArray(taps) ||
      JSON.stringify(progress.recentQuestionIds[level]) !== JSON.stringify(history) ||
      (mistake && !mistakes) ||
      (hint && !hints)
    )
      return null;
    const run = createCountTheStarsRun(level, seed, recent);
    const question = run.rounds[round];
    if (
      !question ||
      new Set(taps).size !== taps.length ||
      taps.some((x) => !question.objects.some((o) => o.id === x))
    )
      return null;
    return { run, level, seed, recent, round, taps, mistakes, hints, mistake: !!mistake, hint: !!hint };
  } catch {
    return null;
  }
}
