import test from 'node:test';
import assert from 'node:assert/strict';
import { trail, nextStage } from '../src/data/mathsTrail.js';
import { readBookmark } from '../src/data/mathsBookmark.js';
import { createNumberLineRun } from '../src/data/timeLineAdventure.js';
import { createMonsterMathRun } from '../src/data/monsterMathEpisodes.js';
import { createSubtractionRun } from '../src/data/arithmeticAdventure.js';

test('Arithmetic links six distinct stages and finishes with Monster Math', () => {
  assert.deepEqual(trail, ['counting', 'addition', 'subtraction', 'numberline', 'make10', 'math']);
  for (const [i, id] of trail.entries()) assert.equal(nextStage(id), trail[i + 1]);
  assert.equal(nextStage('firerescue'), undefined);
});
for (const [game, build] of Object.entries({
  numberline: createNumberLineRun,
  subtraction: createSubtractionRun,
  math: createMonsterMathRun,
})) {
  test(game + ' restores the original six questions only for their own player and unlocked level', () => {
    const run = build({ seed: 72 });
    const saved = {
      level: 0,
      round: 0,
      seed: 72,
      recent: [],
      ids: run.map((q) => q.id),
      first: 0,
      locked: false,
      mistake: true,
      hint: false,
      hops: 0,
      removed: [],
      results: [],
      steps: 0,
      marked: [0],
      taken: false,
    };
    const read = (patch, player = 'amari') =>
      readBookmark(player, game, 0, {
        getItem: (key) => (key === 'amari_' + game + '_bookmark_v1' ? JSON.stringify({ ...saved, ...patch }) : null),
      });
    assert.deepEqual(read({}).run, run);
    assert.equal(read({}, 'askia'), null);
    for (const patch of [
      { level: 2 },
      { ids: [] },
      { round: -1 },
      { seed: 'bad' },
      { hint: 0 },
      { round: 6 },
      { recent: [false] },
    ])
      assert.equal(read(patch), null);
    assert.equal(
      read({ numberline: { hops: 99 }, math: { marked: [0, 0] }, subtraction: { removed: [99] } }[game]),
      null,
    );
    assert.equal(
      readBookmark('amari', game, 0, {
        getItem() {
          throw Error('storage unavailable');
        },
      }),
      null,
    );
  });
}

test('Compare Groups resumes the single counters and rejects pairs and invalid positions', () => {
  for (const seed of [1, 4, 21, 72, 95, 104]) {
    const run = createSubtractionRun({ seed, chapter: 1 });
    const { a, b } = run[0];
    const low = Math.min(a, b),
      high = Math.max(a, b);
    const read = (removed) =>
      readBookmark('amari', 'subtraction', 1, {
        getItem: () =>
          JSON.stringify({
            level: 1,
            round: 0,
            seed,
            recent: [],
            ids: run.map((q) => q.id),
            locked: false,
            hint: false,
            mistake: false,
            results: [],
            removed,
          }),
      });
    const singles = Array.from({ length: high - low }, (_, i) => low + i);
    assert.deepEqual(read(singles).removed, singles);
    for (const bad of [[low - 1], [high], [low, low], [low + 0.5]]) assert.equal(read(bad), null);
  }
});

test('Missing-number explorations save valid hops, including older sessions, and stop at the line ends', () => {
  for (let seed = 1; seed < 45; seed++) {
    const run = createNumberLineRun({ seed, chapter: 1 });
    const q = run[0],
      max = q.missing === 0 ? q.end : 20 - q.start;
    const read = (explored) =>
      readBookmark('amari', 'numberline', 1, {
        getItem: () =>
          JSON.stringify({
            level: 1,
            round: 0,
            seed,
            recent: [],
            ids: run.map((q) => q.id),
            locked: false,
            hint: false,
            mistake: false,
            first: 0,
            hops: 0,
            explored,
          }),
      });
    assert.equal(read().explored, 0);
    assert.equal(read(max).explored, max);
    for (const bad of [max + 1, -1, 0.5, '1']) assert.equal(read(bad), null);
  }
});
