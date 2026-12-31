import { dice } from '../../../data/dice.js';
import { JOBS, finishJob, jobSave } from './jobs/jobPlan.js';
import { STOPS } from './railMap.js';
import { ENGINES, FRIENDS } from './trainKinds.js';

// The save of the Big Railway: his train, where it stands, the stamps in his pass and what he can do. Pure.
export const PAINTS = Object.freeze(['#ef3b45', '#2f86ff', '#22b573', '#ffb51e', '#8b5cf6', '#ff5fa8', '#2b3350', '#f7b92e']);
export const GOLDEN = PAINTS[PAINTS.length - 1]; // for the one who has a gold stamp from every stop
export const MOST = 4; // wagons
export const KINDS = Object.freeze(['steam', 'diesel', 'electric', 'cog', 'metro', 'bullet', 'maglev']);
export const CARS = Object.freeze(['coach', 'dining', 'post', 'animals', 'logs', 'tanker', 'boxes']);
const IDS = STOPS.map(({ id }) => id);

export const newRailway = () => ({
  version: 1,
  train: { kind: 'steam', colour: PAINTS[0], cars: ['coach', 'animals'] },
  at: 'shed',
  seen: [], // stops where he has been
  gold: [], // stops where he has done the job
  jobs: {},
  rides: 0, // friends he took where they wanted to go
  rider: null, // { who, from, to }: who is on the train now
});
const known = (list) => (Array.isArray(list) ? IDS.filter((id) => list.includes(id)) : []);
// Whatever is on the shelf, a save that works comes back.
export function mendRailway(v) {
  const fresh = newRailway();
  if (!v || typeof v !== 'object' || v.version !== 1) return fresh;
  const train = v.train ?? {},
    kind = KINDS.includes(train.kind) ? train.kind : fresh.train.kind,
    whole = (n) => (Number.isInteger(n) && n > 0 ? n : 0),
    jobs = {};
  JOBS.forEach((job) => {
    const one = v.jobs?.[job];
    if (one) jobs[job] = { n: whole(one.n), skill: Math.min(2, whole(one.skill)), run: Number.isInteger(one.run) ? one.run : 0 };
  });
  const rider =
    v.rider && IDS.includes(v.rider.to) && IDS.includes(v.rider.from) && FRIENDS.includes(v.rider.who) ? v.rider : null;
  return {
    version: 1,
    train: {
      kind,
      colour: PAINTS.includes(train.colour) ? train.colour : PAINTS[0],
      cars: Array.isArray(train.cars) ? train.cars.filter((id) => CARS.includes(id)).slice(0, MOST) : fresh.train.cars,
    },
    at: v.at === 'sky' && kind === 'maglev' ? 'sky' : IDS.includes(v.at) ? v.at : 'shed',
    seen: known(v.seen),
    gold: known(v.gold),
    jobs,
    rides: whole(v.rides),
    rider,
  };
}
const keyOf = (id) => `${id}_big_railway_v1`;
export function readRailway(id, storage = globalThis.localStorage) {
  try {
    return mendRailway(JSON.parse(storage.getItem(keyOf(id))));
  } catch {
    return newRailway();
  }
}
export function writeRailway(id, save, storage = globalThis.localStorage) {
  try {
    storage.setItem(keyOf(id), JSON.stringify(save));
  } catch {
    // A full shelf does not stop the train.
  }
}

// ---- the train ------------------------------------------------------------------------------------------------------------
export const ownCars = (kind) => Boolean(ENGINES[kind].own);
export const addCar = (train, id) =>
  ownCars(train.kind) || train.cars.length >= MOST ? train : { ...train, cars: [...train.cars, id] };
export const dropCar = (train, i) => ({ ...train, cars: train.cars.filter((_, j) => j !== i) });
export const hasAll = (save) => save.gold.length === IDS.length;

// ---- on the way -----------------------------------------------------------------------------------------------------------
// The train has come to a stop. `fresh`: he is here for the first time. `home`: the friend on the train wanted to go here.
export function arrive(save, id) {
  const fresh = IDS.includes(id) && !save.seen.includes(id),
    home = save.rider?.to === id ? save.rider.who : null,
    stop = STOPS.find((one) => one.id === id),
    seen = fresh ? known([...save.seen, id]) : save.seen;
  return {
    save: {
      ...save,
      at: id,
      seen,
      // The shed has no job: being there is enough.
      gold: stop && !stop.job ? known([...save.gold, id]) : save.gold,
      rides: save.rides + (home ? 1 : 0),
      rider: home ? null : save.rider,
    },
    fresh,
    home,
  };
}
// Where the friend who waits here would like to go: a stop he has not seen yet, if there is one, and never far for the little one.
export function wishOf(save, id, far, little, luck = 0) {
  const roll = dice((save.rides + luck) * 31 + IDS.indexOf(id) * 7 + 5),
    others = IDS.filter((one) => one !== id).sort((a, b) => far(a) - far(b)),
    near = others.slice(0, little ? 3 : 6),
    fresh = near.filter((one) => !save.seen.includes(one));
  return roll.one(fresh.length ? fresh : near);
}
export const board = (save, who, to) => ({ ...save, rider: { who, from: save.at, to } });
export function jobDone(save, id, misses) {
  const { job } = STOPS.find((one) => one.id === id),
    first = !save.gold.includes(id),
    gold = known([...save.gold, id]);
  return { save: { ...save, jobs: finishJob(save.jobs, job, misses), gold }, first, all: first && gold.length === IDS.length };
}
export const skillOf = (save, job) => jobSave(save.jobs, job);
