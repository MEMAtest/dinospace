import assert from 'node:assert/strict';
import test from 'node:test';
import {
  JOBS,
  dayKinds,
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
import { ALL, GOOD, OTHERS, WORDS, isScene, kindsOf } from '../src/components/games/dinopark/jobs/dinoPlan.js';
import { JOB_SAY, PARK_LINES, bring, iWant, wants } from '../src/components/games/dinopark/parkSay.js';
import { wayFor } from '../src/components/games/dinopark/parkWay.js';
import { WONDERS, WONDER_IDS, besideWonder, nextWonder, roundWonder } from '../src/components/games/dinopark/wonderList.js';
import { EDGE, LANDS, WAYS, landAt } from '../src/components/games/dinopark/parkLands.js';
import {
  GIFTS,
  GIFT_IDS,
  PRIZES,
  TREASURES,
  TREASURE_IDS,
  canDo,
  openTo,
  prizesOf,
  whoCan,
} from '../src/components/games/dinopark/treasureList.js';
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
        assert.equal(save.jobs.length, JOBS);
        assert.deepEqual(
          save.jobs.map((job) => job.do),
          dayKinds({ ...save, jobs: null }, livesHere(save)),
          'the pictures at the top are what comes',
        );
        const of = (kind) => save.jobs.find((job) => job.do === kind);
        check(of('find'), of('feed'), of('dig'), little);
      }
});
const check = (find, feed, dig, little) => {
  if (find) {
    for (const fork of find.forks) {
      assert.equal(fork.filter((id) => id === PARK[find.dino].print).length, 1);
      assert.equal(new Set(fork).size, little ? 2 : 3);
    }
    assert.equal(find.shadows.filter((id) => id === find.dino).length, 1);
    assert.equal(new Set(find.shadows).size, little ? 2 : 3);
    assert.ok(!(find.shadows.includes('trex') && find.shadows.includes('babyrex') && ['trex', 'babyrex'].includes(find.dino)));
  }
  if (feed) {
    assert.deepEqual([...feed.foods].sort(), [...FOODS].sort());
    assert.ok(feed.have >= 0 && feed.want - feed.have >= 2 && feed.want <= (little ? 4 : 10));
    assert.ok(PARK_LINES.includes(feed.have ? wants(feed.have, feed.want) : iWant(feed.want)));
    for (let n = 1; n <= feed.want; n += 1) assert.ok(PARK_LINES.includes(bring(PARK[feed.dino].food, n)));
  }
  if (dig) {
    assert.equal(new Set(dig.steps.map(({ bone }) => bone)).size, little ? 3 : 5);
    dig.steps.forEach(({ bone, cards }, i) => {
      assert.equal(new Set(cards).size, little ? 2 : 3);
      assert.equal(cards.filter((id) => id === `${dig.dino}-${bone}`).length, 1);
      // A bone that already lies in its place is never offered again.
      const laid = dig.steps.slice(0, i).map((one) => `${dig.dino}-${one.bone}`);
      assert.ok(!cards.some((id) => laid.includes(id)));
    });
  }
};

test('No job comes back on the next day, and all seven come by', () => {
  for (const [away, kinds] of [
    [true, OTHERS],
    [false, ALL],
  ]) {
    let last = [];
    const seen = new Set();
    for (let day = 1; day <= 300; day += 1) {
      const now = kindsOf(day, away, JOBS);
      assert.equal(new Set(now).size, JOBS);
      if (away) assert.equal(now[0], 'find');
      const turn = away ? now.slice(1) : now;
      turn.forEach((kind) => assert.ok(!last.includes(kind), `day ${day} ${kind}`));
      turn.forEach((kind) => day <= 5 && seen.add(kind));
      last = turn;
    }
    kinds.forEach((kind) => assert.ok(seen.has(kind), `${kind} in the first five days`));
  }
});

test('The new jobs can always be solved', () => {
  Object.values(JOB_SAY).forEach((line) => assert.ok(PARK_LINES.includes(line)));
  for (const little of [true, false])
    for (const level of [0, 1, 2])
      for (const { ride, jobs } of days(little, level, 200))
        for (const job of jobs.filter((one) => GOOD[one.do])) {
          assert.ok(ORDER.includes(job.dino) && job.dino !== ride, job.do);
          assert.ok(GOOD[job.do](job), JSON.stringify(job));
          if (job.do === 'eggs') {
            job.eggs.forEach((id, i) => assert.notEqual(id, job.nests[i], 'no egg lies in front of its own nest'));
            if (!little) job.nests.forEach((n) => assert.ok(WORDS[n]));
          }
          if (job.do === 'bridge')
            job.laid.forEach((n) => assert.equal(job.logs.filter((log) => log === job.long - n).length, 1));
          if (job.do === 'line') {
            assert.ok(
              job.sizes.some((one, i) => i && one < job.sizes[i - 1]),
              'not in order yet',
            );
            if (little) assert.ok(job.sizes.length === 3 && !job.down);
          }
          if (job.do === 'babies') assert.equal(job.tags === null, little);
        }
  // A saved day with a job that makes no sense starts again.
  const save = startDay({ ...newPark(), day: 1 }, FIRST, {});
  assert.deepEqual(mendPark(save), save);
  const at = save.jobs.findIndex((job) => isScene(job.do));
  assert.ok(at > 0);
  const torn = { ...save, jobs: save.jobs.map((job, i) => (i === at ? { do: job.do, dino: job.dino } : job)) };
  assert.equal(mendPark(torn).jobs, null);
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
      if (GOOD[day.jobs[at].do]) continue; // the short jobs simply begin again
      const kept = mendPark(JSON.parse(JSON.stringify(keepPart(day, 1))));
      assert.equal(kept.jobs[at].part, 1);
      assert.equal(kept.jobs.filter(({ part }) => part).length, 1);
      // A number that cannot be is left out, and the day itself stays.
      for (const bad of [0, 99, -1, 1.5, 'x']) assert.equal(mendPark(keepPart(day, bad)).jobs[at].part, undefined);
    }
});

