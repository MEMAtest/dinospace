import assert from 'node:assert/strict';
import test from 'node:test';
import {
  JOBS,
  finishJob,
  livesHere,
  keepPart,
  mendPark,
  newPark,
  parkCreatures,
  readPark,
  serve,
  startDay,
  writePark,
} from '../src/components/games/dinopark/parkDays.js';
import { DISCOVERY_CREATURES } from '../src/data/dinosaurDiscovery.js';
import { FIRST, FOODS, ORDER, PARK, PRINTS, SKELETONS } from '../src/components/games/dinopark/parkList.js';
import { PARK_LINES, bring, iWant, wants } from '../src/components/games/dinopark/parkSay.js';
import { DINO_IDS } from '../src/components/games/dinos/dinos.js';

const box = () => {
  const all = new Map();
  return { getItem: (k) => all.get(k) ?? null, setItem: (k, v) => all.set(k, v), all };
};
const days = (little, level, n = 120) =>
  Array.from({ length: n }, (_, i) => {
    const save = { ...newPark(), level, day: i + 1, friends: ORDER.slice(0, 2 + (i % (ORDER.length - 1))) };
    return startDay(save, livesHere(save), { little });
  });

test('Every dinosaur of the park has a model, footprints and food', () => {
  assert.deepEqual([...ORDER].sort(), [...DINO_IDS].sort());
  for (const id of ORDER) {
    assert.ok(PRINTS[PARK[id].print], id);
    assert.ok(FOODS.includes(PARK[id].food), id);
  }
});

test('Every day can be finished, and what is right is always there once', () => {
  for (const little of [true, false])
    for (const level of [0, 1, 2])
      for (const save of days(little, level)) {
        const [find, feed, dig] = save.jobs;
        assert.equal(save.jobs.length, JOBS);
        for (const fork of find.forks) {
          assert.equal(fork.filter((id) => id === PARK[find.dino].print).length, 1);
          assert.equal(new Set(fork).size, little ? 2 : 3);
        }
        assert.equal(find.shadows.filter((id) => id === find.dino).length, 1);
        assert.equal(new Set(find.shadows).size, little ? 2 : 3);
        assert.ok(
          !(find.shadows.includes('trex') && find.shadows.includes('babyrex') && ['trex', 'babyrex'].includes(find.dino)),
        );
        assert.deepEqual([...feed.foods].sort(), [...FOODS].sort());
        assert.ok(feed.have >= 0 && feed.want - feed.have >= 2 && feed.want <= (little ? 4 : 10));
        assert.ok(PARK_LINES.includes(feed.have ? wants(feed.have, feed.want) : iWant(feed.want)));
        for (let n = 1; n <= feed.want; n += 1) assert.ok(PARK_LINES.includes(bring(PARK[feed.dino].food, n)));
        assert.equal(new Set(dig.steps.map(({ bone }) => bone)).size, little ? 3 : 5);
        dig.steps.forEach(({ bone, cards }, i) => {
          assert.equal(new Set(cards).size, little ? 2 : 3);
          assert.equal(cards.filter((id) => id === `${dig.dino}-${bone}`).length, 1);
          // A bone that already lies in its place is never offered again.
          const laid = dig.steps.slice(0, i).map((one) => `${dig.dino}-${one.bone}`);
          assert.ok(!cards.some((id) => laid.includes(id)));
        });
      }
});

test('The lost dinosaur is somebody new until everybody lives in the park', () => {
  let save = newPark();
  for (let i = 0; i < ORDER.length - FIRST.length; i += 1) {
    save = startDay(save, livesHere(save), {});
    assert.ok(!save.friends.includes(save.jobs[0].dino));
    for (let j = 0; j < JOBS; j += 1) save = finishJob(save, 0);
  }
  assert.equal(save.friends.length, ORDER.length);
  save = startDay(save, livesHere(save), {});
  assert.notEqual(save.jobs[0].dino, save.ride);
  // The ones he saved in Dino Rescue live here too, and are not lost again.
  assert.deepEqual(livesHere(newPark(), ['stego', 'nobody']), ['trike', 'brachio', 'stego']);
});

test('Only the right food is eaten, and never more than was wanted', () => {
  const job = { dino: 'trex', want: 5, have: 0 };
  assert.deepEqual(serve({ food: 'plants', n: 5 }, job), { yuck: true, eaten: 0, left: 5, have: 0, done: false });
  assert.deepEqual(serve({ food: 'meat', n: 3 }, job), { yuck: false, eaten: 3, left: 0, have: 3, done: false });
  assert.deepEqual(serve({ food: 'meat', n: 4 }, { ...job, have: 3 }), { yuck: false, eaten: 2, left: 2, have: 5, done: true });
});

test('Two easy days bring harder ones, two hard days easier ones', () => {
  const day = (save, slips) => {
    let next = startDay(save, livesHere(save), {});
    for (let j = 0; j < JOBS; j += 1) next = finishJob(next, slips);
    return next;
  };
  let save = day(day(newPark(), 0), 0);
  assert.equal(save.level, 1);
  save = day(day(save, 3), 3);
  assert.equal(save.level, 0);
  assert.equal(save.day, 5);
});

test('The park is kept, and a damaged save never loses a dinosaur', () => {
  const store = box(),
    save = finishJob(startDay(newPark(), [...FIRST], {}), 1);
  assert.ok(writePark('askia', save, store));
  assert.deepEqual(readPark('askia', store), save);
  assert.deepEqual([...store.all.keys()], ['askia_dino_park_v1']);
  const torn = mendPark({ ...save, jobs: [{ do: 'find' }], level: 99, ride: 'dragon', friends: ['stego', 'dragon', 4] });
  assert.deepEqual(torn.friends, ['trike', 'brachio', 'stego']);
  assert.equal(torn.jobs, null);
  assert.equal(torn.at, 0);
  assert.equal(torn.ride, 'trike');
  for (const bad of [null, 7, 'x', [], { version: 2 }]) assert.deepEqual(mendPark(bad), newPark());
  assert.equal(SKELETONS.length, 4);
});

test('Every dinosaur in his park has a sticker the album can draw', () => {
  const storage = box(),
    known = new Set(DISCOVERY_CREATURES.map(({ id }) => id));
  assert.deepEqual(parkCreatures('amari', storage), FIRST);
  writePark('amari', { ...newPark(), friends: [...ORDER] }, storage);
  const all = parkCreatures('amari', storage);
  assert.equal(all.length, ORDER.length - 1);
  all.forEach((id) => assert.ok(known.has(id), id));
});

test('A job he left half done goes on where it was', () => {
  for (const little of [true, false])
    for (let at = 0; at < 3; at += 1) {
      const day = { ...startDay(newPark(), livesHere(newPark()), { little }), at };
      const kept = mendPark(JSON.parse(JSON.stringify(keepPart(day, 1))));
      assert.equal(kept.jobs[at].part, 1);
      assert.equal(kept.jobs.filter(({ part }) => part).length, 1);
      // A number that cannot be is left out, and the day itself stays.
      for (const bad of [0, 99, -1, 1.5, 'x']) assert.equal(mendPark(keepPart(day, bad)).jobs[at].part, undefined);
    }
});
