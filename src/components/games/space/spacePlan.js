import { oneSoon } from '../../../data/soon.js';
import { CAMP, goodSkill, learn, missionOf, newSkill, planMission } from './camp/campPlan.js';
// Space Explorer: where the rocket goes, what waits there, and the save.
// A trip is four steps: find the place on the map, fly there, land, then walk about and do one job.
// `ground` is where he really lands. The giant planets have no ground, so he lands on one of their moons.
export const PLACES = Object.freeze({
  moon: { planet: 'moon', job: 'gather', part: 'moonrock', finds: ['prints', 'flag', 'earthview'], pull: 0.17 },
  mars: { planet: 'mars', job: 'fix', part: 'wheel', machine: 'rover', finds: ['redrock', 'volcano', 'dust'], pull: 0.38 },
  mercury: { planet: 'mercury', job: 'fix', part: 'shade', machine: 'probe', finds: ['crater', 'bigsun', 'hotrock'], pull: 0.38 },
  venus: { planet: 'venus', job: 'gather', part: 'balloon', finds: ['volcano', 'clouds', 'lava'], pull: 0.9 },
  jupiter: { planet: 'jupiter', job: 'drill', part: 'drill', finds: ['redspot', 'cracks', 'giant'], pull: 0.13 },
  saturn: { planet: 'saturn', job: 'gather', part: 'icedrop', finds: ['rings', 'fountain', 'manymoons'], pull: 0.05 },
  uranus: { planet: 'uranus', job: 'place', part: 'lamp', finds: ['cliff', 'sideways', 'thinrings'], pull: 0.05 },
  neptune: {
    planet: 'neptune',
    job: 'fix',
    part: 'spinner',
    machine: 'station',
    finds: ['wind', 'faraway', 'backwards'],
    pull: 0.08,
  },
  pluto: { planet: 'pluto', job: 'place', part: 'flagpole', finds: ['heart', 'smallsun', 'dwarf'], pull: 0.06 },
});
// The order they stand in on the map, out from the Sun.
export const MAP = Object.freeze(['mercury', 'venus', 'moon', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto']);
// The first trips are the ones every child knows.
export const FIRST = Object.freeze(['moon', 'mars', 'saturn', 'jupiter', 'mercury', 'neptune', 'venus', 'pluto', 'uranus']);
export const FINDS = 3,
  FIELD = 19;

const roll = (seed) => {
  let n = (seed * 2654435761) >>> 0;
  return () => {
    n = (Math.imul(n ^ (n >>> 15), 2246822519) + 0x9e3779b9) >>> 0;
    return n / 4294967296;
  };
};
const mix = (list, r) => {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(r() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};
export const newLog = () => ({ version: 1, trips: 0, done: {}, seen: {} });

// Where the next trip goes: new places first, then round again, a different way each time.
export function nextPlace(log) {
  const fresh = FIRST.filter((id) => !log.done[id]);
  if (fresh.length) return oneSoon(fresh, log.trips);
  const least = Math.min(...MAP.map((id) => log.done[id])),
    list = mix(
      MAP.filter((id) => log.done[id] === least),
      roll(log.trips + 1),
    );
  return list[0];
}
// At first any planet he likes. Once Amari has been to all of them, the map asks for one by a clue.
export const riddleNow = (log, little = false) => !little && MAP.every((id) => log.done[id]);
// `luck`: where he stands in the line of trips.
export function planTrip(log, id = nextPlace(log), little = false, luck = 0) {
  const place = PLACES[id],
    been = log.done[id] ?? 0,
    r = roll((log.trips + luck) * 31 + MAP.indexOf(id) * 7 + 3),
    mission = missionOf(log, luck),
    turn = r() * Math.PI * 2,
    // What he can find stands well away from the aliens, and not between them and the camera.
    start = mission ? Math.atan2(CAMP[1], CAMP[0]) + Math.PI / FINDS - 0.25 : turn;
  // Things stand in a ring round the rocket, well apart, so there is always one to walk to.
  const many =
    place.job === 'gather'
      ? little
        ? 3
        : Math.min(8, 4 + been + (log.trips > 8 ? 1 : 0))
      : place.job === 'fix'
        ? 2
        : place.job === 'place'
          ? little
            ? 2
            : 3
          : 1;
  const spot = (i, all, near, far, turn = 0) => {
    const a = start + turn + (i / all) * Math.PI * 2 + (r() - 0.5) * 0.3,
      d = near + r() * (far - near);
    return [Math.cos(a) * d, Math.sin(a) * d];
  };
  const finds = mix(place.finds, r).map((kind, i) => ({ kind, at: spot(i, FINDS, 12.5, 15.5) })),
    items = Array.from({ length: many }, (_, i) => ({ i, at: spot(i, many, 6.2, 8.6, 0.5) }));
  if (mission) {
    const camp = planMission(mission, {
      little,
      level: (log.skill ?? newSkill()).level,
      seed: (log.trips + luck) * 7919 + (little ? 11 : 5),
    });
    return {
      id,
      ...place,
      job: 'camp',
      part: 'beacon',
      machine: null,
      machineAt: null,
      many: 1,
      finds,
      camp,
      items: [{ i: 0, at: [...CAMP] }],
    };
  }
  return { id, ...place, finds, items, many, machineAt: place.machine ? spot(0, 1, 5.4, 5.8, Math.PI * 0.75) : null };
}
// `misses`: how many slips he made with the aliens, or nothing when he did not meet them.
export const finishTrip = (log, id, kinds = [], misses = null) => ({
  ...(misses === null ? (log.skill ? { skill: log.skill } : null) : { skill: learn(log.skill ?? newSkill(), misses) }),
  version: 1,
  trips: log.trips + 1,
  done: { ...log.done, [id]: (log.done[id] ?? 0) + 1 },
  seen: { ...log.seen, [id]: [...new Set([...(log.seen[id] ?? []), ...kinds])] },
});
export const noteFind = (log, id, kind) =>
  (log.seen[id] ?? []).includes(kind) ? log : { ...log, seen: { ...log.seen, [id]: [...(log.seen[id] ?? []), kind] } };

const key = (id) => `${id || 'amari'}_space_explorer_v1`,
  count = (n) => Number.isInteger(n) && n >= 0 && n < 100000,
  plain = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
export const validLog = (v) =>
  plain(v) &&
  v.version === 1 &&
  count(v.trips) &&
  (v.skill === undefined || goodSkill(v.skill)) &&
  plain(v.done) &&
  Object.entries(v.done).every(([id, n]) => PLACES[id] && count(n) && n > 0) &&
  plain(v.seen) &&
  Object.entries(v.seen).every(
    ([id, list]) =>
      PLACES[id] &&
      Array.isArray(list) &&
      new Set(list).size === list.length &&
      list.every((one) => PLACES[id].finds.includes(one)),
  );
export function readLog(id, storage) {
  try {
    const v = JSON.parse((storage ?? globalThis.localStorage).getItem(key(id)));
    return validLog(v) ? v : newLog();
  } catch {
    return newLog();
  }
}
export function writeLog(id, value, storage) {
  try {
    (storage ?? globalThis.localStorage).setItem(key(id), JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
