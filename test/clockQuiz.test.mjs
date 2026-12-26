import test from 'node:test';
import assert from 'node:assert/strict';
import { quizPlan, QUIZ_WORDS } from '../src/components/games/time/clockQuiz.js';
import { formatClock, timeLabel } from '../src/data/timeLineAdventure.js';

test('five questions: both hands once, and three clocks to read', () => {
  for (const little of [true, false]) for (let chapter = 0; chapter < 3; chapter += 1) for (let seed = 1; seed < 60; seed += 1) {
    const plan = quizPlan({ chapter, little, seed });
    assert.equal(plan.length, 5);
    assert.deepEqual(plan.filter(({ kind }) => kind === 'hand').map(({ right }) => right).sort(), ['hour', 'minute']);
    for (const q of plan) {
      assert.ok(QUIZ_WORDS[q.ask]);
      if (q.kind !== 'read') continue;
      const names = q.options.map(timeLabel);
      assert.equal(new Set(names).size, little ? 2 : 3, names.join());
      assert.equal(q.options.filter((time) => formatClock(time) === q.right).length, 1);
      if (little) assert.ok(q.options.every(({ minute }) => minute === 0));
    }
  }
});
