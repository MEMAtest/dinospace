import assert from 'node:assert/strict';
import test from 'node:test';
import { activeOf, arriving, awayFrom, load, near, newRide, newTrip, nextRide, passenger, playable, readyMade, ROUND, stepRiders, stopped, unload, withPassenger } from '../src/components/little/games/train/pairPlan.js';
import { centre, emptyBoard, THINGS } from '../src/components/little/games/train/freeTrack.js';
import { signsFor, stationsOf } from '../src/components/little/games/train/freeRiders.js';
import { body, newSim, place, tick } from '../src/components/little/games/train/freeSim.js';
import { RIDE_SAY, TOGETHER_LINES } from '../src/components/little/together/togetherWords.js';
import { SPOKEN_LINES } from '../src/data/spokenLines.js';

const dice = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const lands = Object.keys(THINGS);

test('every land has a ready-made railway with three stations, and nothing of the child’s is used', () => {
  for (const land of lands) {
    const yard = readyMade(land);
    assert.equal(yard.own, false);
    assert.equal(yard.stations.length, 3, land);
    const sim = newSim();
    assert.ok(place(yard.board, sim, 0, yard.stations[0]), land);
  }
});

test('a child’s railway is used only with a train and two stations on its line', () => {
  const yard = readyMade('city'), cell = yard.stations[0], train = { colour: 2, cell, side: 1 };
  assert.equal(playable(yard.board, [train]).colour, 2);
  assert.equal(playable(yard.board, []), null);
  assert.equal(playable(emptyBoard(), [train]), null);
  const one = { ...yard.board, things: { [cell]: 'station' } };
  assert.equal(playable(one, [train]), null);
});

test('the passenger wants another station, and only one choice matches it', () => {
  for (const land of lands) {
    const yard = readyMade(land), signs = signsFor(yard.board, land);
    for (let seed = 1; seed < 60; seed += 1) {
      const here = yard.stations[seed % 3], who = passenger({ id: seed, here, stations: yard.stations, signs, land, random: dice(seed) });
      assert.ok(who.to !== here && yard.stations.includes(who.to));
      assert.equal(who.choices.length, 3);
      assert.equal(who.choices.filter((one) => one.right).length, 1);
      assert.equal(new Set(who.choices.map((one) => one.sign.kind)).size, 3);
      assert.equal(new Set(who.choices.map((one) => one.look)).size, 3);
      assert.equal(who.choices.find((one) => one.right).look, who.look);
    }
  }
});

test('turns go load, drive, unload, and three deliveries end the round', () => {
  const who = { to: 5, choices: [{ right: false }, { right: true }, { right: false }] };
  let at = newRide({ here: 1 }), turns = [];
  for (let i = 0; i < ROUND; i += 1) {
    at = withPassenger(at, who);
    turns.push(activeOf(at));
    at = load(at).state;
    turns.push(activeOf(at));
    assert.equal(stopped(at, false), at, 'stopping elsewhere does nothing');
    at = stopped(at, true);
    assert.equal(at.here, 5);
    turns.push(activeOf(at));
    at = unload(at);
  }
  assert.deepEqual(turns, Array(ROUND).fill(['askia', 'amari', 'askia']).flat());
  assert.equal(at.phase, 'done');
  assert.equal(activeOf(at), null);
  const swapped = nextRide(at, true);
  assert.equal(swapped.driver, 'askia');
  assert.equal(activeOf(swapped), 'amari');
  assert.equal(swapped.here, 5);
});

test('the wrong passenger changes nothing but the help', () => {
  const at = withPassenger(newRide({ driver: 'askia', here: 1 }), { to: 5, choices: [{ right: false }, { right: true }] });
  const bad = load(at, 0);
  assert.equal(bad.ok, false);
  assert.equal(bad.state.phase, 'load');
  assert.equal(bad.state.stuck, 1);
  assert.equal(load(bad.state, 1).state.phase, 'drive');
});

test('a train stops itself only where it is told to, and can always reach every station', () => {
  const yard = readyMade('city');
  for (const from of yard.stations) for (const to of yard.stations.filter((at) => at !== from)) {
    const sim = newSim();
    const train = place(yard.board, sim, 0, from);
    sim.halts = [to];
    let halted = false;
    for (let i = 0; i < 1200 && !halted; i += 1) halted = tick(yard.board, sim, 1 / 30, true).stopped.length > 0;
    assert.equal(train.halted, to);
    assert.ok(near(body(yard.board, train), to));
    // Driving by hand it never stops alone, and it comes round to the station.
    sim.halts = [];
    let left = false, back = false;
    for (let i = 0; i < 1800 && !back; i += 1) {
      assert.equal(tick(yard.board, sim, 1 / 30, true).stopped.length, 0);
      const at = near(body(yard.board, train), to);
      left ||= !at; back = left && at;
    }
    assert.ok(back);
  }
});

test('near is generous but not the whole board', () => {
  const { stations } = readyMade('city'), c = centre(stations[0]);
  assert.ok(near([{ x: c.x + 1.8, z: c.z }], stations[0]));
  assert.ok(!near([{ x: c.x + 2.4, z: c.z }], stations[0]));
  assert.ok(stationsOf(readyMade('moon').board).length === 3);
});

test('passengers hop on, ride, hop off, cheer and go', () => {
  const crowd = { people: [{ id: 1, state: 'wait', t: 0, boarding: true }] };
  stepRiders(crowd, 0.1);
  assert.equal(crowd.people[0].state, 'on');
  stepRiders(crowd, 1);
  assert.equal(crowd.people[0].state, 'ride');
  Object.assign(crowd.people[0], { state: 'off', t: 0 });
  stepRiders(crowd, 1);
  assert.equal(crowd.people[0].state, 'cheer');
  stepRiders(crowd, 3);
  assert.equal(crowd.people.length, 0);
});

test('the train’s new lines are short and on the recording list', () => {
  const lines = Object.values(RIDE_SAY);
  assert.ok(lines.length <= 12 && lines.join('').length <= 300);
  for (const line of lines) assert.ok(TOGETHER_LINES.includes(line) && SPOKEN_LINES.includes(line));
});

test('a trip is a real drive: standing beside the station is not arriving', () => {
  const goal = 5, c = centre(goal), at = (dx) => [{ x: c.x + dx, z: c.z }], trip = newTrip();
  assert.equal(arriving(trip, at(1), goal), false, 'has not moved yet');
  assert.equal(arriving(trip, at(0.5), goal), false);
  assert.equal(arriving(trip, at(9), goal), false);
  assert.equal(arriving(trip, at(1), goal), true, 'left and came round again');
  const short = newTrip();
  for (const x of [1, 0, 1, 0]) arriving(short, at(x), goal);
  assert.equal(arriving(short, at(1), goal), true, 'a very short line still works');
});

test('passengers go somewhere the train is not already standing', () => {
  const points = [centre(1), centre(2)];
  assert.deepEqual(awayFrom([1, 2, 60], points, 1), [60]);
  assert.deepEqual(awayFrom([1, 2], points, 1), [1, 2], 'unless there is nowhere else');
});
