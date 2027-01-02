// What Code Cadets remembers for each boy, on this tablet only: how far he is in each mode, the programme he
// was making, and the build that he chose. The islands' own save (pipPlan.js) holds the rewards.
import { playerStorageKey } from '../../../data/players.js';
import { EACH, ISLES, nextIsle } from './pipPlan.js';
import { mendProgram } from './cadetProgram.js';
import { MODES, makeMission, stageOf } from './cadetMissions.js';

const KEY = 'code_cadets_v1';
const count = (n, high = 99999) => (Number.isInteger(n) && n >= 0 && n <= high ? n : 0);
const each = (make) => Object.fromEntries(MODES.map((mode) => [mode, make(mode)]));

export const emptyCadet = (random = Math.random) => ({
  v: 1,
  done: each(() => 0),
  seed: each(() => 1 + Math.floor(random() * 90000)),
  work: each(() => null),
  build: null,
});
export function readCadet(playerId, storage = globalThis.localStorage, random = Math.random) {
  const clean = emptyCadet(random);
  try {
    const raw = JSON.parse(storage.getItem(playerStorageKey(playerId, KEY)));
    if (raw?.v !== 1) return clean;
    for (const mode of MODES) {
      clean.done[mode] = count(raw.done?.[mode]);
      clean.seed[mode] = count(raw.seed?.[mode]) || clean.seed[mode];
      clean.work[mode] = Array.isArray(raw.work?.[mode]) ? raw.work[mode] : null;
    }
    if (typeof raw.build === 'string' && /^[a-z0-9:-]{1,50}$/.test(raw.build)) clean.build = raw.build;
  } catch {
    // A fresh start is always safe.
  }
  return clean;
}
export function writeCadet(playerId, save, storage = globalThis.localStorage) {
  try {
    storage.setItem(playerStorageKey(playerId, KEY), JSON.stringify(save));
    return true;
  } catch {
    return false;
  }
}

// The mission that is waiting in one mode, with what he had made of it.
export function missionOf(save, mode, little, works = false) {
  const mission = makeMission({
      mode,
      little,
      works: mode === 'make' && works,
      stage: stageOf(save.done[mode], little),
      seed: save.seed[mode],
    }),
    kept =
      save.work[mode] && mendProgram(save.work[mode], mission.slots, mission.cap, mode === 'make' ? mission.commands : undefined);
  // A mistake to mend keeps its number of cards, or more: never fewer than none.
  return { mission, program: kept ?? mission.program };
}
// Another creation has other missions, so what he had made for the last one goes.
export const choose = (save, id) => (save.build === id ? save : { ...save, build: id, work: { ...save.work, make: null } });
export const keepWork = (save, mode, program) => ({ ...save, work: { ...save.work, [mode]: program } });
export const finish = (save, mode, random = Math.random) => ({
  ...save,
  done: { ...save.done, [mode]: save.done[mode] + 1 },
  seed: { ...save.seed, [mode]: 1 + ((save.seed[mode] + 1 + Math.floor(random() * 89000)) % 90000) },
  work: { ...save.work, [mode]: null },
});

// One battery for the next machine that is not yet running. Three wake it, and it gives Pip its hat.
export function charge(pip) {
  const isle = nextIsle(pip);
  if (isle === null) return { pip: { ...pip, games: pip.games + 1 }, isle: null, total: EACH, woke: false };
  const total = pip.won[isle] + 1,
    woke = total === EACH,
    next = { ...pip, games: pip.games + 1, won: pip.won.map((n, i) => (i === isle ? total : n)) };
  if (woke) next.hat = Math.min(ISLES.length, isle + 1);
  return { pip: next, isle, total, woke };
}
