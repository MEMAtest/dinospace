import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { ALL_WORDS, KINDS, factsOf, kindOf, mendGarage, newGarage } from '../src/components/games/garage/garagePlan.js';
import {
  JOBS,
  ROUNDS,
  TOP,
  WAYS,
  countOf,
  finishJob,
  jobOf,
  placesOf,
  planJob,
} from '../src/components/games/garage/jobs/jobPlan.js';
import { FOODS } from '../src/components/games/garage/jobs/foodModels.js';
import { PLACES } from '../src/components/games/garage/jobs/townModels.js';
import { JOB_LINES, JOB_PIC, de, teach } from '../src/components/games/garage/jobs/jobWords.js';
import { SPOKEN_LINES } from '../src/data/spokenLines.js';

const some = Object.fromEntries('Rot Blau Eins Zwei Drei Hund Katze Banane Pizza Haus'.split(' ').map((word) => [word, 2]));
const every = (kind, look) => {
  for (const words of [{}, some, Object.fromEntries(ALL_WORDS.map((word, i) => [word, 1 + (i % 4)]))])
    for (const little of [true, false])
      for (let level = 0; level <= TOP; level += 1)
        for (let seed = 1; seed <= 200; seed += 1) {
          const { rounds } = planJob(kind, { little, level, seed, words });
          assert.equal(rounds.length, ROUNDS);
          rounds.forEach((round) => look(round, { little, level, words, rounds }));
        }
};
const different = (list) => assert.equal(new Set(list).size, list.length, JSON.stringify(list));

test('the four jobs take turns', () => {
  for (let n = 0; n < 60; n += 1) assert.notEqual(jobOf(n), jobOf(n + 1));
  assert.deepEqual([...new Set(Array.from({ length: 8 }, (_, n) => jobOf(n)))].sort(), [...JOBS].sort());
  JOBS.forEach((job) => assert.ok(JOB_PIC[job]));
});

test('load: the right food is there, and it fits on the lorry', () => {
  assert.deepEqual([...FOODS].sort(), Object.keys(KINDS.food).sort());
  every('load', ({ orders, crates, stops }, { little }) => {
    different(crates);
    different(orders.map(({ food }) => food));
    assert.equal(stops, !little);
    orders.forEach(({ food, number }) => {
      assert.ok(crates.includes(food));
      assert.equal(kindOf(number), 'number');
    });
    const all = orders.reduce((sum, { number }) => sum + countOf(number), 0);
    assert.ok(all >= 1 && all <= (little ? 5 : 10), String(all));
  });
});

test('drive: the way never crosses itself, and the right way is always open', () => {
  assert.deepEqual([...PLACES].sort(), Object.keys(KINDS.place).sort());
  assert.deepEqual(placesOf(['Geradeaus', 'Links', 'Links']), [[0, 0], [0, -1], [-1, -1], [-1, 0]]); // prettier-ignore
  assert.deepEqual(placesOf(['Rechts']), [[0, 0], [1, 0]]); // prettier-ignore
  every('drive', ({ to, ways, open, at }, { little, level }) => {
    assert.equal(kindOf(to), 'place');
    different([[0, 1], ...placesOf(ways)].map(String));
    placesOf(ways).forEach(([x, z]) => assert.ok(Math.abs(x) < 5 && Math.abs(z) < 5));
    ways.forEach((way, i) => {
      assert.ok(open[i].includes(way));
      assert.equal(open[i].length, little && !level ? 2 : 3);
      open[i].forEach((one) => assert.ok(WAYS.includes(one)));
    });
    assert.ok(at >= 1 && ways.length >= at);
  });
});

test('balloons: colours that look alike never hang side by side', () => {
  every('balloons', ({ who, colour, friends, colours }) => {
    different(friends);
    different(colours);
    assert.ok(friends.includes(who) && colours.includes(colour));
    for (const [a, b] of [
      ['Rot', 'Rosa'],
      ['Rot', 'Orange'],
      ['Blau', 'Schwarz'],
      ['Gelb', 'Orange'],
      ['Lila', 'Rosa'],
    ])
      // prettier-ignore
      assert.ok(!(colours.includes(a) && colours.includes(b)));
  });
});

test('call: every number stands there once, and somebody is called', () => {
  every('call', ({ called, at, cars }) => {
    different(cars.map(({ number }) => number));
    different(cars.map(({ colour }) => colour));
    different(called);
    called.forEach((word) => assert.ok(cars.some(({ number }) => number === word)));
    assert.ok(cars.length > called.length && called.length % at === 0);
  });
});

test('he meets only a few new words at once', () => {
  every('balloons', ({ who }, { words, rounds }) => {
    if (Object.keys(words).length !== ALL_WORDS.length) return;
    assert.ok(words[who]);
    different(rounds.map((round) => round.who));
  });
  // Knowing three animals, one more is new.
  const words = { Hund: 2, Katze: 2, Fisch: 2, Rot: 2, Blau: 2, Gelb: 2 };
  const { rounds } = planJob('balloons', { little: true, level: 0, seed: 4, words });
  assert.equal(rounds.filter(({ who }) => !words[who]).length, 1);
});

test('everything that is said has a recording', () => {
  JOB_LINES.forEach((line) => assert.ok(SPOKEN_LINES.includes(line), line));
  for (const word of ALL_WORDS) {
    assert.ok(existsSync(`public${de(word).sound}`), word);
    assert.ok(de(word).words.includes(factsOf(word).en));
    for (const item of teach(word, () => false)) if (typeof item === 'string') assert.ok(SPOKEN_LINES.includes(item), item);
  }
});

test('the save: easy jobs get harder, hard ones easier, and an old save stays good', () => {
  let save = newGarage();
  save = finishJob(finishJob(save, 0, { Rot: true }), 1, { Rot: true });
  assert.equal(save.jobs, 2);
  assert.equal(save.skill, 1);
  assert.equal(save.words.Rot, 2);
  save = finishJob(finishJob(save, 9, { Rot: false }), 9);
  assert.equal(save.skill, 0);
  assert.equal(save.words.Rot, 1);
  assert.deepEqual(mendGarage(JSON.parse(JSON.stringify(save))), save);
  const { jobs, skill, run, ...old } = newGarage();
  assert.deepEqual([jobs, skill, run], [0, 0, 0]);
  assert.deepEqual(mendGarage(old), newGarage());
  assert.equal(mendGarage({ ...save, skill: 9, run: 'x' }).skill, 0);
});
