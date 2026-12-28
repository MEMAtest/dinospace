import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CAMP,
  COLOURS,
  MISSIONS,
  NAMES,
  PARTS,
  SKY,
  TOP,
  goodSkill,
  learn,
  missionOf,
  newSkill,
  planMission,
  shine,
} from '../src/components/games/space/camp/campPlan.js';
import { CAMP_LINES, aloudNumber, asks, findNumber, itIs, needs, word } from '../src/components/games/space/camp/campWords.js';
import { MAP, finishTrip, newLog, planTrip, validLog } from '../src/components/games/space/spacePlan.js';
import { SPOKEN_LINES } from '../src/data/spokenLines.js';

const every = (kind, look) => {
  for (const little of [true, false])
    for (let level = 0; level <= TOP; level += 1)
      for (let seed = 1; seed <= 500; seed += 1) look(planMission(kind, { little, level, seed })[kind], { little, level, seed });
};
const different = (list) => assert.equal(new Set(list).size, list.length, JSON.stringify(list));
const spoken = (line) => assert.ok(CAMP_LINES.includes(line) && SPOKEN_LINES.includes(line), line);

test('the first trip is the old one, then every other trip meets the aliens, each time in another way', () => {
  assert.equal(missionOf({ trips: 0 }), null);
  const met = [];
  for (let trips = 0; trips < 400; trips += 1) if (missionOf({ trips })) met.push([trips, missionOf({ trips })]);
  assert.equal(met.length, 200);
  met.forEach(([trips, kind], i) => {
    assert.equal(trips % 2, 1);
    assert.ok(MISSIONS.includes(kind));
    if (i) assert.notEqual(kind, met[i - 1][1]);
  });
  different(met.slice(0, 4).map(([, kind]) => kind));
});

test('make: just one plate is right, and what is asked for can be said', () => {
  every('make', (friends, { little }) => {
    assert.equal(friends.length, little ? 1 : 2);
    friends.forEach(({ colour, steps }) => {
      assert.ok(COLOURS.includes(colour));
      assert.deepEqual(steps.map((one) => one.part), PARTS); // prettier-ignore
      steps.forEach(({ part, have, want, choices }) => {
        assert.equal(choices.length, 3);
        different(choices);
        assert.equal(choices.filter((n) => have + n === want).length, 1);
        assert.ok(want >= 1 && want <= 10 && have >= 0 && choices.every((n) => n > 0));
        if (little) assert.equal(have, 0);
        if (!little && part === 'legs') assert.ok(choices.every((n) => n % 2 === 0));
        spoken(needs(want, part));
      });
    });
  });
});

test('dots: the numbers go on evenly, every star has one, and every one has a voice', () => {
  every('dots', (pictures, { little }) => {
    assert.equal(pictures.length, 2);
    different(pictures.map((one) => one.id));
    pictures.forEach(({ id, numbers }) => {
      assert.equal(numbers.length, SKY[id].length);
      different(numbers);
      const by = numbers[1] - numbers[0];
      numbers.forEach((n, i) => {
        assert.ok(n > 0 && n <= 100);
        if (i) assert.equal(n - numbers[i - 1], by);
        spoken(findNumber(n));
        if (little) spoken(aloudNumber(n));
      });
      if (little) assert.equal(numbers[0], 1);
      spoken(itIs(id));
    });
  });
});
test('the stars of a picture never lie on top of each other', () => {
  Object.entries(SKY).forEach(([id, spots]) =>
    spots.forEach(([x, y], i) => {
      assert.ok(Math.abs(x) <= 1 && Math.abs(y) <= 1);
      spots.slice(i + 1).forEach(([u, v]) => assert.ok(Math.hypot(x - u, y - v) >= 0.39, `${id} ${i}`));
    }),
  );
});

test('light: dark at first, and there is a way to light the crystal', () => {
  const most = { true: 0, false: 0 };
  every('light', (puzzles, { little }) => {
    assert.equal(puzzles.length, 3);
    puzzles.forEach((one) => {
      const { wide, high, mirrors, goal, right, start } = one;
      assert.equal(shine(one, start).lit, false);
      assert.equal(shine(one, right).lit, true);
      assert.equal(mirrors.length, right.length);
      different([...mirrors, goal].map(({ x, y }) => `${x},${y}`));
      [...mirrors, goal].forEach(({ x, y }) => assert.ok(x >= 0 && x < wide && y >= 0 && y < high));
      most[little] = Math.max(most[little], mirrors.length);
    });
    assert.ok(puzzles.every((one) => one.wide === puzzles[0].wide && one.high === puzzles[0].high));
  });
  assert.ok(most.true <= 3 && most.false <= 6);
});

test('who: there is only one answer', () => {
  every('who', ({ all, asks: list }, { little }) => {
    different(all.map((one) => one.colour));
    assert.equal(list.length, 3);
    list.forEach(({ i, by }, n) => {
      const one = all[i];
      spoken(asks(one, by));
      if (n) assert.notEqual(i, list[n - 1].i);
      if (little) {
        assert.equal(one.name, null);
        const same = {
          colour: (a) => a.colour === one.colour,
          eyes: (a) => a.eyes === one.eyes,
          biggest: (a) => a.big >= one.big,
          smallest: (a) => a.big <= one.big,
        }[by];
        assert.equal(all.filter(same).length, 1, by);
      } else {
        assert.equal(by, 'name');
        assert.equal(all.filter((a) => a.name === one.name).length, 1);
      }
    });
    if (!little) different(list.map(({ i }) => i));
  });
  assert.ok(NAMES.flat().every((set) => set.length >= 4));
});

test('a trip to the aliens fits into the old trip and the old save', () => {
  let log = newLog();
  for (let i = 0; i < 40; i += 1) {
    const id = MAP[i % 9],
      p = planTrip(log, id, i % 2 === 0);
    if (missionOf(log)) {
      assert.equal(p.job, 'camp');
      assert.deepEqual(p.items, [{ i: 0, at: [...CAMP] }]);
      assert.equal(p.machineAt, null);
      p.finds.forEach(({ at }) => assert.ok(Math.hypot(at[0] - CAMP[0], at[1] - CAMP[1]) > 7.7, id));
    } else assert.equal(p.camp, undefined);
    log = finishTrip(log, id, [], missionOf(log) ? 0 : null);
    assert.ok(validLog(log));
  }
  assert.equal(log.skill.level, TOP);
  assert.ok(validLog(newLog()));
  assert.ok(!validLog({ ...newLog(), skill: { level: 9, streak: 0 } }));
});
test('it gets harder and easier, one step at a time', () => {
  let skill = newSkill();
  skill = learn(learn(skill, 0), 0);
  assert.equal(skill.level, 1);
  skill = learn(learn(skill, 9), 9);
  assert.equal(skill.level, 0);
  assert.ok(goodSkill(learn(skill, 3)));
});
test('numbers in words', () => {
  assert.deepEqual([1, 14, 20, 25, 70, 100].map(word), ['one', 'fourteen', 'twenty', 'twenty-five', 'seventy', 'one hundred']); // prettier-ignore
  CAMP_LINES.forEach((line) => assert.ok(!/undefined|NaN/.test(line), line));
});
