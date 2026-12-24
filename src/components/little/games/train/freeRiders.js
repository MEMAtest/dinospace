// The little people and animals who wait at the stations of "my own" railway,
// ride the trains and hop off where they wanted to go. Nothing here draws.
import { centre, colOf, ON_TRACK, routeFrom, rowOf, THINGS } from './freeTrack.js';

export const MAX_PEOPLE = 24;
export const PER_STATION = 2;
export const LOOKS_COUNT = 4; // two children, a bunny and a bear
export const HOP = 0.7; // seconds to hop on or off
export const CHEER = 2.2;
export const WAVE = 2;
const ARRIVE = 1.4; // seconds between new faces
const GIVE_UP = 6; // stops without getting there before trying again
export const SIGN_COLOURS = Object.freeze(['#ff4f6d', '#2f9bff', '#f5a300', '#8e44ad', '#12a37f', '#ff7ab8', '#7a5230', '#39425f']);

// Buildings and creatures come first: they are easier to tell apart than a tree.
const PLAIN = ['tree', 'flowers', 'rocks'];
export const signKinds = (land) => (THINGS[land] ?? []).filter((kind) => kind !== 'road').sort((a, b) => PLAIN.includes(a) - PLAIN.includes(b));
export const stationsOf = (board) => Object.keys(board.things).filter((cell) => board.things[cell] === 'station').map(Number).sort((a, b) => a - b);

// Every station has its own picture: the nearest of the land's things if one
// is close by, or else the next picture nobody has. A sign once given stays.
export function signsFor(board, land, old = {}) {
  const stations = stationsOf(board), signs = {}, kinds = signKinds(land);
  for (const cell of stations) if (old[cell]) signs[cell] = old[cell];
  const taken = (kind) => Object.values(signs).some((sign) => sign.kind === kind);
  const colour = () => {
    const used = Object.values(signs).map((sign) => sign.colour);
    const free = SIGN_COLOURS.findIndex((_, i) => !used.includes(i));
    return free < 0 ? used.length % SIGN_COLOURS.length : free;
  };
  for (const cell of stations) {
    if (signs[cell]) continue;
    let best = null, far = Infinity;
    for (const [key, kind] of Object.entries(board.things)) {
      if (ON_TRACK.includes(kind) || !kinds.includes(kind) || taken(kind)) continue;
      const other = Number(key), rows = Math.abs(rowOf(other) - rowOf(cell)), cols = Math.abs(colOf(other) - colOf(cell));
      const distance = rows + cols;
      if (Math.max(rows, cols) <= 2 && distance < far) { far = distance; best = kind; }
    }
    best ??= kinds.find((kind) => !taken(kind)) ?? kinds[Object.keys(signs).length % kinds.length];
    signs[cell] = { kind: best, colour: colour() };
  }
  return signs;
}

export const seatsFor = (cars) => (cars ? cars * 2 : 1);
export const newCrowd = (smiles = 0) => ({ people: [], next: 1, clock: ARRIVE, smiles });

// Stations a train could carry somebody to from this one.
function reachable(board, stations, cell) {
  const route = routeFrom(board, cell);
  return stations.filter((other) => other !== cell && route.has(other));
}
const pick = (list, random) => list[Math.floor(random() * list.length) % list.length];
function newcomer(crowd, board, stations, cell, random) {
  const others = reachable(board, stations, cell);
  const person = { id: crowd.next, look: (crowd.next + Math.floor(random() * 2)) % LOOKS_COUNT, state: 'wait', at: cell, to: others.length ? pick(others, random) : null, t: 0 };
  crowd.next += 1;
  return person;
}

// One tick of the platforms. Returns true if somebody new has arrived.
export function stepCrowd(crowd, board, sim, dt, random = Math.random) {
  const stations = stationsOf(board), here = (cell) => stations.includes(cell);
  const trains = new Map(sim.trains.map((train) => [train.colour, train]));
  // People whose platform or train has gone go too; a lost wish is changed.
  crowd.people = crowd.people.filter((person) => {
    if (person.state === 'ride') return trains.has(person.train);
    return here(person.at) && !((person.state === 'cheer' && person.t > CHEER));
  });
  for (const person of crowd.people) {
    person.t += dt;
    if (person.to !== null && !here(person.to)) person.to = null;
    // Somebody only going for a ride thinks of somewhere once there is one.
    if (person.to === null && person.state === 'wait' && stations.length > 1) {
      const others = reachable(board, stations, person.at);
      if (others.length) person.to = pick(others, random);
    }
    if (person.state === 'on' && person.t >= HOP) { person.state = 'ride'; person.t = 0; }
    if (person.state === 'off' && person.t >= HOP) { person.state = 'cheer'; person.t = 0; }
    if (person.state === 'wave' && person.t >= WAVE) { person.state = 'wait'; person.t = 0; }
    if (person.state === 'on' && !trains.has(person.train)) { person.state = 'wait'; person.t = 0; delete person.train; }
    // "Just for a ride" is over once the train has been somewhere else.
    if (person.state === 'ride' && !person.away) {
      const train = trains.get(person.train), part = train.legs[train.legs.length - 1];
      const a = centre(part.cell), b = centre(person.at);
      person.away = Math.hypot(a.x - b.x, a.z - b.z) > 3;
    }
  }
  crowd.clock += dt;
  if (crowd.clock < ARRIVE || crowd.people.length >= MAX_PEOPLE) return false;
  const count = (cell) => crowd.people.filter((person) => person.state !== 'ride' && person.at === cell).length;
  const busy = new Set(sim.trains.map((train) => train.halted));
  const cell = stations.filter((at) => !busy.has(at) && count(at) < PER_STATION).sort((a, b) => count(a) - count(b))[0];
  if (cell === undefined) return false;
  crowd.clock = 0;
  crowd.people.push(newcomer(crowd, board, stations, cell, random));
  return true;
}

// A train has stopped at a station. Those who have arrived hop off, then those
// waiting hop on while there are seats. Returns how many did each.
export function arrive(crowd, board, train, cell) {
  if (board.things[cell] !== 'station') return { off: 0, on: 0 };
  let off = 0, on = 0;
  const aboard = () => crowd.people.filter((person) => person.train === train.colour && (person.state === 'ride' || person.state === 'on'));
  for (const person of aboard()) {
    person.stops = (person.stops ?? 0) + 1;
    const there = person.to === cell || (person.to === null && person.away);
    if (!there && person.stops < GIVE_UP) continue;
    Object.assign(person, { state: 'off', at: cell, t: 0 });
    delete person.train;
    off += 1;
    if (there) crowd.smiles = Math.min(9999, crowd.smiles + 1); else person.to = null;
  }
  const route = routeFrom(board, cell);
  const taken = new Set(aboard().map((person) => person.seat));
  const waiting = crowd.people.filter((person) => person.at === cell && (person.state === 'wait' || person.state === 'wave'));
  for (let seat = 0; seat < seatsFor(train.cars) && waiting.length; seat += 1) {
    if (taken.has(seat)) continue;
    const person = waiting.shift();
    if (person.to !== null && !route.has(person.to)) person.to = null;
    Object.assign(person, { state: 'on', train: train.colour, seat, t: 0, stops: 0, away: false });
    on += 1;
  }
  return { off, on };
}

export function wave(crowd, id) {
  const person = crowd.people.find((one) => one.id === id && (one.state === 'wait' || one.state === 'wave'));
  if (person) Object.assign(person, { state: 'wave', t: 0 });
  return person ?? null;
}
