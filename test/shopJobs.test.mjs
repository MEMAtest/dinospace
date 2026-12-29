import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync, readFileSync } from 'node:fs';
import { GOODS, LITTLE_LEVELS, BIG_LEVELS, SHOPS, perDay } from '../src/components/little/games/shop/shopPlan.js';
import { dayDone, newShop, validShop } from '../src/components/little/games/shop/shopStore.js';
import { GIVEN, JOBS, LAYERS, PAPER, isJob, jobDone, jobKind, jobLevel, planJob } from '../src/components/little/games/shop/jobs/jobPlan.js';
import { JOB_LINES, JOB_NAMES, JOB_SAY } from '../src/components/little/games/shop/jobs/jobWords.js';
import { SPOKEN_LINES } from '../src/data/spokenLines.js';

const saves = function* (big, many = 1500) {
  for (let n = 0; n < many; n += 1) {
    const shop = SHOPS[n % SHOPS.length],
      open = SHOPS.slice(0, (n % SHOPS.length) + 1),
      each = (v) => Object.fromEntries(open.map((id) => [id, v]));
    yield {
      ...newShop(big),
      shop,
      open,
      stock: each(big ? 4 + (n % 3) : 3 + (n % 4)),
      decor: each([]),
      paint: each(0),
      day: 2 + (n % 120),
      today: n % 2 ? 1 : 3,
      served: n,
      level: n % (big ? BIG_LEVELS : LITTLE_LEVELS).length,
    };
  }
};

test('the first day has only customers, and after that every other visit is a job', () => {
  for (const big of [true, false]) {
    for (let today = 0; today < perDay(1, big); today += 1) assert.equal(isJob({ day: 1, today }), false);
    for (let day = 2; day < 40; day += 1) {
      const jobs = Array.from({ length: perDay(day, big) }, (_, today) => isJob({ day, today })).filter(Boolean).length;
      assert.equal(jobs, 2);
      assert.equal(isJob({ day, today: 0 }), false);
    }
  }
});

test('all the jobs take turns, and three in a row are never the same', () => {
  const line = [];
  for (let day = 2; day < 60; day += 1) for (const today of [1, 3]) line.push(jobKind({ day, today }));
  assert.deepEqual([...new Set(line.slice(0, JOBS.length))].sort(), [...JOBS].sort());
  line.forEach((kind, i) => i > 1 && assert.equal(new Set([kind, line[i - 1], line[i - 2]]).size, 3));
});

test('the same place always gives the same job, and finishing it moves the day on and nothing else', () => {
  for (const big of [true, false])
    for (const save of saves(big, 300)) {
      assert.ok(validShop(save, big));
      assert.deepEqual(planJob(save, big), planJob(save, big));
      const after = jobDone(save);
      assert.ok(validShop(after, big));
      assert.deepEqual(
        [after.level, after.atLevel, after.streak, after.till],
        [save.level, save.atLevel, save.streak, save.till],
      );
      assert.equal(after.today, save.today + 1);
    }
  assert.equal(dayDone(jobDone({ ...newShop(false), day: 2, today: 3 }), false), true);
  assert.deepEqual(
    BIG_LEVELS.map((_, i) => jobLevel(i)),
    [0, 0, 0, 1, 1, 1, 2, 2, 2, 2],
  );
});

test('the scales can always be made level, and never are at the start', () => {
  for (const save of saves(false)) {
    const { plan: p } = planJob(save, false, 'scales');
    assert.ok(p.there !== p.side && p.have >= p.side && p.have >= p.there && p.have <= 6 && p.side >= 2);
  }
  for (const save of saves(true)) {
    const { plan: p } = planJob(save, true, 'scales'),
      left = p.side - p.there;
    assert.ok(p.side <= 20 && p.there >= 1 && left >= 2);
    assert.equal(new Set(p.blocks).size, p.blocks.length);
    assert.ok(p.blocks.every((n) => n >= 1 && n <= 10 && n !== left));
    assert.ok(p.blocks.some((a, i) => p.blocks.some((b, j) => i < j && a + b === left)));
  }
});

