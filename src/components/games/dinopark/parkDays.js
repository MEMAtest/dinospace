// Dino Park without any pictures: what each day brings, what counts as right, and the save.
import { readRescue } from '../dinorescue/rescuePlan.js';
import { oneSoon } from '../../../data/soon.js';
import { takeTurns } from '../../../data/dice.js';
import { ALL, GOOD, KEPT, MAKE, kindsOf } from './jobs/dinoPlan.js';
import { WONDER_IDS } from './wonderList.js';
import { TREASURE_IDS } from './treasureList.js';
import { BONES, FIRST, FOODS, ORDER, PARK, PRINT_IDS, SKELETONS } from './parkList.js';

export const JOBS = 3,
  FORKS = 2,
  TOP = 2;
export const newPark = () => ({
  version: 1,
  friends: [...FIRST],
  ride: 'trike',
  day: 1,
  at: 0,
  level: 0,
  streak: 0,
  wrong: 0,
  jobs: null,
  wonders: [], // what he has found when riding about
  treasures: [], // the chests he has opened; what was in them stands in his camp
});

const mix = (list, random) => {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};
const between = (random, low, high) => low + Math.floor(random() * (high - low + 1));

// Everybody who lives in the park: the ones he has found here, and the ones he saved in Dino Rescue.
export const livesHere = (save, saved = []) => ORDER.filter((id) => save.friends.includes(id) || saved.includes(id));

const makers = {
  // Somebody is lost. Two places where the footprints part, and then the shadows in the mist.
  find(home, ride, { little, random, day, luck = 0 }) {
    const away = ORDER.filter((id) => !home.includes(id)),
      dino = away.length
        ? oneSoon(away, day - 1 + luck)
        : mix(
            ORDER.filter((id) => id !== ride),
            random,
          )[0],
      { print } = PARK[dino],
      ways = little ? 2 : 3,
      others = PRINT_IDS.filter((id) => id !== print),
      forks = Array.from({ length: FORKS }, () => mix([print, ...mix(others, random).slice(0, ways - 1)], random)),
      // For Amari one of the other shadows has the same kind of feet, so he must look at the shape.
      like = mix(
        ORDER.filter((id) => id !== dino && !(id === 'babyrex' && dino === 'trex') && !(id === 'trex' && dino === 'babyrex')),
        random,
      );
    if (!little) like.sort((a, b) => Number(PARK[b].print === print) - Number(PARK[a].print === print));
    return { do: 'find', dino, forks, shadows: mix([dino, like[0], ...(little ? [] : [like.at(-1)])], random) };
  },
  // Somebody is hungry: the right food, and the right number of pieces.
  feed(home, ride, { little, level, random, first }) {
    const dino =
        first && first !== ride
          ? first
          : mix(
              home.filter((id) => id !== ride),
              random,
            )[0],
      hard = !little && level === 2,
      want = little ? between(random, 2, 4) : level === 0 ? between(random, 3, 6) : between(random, 6, 10),
      have = hard ? between(random, 2, want - 3) : 0;
    return { do: 'feed', dino, foods: mix(FOODS, random), want, have };
  },
  // Bones in the sand. The body is there already for Askia.
  dig(home, ride, { little, level, random, day, luck = 0 }) {
    const dino = takeTurns(SKELETONS, day - 1 + luck, 1)[0],
      others = SKELETONS.filter((id) => id !== dino),
      parts = little ? ['tail', 'legs', 'head'] : [...BONES],
      steps = mix(parts, random).map((bone, i, all) => {
        // Bones that are still to come, and later on the same bone of another dinosaur.
        const same = mix(others, random).map((id) => `${id}-${bone}`),
          rest = [...all.slice(i + 1).map((id) => `${dino}-${id}`), ...same],
          wrong = little
            ? rest.slice(0, 1)
            : level === 0
              ? rest.slice(0, 2)
              : [same[0], level === 1 ? rest.find((id) => id !== same[0]) : same[1]];
        return { bone, cards: mix([`${dino}-${bone}`, ...wrong], random) };
      });
    return { do: 'dig', dino, steps };
  },
};
// Which jobs today. He sees their pictures before he sets off.
export const dayKinds = ({ day, jobs }, home, luck = 0) =>
  jobs
    ? jobs.map((job) => job.do)
    : kindsOf(
        day,
        ORDER.some((id) => !home.includes(id)),
        JOBS,
        luck,
      );
export function planDay(save, home, { little = false, random = Math.random, luck = 0 } = {}) {
  const level = little ? 0 : save.level;
  let lost = null;
  return dayKinds({ ...save, jobs: null }, home, luck).map((kind) => {
    const all = lost && !home.includes(lost) ? [...home, lost] : home,
      more = { little, level, random, first: lost, day: save.day, luck, mix: (list) => mix(list, random) };
    if (makers[kind]) {
      const job = makers[kind](all, save.ride, more);
      if (kind === 'find') lost = job.dino;
      return job;
    }
    // Where they stand in a line or hatch, they walk: nobody who only flies.
    const who = all.filter((id) => id !== save.ride && id !== 'ptero');
    return { do: kind, dino: mix(who.length ? who : ['stego'], random)[0], ...MAKE[kind](more) };
  });
}
export const startDay = (save, home, more) => (save.jobs ? save : { ...save, at: 0, wrong: 0, jobs: planDay(save, home, more) });

