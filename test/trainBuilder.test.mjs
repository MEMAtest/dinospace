import assert from 'node:assert/strict';
import test from 'node:test';
import { CAR_GAP, LANDS, at, canLay, carriagesFor, finish, openAt, railway, reach, stationsFor, step, touching, undo, validPath } from '../src/components/little/games/train/track.js';
import { newTrain, readTrain, trainSpeed, writeTrain } from '../src/components/little/games/train/trainStore.js';
import { readFileSync } from 'node:fs';
import { CARS, ENGINE_PARTS } from '../src/components/little/games/train/trainStore.js';
import { CAR_NAMES, FIRST, PART_NAMES, TELL, TRAIN_LINES, tellTime } from '../src/components/little/games/train/trainWords.js';
import { SPOKEN_LINES } from '../src/data/spokenLines.js';
import { suggestBranch } from '../src/components/little/games/train/network.js';
import { alight, board, canBoard, newTrip, refill } from '../src/components/little/games/train/trips.js';

const meadow = LANDS[0];
const walk = (land, cells, start = { path: [], closed: false }) => cells.reduce((track, cell) => step(land, track.path, cell) ?? assert.fail(`cannot lay ${cell} after ${track.path}`), start);
const memory = () => { const data = new Map(); return { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) }; };
const dice = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

test('every land has a suggested loop that works and passes every star', () => {
  for (const land of LANDS) {
    assert.ok(validPath(land, land.guide, true), land.id);
    assert.ok(land.stars.every((star) => land.guide.includes(star)), `${land.id} stars`);
    assert.ok(carriagesFor(railway(land.guide, true, land).total, true) === 5, land.id);
  }
});

test('dragging back over the last piece lifts it, and a loop closes on its first piece', () => {
  const start = walk(meadow, [at(1, 1), at(1, 2), at(1, 3)]);
  assert.deepEqual(step(meadow, start.path, at(1, 2)).path, [at(1, 1), at(1, 2)]);
  const square = walk(meadow, [at(1, 1), at(1, 2), at(2, 2), at(2, 1)]);
  assert.equal(step(meadow, square.path, at(1, 1)).closed, true);
  assert.equal(step(meadow, [at(1, 1), at(1, 2)], at(3, 3)), null);
});

test('rails can cross themselves on the level, and undo lifts the crossing whole', () => {
  const before = walk(meadow, [at(2, 0), at(2, 1), at(2, 2), at(2, 3), at(3, 3), at(4, 3), at(4, 2), at(4, 1), at(3, 1)]);
  const crossed = step(meadow, before.path, at(2, 1));
  assert.deepEqual(crossed.path.slice(-2), [at(2, 1), at(1, 1)]);
  assert.deepEqual(undo(crossed.path), before.path);
  const loop = finish(meadow, crossed.path);
  assert.ok(loop.closed && validPath(meadow, loop.path, true));
});

test('blocked squares are never used and a far tap finds its own way', () => {
  for (const land of LANDS) for (const cell of land.blocked) assert.equal(step(land, [], cell), null);
  const way = reach(LANDS[1], [at(3, 2)], at(3, 5));
  assert.ok(validPath(LANDS[1], way.path, false));
  assert.equal(way.path.at(-1), at(3, 5));
});

test('the magic wand always leaves a working railway, whatever was laid', () => {
  const random = dice(7);
  for (const land of LANDS) for (let run = 0; run < 250; run += 1) {
    let track = { path: [], closed: false };
    for (let i = 0; i < run % 40 && !track.closed; i += 1) track = reach(land, track.path, Math.floor(random() * 48)) ?? track;
    if (track.closed) { assert.ok(validPath(land, track.path, true)); continue; }
    assert.ok(validPath(land, track.path, false), `${land.id} ${track.path}`);
    const done = finish(land, track.path);
    assert.ok(done.closed && validPath(land, done.path, true), `${land.id} ${track.path} -> ${done.path}`);
    assert.ok(done.path.every((cell) => canLay(land, cell)));
  }
});

test('the line has no gaps, and stations sit apart on any loop', () => {
  const random = dice(99);
  for (const land of LANDS) for (let run = 0; run < 60; run += 1) {
    let track = { path: [], closed: false };
    for (let i = 0; i < 6; i += 1) track = reach(land, track.path, Math.floor(random() * 48)) ?? track;
    if (!track.closed) track = finish(land, track.path);
    const line = railway(track.path, true, land);
    for (let s = 0; s < line.total + 1; s += 0.1) { const a = line.along(s), b = line.along(s + 0.1); assert.ok(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 0.2); }
    for (const count of [2, 3]) {
      const stops = stationsFor(track.path, land, count);
      assert.equal(new Set(stops.map((stop) => stop.piece)).size, count);
      assert.deepEqual(stops.map((stop) => stop.distance), stops.map((stop) => stop.distance).toSorted((a, b) => a - b));
    }
    assert.ok(carriagesFor(line.total, true) * CAR_GAP < line.total);
  }
});

