import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { LETTERS, SHELF, soundClip } from '../src/components/little/games/letters/letterData.js';
import { ITEMS, advance, emptyTrace, finishTrace, fitStrokes, nextItem, reached, readTrace, sample, traceKey, writeTrace } from '../src/components/little/games/letters/bigTrace.js';
import { LETTER_LINES } from '../src/components/little/games/letters/letterWords.js';
import { commitPlayerReward, rewardClaimToken } from '../src/data/playerRewards.js';

const memory = () => { const map = new Map(); return { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, String(v)) }; };

test('letters come s a t p i n first, then the k of his name, then m d g o c', () => {
  assert.equal(LETTERS.map(({ letter }) => letter).join('').slice(0, 12), 'satpinkmdgoc');
  assert.equal(SHELF.length, 26);
});

test('only real recordings are used for pure sounds; every other letter has a second word', () => {
  for (const item of LETTERS) {
    const clip = soundClip(item.letter);
    if (clip) assert.ok(existsSync(new URL(`../public${clip}`, import.meta.url)), clip);
    else assert.ok(item.example && item.example.line !== item.line, item.letter);
    assert.ok(item.line);
  }
});

test('new spoken lines stay within budget', () => {
  assert.ok(LETTER_LINES.length <= 45 && LETTER_LINES.join('').length <= 1000);
  assert.equal(new Set(LETTER_LINES).size, LETTER_LINES.length);
});

test('tracing starts with lines, then shapes, then his name', () => {
  assert.deepEqual(ITEMS.slice(0, 16).map(({ id }) => id), ['road', 'hills', 'rocket', 'steps', 'circle', 'cross', 'square', 'triangle', 'A', 'S', 'K', 'I', 'a', 's', 'k', 'i']);
  for (const letter of 'abcdefghijklmnopqrstuvwxyz') assert.ok(ITEMS.some(({ id }) => id === letter), letter);
  assert.equal(nextItem(ITEMS.at(-1).id).id, 'road');
});

test('every stroke can be finished by following it, on every paper', () => {
  for (const [width, height] of [[1024, 520], [800, 1180], [390, 750]]) for (const item of ITEMS) {
    for (const stroke of fitStrokes(item.strokes, width, height, { pad: { x: 60, y: 50 }, stretch: item.stretch })) {
      for (const [x, y] of stroke) assert.ok(x >= 0 && x <= width && y >= 0 && y <= height, item.id);
      const points = sample(stroke);
      let cursor = 0;
      for (const finger of points) cursor = advance(points, cursor, finger, 52);
      assert.ok(reached(points, cursor, 52), `${item.id} ${cursor}/${points.length}`);
    }
  }
});

test('a finger away from the path, or at the far end of a loop, moves nothing', () => {
  const circle = sample(fitStrokes([ITEMS.find(({ id }) => id === 'circle').strokes[0]], 600, 600, { pad: { x: 60, y: 60 } })[0]);
  assert.equal(advance(circle, 0, [0, 0], 60), 0);
  assert.equal(reached(circle, advance(circle, 0, circle.at(-1), 60), 60), false);
  const opposite = circle[Math.floor(circle.length / 2)];
  assert.equal(advance(circle, 0, opposite, 60), 0);
  assert.equal(advance(circle, 40, circle[10], 30), 40, 'going back keeps the place');
});

test('traced pictures and stars are saved', () => {
  const storage = memory();
  writeTrace('askia', finishTrace({ ...emptyTrace(), at: 'a' }, 'a'), storage);
  assert.deepEqual(readTrace('askia', storage), { v: 1, at: 'a', done: { a: 1 } });
  storage.setItem(traceKey('askia'), '{"v":1,"at":"??","done":{"a":-1,"nope":2}}');
  assert.deepEqual(readTrace('askia', storage), emptyTrace());
  for (const id of ['dinorescue', 'bigtrace']) {
    const first = commitPlayerReward('askia', {}, 2, id, storage, { rewardToken: rewardClaimToken(id, `one-${id}`) });
    assert.equal(first.persisted, true, id);
    assert.ok(first.gamesPlayed[id] === 1);
  }
});
