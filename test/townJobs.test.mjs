import test from 'node:test';
import assert from 'node:assert/strict';
import { FOLK, KINDS, PLOTS, ROOFS, newTown, planBuilding } from '../src/components/games/town/townPlan.js';
import { JOBS, MOST_HOMES, flow, isScene, ways } from '../src/components/games/town/jobs/jobPlan.js';
import { TOWN_LINES, homeSum, livesOn } from '../src/components/games/town/townWords.js';

const after = (n, level) => {
  const towns = [[]];
  for (let i = 0; i < n; i += 1) {
    towns.at(-1).push({ k: KINDS[i % 8], n: 3, r: ROOFS[i % 6], w: FOLK[i % 12] });
    if (towns.at(-1).length === PLOTS) towns.push([]);
  }
  return { ...newTown(), towns, level };
};
const scenes = (kind, check) => {
  for (const little of [false, true])
    for (let level = 0; level < 4; level += 1)
      for (let n = 0; n < 150; n += 1) {
        const plan = planBuilding(after(n, level), little);
        if (plan.scenes[kind]) check(plan.scenes[kind], { plan, little, level });
      }
};

test('two jobs for each building, all six in three buildings, and never the same twice running', () => {
  let last = [];
  for (let n = 0; n < 90; n += 1) {
    const jobs = planBuilding(after(n, 1)).steps.slice(2, 4);
    assert.equal(new Set(jobs).size, 2);
    assert.ok(
      jobs.every((kind) => JOBS.includes(kind) && !last.includes(kind)),
      `${n} ${last} ${jobs}`,
    );
    if (n % 3 === 0)
      assert.equal(new Set([0, 1, 2].flatMap((i) => planBuilding(after(n + i, 1)).steps.slice(2, 4))).size, JOBS.length);
    last = jobs;
  }
  assert.deepEqual(Object.keys(planBuilding(after(1, 0)).scenes), planBuilding(after(1, 0)).steps.filter(isScene));
});

test('the pipes never run at the start, and always can', () => {
  scenes('pipes', (plan) => {
    assert.ok(!flow(plan).runs);
    const right = plan.tiles.map((one) => ({ ...one, turn: one.good ?? one.turn }));
    assert.ok(flow({ ...plan, tiles: right }).runs);
    assert.equal(new Set(plan.tiles.map(({ x, y }) => `${x},${y}`)).size, plan.tiles.length);
  });
  assert.deepEqual(ways({ bent: true, turn: 3 }), [3, 0]);
});

test('every animal has a floor of its own in this house, and a true sum for it', () => {
  scenes('homes', ({ list }, { plan, little }) => {
    assert.equal(new Set(list.map((one) => one.floor)).size, list.length);
    assert.equal(new Set(list.map((one) => one.who)).size, list.length);
    for (const { floor, sum } of list) {
      assert.ok(floor >= 1 && floor <= Math.min(plan.floors, MOST_HOMES));
      assert.ok(TOWN_LINES.includes(sum ? homeSum(sum) : livesOn(floor)));
      if (little) assert.equal(sum, null);
      if (sum) assert.equal(sum[1] === '+' ? sum[0] + sum[2] : sum[0] - sum[2], floor);
    }
  });
});

test('mud and flowers are only where there is a wall', () => {
  scenes('wash', ({ rows, spots }, { plan }) => {
    assert.ok(rows <= plan.floors && spots.length >= 5);
    assert.ok(spots.every(({ f, x }) => f < rows && x < 3));
  });
  scenes('mirror', ({ rows, kinds, spots }, { plan }) => {
    assert.ok(rows <= plan.floors && spots.length >= 3);
    assert.ok(kinds.every((kind) => spots.some((one) => one.kind === kind)));
    assert.ok(spots.every(({ f, c }) => f < rows && c < 2));
  });
});
