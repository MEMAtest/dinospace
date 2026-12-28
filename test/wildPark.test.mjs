import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { ANIMALS, FENCE, FOOD_LIST, JOBS, ORDER, finishDay, livingIn, newPark, planDay, readPark, validPark, writePark } from '../src/components/games/wildpark/parkPlan.js';
import { FACT, FOOD_WORD, GROUND_WORD, NAME, NATURE, PARK_LINES, askCount, askFence, askFood, askGround, askShare, askWash, foodSaid, give, groundSaid } from '../src/components/games/wildpark/parkWords.js';
import { BABY, JOB_SAY, askPhoto, hideClue, sumSaid } from '../src/components/games/wildpark/parkWords.js';
import { KINDS, SHAPES, fits, isScene, kindsOf, sumOf } from '../src/components/games/wildpark/jobs/wildPlan.js';
import { FOOD_MODEL, GROUND_PIC } from '../src/components/games/wildpark/parkModels.js';
import { MISSIONS } from '../src/components/games/worldquest/questPlan.js';
import { getFactFinderEntry } from '../src/data/factFinder.js';
import { getOfflineVoiceClip } from '../src/data/offlineVoice.js';

// Every day from an empty park to a full one and beyond, for both boys.
const days = [false, true].flatMap((little) => { let save = newPark(); return Array.from({ length: 40 }, () => { const jobs = planDay(save, {}, little), day = { save, jobs, little }; save = finishDay(save, jobs); return day; }); });
const choice = (list, right) => { assert.equal(list.length, 3); assert.equal(new Set(list).size, 3); assert.equal(list.filter((one) => one === right).length, 1); };

