import test from 'node:test';
import assert from 'node:assert/strict';
import { dice } from '../src/data/dice.js';
import { getOfflineVoiceClip } from '../src/data/offlineVoice.js';
import { WEATHERS, WEATHER_IDS, weatherOf } from '../src/components/games/dinos/weatherPlan.js';
import { PARK, SKELETONS } from '../src/components/games/dinopark/parkList.js';
import { newPark, startDay, livesHere, finishJob } from '../src/components/games/dinopark/parkDays.js';
import { DINOS, mendRescue, planRescue, stopsOf } from '../src/components/games/dinorescue/rescuePlan.js';
import { SAY, camper, shadowOf } from '../src/components/games/dinorescue/rescueWords.js';
import {
  PAGES,
  SHAPES,
  LIGHTS,
  choicesFor,
  mendSave,
  newSave,
  newStory,
  placeOf,
  reel,
  stepsFor,
} from '../src/components/games/story/storyPlan.js';
import { PETS, hatFor, petFor } from '../src/components/little/games/shop/shopPlan.js';
import { STREET_LOOKS, lookOf } from '../src/components/little/games/rescueStreetPlan.js';

test('the weather: sunny first, then another one every day, and all of them come by', () => {
  assert.equal(weatherOf(0, 77), 'sunny');
  for (const luck of [0, 5, 900]) {
    const days = Array.from({ length: 40 }, (_, i) => weatherOf(i + 1, luck));
    days.forEach((one, i) => assert.ok(WEATHERS[one] && (!i || one !== days[i - 1])));
    assert.equal(new Set(days.slice(0, 16)).size, WEATHER_IDS.length);
  }
});

test('a rescue is not the same three times: the forks change, the bridge and the cage stay', () => {
  for (const [little, level] of [
    [true, 0],
    [false, 0],
    [false, 1],
    [false, 2],
    [false, 3],
  ]) {
    const random = dice(level + 31).next,
      seen = new Set();
    for (let done = 0; done < 12; done += 1) {
      const stops = stopsOf({ done, level }, little, random);
      assert.ok(stops[1] === 'spell' && stops[3] === 'lock');
      assert.ok(
        [stops[0], stops[2]].some((one) => ['start', 'rhyme', 'read'].includes(one)),
        'always one about sounds or words',
      );
      seen.add([stops[0], stops[2]].sort().join());
    }
    assert.ok(seen.size >= 2, [...seen].join(' | '));
    assert.ok([...seen].every((two) => new Set(two.split(',')).size === 2), 'never the same question twice in one drive');
  }
});

test('footprints and shadows: they belong to the one who is stuck, and only one is right', () => {
  const young = ['trex', 'babyrex'];
  for (const little of [true, false]) {
    const random = dice(9).next;
    for (let done = 0; done < 300; done += 1) {
      const save = { ...mendRescue(null), done, saved: DINOS.slice(0, done % 11) },
        job = planRescue(save, little, random);
      for (const stop of job.stops) {
        if (stop.do === 'track') assert.equal(stop.right, PARK[job.dino].print);
        if (stop.do !== 'shade') continue;
        assert.equal(stop.right, job.dino);
        assert.ok(!young.every((id) => stop.cards.includes(id)), 'big and small T-rex have the same shadow');
      }
      assert.deepEqual(mendRescue(JSON.parse(JSON.stringify({ ...save, job }))).job, job);
    }
  }
  for (const line of [SAY.track, ...DINOS.flatMap((id) => [shadowOf(id), camper(id)])])
    assert.ok(getOfflineVoiceClip(line, 'en-US'), line);
});

test('in the park somebody else is lost for each child, and other bones come up', () => {
  const first = new Set(),
    bones = new Set();
  for (let luck = 1; luck < 40; luck += 1) {
    let save = newPark();
    for (let day = 0; day < 4; day += 1) {
      save = startDay(save, livesHere(save), { luck });
      if (day === 1) first.add(save.jobs[0].dino);
      save.jobs.filter((job) => job.do === 'dig').forEach((job) => bones.add(job.dino));
      for (let i = 0; i < 3; i += 1) save = finishJob(save, 0);
    }
  }
  assert.ok(first.size >= 3);
  assert.equal(bones.size, SKELETONS.length);
});

test('films are told in different orders, and every order makes sense', () => {
  const whole = {
    hero: 'dragon',
    colour: 'red',
    size: 'big',
    place: 'castle',
    verb: 'fly',
    friend: 'frog',
    feel: 'sad',
    trouble: 'ghost',
    ending: 'cake',
  };
  SHAPES.forEach((order, shape) => {
    assert.deepEqual([...order].sort(), [...PAGES.map(({ id }) => id), 'own'].sort());
    assert.ok(order[0] === 'who' && order.at(-2) === 'own' && order.at(-1) === 'end');
    const story = { ...whole, shape };
    assert.deepEqual(
      reel(story),
      order.filter((id) => id !== 'own'),
    );
    assert.deepEqual(reel({ ...story, own: 'Hi' }), order);
    // Nobody is at the castle before they went there.
    order.forEach((id, i) =>
      assert.equal(placeOf(id, story), i < order.indexOf('where') ? 'meadow' : 'castle', `${shape} ${id}`),
    );
    // A page that is not finished stays the page he is on.
    const half = { page: 'end', shape, hero: 'cat', colour: 'red', size: 'big' };
    assert.equal(mendSave({ draft: half }).draft.page, order[1]);
    assert.ok(stepsFor(true, story).length === 7 && stepsFor(false, story).length === 6);
  });
  for (let film = 1; film < 30; film += 1) {
    assert.notEqual(newStory(film).shape, newStory(film - 1).shape);
    assert.ok(LIGHTS.includes(newStory(film).light));
  }
  // A film from before has none of this, and is told as it was.
  assert.deepEqual(reel(mendSave({ ...newSave(), stories: { 'story-1': whole } }).stories['story-1']), [
    'who',
    'where',
    'can',
    'met',
    'oh',
    'end',
  ]);
  // Askia sees other pictures in other films, and his brother and himself in all of them.
  const met = new Set();
  for (let film = 0; film < 12; film += 1) {
    const list = choicesFor('hero', false, {}, film);
    assert.ok(list.length === 8 && list.includes('amari') && list.includes('askia'));
    list.forEach((id) => met.add(id));
  }
  assert.equal(met.size, 16);
});

test('in the shop nobody comes back soon, and the streets look different each time', () => {
  for (let served = 0; served < 1200; served += 1) {
    const five = Array.from({ length: 5 }, (_, i) => petFor(served + i));
    assert.equal(new Set(five).size, 5);
    assert.ok(hatFor(served) === null || typeof hatFor(served) === 'string');
  }
  assert.ok(PETS.length === 16);
  for (let street = 1; street < 60; street += 1) {
    assert.ok(STREET_LOOKS.includes(lookOf(street)));
    assert.notEqual(lookOf(street), lookOf(street + 1));
  }
});
