import { LITTLE_LEVELS } from '../../../data/littleGames.js';
import { getPairLittleStorage, readPairLittleProgress } from '../../../data/pairLittleProgress.js';
import { buildFireMissionTargets } from './rescueMissionLogic.js';

const WINDOWS = Array.from({ length: 6 }, (_, slot) => ({ slot }));
const key = (id) => (id || 'askia') + '_fire_patrol_v1';
export const streetNames = ['Sunbeam Street', 'Lemon Lane', 'Bluebell Road', 'Rainbow Row', 'Clover Close'];

export function streetPlan({ level, plays, round, street }) {
  const counts = LITTLE_LEVELS.firerescue[level].fires;
  const fires = buildFireMissionTargets(WINDOWS, counts, plays)[round];
  const cats = Array.from({ length: 1 + ((street - 1) % 5) }, (_, i) => (street * 3 + plays + i * 5) % 6);
  return { fires, cats, last: round === counts.length - 1 };
}

export function newBlock(level, plays, street) {
  return { level, plays, street, round: 0, out: [], safe: [] };
}

export function readPatrol(id, big, storage = getPairLittleStorage()) {
  const progress = readPairLittleProgress(id, 'firerescue', big, storage);
  const plays = progress.gameRecord?.plays || 0;
  const fresh = newBlock(progress.level, plays, 1);
  try {
    const v = JSON.parse(storage.getItem(key(id)));
    if (
      !progress.ok ||
      !v ||
      !Number.isSafeInteger(v.street) ||
      v.street < 1 ||
      !Number.isInteger(v.level) ||
      v.level < 0 ||
      v.level > progress.level ||
      !Number.isInteger(v.round) ||
      v.round < 0 ||
      v.round >= LITTLE_LEVELS.firerescue[v.level].fires.length
    )
      return fresh;
    const { fires, cats, last } = streetPlan(v);
    const subset = (list, valid) =>
      Array.isArray(list) && new Set(list).size === list.length && list.every((n) => valid.includes(n));
    if (
      !subset(
        v.out,
        fires.map((f) => f.slot),
      ) ||
      !subset(v.safe, cats) ||
      (v.safe.length && v.out.length !== fires.length)
    )
      return fresh;
    // Allow an interrupted final payout to retry only its own committed transaction.
    if (
      v.plays !== plays &&
      !(
        last &&
        v.safe.length === cats.length &&
        v.plays === plays - 1 &&
        progress.gameRecord?.pairTransactionId === transaction(v)
      )
    )
      return fresh;
    return v;
  } catch {
    return fresh;
  }
}

export const transaction = (v) => 'patrol-' + v.plays + '-' + v.level + '-' + v.street;
export function writePatrol(id, record, storage = getPairLittleStorage()) {
  try {
    storage.setItem(key(id), JSON.stringify(record));
    return true;
  } catch {
    return false;
  }
}
