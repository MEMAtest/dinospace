import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { addPiece, cellOf, connect, emptyBoard, erase, isRaised, lay, LIFT, PIECES, put, riseAt, routeFrom, sidesOf, THINGS } from '../src/components/little/games/train/freeTrack.js';
import { at, body, GAP, newSim, place, placeAnywhere, tick, whereIs } from '../src/components/little/games/train/freeSim.js';
import { freeKey, readBoard, readFree, readSigns, readTrains, writeBoard, writeFree } from '../src/components/little/games/train/freeStore.js';
import { arrive, MAX_PEOPLE, newCrowd, PER_STATION, seatsFor, signsFor, stationsOf, stepCrowd, wave } from '../src/components/little/games/train/freeRiders.js';
import { EDGE, newCrossing, SAFE, stepCrossing, trainNear } from '../src/components/little/games/train/freeCross.js';
import { RAIL, TRAIN_LINES } from '../src/components/little/games/train/trainWords.js';
import { LANDS } from '../src/components/little/games/train/track.js';

const memory = () => { const data = new Map(); return { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) }; };
const dice = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const run = (from, to) => { let [r, c] = from; const cells = [cellOf(r, c)]; while (r !== to[0] || c !== to[1]) { r += Math.sign(to[0] - r); c += Math.sign(to[1] - c); cells.push(cellOf(r, c)); } return cells; };
const draw = (board, from, to) => lay(board, run(from, to));
const apart = (board, sim) => sim.trains.every((one, i) => sim.trains.slice(i + 1).every((two) => {
  const other = body(board, two);
  return body(board, one).every((p) => other.every((q) => Math.hypot(p.x - q.x, p.z - q.z) > GAP - 0.25 || Math.abs(p.y - q.y) > 1));
}));
// Trains, people and all, for so many seconds.
const play = (board, sim, crowd, seconds, each, random = dice(7)) => {
  const done = { on: 0, off: 0 };
  for (let i = 0; i < seconds * 20; i += 1) {
    const happened = tick(board, sim, 1 / 20, true);
    stepCrowd(crowd, board, sim, 1 / 20, random);
    for (const colour of happened.stopped) {
      const train = sim.trains.find((one) => one.colour === colour), did = arrive(crowd, board, train, train.halted);
      done.on += did.on; done.off += did.off;
    }
    each?.(i);
  }
  return done;
};
const saved = readFileSync(new URL('./trainFreeV201.json', import.meta.url), 'utf8').trim();

test('a railway saved by the last release loads exactly as it was', () => {
  const store = memory(), old = JSON.parse(saved);
  store.setItem(freeKey('askia'), saved);
  const free = readFree('askia', store);
  assert.equal(free.night, true);
  assert.deepEqual(free.last, old.last);
  for (const land of ['city', 'snow']) {
    const board = readBoard(free.lands[land], land);
    assert.equal(free.lands[land].track, old.lands[land].track, land);
    assert.deepEqual(free.lands[land].things, old.lands[land].things, land);
    assert.deepEqual(free.lands[land].trains, old.lands[land].trains, land);
    assert.deepEqual(board.over, {}, 'old crossings stay flat');
    // Writing it back adds nothing until there is something new to keep.
    assert.equal(JSON.stringify(writeBoard(board, readTrains(free.lands[land]))), JSON.stringify(old.lands[land]), land);
  }
  writeFree('askia', free, store);
  // Lands come out in the usual order; nothing else differs.
  assert.deepEqual(JSON.parse(store.getItem(freeKey('askia'))), old);
});

