import { ARITHMETIC_CHAPTERS, SUBTRACTION_CHAPTERS } from './arithmeticAdventure.js';
import { getArithmeticProgress } from './arithmeticProgress.js';
import { TIME_CHAPTERS, NUMBER_LINE_CHAPTERS } from './timeLineAdventure.js';
import { getTimeLineProgress } from './timeLineProgress.js';
import { readDays } from '../components/games/time/dayPlan.js';

const definitions = [
  { id: 'addition', title: 'Addition discoveries', chapters: ARITHMETIC_CHAPTERS, read: getArithmeticProgress },
  { id: 'subtraction', title: 'Subtraction discoveries', chapters: SUBTRACTION_CHAPTERS, read: getArithmeticProgress },
  { id: 'timeteller', title: 'Clock explorer badges', chapters: TIME_CHAPTERS, read: getTimeLineProgress },
  { id: 'numberline', title: 'Number line journeys', chapters: NUMBER_LINE_CHAPTERS, read: getTimeLineProgress },
];

// Clock badges he won in the old clock game stay his; now one comes after the first, third and sixth day he has lived.
const DAYS_FOR = [1, 3, 6];
const livedDays = (id, playerId, storage) => { try { return id === 'timeteller' ? readDays(playerId, storage).lived : 0; } catch { return 0; } };

// The shelf reads completed records for this child; opening it grants nothing.
export const getBatch4Collections = (playerId, storage) => definitions.map(({ id, title, chapters, read }) => {
  let progress;
  try { progress = read(id, playerId, storage); } catch { progress = {}; }
  const lived = livedDays(id, playerId, storage);
  return {
    id, title,
    entries: chapters.map((chapter, index) => ({
      id: `${id}:${chapter.id}`, name: chapter.title, variant: index,
      earned: lived >= DAYS_FOR[index] || (progress.completedChapterIds || []).includes(chapter.id)
        && (progress.bestStars?.[chapter.id] || 0) >= 1,
    })),
  };
});
