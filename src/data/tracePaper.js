import { getLetterStrokes } from './letterGuides.js';
import { makeLetterTraceRun } from './letterTraceLearning.js';

// Fit the ink itself. A narrow letter such as l should be as tall as the paper,
// while a wide one like M must keep both sides and the start marker on screen.
export function paperStrokes(letter, width, height) {
  const strokes = getLetterStrokes(letter, 100, 100);
  const points = strokes.flat();
  const x = points.map((p) => p.x),
    y = points.map((p) => p.y);
  const left = Math.min(...x),
    top = Math.min(...y);
  const w = Math.max(...x) - left,
    h = Math.max(...y) - top;
  const pad = Math.min(62, Math.max(32, Math.min(width, height) * 0.085));
  const sx = Math.max(1, width - 2 * pad) / (w || 1),
    sy = Math.max(1, height - 2 * pad) / (h || 1);
  const scaleX = Math.min(sx, sy * 1.12),
    scaleY = Math.min(sy, sx * 1.16);
  return strokes.map((stroke) =>
    stroke.map((p) => ({
      x: width / 2 + (p.x - left - w / 2) * scaleX,
      y: height / 2 + (p.y - top - h / 2) * scaleY,
    })),
  );
}

// Only keep the order, accepted stroke count and practice flags. Never store ink.
export const bookKey = (playerId) => playerId + '_trace_paper_v1';
export function restorePaper(saved, progress, taught) {
  if (!saved) return null;
  const { level, seed, recent, index, completed, order, wordStep } = saved;
  if (
    ![level, seed, index, completed].every((n) => Number.isSafeInteger(n) && n >= 0) ||
    level > progress.unlocked ||
    !Array.isArray(recent) ||
    recent.length > 8 ||
    recent.some((ch) => typeof ch !== 'string' || !/^[a-z]$/.test(ch)) ||
    typeof wordStep !== 'boolean'
  )
    return null;
  const run = makeLetterTraceRun({ level, seed, recentLetters: recent, taught });
  if (run.error || !run.rounds[index] || run.rounds.map((r) => r.requested).join('') !== order) return null;
  const length = paperStrokes(run.rounds[index].requested, 400, 500).length;
  if (wordStep ? level !== 2 || completed !== length : completed >= length) return null;
  return {
    level,
    run: { ...run, recent },
    index,
    completed,
    wordStep: Boolean(wordStep),
    assisted: Boolean(saved.assisted),
    keyboard: Boolean(saved.keyboard),
    hintCount: Number.isSafeInteger(saved.hintCount) && saved.hintCount > 0 ? saved.hintCount : 0,
  };
}
