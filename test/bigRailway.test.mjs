import test from 'node:test';
import assert from 'node:assert/strict';
import * as MAP from '../src/components/games/railway/railMap.js';
import * as PLAN from '../src/components/games/railway/railPlan.js';
import * as WORDS from '../src/components/games/railway/railWords.js';
import { JOBS, ROUNDS, planJob } from '../src/components/games/railway/jobs/jobPlan.js';
import { JOB_LINES } from '../src/components/games/railway/jobs/jobWords.js';
import { SPOKEN_LINES } from '../src/data/spokenLines.js';

const first = (lines) => lines[0];

test('the train finds the way from every stop to every other stop', () => {
  for (const from of MAP.STOPS)
    for (const to of MAP.STOPS) {
      if (from === to) continue;
      let way = MAP.startAt(from);
      const { far } = MAP.routeTo(way, to.id);
      assert.ok(far > 0 && far < 2500, `${from.id} to ${to.id}: ${far}`);
      way = MAP.goOn(way, far, (lines) => {
        const { lines: route } = MAP.routeTo(way, to.id);
        return route.find((line) => lines.includes(line)) ?? first(lines);
      });
      assert.ok(Math.abs(way.s - MAP.stopAt(to)) < 0.6 && way.trail[0] === to.line, `${from.id} to ${to.id}`);
    }
});

test('however small the steps are, the next stop is seen until the train is there', () => {
  for (const stop of MAP.STOPS)
    for (const step of [0.004, 0.02, 0.15]) {
      const there = MAP.stopAt(stop);
      for (let s = there - 1; s < there - 0.02; s += step)
        assert.equal(MAP.nextStop({ trail: [stop.line], s })?.stop.id, stop.id, `${stop.id} from ${there - s}`);
      assert.notEqual(MAP.nextStop({ trail: [stop.line], s: there })?.stop.id, stop.id);
    }
});

test('stamps, passengers and wagons are kept, and nonsense is mended', () => {
  let save = PLAN.newRailway();
  for (const { id, job } of MAP.STOPS) {
    save = PLAN.arrive(save, id).save;
    if (job) save = PLAN.jobDone(save, id, 0).save;
  }
  assert.ok(PLAN.hasAll(save), 'ten gold stamps');
  assert.deepEqual(PLAN.mendRailway(JSON.parse(JSON.stringify(save))), save);
  for (const bad of [null, 3, 'x', [], {}, { train: { kind: 'boat', cars: 'x' }, at: 'moon', gold: [1, 'shed', 'shed'], rides: -4 }]) {
    const mended = PLAN.mendRailway(bad);
    assert.ok(PLAN.KINDS.includes(mended.train.kind));
    assert.ok(MAP.stopOf(mended.at) || mended.at === 'sky');
    assert.ok(new Set(mended.gold).size === mended.gold.length);
  }
  let { train } = save;
  for (let i = 0; i < 9; i += 1) train = PLAN.addCar(train, 'post');
  assert.equal(train.cars.length, PLAN.MOST);
});

test('every stop has a picture, a name and something to hear', () => {
  for (const { id } of MAP.STOPS) assert.ok(WORDS.STOP_PIC[id] && WORDS.STOP_NAME[id] && WORDS.STOP_SAY[id], id);
  for (const id of PLAN.KINDS) assert.ok(WORDS.KIND_NAME[id] && WORDS.KIND_SAY[id], id);
  for (const id of PLAN.CARS) assert.ok(WORDS.CAR_NAME[id] && WORDS.CAR_SAY[id], id);
  for (const line of [...WORDS.RAIL_LINES, ...JOB_LINES]) assert.ok(SPOKEN_LINES.includes(line), line);
});

test('every activity has three rounds for both boys at every level', () => {
  for (const kind of JOBS)
    for (const little of [true, false])
      for (let level = 0; level < 3; level += 1)
        for (let seed = 1; seed < 30; seed += 1) {
          const plan = planJob(kind, { little, level, seed });
          assert.equal(plan.rounds.length, ROUNDS, kind);
          assert.deepEqual(plan, planJob(kind, { little, level, seed }), `${kind} is the same after a turn of the screen`);
        }
});