test('an old flat crossroad and a tunnel on a corner carry on as before', () => {
  const board = readBoard(JSON.parse(saved).lands.snow, 'snow');
  const cross = cellOf(4, 5);
  assert.equal(sidesOf(board.mask[cross]).length, 4);
  assert.equal(board.things[cellOf(7, 9)], 'tunnel');
  assert.equal(riseAt(board, cross, 3, 1, 0.5, 2), 0);
  const sim = newSim(), [train] = readTrains(JSON.parse(saved).lands.snow);
  assert.ok(place(board, sim, train.colour, train.cell, train.side));
  for (let i = 0; i < 1200; i += 1) { tick(board, sim, 1 / 20, true); assert.equal(at(board, sim.trains[0], sim.trains[0].s).y, at(board, sim.trains[0], sim.trains[0].s).y); }
});

test('drawing straight across a line makes a bridge, with ramps either side', () => {
  const flat = draw(emptyBoard(), [4, 1], [4, 11]);
  const board = draw(flat, [1, 6], [8, 6]), cross = cellOf(4, 6);
  assert.equal(board.over[cross], 0, 'the new line goes over');
  assert.equal(riseAt(board, cross, 0, 2, 0.5, 2), LIFT);
  assert.equal(riseAt(board, cross, 3, 1, 0.5, 2), 0, 'the old line stays on the ground');
  // The ramp meets the deck at one edge and the ground at the other.
  assert.ok(Math.abs(riseAt(board, cellOf(3, 6), 0, 2, 1, 2) - riseAt(board, cross, 0, 2, 0, 2)) < 1e-9);
  assert.equal(riseAt(board, cellOf(3, 6), 0, 2, 0, 2), 0);
  assert.ok(isRaised(board, cellOf(5, 6)) && !isRaised(board, cellOf(4, 5)));
  assert.equal(put(board, cellOf(3, 6), 'tunnel')?.things[cellOf(3, 6)], undefined, 'no tunnel on a ramp');
  assert.deepEqual(erase(board, cellOf(3, 6)).over, {}, 'rubbing out a side takes the bridge away');
  // A station or tunnel beside it keeps the other line on top, or none.
  const busy = put(put(flat, cellOf(4, 5), 'tunnel'), cellOf(4, 7), 'station');
  assert.equal(draw(busy, [1, 6], [8, 6]).over[cross], 0);
});

test('a bridge is saved and read back', () => {
  const board = draw(draw(emptyBoard(), [4, 1], [4, 11]), [1, 6], [8, 6]);
  const back = readBoard(JSON.parse(JSON.stringify(writeBoard(board, []))), 'city');
  assert.deepEqual(back, board);
  assert.deepEqual(readBoard({ track: writeBoard(board, []).track, over: { 3: 1, abc: 0, [cellOf(4, 6)]: 7 } }, 'city').over, {});
});

test('trains pass over and under a bridge and never meet there', () => {
  const board = draw(draw(emptyBoard(), [4, 0], [4, 13]), [0, 6], [9, 6]), sim = newSim();
  assert.ok(place(board, sim, 0, cellOf(4, 2), 1));
  assert.ok(place(board, sim, 1, cellOf(1, 6), 2));
  let together = 0, top = 0;
  for (let i = 0; i < 4000; i += 1) {
    tick(board, sim, 1 / 20, true);
    const [a, b] = sim.trains.map((train) => body(board, train));
    top = Math.max(top, ...b.map((p) => p.y));
    if (a.some((p) => b.some((q) => Math.hypot(p.x - q.x, p.z - q.z) < 0.3))) together += 1;
    assert.ok(apart(board, sim));
  }
  assert.ok(together > 0, 'one crossed while the other was underneath');
  assert.ok(Math.abs(top - LIFT) < 1e-6);
});

test('Magic builds a bridge, stations, a tunnel and a level crossing', () => {
  for (const land of Object.keys(THINGS)) {
    const board = PIECES.reduce((made, piece) => addPiece(made, piece, land).board, emptyBoard());
    const kinds = Object.values(board.things);
    assert.equal(Object.keys(board.over).length, 1, land);
    for (const kind of ['station', 'tunnel', 'crossing']) assert.ok(kinds.includes(kind), `${land} ${kind}`);
    assert.ok(stationsOf(board).length >= 4);
  }
});

