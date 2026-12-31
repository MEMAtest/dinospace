import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { getGermanAudioPath } from '../src/data/germanAudio.js';
import {
  ALL_WORDS, ASKED, HUNTS, finishHunt, huntCards, huntDeck, huntSize, COUNTING, GATES, KEEP, KINDS, SHAPES, STEPS, cardsFor, choices, finishCar, finishRace, gateFor, isCar, isNew, kindOf, learn, makeDeck, mendGarage, newGarage, passedBy, planCar, poolOf, readGarage, writeGarage,
} from '../src/components/games/garage/garagePlan.js';

const seeded = (n) => () => { n = (n * 16807) % 2147483647; return n / 2147483647; };
const build = (save, little, random) => {
  const car = planCar(save, little, random), words = ASKED.reduce((all, kind) => learn(all, car[kind], true), save.words);
  return finishCar({ ...save, words, job: { car, at: STEPS.length - 1 } });
};

test('every German word has its own recording', () => {
  for (const word of ALL_WORDS) assert.ok(existsSync(`public${getGermanAudioPath(word)}`), word);
  assert.deepEqual(COUNTING, ['Eins', 'Zwei', 'Drei', 'Vier']);
});

test('cars ask for words he has met or is ready to meet, and every word comes up in time', () => {
  for (const little of [true, false]) {
    const random = seeded(7), seen = new Set(), shapes = new Set(); let save = newGarage();
    for (let i = 0; i < 60; i += 1) {
      const car = planCar(save, little, random), before = save.cars.at(-1);
      assert.ok(isCar(car)); assert.notEqual(car.body, before?.body, 'never the same car twice running'); shapes.add(car.body);
      for (const kind of ASKED) { assert.ok(poolOf(kind, save.made, little).includes(car[kind])); assert.notEqual(car[kind], before?.[kind]); seen.add(car[kind]); }
      save = build(save, little, random); assert.equal(save.made, i + 1); assert.ok(save.cars.length <= KEEP);
    }
    assert.equal(seen.size, ASKED.flatMap((kind) => Object.keys(KINDS[kind])).length); assert.equal(shapes.size, SHAPES.length);

  }
  assert.ok(isNew(newGarage(), 'Rot')); assert.equal(isNew({ ...newGarage(), words: { Rot: 1 } }, 'Rot'), false);
});

test('choices are fair: the right one is there once, and look-alikes are kept apart', () => {
  const random = seeded(11);
  for (const word of ALL_WORDS) for (let i = 0; i < 40; i += 1) for (const count of [2, 3]) {
    const list = choices(word, count, random); assert.equal(list.filter((one) => one === word).length, 1); assert.equal(new Set(list).size, list.length); assert.ok(list.every((one) => kindOf(one) === kindOf(word)));
    if (kindOf(word) !== 'way') assert.equal(list.length, count);
    for (const [a, b] of [['Rot', 'Rosa'], ['Rot', 'Orange'], ['Blau', 'Schwarz'], ['Gelb', 'Orange'], ['Lila', 'Rosa']]) assert.ok(!(list.includes(a) && list.includes(b)), `${a} ${b}`);
  }
  assert.equal(cardsFor(newGarage(), true), 2); assert.equal(cardsFor({ ...newGarage(), made: 2 }, true), 3); assert.equal(cardsFor(newGarage(), false), 3);
});

test('a race asks the words of his own car, and left and right mean the lanes', () => {
  const random = seeded(5);
  for (const little of [true, false]) { let save = newGarage(); for (let i = 0; i < 30; i += 1) {
    save = build(save, little, random); const car = save.cars.at(-1), deck = makeDeck(save, car, little, random);
    assert.equal(deck.length, GATES); for (const kind of ASKED) assert.ok(deck.includes(car[kind])); deck.forEach((word, j) => assert.notEqual(word, deck[j - 1]));
    for (const word of deck) if (kindOf(word) !== 'way') assert.ok(save.words[word], 'only words he has met');
    save = finishRace(save, deck.map((word) => [word, random() > 0.3]), 1);
  } }
  for (const [word, lane] of [['Links', 0], ['Geradeaus', 1], ['Rechts', 2]]) assert.equal(gateFor(word, random).right, lane);
  for (let i = 0; i <= GATES; i += 1) assert.ok(passedBy(i, true) >= passedBy(i, false)); assert.equal(passedBy(6, false), 3);
});

test('each boy keeps his own cars, and a damaged save keeps the good ones', () => {
  const box = (v = {}) => ({ v, getItem(k) { return v[k] ?? null; }, setItem(k, x) { v[k] = x; } }), store = box(), random = seeded(3);
  let save = newGarage(); for (let i = 0; i < 5; i += 1) save = build(save, true, random); save = { ...save, job: { car: planCar(save, true, random), at: 2 } };
  assert.ok(writeGarage('askia', save, store)); assert.deepEqual(readGarage('askia', store), save); assert.deepEqual(readGarage('amari', store), newGarage());
  for (const bad of ['{', 'null', '[]', '7']) assert.deepEqual(readGarage('amari', box({ amari_german_cars_v1: bad })).cars, []);
  const mended = mendGarage({ ...save, cars: [{ body: 'x' }, ...save.cars, null], words: { ...save.words, Quatsch: 2, Rot: 99 }, job: { car: save.job.car, at: 77 }, races: 'x', track: 'moon' });
  assert.deepEqual(mended.cars, save.cars); assert.equal(mended.words.Quatsch, undefined); assert.equal(mended.job, null); assert.equal(mended.track, 'meadow'); assert.equal(mended.races, 0);
  assert.equal(Object.keys(KINDS).length, 8);
});

test('every English line in the garage is recorded', async () => {
  const { GARAGE_LINES } = await import('../src/components/games/garage/garageWords.js');
  const { getOfflineVoiceClip } = await import('../src/data/offlineVoice.js');
  for (const line of GARAGE_LINES) { const clip = getOfflineVoiceClip(line, 'en-US'); assert.ok(clip && existsSync(`public${clip}`), line); }
});

test('the word hunt shows new words a few at a time, and always has the right picture', () => {
  for (const little of [true, false]) for (const kind of HUNTS) {
    let save = newGarage();
    for (let n = 0; n < 12; n += 1) {
      const deck = huntDeck(save, kind, little), { finds, cards } = huntSize(little);
      assert.equal(deck.length, finds);
      assert.ok(new Set(deck.filter((word) => isNew(save, word))).size <= (little ? 2 : 3));
      for (const word of deck) { const list = huntCards(word, little); assert.equal(new Set(list).size, cards); assert.ok(list.includes(word) && list.every((one) => kindOf(one) === kind)); }
      save = mendGarage(finishHunt(save, deck.map((word) => [word, true])));
      assert.equal(save.hunts, n + 1);
    }
    assert.ok(Object.keys(KINDS[kind]).every((word) => save.words[word] === 4), `${kind} all learned`);
  }
});
