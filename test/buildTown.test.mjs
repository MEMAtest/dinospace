import assert from 'node:assert/strict';
import test from 'node:test';
import { FOLK, KINDS, PLOTS, ROOFS, TOP, builtSoFar, finishBuilding, floorsAt, newTown, planBuilding, readTown, validTown, writeTown } from '../src/components/games/town/townPlan.js';
import { TOWN_LINES } from '../src/components/games/town/townWords.js';

const box = (first = {}) => { const all = { ...first }; return { getItem: (k) => all[k] ?? null, setItem: (k, v) => { all[k] = String(v); }, all }; };
// A save with `n` buildings already standing.
const after = (n, level) => { const towns = [[]]; for (let i = 0; i < n; i += 1) { towns.at(-1).push({ k: KINDS[i % 8], n: 3, r: ROOFS[i % 6], w: FOLK[i % 12] }); if (towns.at(-1).length === PLOTS) towns.push([]); } return { ...newTown(), towns, level }; };

test('every sum on the building site is right, and never too hard for him', () => {
  for (const little of [false, true]) for (const level of [0, 1, 2, 3]) for (let n = 0; n < 160; n += 1) {
    const plan = planBuilding(after(n, level), little), { up, change, lights, floors, kinds, roofs, who, steps } = plan, off = steps.includes('change'), most = little ? 4 : [6, 10, 10, TOP][level];
    assert.equal(up.have + up.add, up.need); assert.ok(up.need >= 2 && up.need <= most, `${level} ${n} ${up.need}`); assert.ok(up.add >= 1);
    assert.equal(new Set(kinds).size, 3); assert.equal(new Set(roofs).size, 3); assert.ok(FOLK.includes(who));
    if (change.do === 'off') { assert.equal(change.have - change.off, change.need); assert.ok(change.off >= 1 && change.need >= 2); assert.equal(floors, off ? change.need : up.need); } else { assert.ok(change.to >= 1 && change.to <= floors && change.from >= 0 && change.from <= floors && change.to !== change.from); if (change.choices) assert.equal(change.hops, Math.abs(change.to - change.from)); assert.equal(floors, up.need); }
    assert.equal(lights.on + lights.add, lights.all); assert.ok(lights.all <= lights.rows * 5); assert.ok(lights.rows <= floors, `${level} ${n} rows ${lights.rows} of ${floors}`);
    for (const [one, right] of [[up, up.add], [change, change.off ?? change.hops], [lights, lights.add]]) { if (little) assert.equal(one.choices, null); else if (one.choices) { assert.equal(new Set(one.choices).size, 3); assert.ok(one.choices.includes(right)); assert.ok(one.choices.every((c) => c > 0)); } }
    assert.deepEqual([0, 1, 2, 3].map((at) => floorsAt(plan, at)), [0, up.have, up.need, floors]);
  }
});
test('the same building always asks the same things', () => { for (let n = 0; n < 30; n += 1) assert.deepEqual(planBuilding(after(n, 2)), planBuilding(after(n, 2))); });
test('whatever he builds stays, and a full town makes room for a new one', () => {
  let save = newTown(); for (let i = 0; i < 40; i += 1) { save = { ...save, site: { k: KINDS[i % 8], at: 4 } }; const plan = planBuilding(save); save = finishBuilding(save, plan, plan.roofs[0]); assert.ok(validTown(save)); assert.equal(builtSoFar(save), i + 1); }
  assert.equal(save.towns.length, 6); assert.equal(save.towns[0].length, PLOTS); assert.equal(save.towns[0][0].k, KINDS[0]);
});
test('it gets harder when he does well, and easier when he is stuck', () => {
  const one = (save, wrong) => { const next = { ...save, wrong, site: { k: 'toys', at: 4 } }; return finishBuilding(next, planBuilding(next), 'dome'); };
  let save = newTown(); save = one(one(save, 0), 0); assert.equal(save.level, 1); for (let i = 0; i < 9; i += 1) save = one(save, 0); assert.equal(save.level, 3); save = one(one(save, 6), 6); assert.equal(save.level, 2); assert.equal(one(one(save, 2), 0).level, 2);
});
test('each boy has his own town, and a damaged save keeps every good building', () => {
  const store = box(), mine = after(3, 1); assert.ok(writeTown('askia', mine, store)); assert.deepEqual(readTown('askia', store), mine); assert.deepEqual(readTown('amari', store), newTown());
for (const bad of ['{', 'null', '{"version":1}']) assert.deepEqual(readTown('amari', box({ amari_build_town_v1: bad })), newTown());
  const big = after(19, 2), kept = (save) => readTown('amari', box({ amari_build_town_v1: JSON.stringify(save) }));
  for (const bad of [{ ...big, level: 9 }, { ...big, site: { k: 'toys', at: 7 } }, { ...big, streak: 'x' }, { ...big, towns: [...big.towns, []] }, { ...big, towns: [big.towns[0], [{ k: 'x' }, ...big.towns[1]], big.towns[2]] }]) { const mended = kept(bad); assert.ok(validTown(mended)); assert.deepEqual(mended.towns, big.towns); }
});
test('nothing it says is left as a gap', () => { assert.ok(TOWN_LINES.length > 120); for (const line of TOWN_LINES) { assert.doesNotMatch(line, /undefined|NaN|null/); assert.match(line, /[.!?]$/); } });
