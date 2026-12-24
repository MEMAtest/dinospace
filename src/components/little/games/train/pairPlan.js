// The train for two, without any drawing. One brother drives and the other
// looks after the passengers:
//   load (loader) → drive (driver) → unload (loader) → load … three delivered → done
// Nothing here is ever saved.
import { addPiece, cellOf, centre, emptyBoard, PIECES, put, routeFrom } from './freeTrack.js';
import { CHEER, HOP, LOOKS_COUNT, signKinds, stationsOf } from './freeRiders.js';

export const ROUND = 3;
export const REACH = 2; // how close any part of the train counts as "at" a station
export const other = (who) => (who === 'askia' ? 'amari' : 'askia');

// The stations a train standing on `cell` can get to.
const served = (board, cell) => { const route = routeFrom(board, cell); return stationsOf(board).filter((at) => route.has(at)); };

// The child's own railway, if a train on it has two stations to go between.
export function playable(board, trains) {
  for (const train of trains) {
    if (!board.mask[train.cell]) continue;
    const stations = served(board, train.cell);
    if (stations.length > 1) return { board, colour: train.colour, stations, own: true };
  }
  return null;
}
// Otherwise the ready-made loop, with a third station. In memory only.
export function readyMade(land) {
  const made = addPiece(emptyBoard(), PIECES[0], land);
  let board = made.board;
  const first = Math.min(...made.cells), third = first + cellOf(1, 4);
  board = put(board, third, 'station') ?? board;
  return { board, colour: 0, stations: served(board, made.cells[0]), own: false };
}

const pick = (list, random) => list[Math.floor(random() * list.length) % list.length];
const shuffled = (list, random) => list.map((one) => [random(), one]).sort((a, b) => a[0] - b[0]).map(([, one]) => one);
const apart = (a, b) => { const p = centre(a), q = centre(b); return Math.hypot(p.x - q.x, p.z - q.z); };

// Who is waiting at `here`, and where they want to go. The three choices are
// for the harder job: only one of them wants the place shown.
export function passenger({ id, here, stations, signs, land, random = Math.random }) {
  const others = stations.filter((at) => at !== here), far = others.filter((at) => apart(at, here) > 4);
  const to = pick(far.length ? far : others, random), sign = signs[to];
  const looks = shuffled(Array.from({ length: LOOKS_COUNT }, (_, i) => i), random);
  const wrong = shuffled(signKinds(land).filter((kind) => kind !== sign.kind), random).slice(0, 2);
  const choices = shuffled([{ right: true, sign }, ...wrong.map((kind, i) => ({ right: false, sign: { kind, colour: (sign.colour + i + 2) % 8 } }))], random)
    .map((one, i) => ({ ...one, look: looks[i] }));
  return { id, to, look: choices.find((one) => one.right).look, choices };
}

export const newRide = ({ driver = 'amari', delivered = 0, here }) => ({ driver, delivered, here, phase: 'load', who: null, stuck: 0 });
export const activeOf = ({ phase, driver }) => (phase === 'done' ? null : phase === 'drive' ? driver : other(driver));
export const withPassenger = (state, who) => ({ ...state, who });

// `choice` is only used by the loader who has to pick the right one.
export function load(state, choice) {
  if (state.phase !== 'load' || !state.who) return { state, ok: false, idle: true };
  if (choice !== undefined && !state.who.choices[choice]?.right) return { state: { ...state, stuck: state.stuck + 1 }, ok: false };
  return { state: { ...state, phase: 'drive', stuck: 0 }, ok: true };
}
// The train has come to rest. Anywhere else is fine: nothing happens.
export const stopped = (state, atPlace) => (state.phase === 'drive' && atPlace ? { ...state, phase: 'unload', here: state.who.to } : state);
export function unload(state) {
  if (state.phase !== 'unload') return state;
  const delivered = state.delivered + 1;
  return { ...state, delivered, who: null, phase: delivered % ROUND === 0 ? 'done' : 'load' };
}
export const nextRide = (state, swap) => newRide({ driver: swap ? other(state.driver) : state.driver, delivered: state.delivered, here: state.here });

// Is any part of the train beside this station? `points` run down the train.
export const near = (points, cell, reach = REACH) => { const c = centre(cell); return points.some((p) => Math.hypot(p.x - c.x, p.z - c.z) < reach); };

// Somewhere to go is best when the train is not standing there already. On a
// very short line every station may be, and then any of them will do.
export const awayFrom = (stations, points, here) => { const far = stations.filter((at) => at !== here && !near(points, at)); return far.length ? far : stations; };
// A trip only counts once the train has really gone somewhere: it left the
// station it is heading for, or it has travelled a little way.
export const RIDE = 2;
export const newTrip = () => ({ moved: false, was: false, passes: 0, gone: 0, left: false, last: null });
export function arriving(trip, points, cell) {
  const at = near(points, cell), head = points[0];
  if (trip.last) trip.gone += Math.hypot(head.x - trip.last.x, head.z - trip.last.z);
  trip.last = head;
  if (!at) trip.left = true;
  return at && (trip.left || trip.gone >= RIDE);
}

// Passengers hop on, hop off, cheer and go home. Returns nothing.
export function stepRiders(crowd, dt) {
  for (const person of crowd.people) {
    person.t += dt;
    if (person.boarding) Object.assign(person, { state: 'on', t: 0, boarding: false });
    else if (person.state === 'on' && person.t >= HOP) Object.assign(person, { state: 'ride', t: 0 });
    else if (person.state === 'off' && person.t >= HOP) Object.assign(person, { state: 'cheer', t: 0 });
  }
  crowd.people = crowd.people.filter((person) => !(person.state === 'cheer' && person.t > CHEER));
}