test('What he had done in a new job is kept, and nonsense is not', () => {
  const at = (kind, little = false) => {
    for (let day = 1; ; day += 1) {
      const save = startDay({ ...newPark(), day, friends: ORDER.slice(0, 6) }, ORDER.slice(0, 6), { little }),
        i = save.jobs.findIndex((job) => job.do === kind);
      if (i >= 0) return { ...save, at: i };
    }
  };
  const back = (save, part) => mendPark(JSON.parse(JSON.stringify(keepPart(save, part)))).jobs[save.at].part;
  const eggs = at('eggs'),
    [a, b] = eggs.jobs[eggs.at].nests;
  assert.deepEqual(back(eggs, { safe: [a, b], open: [a] }), { safe: [a, b], open: [a] });
  assert.equal(back(eggs, { safe: [a], open: [b] }), undefined);
  assert.equal(back(eggs, { safe: [a, a], open: [] }), undefined);
  assert.equal(back(eggs, 2), undefined);
  for (const [kind, good, bad] of [
    ['bridge', 2, 3],
    ['line', 3, 4],
    ['babies', 4, 5],
  ]) {
    assert.equal(back(at(kind), good), good, kind);
    assert.equal(back(at(kind), bad), undefined, kind);
    assert.equal(back(at(kind), { safe: [], open: [] }), undefined, kind);
  }
});

test('There is always one more thing to find, until he has found them all', () => {
  assert.equal(new Set(WONDER_IDS).size, WONDERS.length);
  const found = [];
  let [x, z] = [-15, 13];
  while (found.length < WONDERS.length) {
    const next = nextWonder(found, x, z);
    assert.ok(next && !found.includes(next.id));
    const far = (one) => Math.hypot(one.at[0] - x, one.at[1] - z);
    for (const one of WONDERS) if (!found.includes(one.id)) assert.ok(far(next) <= far(one));
    found.push(next.id);
    [x, z] = next.at;
  }
  assert.equal(nextWonder(found, x, z), null);
});

test('No wonder stands in the way of another one or of a job', () => {
  const jobs = [
    [0, 0, 16], // home
    [34, 15, 12], // the hungry one, and the babies round it
    [60, -1, 12], // the bones
    [58, -36, 12], // the glade
    [22, -14, 10], // where the footprints part first
  ];
  const places = [...WONDERS, ...TREASURES];
  for (const { id, at, near } of places) {
    for (const [x, z, r] of jobs) assert.ok(Math.hypot(at[0] - x, at[1] - z) > near + r, `${id} at ${x},${z}`);
    for (const other of places)
      if (other.id !== id)
        assert.ok(Math.hypot(at[0] - other.at[0], at[1] - other.at[1]) > near + other.near, `${id}, ${other.id}`);
  }
});

test('What he found is kept, in the save of today and of a save from before', () => {
  assert.deepEqual(mendPark({ ...newPark(), wonders: ['lava', 'pond', 'lava', 'castle', 7] }).wonders.toSorted(), [
    'lava',
    'pond',
  ]);
  const { wonders: _, ...old } = newPark();
  assert.deepEqual(mendPark({ ...old, day: 9 }).wonders, []);
  assert.equal(mendPark({ ...old, day: 9 }).day, 9);
  assert.deepEqual(mendPark({ ...newPark(), wonders: 'lava' }).wonders, []);
});

test('The arrow brings a lost child back to the footprints, and never gives the answer away', () => {
  const at = [22, -14],
    leg = (dx, more) => ({ from: at, to: [22 + dx, -27], fork: 0, gone: 0, ...more }),
    legs = [{ from: [22, 3], to: at, fork: -1, gone: 0 }, leg(-14), leg(14, { right: true })];
  // Where the trails part he looks for himself.
  assert.equal(wayFor(legs, at, 22, -12), null);
  assert.equal(wayFor(legs, at, 22, -20), null);
  // On his way there, and from anywhere else, it points to that place.
  for (const [x, z] of [
    [22, 3],
    [-40, 30],
    [95, -60],
    [22, -45],
  ])
    assert.deepEqual(wayFor(legs, at, x, z), at);
  // Along a trail it goes with him, whether that one is right or not.
  assert.deepEqual(wayFor(legs, at, 11, -24), [8, -27]);
  assert.deepEqual(wayFor(legs, at, 33, -24), [36, -27]);
  // A trail that turned out wrong is no way any more.
  legs[1].done = true;
  assert.deepEqual(wayFor(legs, at, 11, -24), at);
});