test('every day has three jobs, each with exactly one right answer', () => {
  for (const { save, jobs, little } of days) {
    assert.equal(jobs.length, JOBS); assert.deepEqual(planDay(save, {}, little), jobs, 'the same day always has the same jobs'); const lives = livingIn(save, []);
    for (const job of jobs) {
      const a = ANIMALS[job.id]; if (job.kind !== 'home') assert.ok(lives.includes(job.id) || livingIn(save, jobs).includes(job.id) || jobs.some((one) => one.kind === 'home' && one.id === job.id), job.id);
      if (job.kind === 'home') { assert.ok(!save.homes.includes(job.id)); choice(job.grounds, a.ground); assert.ok(job.gaps > 0 && job.gaps <= FENCE); if (job.choices) choice(job.choices, job.gaps); }
      if (job.kind === 'feed') { choice(job.foods, a.food); assert.ok(job.n > 0 && job.n <= 12); if (job.each) { assert.equal(job.n, job.each * a.herd.length); choice(job.choices, job.n); } }
      if (job.kind === 'count') choice(job.choices, job.n);
      if (little) { assert.ok(!(job.kind === 'home' || job.kind === 'feed') || !job.choices, 'Askia has no sums'); if (job.kind === 'feed' || job.kind === 'count') assert.ok(job.n <= 4); }
    }
  }
});
test('no kind of job comes back the next day, and all seven come by', () => {
  let last = [];
  for (let day = 1; day <= 300; day += 1) {
    const now = kindsOf(day, day > 10 ? 3 : 2);
    assert.equal(new Set(now).size, now.length, `day ${day}`);
    now.forEach((kind) => assert.ok(KINDS.includes(kind) && !last.includes(kind), `day ${day} ${kind}`));
    last = now;
  }
  const seen = new Set(days.slice(0, 12).flatMap(({ jobs }) => jobs.map(({ kind }) => kind)));
  KINDS.forEach((kind) => assert.ok(seen.has(kind), kind));
});
test('the new jobs can always be solved, and everything in them can be heard', () => {
  const heard = (line) => assert.ok(getOfflineVoiceClip(line, 'en-US'), line);
  Object.values(JOB_SAY).forEach(heard);
  for (const level of [0, 1, 2, 3]) for (const { save, little } of days) for (const job of planDay({ ...save, level: little ? 0 : level }, {}, little).filter(({ kind }) => isScene(kind))) {
    assert.ok(fits(job.kind, { ...ANIMALS[job.id], id: job.id }), `${job.kind} ${job.id}`);
    if (job.kind === 'hide') {
      assert.equal(new Set(job.places.map(({ what, size }) => what + size)).size, job.places.length);
      assert.equal(new Set(job.rounds.map(({ at }) => at)).size, job.rounds.length);
      for (const { at, clue } of job.rounds) {
        const is = job.places[at];
        hideClue(is, clue).forEach(heard);
        if (clue === 'what') assert.equal(job.places.filter(({ what }) => what === is.what).length, 1, 'only one of these');
      }
    }
    if (job.kind === 'photo') {
      assert.equal(new Set(job.groups).size, job.groups.length);
      for (const ask of job.asks) { assert.ok(job.groups.includes(ask.n)); if (ask.sum) assert.equal(sumOf(ask.sum), ask.n); if (little) assert.equal(ask.sum, null); heard(askPhoto(ask)); }
    }
    if (job.kind === 'family') {
      assert.deepEqual([...job.babies].sort(), [...job.who].sort());
      job.who.forEach((id, i) => { assert.notEqual(job.babies[i], id, 'nobody starts at home'); heard(BABY[id]); });
    }
    if (job.kind === 'vet') {
      assert.equal(new Set(job.spots.map(({ is }) => is)).size, job.spots.length);
      for (const { is, sum } of job.spots) if (little) assert.ok(SHAPES.includes(is) && !sum); else { assert.equal(sumOf(sum), is); assert.ok(Math.max(sum[0], sum[2]) <= 10); heard(sumSaid(sum)); }
    }
  }
});
test('the park fills up with all twelve animals and keeps going', () => { const last = days[39].save; assert.deepEqual([...last.homes].sort(), [...ORDER].sort()); assert.ok(days.every(({ save }) => validPark(save))); });
test('an animal he helped in World Quest comes to live there first', () => { const save = { ...newPark(), homes: ['zebra', 'giraffe', 'elephant'] }, home = planDay(save, { turtle: true }).find(({ kind }) => kind === 'home'); assert.equal(home?.id, 'turtle'); });
test('every helped link is a real World Quest mission', () => { const ids = new Set(Object.values(MISSIONS).flatMap((one) => (Array.isArray(one) ? one.map(({ id }) => id) : one.id ?? []))); for (const { helped, id } of Object.values(ANIMALS)) helped.forEach((one) => assert.ok(ids.has(one), `${id}: ${one}`)); });
test('no wrong card is ever something the animal could live on or eat', () => { for (const a of Object.values(ANIMALS)) { assert.ok(!a.not.includes(a.ground)); assert.ok(!a.notFood.includes(a.food)); [a.food, ...a.notFood].forEach((one) => assert.ok(FOOD_LIST.includes(one) && FOOD_MODEL[one] && FOOD_WORD[one])); [a.ground, ...a.not].forEach((one) => assert.ok(GROUND_PIC[one] && GROUND_WORD[one])); assert.ok(NAME[a.id] && FACT[a.id].length === 3); } });
test('everything he can hear is recorded', () => {
  PARK_LINES.forEach((line) => assert.ok(getOfflineVoiceClip(line, 'en-US'), line)); const said = new Set(PARK_LINES);
  for (const { jobs } of days) for (const job of jobs) { const a = ANIMALS[job.id], lines = job.kind === 'home' ? [askGround(job.id), groundSaid(a.ground), ...(job.choices ? [askFence(FENCE - job.gaps)] : [])] : job.kind === 'feed' ? [askFood(job.id), foodSaid(job.id), give(job.n), ...(job.each ? [askShare(a.herd.length, job.each)] : [])] : job.kind === 'count' ? [askCount(job.id)] : [askWash(job.id)]; lines.forEach((line) => assert.ok(said.has(line), line)); }
});
test('the nature hut has a picture for every page', () => NATURE.forEach(({ id }) => { const entry = getFactFinderEntry(id); assert.ok(entry, id); const { src } = entry.image; assert.ok(existsSync(src.startsWith('file:') ? new URL(src) : `public${src}`), src); }));
test('damaged saves start again safely', () => {
  const box = new Map(), storage = { getItem: (id) => box.get(id) ?? null, setItem: (id, v) => box.set(id, v) };
  for (const bad of ['{', 'null', '[]', '{"version":1}', JSON.stringify({ ...newPark(), homes: ['unicorn'] }), JSON.stringify({ ...newPark(), at: 9 }), JSON.stringify({ ...newPark(), homes: ['zebra', 'zebra'] })]) { box.set('amari_wild_park_v1', bad); assert.deepEqual(readPark('amari', storage), newPark(), bad); }
  const good = { ...newPark(), day: 5, homes: ['zebra', 'giraffe', 'seal'], at: 2 }; writePark('amari', good, storage); assert.deepEqual(readPark('amari', storage), good); assert.deepEqual(readPark('askia', storage), newPark());
});
