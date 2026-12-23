import { LANDS, validPath } from './track.js';
import { validBranches } from './network.js';

export const BODIES = ['steam', 'diesel', 'bullet', 'dino'];
export const TOPS = ['funnel', 'star', 'light', 'crown'];
export const WHEELS = ['black', 'gold', 'red'];
export const COLOURS = ['#e53935', '#1e88e5', '#43a047', '#fdd835', '#8e44ad', '#fb8c00'];
export const CARS = ['coach', 'logs', 'icecream', 'treasure', 'tanker', 'garden'];
export const ENGINE_PARTS = [['body', BODIES], ['colour', COLOURS], ['top', TOPS], ['wheels', WHEELS]];
export const MAX_CARS = 5;
const key = (id) => `${id || 'askia'}_train_v1`;

export const newTrain = () => ({ version: 1, land: 0, tracks: {}, engine: { body: 0, colour: 0, top: 0, wheels: 0 }, chosen: 0, cars: [], home: 0, homes: {}, done: {}, night: false, lands: 1 });
const whole = (value, max) => Number.isInteger(value) && value >= 0 && value <= max;

export function readTrain(id, storage) {
  const fresh = newTrain();
  try {
    const v = JSON.parse((storage ?? globalThis.localStorage).getItem(key(id)));
    if (v?.version !== 1 || !whole(v.land, LANDS.length - 1) || !whole(v.lands, 99999) || !v.lands) return fresh;
    const engine = Object.fromEntries(ENGINE_PARTS.map(([part, list]) => [part, whole(v.engine?.[part], list.length - 1) ? v.engine[part] : 0]));
    const tracks = {};
    LANDS.forEach((land) => {
      const saved = v.tracks?.[land.id];
      if (saved && typeof saved.closed === 'boolean' && validPath(land, saved.path, saved.closed)) tracks[land.id] = { path: saved.path, closed: saved.closed, branches: saved.closed && validBranches(land, saved.path, saved.branches) ? saved.branches : [] };
    });
    return { version: 1, land: v.land, tracks, engine, chosen: whole(v.chosen, ENGINE_PARTS.length) ? v.chosen : 0,
      cars: Array.isArray(v.cars) && v.cars.length <= MAX_CARS && v.cars.every((car) => CARS.includes(car)) ? v.cars : [], home: whole(v.home, 99) ? v.home : 0,
      homes: Object.fromEntries(LANDS.flatMap(({ id: land }) => (whole(v.homes?.[land], 99) ? [[land, v.homes[land]]] : []))),
      done: Object.fromEntries(LANDS.flatMap(({ id: land }) => (v.done?.[land] === true ? [[land, true]] : []))), night: v.night === true, lands: v.lands };
  } catch {
    return fresh;
  }
}

export function writeTrain(id, value, storage) {
  try {
    (storage ?? globalThis.localStorage).setItem(key(id), JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

// Speed that brakes to rest exactly at the next stop and pulls away gently.
export function trainSpeed(speed, wanted, toStop, dt) {
  const brake = Math.sqrt(Math.max(0, 2 * 1.9 * Math.max(0, toStop - 0.015)));
  const target = Math.min(wanted, brake);
  return target < speed ? Math.max(target, speed - 5.5 * dt) : Math.min(target, speed + 1.5 * dt);
}
