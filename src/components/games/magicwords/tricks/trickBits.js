import { cheer, touched } from '../../jobs/jobKit.js';
import { makeRounds as rounds } from '../../jobs/rounds.js';
import { TRICK_SAY } from './trickWords.js';

export const makeRounds = (ctx, plan, how) => rounds(ctx, plan, { done: TRICK_SAY.done, ...how });
export { cheer, touched };
