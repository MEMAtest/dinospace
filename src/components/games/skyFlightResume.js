import { SKY_SHAPE_EPISODES, tracePointsForOutline } from '../../data/skyShapes.js';

// Reward receipts stay authoritative. This bookmark only restores the route.
export function readFlight(playerId, progress) {
  try {
    const data = JSON.parse(localStorage.getItem(playerId + '_sky_route_v1'));
    if (!data || !progress) return null;
    const { episodeIndex, ids, round, seed } = data;
    const episode = SKY_SHAPE_EPISODES[episodeIndex];
    if (
      !Number.isInteger(episodeIndex) ||
      !episode ||
      episodeIndex > progress.unlockedEpisode ||
      !Array.isArray(ids) ||
      !ids.length ||
      ids.length > episode.missions.length ||
      new Set(ids).size !== ids.length ||
      !Number.isInteger(round) ||
      !ids[round] ||
      !Number.isInteger(seed) ||
      seed < 1 ||
      seed > 0xffffffff
    )
      return null;
    const queue = ids.map((id) => episode.missions.find((m) => m.id === id));
    if (queue.some((m) => !m)) return null;
    const paid = (id) =>
      progress.rewardReceipts.some((r) => r.kind === 'mission' && r.seed === seed && r.missionId === id);
    if (ids.slice(0, round).some((id) => !progress.completedMissionIds.includes(id))) return null;
    if (paid(ids[round])) return round + 1 < ids.length ? { episodeIndex, seed, queue, round: round + 1 } : null;
    const { part, cursor, moves, misses, precision } = data;
    const path = queue[round].paths[part];
    if (
      !Number.isInteger(part) ||
      !path ||
      !Number.isInteger(cursor) ||
      cursor < 0 ||
      cursor >= tracePointsForOutline(path).length - 1 ||
      !Number.isSafeInteger(moves) ||
      moves < 0 ||
      !Number.isInteger(misses) ||
      misses < 0 ||
      misses > moves ||
      !Number.isFinite(precision) ||
      precision < 0 ||
      precision > moves
    )
      return null;
    return { ...data, queue };
  } catch {
    return null;
  }
}
export function writeFlight(playerId, data) {
  try {
    const key = playerId + '_sky_route_v1';
    if (data) localStorage.setItem(key, JSON.stringify(data));
    else localStorage.removeItem(key);
  } catch {
    /* The existing strict reward save handles unavailable storage. */
  }
}
