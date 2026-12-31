import { dice } from '../../../data/dice.js';
import { FRIENDS, KINDS, PAINTS, TOWS } from './cars.js';
import { JOB_KINDS, finishJob, jobSave } from './jobs/jobPlan.js';
import { STOPS, stopOf } from './streets.js';

// What Car Town keeps: his car, where it stands, the stamps, and what he can do. Pure.
const IDS = STOPS.map(({ id }) => id);
export const newTown = () => ({
  version: 1,
  car: { kind: 'mini', colour: PAINTS[0], tow: null },
  at: 'garage',
  seen: [], // stops where he has been
  gold: [], // stops where he has done the job
  jobs: {},
  rides: 0, // friends he took where they wanted to go
  rider: null, // { who, from, to }
});
const known = (list) => (Array.isArray(list) ? IDS.filter((id) => list.includes(id)) : []);
// Whatever is on the shelf, a save that works comes back.
export function mendTown(v) {
  const fresh = newTown();
  if (!v || typeof v !== 'object' || v.version !== 1) return fresh;
  const car = v.car ?? {},
    whole = (n) => (Number.isInteger(n) && n > 0 ? n : 0),
    jobs = {};
  JOB_KINDS.forEach((job) => {
    const one = v.jobs?.[job];
    if (one) jobs[job] = { n: whole(one.n), skill: Math.min(2, whole(one.skill)), run: Number.isInteger(one.run) ? one.run : 0 };
  });
  const { rider } = v;
  return {
    version: 1,
    car: {
      kind: KINDS.includes(car.kind) ? car.kind : fresh.car.kind,
      colour: PAINTS.includes(car.colour) ? car.colour : PAINTS[0],
      tow: TOWS.includes(car.tow) ? car.tow : null,
    },
    at: IDS.includes(v.at) ? v.at : 'garage',
    seen: known(v.seen),
    gold: known(v.gold),
    jobs,
    rides: whole(v.rides),
    rider: rider && IDS.includes(rider.to) && IDS.includes(rider.from) && FRIENDS.includes(rider.who) ? rider : null,
  };
}
const keyOf = (id) => `${id}_car_town_v1`;
export function readTown(id, storage = globalThis.localStorage) {
  try {
    return mendTown(JSON.parse(storage.getItem(keyOf(id))));
  } catch {
    return newTown();
  }
}
export function writeTown(id, save, storage = globalThis.localStorage) {
  try {
    storage.setItem(keyOf(id), JSON.stringify(save));
  } catch {
    // A full shelf does not stop the car.
  }
}
export const hasAll = (save) => save.gold.length === IDS.length;

// The car has come to a stop. `fresh`: he is here for the first time. `home`: the friend in the car wanted to go here.
export function arrive(save, id) {
  const fresh = !save.seen.includes(id),
    home = save.rider?.to === id ? save.rider.who : null,
    gold = stopOf(id).job ? save.gold : known([...save.gold, id]);
  return {
    save: {
      ...save,
      at: id,
      seen: known([...save.seen, id]),
      gold,
      rides: save.rides + (home ? 1 : 0),
      rider: home ? null : save.rider,
    },
    fresh,
    home,
    stamp: gold.length > save.gold.length,
    all: gold.length > save.gold.length && gold.length === IDS.length,
  };
}
// Where the friend who waits here would like to go: a place he has not seen yet, if there is one, and never far for the little one.
export function wishOf(save, id, far, little, luck = 0) {
  const roll = dice((save.rides + luck) * 31 + IDS.indexOf(id) * 7 + 5),
    near = IDS.filter((one) => one !== id)
      .sort((a, b) => far(a) - far(b))
      .slice(0, little ? 3 : 6),
    fresh = near.filter((one) => !save.seen.includes(one));
  return roll.one(fresh.length ? fresh : near);
}
export const board = (save, who, to) => ({ ...save, rider: { who, from: save.at, to } });
export function jobDone(save, id, misses) {
  const { job } = stopOf(id),
    first = !save.gold.includes(id),
    gold = known([...save.gold, id]);
  return { save: { ...save, jobs: finishJob(save.jobs, job, misses), gold }, first, all: first && gold.length === IDS.length };
}
export const skillOf = (save, job) => jobSave(save.jobs, job);