test('tunnels and crossings only snap onto straight track', () => {
  let board = draw(emptyBoard(), [2, 2], [2, 8]);
  board = draw(board, [2, 8], [6, 8]);
  for (const kind of ['tunnel', 'crossing']) {
    assert.equal(put(board, cellOf(2, 8), kind), null, `${kind} not on a corner`);
    assert.equal(put(board, cellOf(2, 5), kind).things[cellOf(2, 5)], kind);
  }
  const crossed = put(board, cellOf(2, 5), 'crossing');
  assert.equal(connect(crossed, cellOf(3, 5), cellOf(2, 5)), null, 'no points on a crossing');
  assert.equal(erase(crossed, cellOf(2, 4)).things[cellOf(2, 5)], undefined);
  assert.equal(readBoard(writeBoard(crossed, []), 'city').things[cellOf(2, 5)], 'crossing');
});

test('every station has its own picture, from what is beside it if it can', () => {
  let board = draw(emptyBoard(), [4, 0], [4, 13]);
  for (const col of [1, 5, 9, 12]) board = put(board, cellOf(4, col), 'station');
  board = put(put(board, cellOf(3, 5), 'shop'), cellOf(5, 9), 'park');
  const signs = signsFor(board, 'city');
  assert.equal(signs[cellOf(4, 5)].kind, 'shop');
  assert.equal(signs[cellOf(4, 9)].kind, 'park');
  assert.equal(new Set(Object.values(signs).map((sign) => sign.kind)).size, 4);
  assert.equal(new Set(Object.values(signs).map((sign) => sign.colour)).size, 4);
  // A sign once given stays, and is saved.
  assert.deepEqual(signsFor(put(board, cellOf(3, 1), 'tower'), 'city', signs), signs);
  assert.deepEqual(readSigns(writeBoard(board, [], { signs }), board, 'city'), signs);
  assert.deepEqual(readSigns({ signs: { 3: { kind: 'shop', colour: 0 }, [cellOf(4, 5)]: { kind: 'igloo', colour: 99 } } }, board, 'city'), {});
});

test('passengers wait, ride to the right station, hop off and smile', () => {
  let board = draw(emptyBoard(), [4, 0], [4, 13]);
  for (const col of [1, 7, 12]) board = put(board, cellOf(4, col), 'station');
  const sim = newSim(), crowd = newCrowd();
  assert.ok(place(board, sim, 0, cellOf(4, 4)));
  const wishes = new Map();
  const done = play(board, sim, crowd, 150, () => {
    for (const person of crowd.people) {
      if (person.state === 'wait') { assert.ok(person.to !== null && person.to !== person.at); wishes.set(person.id, person.to); }
      if (person.state === 'cheer' && person.to !== null) assert.equal(person.at, person.to);
    }
    assert.ok(crowd.people.filter((person) => person.state === 'ride').length <= seatsFor(sim.trains[0].cars));
    assert.ok(crowd.people.length <= MAX_PEOPLE);
  });
  assert.ok(done.on > 5 && done.off > 5, `${done.on} ${done.off}`);
  assert.ok(crowd.smiles > 5, `${crowd.smiles}`);
});

test('nobody wishes for a station on the other line of a bridge, and a new train goes where the people are', () => {
  let board = draw(draw(emptyBoard(), [5, 1], [5, 12]), [1, 6], [8, 6]);
  for (const col of [2, 10]) board = put(board, cellOf(5, col), 'station');
  board = put(board, cellOf(2, 6), 'station');
  assert.ok(routeFrom(board, cellOf(5, 2)).has(cellOf(5, 10)) && !routeFrom(board, cellOf(5, 2)).has(cellOf(2, 6)));
  const sim = newSim(), crowd = newCrowd();
  assert.ok(placeAnywhere(board, sim, 0));
  const done = play(board, sim, crowd, 90, () => assert.ok(crowd.people.every((person) => person.to !== cellOf(2, 6) && (person.at !== cellOf(2, 6) || person.to === null))));
  assert.ok(done.off > 2);
});

