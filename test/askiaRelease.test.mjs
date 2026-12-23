import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { createAdditionRun, createSubtractionRun, isValidArithmeticRun, isZeroStep, LITTLE_MAX } from '../src/data/arithmeticAdventure.js';
import { createClockDay, createNumberLineRun, isValidNumberLineRun } from '../src/data/timeLineAdventure.js';
import { readRound, saveRound } from '../src/data/roundBookmark.js';
import { GUIDE_LINES, speakGuide } from '../src/data/guideVoice.js';
import { LITTLE_WORLDS } from '../src/data/littleWorlds.js';
import { LITTLE_EXPLORER_GAME_IDS } from '../src/data/learningWorlds.js';
import { HANGAR_SIZE, parkRocket, readHangar, readyToFly } from '../src/components/little/games/rocketWorkshop.js';
import { stride } from '../src/components/little/games/expeditionPace.js';

const memoryStorage = () => {
  const values = new Map();
  return { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)), removeItem: key => values.delete(key) };
};
const SEEDS = Array.from({ length: 300 }, (_, index) => index * 7919 + 1);

test('Askia’s sums stay within five, never use zero and offer three answers', () => {
  for (const seed of SEEDS) for (const [game, make] of [['addition', createAdditionRun], ['subtraction', createSubtractionRun]]) {
    const run = make({ chapter: 0, seed, little: true });
    assert.ok(isValidArithmeticRun(run, game, 0), `${game} ${seed}`);
    for (const q of run) {
      assert.equal(q.options.length, 3);
      assert.ok(q.options.includes(q.answer));
      assert.equal(isZeroStep(q), false);
      assert.ok(Math.max(q.a, q.b, q.answer) <= LITTLE_MAX, `${q.a} ${q.b} ${q.answer}`);
    }
  }
});

test('Nobody opens on a zero sum or meets more than one in a run', () => {
  for (const seed of SEEDS) for (const make of [createAdditionRun, createSubtractionRun]) {
    const run = make({ chapter: 0, seed });
    assert.equal(isZeroStep(run[0]), false);
    assert.ok(run.filter(isZeroStep).length <= 1);
  }
});

test('Askia’s number line keeps to 0–5 with short hops in both directions', () => {
  const directions = new Set();
  for (const seed of SEEDS) {
    const run = createNumberLineRun({ chapter: 0, seed, little: true });
    assert.ok(isValidNumberLineRun(run, 0));
    for (const q of run) {
      directions.add(q.direction);
      assert.ok(q.a <= 5 && q.answer <= 5 && q.b >= 1 && q.b <= 3);
    }
  }
  assert.deepEqual([...directions].sort(), [-1, 1]);
});

test('Askia’s clock only shows o’clock', () => {
  for (const seed of SEEDS.slice(0, 60)) {
    const run = createClockDay({ chapter: 0, seed, little: true });
    assert.equal(run.length, 6);
    for (const q of run) {
      assert.equal(q.target.minute, 0);
      if (q.type === 'read') assert.equal(q.options.length, 3);
    }
  }
});

test('A round bookmark belongs to one child, one game and one level', () => {
  const store = memoryStorage();
  saveRound('askia', 'fuelup', { level: 0, round: 2, mistakes: 1 }, store);
  assert.deepEqual(readRound('askia', 'fuelup', 0, 3, store), { level: 0, round: 2, mistakes: 1 });
  assert.equal(readRound('amari', 'fuelup', 0, 3, store), null);
  assert.equal(readRound('askia', 'fuelup', 1, 3, store), null);
  assert.equal(readRound('askia', 'fuelup', 0, 2, store), null, 'a round past the end is ignored');
  saveRound('askia', 'fuelup', null, store);
  assert.equal(readRound('askia', 'fuelup', 0, 3, store), null);
  store.setItem('askia_little_fuelup_round_v1', '{broken');
  assert.equal(readRound('askia', 'fuelup', 0, 3, store), null);
});

test('A rocket flies once its four main parts are on, and the shelf keeps the newest', () => {
  assert.equal(readyToFly([0, 0, 0, null, null, null]), false);
  assert.equal(readyToFly([0, 0, 0, 0, null, null]), true);
  const store = memoryStorage();
  for (let body = 0; body < 5; body += 1) parkRocket('askia', [body, 0, 0, 0, null, null], store);
  parkRocket('askia', [0, 1, 0, 0, null, null], store);
  parkRocket('askia', [4, 0, 0, 0, null, null], store);
  const shelf = readHangar('askia', store);
  assert.equal(shelf.length, HANGAR_SIZE);
  assert.deepEqual(shelf[0], [4, 0, 0, 0, null, null]);
  assert.equal(new Set(shelf.map(String)).size, HANGAR_SIZE);
  assert.deepEqual(readHangar('amari', store), []);
});

test('The dinosaur speeds up gently and slows near its target', () => {
  const first = stride(0, 0.5, 1 / 60);
  assert.ok(first > 0 && first < 0.2);
  let far = 0, near = 0.72;
  for (let i = 0; i < 90; i += 1) { far = stride(far, 0.5, 1 / 60); near = stride(near, 0.01, 1 / 60); }
  assert.ok(far > 0.6 && near < 0.25 && near > 0);
});

test('Every spoken start is silent with sound off', () => {
  for (const line of Object.values(GUIDE_LINES)) assert.equal(speakGuide(line, { soundOn: false }), 'silent');
});

test('Askia’s picture worlds hold each of his games exactly once', () => {
  const shown = LITTLE_WORLDS.flatMap(world => world.gameIds);
  assert.equal(new Set(shown).size, shown.length);
  assert.deepEqual([...shown].sort(), [...LITTLE_EXPLORER_GAME_IDS].sort());
  for (const id of shown.filter(id => id !== 'dinodiscovery')) assert.ok(existsSync(new URL(`../public/art/catalog-v3/game-${id}.webp`, import.meta.url)), id);
});
