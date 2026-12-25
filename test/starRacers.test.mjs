import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { ALL_QUESTIONS, BIG, GATES, KARTS, LANE, LENGTH, LITTLE, TRACKS, finishRace, gateAt, makeDeck, makeQuestion, makeThings, newRacer, openKarts, passedBy, placeOf, readRacer, validRacer, writeRacer } from '../src/components/games/racer/racePlan.js';
import { RACE_LINES } from '../src/components/games/racer/raceWords.js';
import { getOfflineVoiceClip } from '../src/data/offlineVoice.js';

test('every question has three different answers and exactly one is right', () => {
  for (const id of ALL_QUESTIONS) for (let i = 0; i < 12; i += 1) { const q = makeQuestion(id); assert.equal(new Set(q.lanes).size, 3, id); assert.ok(q.right >= 0 && q.right < 3, id); assert.ok(RACE_LINES.includes(q.line), q.line); }
});
test('every level gives both boys a full race with no question twice', () => {
  for (const [big, levels] of [[false, LITTLE], [true, BIG]]) levels.forEach((_, level) => { const deck = makeDeck({ level, big, missed: [] }); assert.equal(deck.length, GATES); assert.equal(new Set(deck).size, GATES); });
});
test('a question he missed comes back', () => {
  const [first] = makeDeck({ level: 2, big: true, missed: [] }); assert.ok(Array.from({ length: 12 }, () => makeDeck({ level: 2, big: true, missed: [first] })).some((deck) => deck.includes(first)));
});
test('nothing on the road stands in a gate, and the road is long enough', () => {
  for (const big of [false, true]) for (let i = 0; i < 30; i += 1) for (const one of makeThings({ big })) { assert.ok(one.s > 0 && one.s < LENGTH); assert.ok(one.lane >= 0 && one.lane <= 2); if (one.kind !== 'star') for (let g = 0; g < GATES; g += 1) assert.ok(Math.abs(one.s - gateAt(g)) > 10, `${one.kind} ${one.s}`); }
  assert.ok(LANE > 3);
});
test('getting more right never means a worse place, and all right comes first', () => {
  for (const big of [false, true]) { for (let n = 1; n <= GATES; n += 1) assert.ok(passedBy(n, big) >= passedBy(n - 1, big)); assert.equal(placeOf(GATES, big), 1); assert.equal(placeOf(0, big), 4); }
});
test('a race always finishes, opens karts and moves to a new track', () => {
  let save = newRacer(); const seen = [];
  for (let i = 0; i < 14; i += 1) { const deck = makeDeck({ level: save.level, big: true, missed: save.missed }), end = finishRace(save, deck.map((id) => [id, true]), true); assert.equal(end.place, 1); if (end.fresh) seen.push(end.fresh); save = end.save; assert.ok(validRacer(save, true)); }
  assert.deepEqual(seen, KARTS.slice(3)); assert.equal(openKarts(save.races).length, KARTS.length); assert.ok(save.level > 0);
  for (let i = 0; i < 30; i += 1) save = finishRace(save, makeDeck({ level: save.level, big: true, missed: save.missed }).map((id) => [id, false]), true).save;
  assert.equal(save.level, 0); assert.ok(validRacer(save, true));
});
test('second goes count for overtaking but not for levelling up', () => { const answers = makeDeck({ level: 0, big: true, missed: [] }).map((id, i) => [id, i > 2]); assert.equal(finishRace(newRacer(), answers, true, 6).place, 1); assert.equal(finishRace(newRacer(), answers, true, 6).right, 3); });
test('damaged saves start again safely', () => {
  const box = new Map(), storage = { getItem: (id) => box.get(id) ?? null, setItem: (id, v) => box.set(id, v) };
  for (const bad of ['{', 'null', '[]', '{"version":1}', JSON.stringify({ ...newRacer(), kart: 'saucer' }), JSON.stringify({ ...newRacer(), level: 99 }), JSON.stringify({ ...newRacer(), missed: ['zz'] })]) { box.set('amari_racer_v1', bad); assert.deepEqual(readRacer('amari', true, storage), newRacer()); }
  const good = { ...newRacer(), races: 4, kart: 'shark' }; writeRacer('amari', good, storage); assert.deepEqual(readRacer('amari', true, storage), good); assert.deepEqual(readRacer('askia', false, storage), newRacer());
});
test('every line is recorded and every track has a picture', () => { RACE_LINES.forEach((line) => assert.ok(getOfflineVoiceClip(line, 'en-US'), line)); TRACKS.forEach(({ id }) => assert.ok(existsSync(`public/art/racer/${id}.webp`), id)); });