test('he can ride round every wonder, but never behind a tall one where nobody sees him', () => {
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)),
    spot = ({ at: [x, z] }, i) => [
      clamp(x + Math.sin((i * Math.PI) / 8) * 20, EDGE[0], EDGE[1]),
      clamp(z + Math.cos((i * Math.PI) / 8) * 20, EDGE[2], EDGE[3]),
    ],
    places = [...WONDERS, ...TREASURES],
    free = ([x, z]) => places.every((one) => besideWonder(one, x, z).far >= one.near - 2.5);
  for (const one of places)
    for (let i = 0; i < 16; i += 1)
      for (let j = 0; j < 16; j += 1) {
        const [from, to] = [spot(one, i), spot(one, j)];
        if (i === j || !free(from) || !free(to)) continue;
        const rider = { x: from[0], z: from[1], to, speed: 9.5 };
        let steps = 0;
        for (; steps < 900; steps += 1) {
          const [dx, dz] = [to[0] - rider.x, to[1] - rider.z],
            far = Math.hypot(dx, dz);
          if (far < 1) break;
          rider.x += (dx / far) * (9.5 / 60);
          rider.z += (dz / far) * (9.5 / 60);
          for (const each of places) roundWonder(each, rider, 1 / 60);
        }
        assert.ok(steps < 900, `${one.id}: stuck between ${from} and ${to}`);
      }
  const fall = WONDERS.find(({ id }) => id === 'waterfall'),
    behind = { x: -50, z: -61, to: null, speed: 0 };
  roundWonder(fall, behind, 1 / 60);
  assert.ok(besideWonder(fall, behind.x, behind.z).far > 8);
});

test('Every treasure can be got by one kind of dinosaur, and the others on the cards surely cannot', () => {
  assert.equal(new Set(TREASURE_IDS).size, 12);
  assert.equal(new Set(PRIZES).size, 12);
  for (const gift of GIFT_IDS) assert.ok(TREASURES.filter((one) => one.gift === gift).length >= 2, gift);
  for (const gift of GIFT_IDS)
    for (const little of [true, false])
      for (const lost of [null, ...ORDER])
        for (let i = 0; i < 30; i += 1) {
          const cards = whoCan(gift, { little, lost });
          if (!cards) {
            assert.deepEqual(GIFTS[gift].can, [lost]);
            break;
          }
          assert.equal(cards.length, little ? 2 : 3);
          assert.equal(new Set(cards).size, cards.length);
          assert.ok(!cards.includes(lost));
          assert.equal(cards.filter((id) => canDo(gift, id)).length, 1);
          assert.ok(cards.every((id) => !GIFTS[gift].maybe.includes(id)));
        }
});

test('The arrow leads to every wonder and treasure, but not to one that nobody can get today', () => {
  const found = [],
    got = [];
  let [x, z] = [-13, 14];
  for (let i = 0; i < WONDERS.length + TREASURES.length; i += 1) {
    const next = nextWonder(found, x, z, openTo(got, null));
    (TREASURE_IDS.includes(next.id) ? got : found).push(next.id);
    [x, z] = next.at;
  }
  assert.equal(got.length, 12);
  assert.equal(nextWonder(found, x, z, openTo(got, null)), null);
  assert.ok(openTo([], 'ptero').every(({ gift }) => gift !== 'fly'));
  assert.ok(openTo([], 'trike').some(({ gift }) => gift === 'smash'));
});

test('Treasures are kept in the save, and a save from before has none', () => {
  const { treasures: _, ...old } = newPark();
  assert.deepEqual(mendPark({ ...old, day: 9, wonders: ['mud'] }).treasures, []);
  assert.deepEqual(mendPark({ ...old, day: 9, wonders: ['mud'] }).wonders, ['mud']);
  assert.deepEqual(mendPark({ ...newPark(), treasures: ['rockash', 'gold', 'rockash', 3] }).treasures, ['rockash']);
  assert.deepEqual(mendPark({ ...newPark(), treasures: 'rockash' }).treasures, []);
  assert.deepEqual(prizesOf(['rockash']), ['statue']);
});

test('Every land can be ridden to, and the ways do not run through the footprint job', () => {
  for (const land of LANDS) {
    const seen = [];
    for (let x = EDGE[0]; x <= EDGE[1]; x += 3)
      for (let z = EDGE[2]; z <= EDGE[3]; z += 3) if (landAt(x, z) === land) seen.push([x, z]);
    assert.ok(seen.length > 25, land.id);
  }
  assert.equal(landAt(0, 0).id, 'meadow');
  for (const [x, z] of WAYS.flat()) assert.ok(!(x > -4 && x < 60 && z < 8 && z > -60), `${x},${z}`);
});
