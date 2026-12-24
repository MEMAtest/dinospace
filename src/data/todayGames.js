// Which pictures on the home screen have been played today, from the diary the
// play timer keeps. Opening a game and leaving again does not count.
import { tileFor } from './journeys.js';
import { dayOf, readPlayLog } from './playLog.js';

const ENOUGH = 45; // seconds, over every game behind the picture

export function playedToday(playerId, storage, now = new Date()) {
  const seconds = {};
  for (const [game, tablets] of Object.entries(readPlayLog(playerId, storage).days[dayOf(now)] || {})) {
    const tile = tileFor(game);
    for (const { s = 0 } of Object.values(tablets)) seconds[tile] = (seconds[tile] || 0) + s;
  }
  return new Set(Object.keys(seconds).filter((id) => seconds[id] >= ENOUGH));
}
