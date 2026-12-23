import { createClockDay, createNumberLineRun } from './timeLineAdventure.js';
import { createMonsterMathRun } from './monsterMathEpisodes.js';
import { createSubtractionRun } from './arithmeticAdventure.js';
import { isLittleExplorer } from './players.js';

const key = (player, game) => player + '_' + game + '_bookmark_v1';
export function storeBookmark(player, game, value) {
  try {
    if (value) localStorage.setItem(key(player, game), JSON.stringify(value));
    else localStorage.removeItem(key(player, game));
    return true;
  } catch {
    return false;
  }
}

// Recreate the questions from the same seed. Only the small, checked play
// state can come from storage, never the prompts, stars or reward receipts.
export function readBookmark(player, game, unlocked, storage) {
  try {
    const {
      level,
      seed,
      recent,
      ids,
      round,
      locked,
      mistake,
      hint,
      first,
      hops,
      explored = 0,
      removed,
      results,
      steps,
      marked,
      taken,
      clock,
    } = JSON.parse((storage ?? localStorage).getItem(key(player, game)));
    const int = (v, max) => Number.isSafeInteger(v) && v >= 0 && v <= max;
    if (
      !int(level, unlocked) ||
      !int(seed, 4294967295) ||
      !int(round, 5) ||
      !Array.isArray(recent) ||
      recent.length > 32 ||
      !recent.every((id) => typeof id === 'string' && id.length < 160) ||
      ![locked, mistake, hint].every((b) => typeof b === 'boolean')
    )
      return null;
    const run =
      game === 'math'
        ? createMonsterMathRun({ episodeIndex: level, seed, recentQuestionIds: recent })
        : (game === 'numberline' ? createNumberLineRun : game === 'timeteller' ? createClockDay : createSubtractionRun)({
            chapter: level,
            seed,
            recentIds: recent,
            little: isLittleExplorer(player),
          });
    if (!Array.isArray(ids) || ids.length !== run.length || !run.every((q, i) => ids[i] === q.id)) return null;
    const q = run[round],
      answered = round + Number(locked);
    if (game === 'timeteller' && (
      !clock || !int(clock.hour, 12) || clock.hour < 1 || ![0,15,30,45].includes(clock.minute) ||
      (locked && q.type === 'set' && (clock.hour !== q.target.hour || clock.minute !== q.target.minute))
    )) return null;
    if (game === 'subtraction') {
      if (
        !Array.isArray(results) ||
        results.length !== answered ||
        !results.every(
          (v) =>
            v?.correct === true &&
            typeof v.firstAttempt === 'boolean' &&
            v.priorWrong === !v.firstAttempt &&
            int(v.hintCount, 1),
        ) ||
        !Array.isArray(removed) ||
        new Set(removed).size !== removed.length ||
        removed.length > (q.type === 'compare' ? Math.abs(q.a - q.b) : q.b) ||
        !removed.every((n) => q.type === 'compare'
          ? int(n, Math.max(q.a, q.b) - 1) && n >= Math.min(q.a, q.b)
          : int(n, q.a - 1))
      )
        return null;
    } else if (!int(first, answered)) return null;
    if (
      game === 'numberline' &&
      (!int(explored, q.type === 'missing' ? (q.missing === 0 ? q.end : 20 - q.start) : 0) ||
        !int(hops, q.type === 'hop' ? q.b : 0) || (q.type === 'hop' && locked !== (hops === q.b)))
    )
      return null;
    if (
      game === 'math' &&
      (!int(steps, 100) ||
        typeof taken !== 'boolean' ||
        !Array.isArray(marked) ||
        marked.length > 10 ||
        new Set(marked).size !== marked.length ||
        !marked.every((n) => int(n, (q.model.count ?? 0) - 1)))
    )
      return null;
    return {
      level,
      seed,
      recent,
      run,
      round,
      locked,
      mistake,
      hint,
      first,
      hops,
      explored,
      removed,
      results,
      steps,
      marked,
      taken,
      clock,
    };
  } catch {
    return null;
  }
}
