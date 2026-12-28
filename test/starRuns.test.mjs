import test from 'node:test';
import assert from 'node:assert/strict';
import { newRacer, validRacer } from '../src/components/games/racer/racePlan.js';
import {
  BALLOONS,
  DRIVES,
  GOODS,
  ROWS,
  driveAt,
  finishRun,
  makeCourse,
  makeRun,
  nextRow,
  passed,
  rowAt,
  take,
  tierOf,
  wayRound,
} from '../src/components/games/racer/runPlan.js';
import { FINISH } from '../src/components/games/racer/raceRoad.js';
import { RACE_LINES } from '../src/components/games/racer/raceWords.js';

const every = (check) => {
  for (const big of [true, false])
    for (const kind of new Set(big ? DRIVES.big : DRIVES.little))
      if (!['race', 'course'].includes(kind))
        for (let tier = 0; tier < 6; tier += 1) for (let turn = 0; turn < 12; turn += 1) check(makeRun(kind, { tier, turn, big }), big);
};

test('the first go is a race, and no two goes in a row are the same', () => {
  for (const big of [true, false]) {
    assert.equal(driveAt(0, big), 'race');
    for (let n = 0; n < 20; n += 1) assert.notEqual(driveAt(n, big), driveAt(n + 1, big));
  }
  assert.equal(tierOf({ races: 0, level: 0 }), 0);
  assert.equal(tierOf({ races: 900, level: 9 }), 5);
});

test('what he needs is there in every row, never in his own lane, and he always gets it all', () => {
  every((run) => {
    assert.ok(run.need.length > 1 && run.need.length < ROWS - 1);
    let now = run,
      lane = 1;
    // He misses all he can: only the last rows make him.
    for (let i = 0; i < ROWS && now.need.length; i += 1) {
      const cells = nextRow(now, i, lane),
        right = cells.findIndex((one) => one?.right);
      assert.equal(cells.filter((one) => one?.right).length, 1);
      assert.notEqual(right, lane);
      const other = cells.findIndex((one) => !one?.right && !one?.block);
      if (other < 0) {
        const got = take(now, cells[right].id);
        assert.ok(got.ok);
        now = got.run;
        lane = right;
      } else if (cells[other]) {
        const got = take(now, cells[other].id);
        assert.ok(!got.ok, `${now.kind} ${cells[other].id}`);
        now = got.run;
        lane = other;
      } else {
        now = passed(now);
        lane = other;
      }
    }
    assert.deepEqual(now.need, []);
  });
});

test('letters and numbers count only in their order', () => {
  const run = makeRun('word', { tier: 0, turn: 0, big: true });
  assert.ok(!take(run, run.need.at(-1)).ok);
  let now = run;
  for (const id of run.list) now = take(now, id).run;
  assert.equal(now.got.join(''), run.word);
});

test('a course can always be driven, and never has two of the same in a row', () => {
  for (const big of [true, false])
    for (let tier = 0; tier < 6; tier += 1)
      for (let n = 0; n < 20; n += 1) {
        const rows = makeCourse({ tier, big });
        rows.forEach((kind, i) => {
          if (i) assert.notEqual(kind, rows[i - 1]);
          for (const lane of [0, 1, 2]) {
            const cells = nextRow({ kind: 'course', rows }, i, lane);
            if (kind === 'log') continue;
            assert.ok(cells[lane].block && cells.some((one) => !one?.block));
            assert.notEqual(wayRound(cells, lane), 0);
          }
        });
      }
  assert.ok(rowAt(ROWS - 1) < FINISH - 30);
});

test('every drive counts as a race, with one to three stars', () => {
  assert.equal(finishRun(newRacer(), 0).stars, 3);
  assert.equal(finishRun(newRacer(), 99).stars, 1);
  let save = newRacer();
  for (let i = 0; i < 20; i += 1) save = finishRun(save, i).save;
  assert.equal(save.races, 20);
  assert.ok(validRacer(save, true));
});

test('all that is said in these drives is on the list of lines', () => {
  every((run) => run.lines.forEach((line) => assert.ok(RACE_LINES.includes(line), line)));
  assert.equal(BALLOONS.length, 5);
  assert.equal(Object.keys(GOODS).length, 7);
});