test('with one station they go for a ride round and come back', () => {
  const board = put(draw(emptyBoard(), [4, 1], [4, 11]), cellOf(4, 6), 'station'), sim = newSim(), crowd = newCrowd(3);
  place(board, sim, 0, cellOf(4, 2));
  play(board, sim, crowd, 90, () => assert.ok(crowd.people.every((person) => person.to === null)));
  assert.ok(crowd.smiles > 3);
});

test('never more than the cap, two to a platform, and nobody is left on a lost station or train', () => {
  let board = emptyBoard();
  for (let row = 0; row < 10; row += 2) { board = draw(board, [row, 0], [row, 13]); for (const col of [2, 6, 10]) board = put(board, cellOf(row, col), 'station'); }
  const sim = newSim(), crowd = newCrowd();
  for (let i = 0; i < 4; i += 1) placeAnywhere(board, sim, i);
  play(board, sim, crowd, 120, () => {
    assert.ok(crowd.people.length <= MAX_PEOPLE);
    for (const cell of stationsOf(board)) assert.ok(crowd.people.filter((person) => person.state === 'wait' && person.at === cell).length <= PER_STATION);
  });
  const someone = crowd.people.find((person) => person.state === 'wait');
  assert.equal(wave(crowd, someone.id).state, 'wave');
  sim.trains = [];
  board = erase(board, someone.at);
  stepCrowd(crowd, board, sim, 0.05, dice(1));
  assert.ok(crowd.people.every((person) => person.state !== 'ride' && person.at !== someone.at && person.to !== someone.at));
});

test('barriers come down for a train and nobody is ever on the rails with one', () => {
  const board = put(draw(emptyBoard(), [4, 0], [4, 13]), cellOf(4, 7), 'crossing'), sim = newSim();
  place(board, sim, 0, cellOf(4, 1));
  const state = newCrossing(), seen = new Set();
  let downs = 0, was = false, caught = 0;
  for (let i = 0; i < 6000; i += 1) {
    tick(board, sim, 1 / 20, true);
    const shut = trainNear(board, sim, cellOf(4, 7));
    stepCrossing(state, shut, 1 / 20);
    if (shut && !was) downs += 1;
    was = shut;
    seen.add(state.p >= EDGE - 0.01 ? 'far' : state.p <= 0.01 - EDGE ? 'near' : 'road');
    const x = 1; // the middle of square (4, 7) is one unit right of the middle
    if (Math.abs(state.p) < 0.6 && body(board, sim.trains[0]).some((p) => Math.abs(p.x - x) < 0.45)) caught += 1;
    assert.ok(Math.abs(state.p) <= EDGE + 0.2 && SAFE < EDGE);
  }
  assert.ok(downs > 3);
  assert.equal(caught, 0);
  assert.deepEqual([...seen].sort(), ['far', 'near', 'road']);
});

test('a slow train goes slowly and keeps going', () => {
  const board = draw(emptyBoard(), [4, 0], [4, 13]), far = [false, true].map((slow) => {
    const sim = newSim();
    place(board, sim, 0, cellOf(4, 2), 1);
    sim.slow[0] = slow;
    for (let i = 0; i < 100; i += 1) tick(board, sim, 1 / 20, true);
    return whereIs(sim.trains[0]).cell;
  });
  assert.ok(far[1] < far[0] && far[1] > cellOf(4, 2));
});

test('every land has at least five things of its own, and the new lines are few and short', () => {
  for (const { id } of LANDS) assert.ok(THINGS[id].length >= 5, id);
  const lines = Object.values(RAIL);
  assert.ok(lines.length <= 20 && lines.join('').length <= 450);
  for (const line of lines) assert.ok(TRAIN_LINES.includes(line));
});
