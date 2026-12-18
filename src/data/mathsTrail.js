import { getCountTheStarsProgress } from './countTheStarsProgress.js';
import { getArithmeticProgress } from './arithmeticProgress.js';
import { getTimeLineProgress } from './timeLineProgress.js';
import { getMonsterMathProgress } from './monsterMathProgress.js';
import { readProgress } from '../components/games/makeTen.js';

export const trail = ['counting', 'addition', 'subtraction', 'numberline', 'make10', 'math'];
export const nextStage = (id) => (trail.includes(id) ? trail[trail.indexOf(id) + 1] : undefined);
const key = (player) => 'arithmetic_stop_v1:' + player;
export function markStop(player, id) {
  if (!trail.includes(id)) return;
  try {
    localStorage.setItem(key(player), id);
  } catch {
    /* This shortcut never controls earned records. */
  }
}
export function trailState(player) {
  const complete = [
    getCountTheStarsProgress(player).completedEpisodeIds.length,
    getArithmeticProgress('addition', player).completedChapterIds.length,
    getArithmeticProgress('subtraction', player).completedChapterIds.length,
    getTimeLineProgress('numberline', player).completedChapterIds.length,
    readProgress(player)?.best === 6,
    getMonsterMathProgress(player).completedEpisodeIds.length,
  ].map(Boolean);
  let saved;
  try {
    saved = localStorage.getItem(key(player));
  } catch {
    /* Use first unfinished stop. */
  }
  const first = trail[complete.indexOf(false)];
  return {
    complete,
    current: trail.includes(saved) ? saved : first || trail[0],
    started: !!saved || complete.some(Boolean),
  };
}
