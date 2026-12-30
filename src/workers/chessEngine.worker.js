// The chess computer thinks here, so that the picture never stops.
import { chooseMove, keysOf } from '../data/chessEngine.js';
import { advise, judge } from '../components/games/chess/coach.js';

const JOBS = {
  move: ({ fen, level, seen }) => chooseMove(fen, level, { seen: keysOf(seen) }),
  advise: ({ fen, seen }) => advise(fen, { seen }),
  judge: ({ fen, move }) => judge(fen, move),
};
self.addEventListener('message', ({ data }) => {
  if (data?.job in JOBS) self.postMessage({ id: data.id, answer: JOBS[data.job](data) });
});