test('everything on the shelf has its place, and is not there yet', () => {
  for (const save of saves(false)) {
    const { places, box } = planJob(save, false, 'shelf').plan;
    assert.equal(new Set(places).size, 3);
    assert.deepEqual([...box].sort(), [...places, ...places].sort());
    assert.ok(places.every((id) => GOODS[save.shop].slice(0, save.stock[save.shop]).includes(id)));
  }
  for (const save of saves(true)) {
    const { places, box } = planJob(save, true, 'shelf').plan;
    places.forEach((cost, i) => assert.ok(Number.isInteger(cost) && cost > 0 && (!i || cost > places[i - 1])));
    assert.deepEqual(
      box.map(({ cost }) => cost).sort((a, b) => a - b),
      places,
    );
    assert.notDeepEqual(
      box.map(({ cost }) => cost),
      places,
    );
    assert.equal(new Set(box.map(({ good }) => good)).size, box.length);
  }
});

test('the present can be made with what lies there', () => {
  for (const big of [true, false])
    for (const save of saves(big)) {
      const { want, choices, hide } = planJob(save, big, 'gift').plan;
      for (const part of ['paper', 'bow', 'shape']) {
        assert.ok(choices[part].includes(want[part]));
        assert.equal(new Set(choices[part]).size, choices[part].length);
      }
      assert.notEqual(want.paper, want.bow);
      assert.equal(hide, big);
    }
});

test('party bags always come out even', () => {
  for (const big of [true, false])
    for (const save of saves(big)) {
      const { n, each, good } = planJob(save, big, 'bags').plan;
      assert.ok(n >= 2 && n <= 4 && each >= 1 && each <= 5 && n * each >= 3 && n * each <= 16, `${n} x ${each}`);
      assert.ok(GOODS[save.shop].includes(good));
    }
});

test('what Askia copies can be made, and never has the same layer twice running', () => {
  for (const save of saves(false)) {
    const { want, given, choices } = planJob(save, false, 'make').plan;
    assert.equal(given, 0);
    assert.ok(want.length >= 3 && want.length <= 4 && choices.length === 3 && new Set(choices).size === 3);
    want.forEach((id, i) => assert.ok(choices.includes(id) && PAPER.includes(id) && id !== want[i - 1]));
  }
});

test('Amari sees enough of the pattern to know how it goes on', () => {
  const seen = [new Set(), new Set(), new Set()];
  for (const save of saves(true)) {
    const { want, given, choices } = planJob(save, true, 'make').plan;
    assert.equal(want.length, LAYERS);
    assert.equal(given, GIVEN);
    assert.ok(want.every((id) => choices.includes(id)) && new Set(choices).size === 3);
    // It repeats after two, three or four layers, and he has seen all of it once and the start of it again.
    const part = [2, 3, 4].find((n) => want.every((id, i) => i < n || id === want[i - n]));
    assert.ok(part && part < given, want.join());
    seen[jobLevel(save.level)].add(want.map((id) => want.indexOf(id)).join(''));
  }
  seen.forEach((set) => assert.ok(set.size >= 2));
});

test('every job has a name and everything that is said is recorded', () => {
  assert.deepEqual(Object.keys(JOB_NAMES).sort(), [...JOBS].sort());
  for (const line of JOB_LINES) assert.ok(SPOKEN_LINES.includes(line), line);
  assert.ok(Object.values(JOB_SAY).every((line) => line.length < 90));
});

test('no file of the jobs is long, and none starts by itself', () => {
  for (const name of [
    'jobPlan.js',
    'jobRoom.js',
    'jobWords.js',
    'useShopJob.js',
    'scales.js',
    'shelf.js',
    'gift.js',
    'bags.js',
    'make.js',
  ]) {
    const path = new URL(`../src/components/little/games/shop/jobs/${name}`, import.meta.url);
    assert.ok(existsSync(path));
    const text = readFileSync(path, 'utf8');
    assert.ok(text.split('\n').length < 400, name);
    if (name === 'useShopJob.js') assert.equal(text.match(/job\.step\(\)/g).length, 1); // only his own key press
  }
});

test('The right number of a party bag stands at every place, and is always there', () => {
  const seen = { 0: new Set(), 3: new Set(), 9: new Set() };
  for (const level of [0, 3, 9])
    for (let served = 0; served < 300; served += 1) {
      const { plan } = planJob({ ...newShop(true), level, served, day: 2 + (served % 40), today: 1 }, true, 'bags'),
        low = Math.max(1, plan.each - plan.place);
      assert.ok([low, low + 1, low + 2].includes(plan.each));
      seen[level].add(plan.each - low);
    }
  for (const level of [0, 3, 9]) assert.equal(seen[level].size, 3, `level ${level}`);
});