test('lifting one piece leaves two ends that the wand can join', () => {
  for (const cell of meadow.guide) {
    const open = openAt(meadow.guide, cell, meadow);
    assert.equal(open.length, meadow.guide.length - 1);
    assert.ok(!open.includes(cell) && finish(meadow, open).closed);
    assert.ok(!touching(open[0], open.at(-1)));
  }
});

test('the train always stops at the platform and never runs past it', () => {
  for (const wanted of [1.75, 3.3]) for (const dt of [1 / 120, 1 / 60, 1 / 20]) {
    let left = 9, speed = 0, time = 0;
    while (left > 0.02 && time < 30) { speed = trainSpeed(speed, wanted, left, dt); left -= Math.min(left, speed * dt); time += dt; if (left < 0.08 && speed < 0.05) break; }
    assert.ok(left < 0.08 && left >= 0, `${wanted} ${dt} ${left}`);
    assert.ok(time < 12);
  }
});

test('animals hop on, ride, and get off where they wanted to go', () => {
  for (const [stations, seats, big] of [[2, 1, false], [2, 3, false], [3, 5, true], [3, 1, true]]) {
    const random = dice(stations * 10 + seats);
    let trip = newTrip(stations, seats, big, random), home = 0;
    for (let turn = 0; turn < 40; turn += 1) {
      const here = turn % stations, result = alight(trip, here);
      home += result.off.length; trip = result.trip;
      assert.ok(trip.seats.every((rider) => rider?.to !== here));
      while (canBoard(trip, here)) trip = board(trip, here, trip.waiting[here].findIndex(Boolean)).trip;
      assert.ok(trip.seats.some(Boolean));
      trip = refill(trip, here, big, random);
      assert.ok(trip.waiting.every((list, k) => list.every((rider) => rider?.to !== k)));
    }
    assert.ok(home >= 19, `${home}`);
  }
});

test('a saved railway survives, and a damaged one is replaced', () => {
  const storage = memory(), save = { ...newTrain(), chosen: 4, cars: ['coach', 'logs'], night: true, home: 3, homes: { snow: 4 }, done: { dino: true }, tracks: { meadow: { path: [...meadow.guide], closed: true, branches: [suggestBranch(meadow, { path: meadow.guide, branches: [] }, 3)] } } };
  assert.ok(writeTrain('amari', save, storage));
  assert.deepEqual(readTrain('amari', storage), save);
  assert.deepEqual(readTrain('askia', storage), newTrain());
  // A railway saved before junctions existed still opens.
  storage.setItem('amari_train_v1', JSON.stringify({ version: 1, land: 0, lands: 2, tracks: { meadow: { path: [...meadow.guide], closed: true } }, engine: {}, chosen: 4, cars: ['logs'], home: 5 }));
  assert.deepEqual(readTrain('amari', storage).tracks.meadow, { path: [...meadow.guide], closed: true, branches: [] });
  assert.equal(readTrain('amari', storage).home, 5);
  storage.setItem('amari_train_v1', JSON.stringify({ ...save, night: 1, home: -1, homes: 3, done: null, cars: ['x'], tracks: { meadow: { path: [1, 9, 40], closed: true } }, engine: { body: 99 } }));
  assert.deepEqual(readTrain('amari', storage), { ...newTrain(), chosen: 4 });
  storage.setItem('amari_train_v1', '{oops');
  assert.deepEqual(readTrain('amari', storage), newTrain());
});

test('every button has a name, a spoken reason and a voice', () => {
  const screen = readFileSync(new URL('../src/components/little/games/train/TrainBuilder.jsx', import.meta.url), 'utf8');
  const used = [...screen.matchAll(/(?:data-tell|[^-]tell)="([a-z]+)"/g)].map(([, id]) => id);
  assert.ok(used.length >= 11);
  for (const id of [...used, ...ENGINE_PARTS.map(([part]) => part), 'track', 'engine', 'cars', 'drive']) {
    assert.ok(TELL[id]?.word.length <= 9 && TELL[id].line, id);
    assert.ok(tellTime(TELL[id].line) < 8000, id);
  }
  assert.deepEqual(Object.keys(FIRST), ['track', 'engine', 'cars']);
  for (const [part, list] of ENGINE_PARTS) assert.equal(PART_NAMES[part].length, list.length);
  assert.ok(CARS.every((car) => CAR_NAMES[car]));
  assert.ok(TRAIN_LINES.every((line) => SPOKEN_LINES.includes(line)));
});
