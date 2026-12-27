import assert from 'node:assert/strict';
import test from 'node:test';
import {
  EMPTY,
  GIFTS,
  KINDS,
  PARTS,
  canFly,
  choicesOf,
  mayOpen,
  mendYard,
  nextKind,
  openGift,
  putOn,
  readYard,
  waiting,
  writeYard,
} from '../src/components/games/space/rocketParts.js';
import { MAP, newLog } from '../src/components/games/space/spacePlan.js';
import { SPACE_LINES } from '../src/components/games/space/spaceWords.js';

const box = (first = {}) => {
  const all = { ...first };
  return { getItem: (k) => all[k] ?? null, setItem: (k, v) => (all[k] = String(v)), all };
};
const fresh = (log = newLog(), store = box()) => readYard('amari', log, store);

test('a rocket is built one part at a time and flies with four', () => {
  let yard = fresh();
  assert.deepEqual(yard.design, EMPTY);
  assert.ok(mayOpen(yard.design, 'body') && !mayOpen(yard.design, 'nose'));
  for (const kind of ['body', 'nose', 'wings', 'engine']) {
    assert.equal(canFly(yard.design), false);
    assert.equal(nextKind(yard.design), kind);
    yard = putOn(yard, kind, choicesOf(kind, yard)[0].id);
  }
  assert.ok(canFly(yard.design) && mayOpen(yard.design, 'paint') && mayOpen(yard.design, 'badge'));
});
test('every planet gives one part, and only after he has been there', () => {
  assert.deepEqual(Object.keys(GIFTS).sort(), [...MAP].sort());
  let yard = fresh();
  for (const kind of KINDS) {
    assert.ok(choicesOf(kind, yard).length >= 3, kind);
    assert.ok(PARTS[kind].length <= 8, kind);
  }
  assert.deepEqual(waiting(yard, newLog()), []);
  const log = { ...newLog(), trips: 1, done: { mars: 1 } };
  assert.deepEqual(waiting(yard, log), ['mars']);
  yard = openGift(yard, 'mars');
  assert.equal(yard.design.nose, 'drill');
  assert.ok(choicesOf('nose', yard).some(({ id }) => id === 'drill'));
  assert.deepEqual(waiting(yard, log), []);
});
test('his old rocket and his old trips come with him, and the old save stays as it was', () => {
  const old = JSON.stringify([1, 2, 3, 1, 3, 0]),
    store = box({ 'rocket_workshop_v1:amari': old }),
    yard = readYard('amari', { ...newLog(), trips: 2, done: { moon: 1, saturn: 1 } }, store);
  assert.ok(yard.fresh && canFly(yard.design));
  assert.deepEqual(yard.design, { body: 'round', nose: 'dome', wings: 'plane', engine: 'two', paint: 'blue', badge: 'star' });
  assert.deepEqual([...yard.opened].sort(), ['moon', 'saturn']);
  writeYard('amari', yard, store);
  assert.equal(store.all['rocket_workshop_v1:amari'], old);
  const again = readYard('amari', newLog(), store);
  assert.equal(again.fresh, false);
  assert.deepEqual(again.design, yard.design);
  assert.equal(readYard('askia', newLog(), store).design.body, null);
});
test('a damaged save never gives a part he has not earned, and never stops the game', () => {
  assert.equal(mendYard(null), null);
  assert.equal(mendYard({ version: 2 }), null);
  const mended = mendYard({ version: 1, design: { body: 'tall', nose: 'drill', wings: 7 }, opened: ['nowhere', 'moon', 'moon'] });
  assert.deepEqual(mended, { version: 1, design: { ...EMPTY, body: 'tall' }, opened: ['moon'] });
  for (const bad of ['oops', '[]', '{"version":1}', 'null'])
    assert.deepEqual(readYard('amari', newLog(), box({ amari_space_rocket_v1: bad })).design, EMPTY);
});
test('every part is said out loud', () => {
  for (const kind of KINDS) for (const { say } of PARTS[kind]) assert.ok(SPACE_LINES.includes(say), say);
});
