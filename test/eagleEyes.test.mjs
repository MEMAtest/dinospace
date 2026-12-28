import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ANIMALS, KINDS, PLACES, PLACE_IDS, SHOTS, STOPS, TOP, emptyEagle, endStop, isOpen, kindsOf, makeStop, mendEagle,
  canDiffer, nextPlace, openPlaces, pageFull, paintsFor, readEagle, startTrip, stopNow, writeEagle,
} from '../src/components/games/eagle/eaglePlan.js';

const look = ({ id, balloon, paint, size, away }) => JSON.stringify([id, balloon, paint, size, away]);
const every = (run) => {
  for (const little of [true, false]) for (const place of PLACE_IDS) for (const kind of KINDS) for (let level = 0; level <= TOP; level += 1)
    for (let seed = 1; seed <= 25; seed += 1) run(makeStop({ kind, place, level, seed }, little), { little, level, seed });
};
test('every puzzle has exactly the answers that it says, and everybody has their own place', () => {
  every((s, how) => {
    const where = `${JSON.stringify(how)} ${JSON.stringify(s)}`;
    if (s.kind !== 'peek') assert.equal(new Set(s.cast.map(({ slot }) => slot)).size, s.cast.length, where);
    s.cast.forEach(({ slot, id }) => assert.ok(slot >= 0 && slot < s.n && PLACES[s.place].includes(id), where));
    assert.ok(s.answers.every((slot) => slot >= 0 && slot < s.n) || s.kind === 'peek', where);
    const at = (slot) => s.cast.find((one) => one.slot === slot);
    if (s.kind === 'odd') {
      const kinds = new Map();
      s.cast.forEach((one) => kinds.set(look(one), (kinds.get(look(one)) ?? 0) + 1));
      assert.equal(kinds.size, 2, where);
      assert.equal(kinds.get(look(at(s.answers[0]))), 1, where);
      assert.ok(s.cast.length >= 3, where);
    }
    if (s.kind === 'changed') assert.notEqual(look(s.change), look(at(s.change.slot)), where);
    if (s.kind === 'clue') {
      const right = s.cast.filter(({ id, balloon }) => id === s.id && (!s.balloon || balloon === s.balloon));
      assert.deepEqual(right.map(({ slot }) => slot), s.answers, where);
    }
    if (s.kind === 'gone') {
      assert.ok(s.options.length >= 2 && s.options.includes(s.id) && new Set(s.options).size === s.options.length, where);
      assert.equal(s.cast.filter(({ id }) => id === s.id).length, 1, where);
    }
    if (s.kind === 'hide') assert.ok(s.need >= 1 && s.need <= s.cast.length && s.cast.length <= s.n, where);
    if (s.kind === 'shuffle') assert.ok(s.swaps.length >= 2 && s.swaps.every(([a, b]) => a !== b), where);
    if (s.kind === 'peek') {
      assert.ok(s.order.filter(({ id }) => id === s.id).length > SHOTS * 3, where);
      assert.equal(s.order[0].id, s.id, where);
      s.order.forEach(({ slot }, i) => assert.ok(!i || slot !== s.order[i - 1].slot, where));
    }
  });
});
test('one of several hidden animals is asked for by name only if there is one of it', () => {
  every((s) => {
    if (s.kind === 'hide' && !s.all) assert.equal(s.cast.filter(({ id }) => id === s.id).length, 1);
  });
});
test('all the kinds take turns', () => {
  const met = Object.fromEntries(KINDS.map((id) => [id, 0]));
  for (let i = 0; i < KINDS.length; i += 1) {
    const list = kindsOf(i);
    assert.equal(new Set(list).size, STOPS);
    list.forEach((id) => (met[id] += 1));
  }
  assert.ok(Object.values(met).every((n) => n === STOPS));
});
test('flying opens new places and fills the album', () => {
  let save = emptyEagle();
  assert.equal(openPlaces(save), 3);
  for (let trip = 0; trip < 60; trip += 1) {
    save = startTrip(save, nextPlace(save), 5 + trip);
    for (let i = 0; i < STOPS; i += 1) {
      const stop = stopNow(save, trip % 2 === 0);
      assert.deepEqual(stopNow(mendEagle(JSON.parse(JSON.stringify(save))), trip % 2 === 0), stop);
      save = endStop(save, [stop.id], i === 3 ? 1 : 0);
    }
    assert.equal(save.now, null);
  }
  assert.equal(openPlaces(save), PLACE_IDS.length);
  assert.ok(PLACE_IDS.every((id) => pageFull(save, id)), JSON.stringify(save.seen));
  assert.equal(Object.keys(save.seen).length, ANIMALS.length);
});
test('good looking makes it harder, and slips make it easier', () => {
  let save = startTrip(emptyEagle(), 'farm', 3);
  for (let i = 0; i < 4; i += 1) save = endStop(save, ['cow'], 0);
  assert.equal(save.level, 1);
  save = endStop(save, ['pig'], 2);
  save = endStop(startTrip(save, 'sea', 3), ['crab'], 1);
  assert.equal(save.level, 0);
});
test('a damaged save is mended, and a place under a cloud cannot be entered', () => {
  assert.deepEqual(mendEagle(null), emptyEagle());
  assert.deepEqual(mendEagle({ v: 1, seen: { cow: 2, dragon: 3, pig: -1 }, trips: 'x', level: 99, now: { place: 'japan', stop: 0, seed: 3, level: 0 } }), {
    ...emptyEagle(),
    seen: { cow: 2 },
  });
  const map = new Map(),
    store = { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, v) };
  const save = startTrip(emptyEagle(), 'sea', 9);
  writeEagle('askia', save, store);
  assert.deepEqual(readEagle('askia', store), save);
  assert.deepEqual(readEagle('amari', store), emptyEagle());
  assert.equal(isOpen(save, 'japan'), false);
});

test('the odd one can always be told apart, and nobody hides twice', () => {
  for (const little of [true, false])
    for (const place of PLACE_IDS)
      for (let level = 0; level < 5; level += 1)
        for (let seed = 1; seed < 60; seed += 1) {
          for (const kind of ['odd', 'changed']) {
            const stop = makeStop({ kind, place, level, seed }, little),
              one = kind === 'odd' ? stop.cast[0] : stop.change;
            if (one.paint) assert.ok(paintsFor(one.id).includes(one.paint), `${one.id} ${one.paint}`);
            if (one.away) assert.ok(canDiffer(one.id, 'away'), one.id);
          }
          const { cast, all } = makeStop({ kind: 'hide', place, level, seed }, little);
          if (all) assert.equal(new Set(cast.map(({ id }) => id)).size, cast.length, place);
        }
});

test('a trip that he leaves for another place waits for him', () => {
  let save = startTrip(emptyEagle(), 'savanna', 9);
  save = endStop(endStop(save, ['zebra'], 0), ['lion'], 0);
  assert.equal(nextPlace(save), 'savanna');
  const sea = startTrip(save, 'sea', 4);
  assert.equal(sea.now.place, 'sea');
  assert.equal(sea.now.stop, 0);
  const back = startTrip(mendEagle(JSON.parse(JSON.stringify(sea))), 'savanna', 5);
  assert.deepEqual([back.now.stop, back.now.seed, back.now.got], [2, 9, ['zebra', 'lion']]);
  assert.equal(back.left.sea.place, 'sea');
  assert.deepEqual(mendEagle({ ...sea, left: { savanna: { place: 'sea' }, moon: 3 } }).left, {});
});
