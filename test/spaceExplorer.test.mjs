import assert from 'node:assert/strict';
import test from 'node:test';
import {
  FIELD,
  FIRST,
  MAP,
  PLACES,
  finishTrip,
  newLog,
  nextPlace,
  noteFind,
  planTrip,
  readLog,
  riddleNow,
  validLog,
  writeLog,
} from '../src/components/games/space/spacePlan.js';
import { SPACE_LINES } from '../src/components/games/space/spaceWords.js';

const box = (first = {}) => {
  const all = { ...first };
  return {
    getItem: (k) => all[k] ?? null,
    setItem: (k, v) => {
      all[k] = String(v);
    },
  };
};
const far = ([a, b], [c, d]) => Math.hypot(a - c, b - d);

test('he sees every place once before any comes round again', () => {
  assert.deepEqual([...MAP].sort(), Object.keys(PLACES).sort());
  assert.deepEqual([...FIRST].sort(), [...MAP].sort());
  let log = newLog();
  for (let lap = 1; lap < 5; lap += 1) {
    const went = [];
    for (let i = 0; i < 9; i += 1) {
      const id = nextPlace(log);
      went.push(id);
      log = finishTrip(log, id);
      assert.ok(validLog(log));
    }
    assert.equal(new Set(went).size, 9, `lap ${lap}`);
  }
});
test('everything on the ground can be walked to, and nothing stands on anything else', () => {
  for (const little of [false, true])
    for (const id of MAP)
      for (let trips = 0; trips < 60; trips += 1) {
        const p = planTrip({ ...newLog(), trips, done: trips > 8 ? { [id]: 1 + (trips % 6) } : {} }, id, little),
          at = [...p.finds.map((f) => f.at), ...p.items.map((i) => i.at), ...(p.machineAt ? [p.machineAt] : [])];
        assert.equal(p.items.length, p.many);
        assert.ok(p.many <= (little ? 3 : 8));
        assert.equal(new Set(p.finds.map((f) => f.kind)).size, 3);
        at.forEach((a, i) => {
          assert.ok(Math.hypot(...a) > 4 && Math.hypot(...a) < FIELD, id);
          at.slice(i + 1).forEach((b) => assert.ok(far(a, b) > 2.1, `${id} ${little} ${trips} ${far(a, b)}`));
        });
      }
});
test('riddles start only when every place has been visited, and never for Askia', () => {
  let log = newLog();
  for (const id of MAP) {
    assert.equal(riddleNow(log), false);
    log = finishTrip(log, id);
  }
  assert.equal(riddleNow(log), true);
  assert.equal(riddleNow(log, true), false);
});
test('what he finds is kept, once each, for each boy, and a damaged save starts again', () => {
  const store = box();
  let log = noteFind(noteFind(newLog(), 'mars', 'dust'), 'mars', 'dust');
  assert.deepEqual(log.seen.mars, ['dust']);
  log = finishTrip(log, 'mars', ['dust', 'volcano']);
  assert.deepEqual(log.seen.mars, ['dust', 'volcano']);
  assert.ok(writeLog('askia', log, store));
  assert.deepEqual(readLog('askia', store), log);
  assert.deepEqual(readLog('amari', store), newLog());
  for (const bad of [
    '{',
    'null',
    '[]',
    JSON.stringify({ ...log, trips: -1 }),
    JSON.stringify({ ...log, done: { sun: 1 } }),
    JSON.stringify({ ...log, seen: { mars: ['heart'] } }),
  ])
    assert.deepEqual(readLog('amari', box({ amari_space_explorer_v1: bad })), newLog());
});
test('no line has a gap in it', () => {
  for (const line of SPACE_LINES) {
    assert.doesNotMatch(line, /undefined|null/);
    assert.match(line, /[.!?]$/);
    assert.ok(line.length < 95, line);
  }
});
