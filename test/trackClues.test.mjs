import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  DINO_DETECTIVE_WORLDS,
  DINO_SEARCH_SPOTS,
  createDinoDetectiveRun,
  dinoSearchTargetsAreSafe,
} from '../src/data/dinoDetectiveBatch3.js';
import {
  caseFile,
  coverSize,
  spotAt,
  trailPoint,
  discoveries,
  bookmark,
  restoreTrail,
} from '../src/components/games/trackClues.js';

test('all 12 trails reveal four different findings and a final identifying fact', () => {
  assert.equal(DINO_DETECTIVE_WORLDS.length, 12);
  for (const world of DINO_DETECTIVE_WORLDS) {
    const notes = discoveries(world);
    assert.equal(new Set(notes).size, 5);
    assert.ok(notes.every((n) => n?.length > 10));
    assert.equal(notes[4], world.targetFact);
    for (let seed = 1; seed <= 3; seed++) {
      const { clue, choices } = caseFile(world.targetSpecies, seed);
      assert.ok(clue);
      assert.equal(choices[seed % 3], world);
      assert.equal(new Set(choices.map((w) => w.id)).size, 3);
    }
  }
});

test('lens hits each cover, never crosses a different cover on the way', () => {
  for (const [w, h] of [
    [320, 252],
    [390, 490],
    [820, 780],
    [1440, 520],
    [844, 148],
  ]) {
    assert.ok(dinoSearchTargetsAreSafe(DINO_SEARCH_SPOTS, w, h, coverSize(w, h)));
    assert.equal(spotAt(0, 0, w, h), undefined);
    for (const spot of DINO_SEARCH_SPOTS) {
      assert.equal(spotAt((spot.x * w) / 100, (spot.y * h) / 100, w, h), spot);
      for (let i = 0; i <= 100; i++) {
        const { x, y } = trailPoint(spot, i / 100);
        const hit = spotAt((x * w) / 100, (y * h) / 100, w, h);
        if (hit) assert.equal(hit.id, spot.id, 'incorrect trail at ' + w + 'x' + h);
        if (i === 100) assert.equal(hit, spot);
      }
    }
  }
});

test('bookmarks restore the same shuffled hunt per player and reject stale, corrupt or locked trails', (t) => {
  const db = new Map();
  const before = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: (k) => db.get(k), setItem: (k, v) => db.set(k, v), removeItem: (k) => db.delete(k) },
  });
  t.after(() => {
    if (before) Object.defineProperty(globalThis, 'localStorage', before);
    else delete globalThis.localStorage;
  });
  const seed = 31,
    recent = [createDinoDetectiveRun(1, seed).signature];
  const run = createDinoDetectiveRun(1, seed, recent);
  const progress = { unlockedWorldIndex: 1, recentRunSignatures: { [run.worldId]: [...recent, run.signature] } };
  const sample = { index: 1, seed, recent, step: 3, hints: 2, mistakes: 1, hintStage: 1 };
  bookmark('one', sample);
  assert.deepEqual(restoreTrail('one', progress), { ...sample, run });
  assert.equal(restoreTrail('two', progress), null);
  assert.equal(restoreTrail('one', { ...progress, unlockedWorldIndex: 0 }), null);
  assert.equal(restoreTrail('one', { ...progress, recentRunSignatures: {} }), null);
  bookmark('one', { ...sample, step: 5 });
  assert.equal(restoreTrail('one', progress), null);
  bookmark('one', null);
  assert.equal(db.size, 0);
});

import { checkedPlaces, glassPosition } from '../src/components/games/trackClues.js';
test('a restored miss cannot cover the answer or a find', () => {
  const rounds = createDinoDetectiveRun(0, 53, []).rounds;
  const ids = rounds.map(r => r.targetSpotId);
  assert.deepEqual(checkedPlaces(rounds, 2, [...ids, 'invalid', ...ids]), ids.slice(3));
  assert.deepEqual(checkedPlaces(rounds, 0, null), []);
});
test('keep the glass inside every corner of a small field', () => {
  for (const x of [0, 320]) for (const y of [0, 190]) {
    const {left, top, radius} = glassPosition(x, y, 320, 190);
    assert.ok(left >= radius && left + radius <= 320 && top >= radius && top + radius <= 190);
  }
});