// One job is done. `slips` is how many wrong tries it took.
export function finishJob(save, slips) {
  const job = save.jobs[save.at],
    friends = job.do === 'find' && !save.friends.includes(job.dino) ? [...save.friends, job.dino] : save.friends,
    next = { ...save, friends, at: save.at + 1, wrong: Math.min(99, save.wrong + slips) };
  if (next.at < JOBS) return next;
  const easy = next.wrong <= 2,
    hard = next.wrong >= 6;
  let { level } = next,
    streak = easy ? Math.max(0, next.streak) + 1 : hard ? Math.min(0, next.streak) - 1 : 0;
  if (streak >= 2) {
    level = Math.min(TOP, level + 1);
    streak = 0;
  }
  if (streak <= -2) {
    level = Math.max(0, level - 1);
    streak = 0;
  }
  return { ...next, level, streak, wrong: 0, at: 0, day: next.day + 1, jobs: null };
}

// Part of a job is done: the way he has come, what has been eaten, the bones in place, or what a job keeps.
export const keepPart = (save, part) => ({
  ...save,
  jobs: save.jobs.map((job, i) => (i === save.at ? { ...job, part } : job)),
});

// What happens when he brings food. The right food is always eaten; what is too much is left over.
export function serve({ food, n }, { want, have, dino }) {
  if (food !== PARK[dino].food) return { yuck: true, eaten: 0, left: n, have, done: false };
  const eaten = Math.min(n, want - have);
  return { yuck: false, eaten, left: n - eaten, have: have + eaten, done: have + eaten >= want };
}

// ---- the save ----------------------------------------------------------------------------------
const key = (id) => `${id || 'amari'}_dino_park_v1`,
  whole = (v, low, high) => Number.isInteger(v) && v >= low && v <= high,
  every = (v, low, high, ok) => Array.isArray(v) && whole(v.length, low, high) && v.every(ok);
const boneCard = (id) => {
  const [dino, bone, more] = String(id).split('-');
  return SKELETONS.includes(dino) && BONES.includes(bone) && more === undefined;
};
const good = {
  find: (j) =>
    ORDER.includes(j.dino) &&
    every(j.forks, FORKS, FORKS, (f) => every(f, 2, 3, (id) => PRINT_IDS.includes(id)) && f.includes(PARK[j.dino].print)) &&
    every(j.shadows, 2, 3, (id) => ORDER.includes(id)) &&
    j.shadows.includes(j.dino),
  feed: (j) =>
    ORDER.includes(j.dino) &&
    every(j.foods, 3, 3, (id) => FOODS.includes(id)) &&
    new Set(j.foods).size === 3 &&
    whole(j.want, 1, 10) &&
    whole(j.have, 0, j.want - 1),
  dig: (j) =>
    SKELETONS.includes(j.dino) &&
    every(
      j.steps,
      3,
      5,
      (s) => BONES.includes(s?.bone) && every(s.cards, 2, 3, boneCard) && s.cards.includes(`${j.dino}-${s.bone}`),
    ),
};
const validDay = (jobs) =>
  every(
    jobs,
    JOBS,
    JOBS,
    (j) => Boolean(j) && ALL.includes(j.do) && (good[j.do]?.(j) ?? (ORDER.includes(j.dino) && GOOD[j.do](j))),
  ) && new Set(jobs.map((j) => j.do)).size === JOBS;
// How far he had come in a job, or nothing if that makes no sense.
const kept = {
  find: (j, part) => whole(part, 1, FORKS),
  feed: (j, part) => whole(part, 1, j.want - 1),
  dig: (j, part) => whole(part, 1, j.steps.length - 1),
  ...KEPT,
};
const mendPart = ({ part, ...job }) => (part !== undefined && kept[job.do](job, part) ? { ...job, part } : job);
export function mendPark(v) {
  const clean = newPark();
  if (!v || typeof v !== 'object' || v.version !== 1) return clean;
  if (Array.isArray(v.friends)) clean.friends = ORDER.filter((id) => FIRST.includes(id) || v.friends.includes(id));
  if (ORDER.includes(v.ride)) clean.ride = v.ride;
  if (Array.isArray(v.wonders)) clean.wonders = WONDER_IDS.filter((id) => v.wonders.includes(id));
  if (Array.isArray(v.treasures)) clean.treasures = TREASURE_IDS.filter((id) => v.treasures.includes(id));
  if (whole(v.day, 1, 999999)) clean.day = v.day;
  if (whole(v.level, 0, TOP)) clean.level = v.level;
  if (whole(v.streak, -1, 1)) clean.streak = v.streak;
  if (whole(v.wrong, 0, 99)) clean.wrong = v.wrong;
  if (validDay(v.jobs)) {
    clean.jobs = v.jobs.map(mendPart);
    if (whole(v.at, 0, JOBS - 1)) clean.at = v.at;
  }
  return clean;
}
export function readPark(id, storage) {
  try {
    return mendPark(JSON.parse((storage ?? globalThis.localStorage).getItem(key(id))));
  } catch {
    return newPark();
  }
}
export function writePark(id, value, storage) {
  try {
    (storage ?? globalThis.localStorage).setItem(key(id), JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
export const savedInRescue = (id, storage) => readRescue(id, storage).saved;
// The sticker album knows some of them by another name. T-rex's baby is not a kind of its own.
const STICKER = { ankylo: 'ankyl', babyrex: null };
export const parkCreatures = (id, storage) =>
  livesHere(readPark(id, storage), savedInRescue(id, storage))
    .map((one) => (one in STICKER ? STICKER[one] : one))
    .filter(Boolean);
