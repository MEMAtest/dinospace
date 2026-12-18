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
