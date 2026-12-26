import { seededShuffle } from '../../../data/arithmeticAdventure.js';
import { formatClock } from '../../../data/timeLineAdventure.js';

// A mini quiz after each day: which hand is which, then reading the clock.
export const QUIZ_WORDS = Object.freeze({
  start: 'Time for a little quiz!',
  short: 'The short, fat hand tells the hour.',
  long: 'The long, thin hand tells the minutes.',
  findShort: 'Find the short hand!',
  findLong: 'Find the long hand!',
  hour: 'Which hand tells the hour?',
  minute: 'Which hand tells the minutes?',
  read: 'What time is it?',
  look: 'Look where the short hand points!',
  done: 'You can tell the time!',
});
export const QUIZ_LINES = Object.freeze(Object.values(QUIZ_WORDS));

export function quizPlan({ chapter = 0, little = false, seed = 1 } = {}) {
  const hands = little ? [{ kind: 'hand', right: 'hour', ask: 'findShort' }, { kind: 'hand', right: 'minute', ask: 'findLong' }]
    : [{ kind: 'hand', right: 'hour', ask: 'hour' }, { kind: 'hand', right: 'minute', ask: 'minute' }];
  const minutes = little ? [0] : chapter === 0 ? [0, 30] : [0, 15, 30, 45];
  const hours = seededShuffle(Array.from({ length: 12 }, (_, i) => i + 1), seed);
  const reads = Array.from({ length: 3 }, (_, i) => {
    const target = { hour: hours[i], minute: minutes[(seed + i) % minutes.length] };
    // One choice has the same minutes; the other, for older children, has the same hour.
    const others = [{ hour: hours[i + 3], minute: target.minute }];
    if (!little) others.push(minutes.length > 1 ? { hour: target.hour, minute: minutes[(seed + i + 1) % minutes.length] } : { hour: hours[i + 6], minute: 0 });
    return { kind: 'read', ask: 'read', target, right: formatClock(target), options: seededShuffle([target, ...others], seed + i * 31) };
  });
  return [hands[seed % 2], ...reads.slice(0, 2), hands[(seed + 1) % 2], reads[2]];
}
