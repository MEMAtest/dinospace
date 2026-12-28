import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { JOURNEYS, finishStop, getJourney, isRoundOver, journeyOf, readJourney, stopsFor, tileFor, tilesFor, writeJourney } from '../src/data/journeys.js';
import { commitPlayerReward, rewardClaimToken } from '../src/data/playerRewards.js';
import { parentRoute } from '../src/navigation.js';

const memory = () => { const data = new Map(); return { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, String(value)) }; };

test('each game belongs to one journey at most, and Askia only meets journeys with more than one stop', () => {
  const parts = JOURNEYS.flatMap((journey) => journey.parts);
  assert.equal(new Set(parts).size, parts.length);
  for (const journey of JOURNEYS) {
    // A direct one opens its own screen, so one more game behind it is enough.
    const least = journey.direct ? 1 : 2;
    assert.ok(journey.parts.length >= least && !journey.parts.includes(journey.id));
    assert.ok((!journey.little.length || journey.little.length >= least) && journey.little.every((id) => journey.parts.includes(id)));
  }
  // The two old looking games are one safari now, for both boys.
  for (const id of ['spot', 'oddoneout']) for (const little of [false, true]) assert.equal(tileFor(id, little), 'eagleeyes');
  assert.equal(getJourney('eagleeyes'), null);
  // The three old dinosaur games are one game now, for both boys.
  for (const id of ['dino', 'dinodiscovery', 'shadowmatch']) for (const little of [false, true]) assert.equal(tileFor(id, little), 'dinopark');
  assert.equal(getJourney('dinopark'), null);
  assert.equal(tileFor('ladder', true), 'rescuestreet');
  assert.deepEqual(tilesFor(['addition', 'counting', 'gamestable']), ['buildtown', 'sudoku']);
  assert.equal(journeyOf('chess'), null);
  // The two old jigsaw games are one game now, not a journey.
  for (const id of ['dinojigsaw', 'puzzle', 'jigsaws']) assert.equal(tileFor(id), 'jigsaws');
  assert.equal(getJourney('jigsaws'), null);
  assert.deepEqual(tilesFor(['puzzle', 'dinojigsaw'], true), ['jigsaws']);
});

test('finishing every stop, in any order, goes round once and starts again', () => {
  for (const journey of JOURNEYS) for (const little of [false, true]) {
    const stops = stopsFor(journey, little);
    if (stops.length < 2) continue;
    for (const order of [stops, [...stops].reverse()]) {
      let state = { at: stops[0], done: [], laps: 0 };
      order.forEach((id, i) => {
        state = finishStop(state, stops, id);
        assert.ok(stops.includes(state.at) && !state.done.includes(state.at));
        assert.equal(Boolean(state.round), i === stops.length - 1);
      });
      assert.deepEqual([state.done, state.laps], [[], 1]);
    }
    const again = finishStop(finishStop({ at: stops[0], done: [], laps: 0 }, stops, stops[0]), stops, stops[0]);
    assert.deepEqual(again.done, [stops[0]]);
  }
});

test('a journey remembers its place for each child and survives damage', () => {
  const storage = memory(), eyes = { id: 'twostops', parts: ['one', 'two'], little: [] };
  writeJourney('amari', eyes, { at: 'two', done: ['one'], laps: 2 }, storage);
  writeJourney('amari', getJourney('artstudio'), { at: 'colormix', done: [], laps: 0 }, storage);
  assert.deepEqual(readJourney('amari', eyes, false, { storage }), { at: 'two', done: ['one'], laps: 2 });
  assert.equal(readJourney('askia', eyes, false, { storage }).at, 'one');
  assert.equal(readJourney('askia', eyes, false, { storage, start: 'two' }).at, 'two');
  storage.setItem('amari_journeys_v1', '{"twostops":{"at":"nope","done":["x","two"],"laps":-1}}');
  assert.deepEqual(readJourney('amari', eyes, false, { storage }), { at: 'one', done: ['two'], laps: 0 });
  storage.setItem('amari_journeys_v1', 'oops');
  assert.equal(readJourney('amari', eyes, false, { storage }).at, 'one');
});

test('back from a stop goes to the shelf its picture is on', () => {
  assert.deepEqual(parentRoute({ name: 'game', id: 'addition' }), { name: 'world', id: 'maths' });
  assert.deepEqual(parentRoute({ name: 'game', id: 'buildtown' }), { name: 'world', id: 'maths' });
  assert.deepEqual(parentRoute({ name: 'game', id: 'ladder' }), { name: 'world', id: 'maths' });
});

test('every game that hands out a claimed star can really save it', () => {
  // Rescue Street and Train Builder once lost their stars here.
  const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
  const ids = app.match(/lessonOwnsRetry = Boolean\(rewardToken && \[([^\]]+)\]/)[1].match(/[a-z0-9]+/g);
  assert.ok(ids.includes('trainbuilder') && ids.includes('rescuestreet') && ids.includes('jigsaws') && ids.includes('journey'));
  for (const id of ids) {
    const storage = memory(), token = rewardClaimToken(id, 'check-1');
    const first = commitPlayerReward('amari', {}, 2, id, storage, { rewardToken: token });
    assert.deepEqual([first.persisted, first.points, first.gamesPlayed[id]], [true, 2, 1], id);
    assert.equal(commitPlayerReward('amari', first, 2, id, storage, { rewardToken: token }).points, 2, id);
  }
});

test('round-over phases are recognised and play is not', () => {
  for (const phase of ['finish', 'complete', 'done', 'chapter-results']) assert.ok(isRoundOver(phase));
  for (const phase of ['play', 'intro', 'start', 'map', undefined]) assert.equal(isRoundOver(phase), false);
});
