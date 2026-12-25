import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { BIG, LITTLE, ROWS, SPELLS, SPOTS, TARGETS, THINGS, artOf, cast, learn, littleKeys, meaning, newMagic, newTry, nextWord, pressLetter, readMagic, validMagic } from '../src/components/games/magicwords/magicPlan.js';
import { MAGIC_LINES, doneLine, spellLine } from '../src/components/games/magicwords/spellWords.js';
import { getOfflineVoiceClip } from '../src/data/offlineVoice.js';

test('every word he is asked for means something, has a picture and can be typed', () => {
  const keys = new Set(ROWS.flat()); assert.equal(keys.size, 26);
  for (const word of [...TARGETS, ...THINGS]) { assert.equal(meaning(word)?.id, word); assert.ok([...word].every((letter) => keys.has(letter)), word); if (!SPELLS[word]) assert.ok(existsSync(`public/art/things/${artOf(word)}.webp`), word); }
});
test('the little brother only has short words, and all their letters are on his keys', () => {
  for (const [things, spells] of LITTLE) for (const word of [...things, ...spells]) { assert.ok(word.length <= 4, word); for (let level = 0; level < 3; level += 1) { const keys = littleKeys(word, level); assert.ok([...word].every((c) => keys.includes(c))); assert.ok(keys.length <= 6); assert.equal(new Set(keys).size, keys.length); } }
});
test('words change every time and spells only come when there is something to try them on', () => {
  for (const [big, levels] of [[true, BIG], [false, LITTLE]]) for (let level = 0; level < levels.length; level += 1) { let save = { ...newMagic(), level }; for (let i = 0; i < 80; i += 1) { const word = nextWord(save, big); assert.ok(TARGETS.includes(word)); assert.notEqual(word, save.recent[0]); if (SPELLS[word]) assert.ok(save.scene.length); save = cast({ ...learn(save, word, 0, big), level }, meaning(word)); assert.ok(validMagic(save, big), JSON.stringify(save)); } assert.equal(save.scene.length, SPOTS); }
});
test('wrong letters never go in, and the right ones finish the word', () => { let one = newTry(); one = pressLetter(one, 'x', 'dog'); assert.equal(one.typed, 0); assert.equal(one.slips, 1); for (const c of 'dog') one = pressLetter(one, c, 'dog'); assert.equal(one.done, true); assert.equal(one.missed, 1); });
test('it gets harder when he does well and easier when he finds it hard', () => { let save = newMagic(); for (let i = 0; i < 5; i += 1) save = learn(save, 'cat', 0, true); assert.equal(save.level, 1); for (let i = 0; i < 2; i += 1) save = learn(save, 'frog', 4, true); assert.equal(save.level, 0); assert.ok(save.missed.includes('frog')); });
test('spells change the newest thing, and the sky', () => { let save = cast(newMagic(), meaning('cat')); save = cast(save, meaning('dog')); save = cast(save, meaning('blue')); save = cast(save, meaning('big')); assert.deepEqual(save.scene.map(({ tint, size }) => [tint, size]), [[null, null], ['blue', 'big']]); assert.equal(cast(save, meaning('moon')).sky, 'night'); assert.equal(cast(save, meaning('snow')).sky, 'snow'); });
test('other names work, and silly words mean nothing', () => { assert.equal(meaning('Rabbit').id, 'bunny'); assert.equal(meaning('dino').id, 'dinosaur'); for (const word of ['zog', '', 'constructor', 'toString', '__proto__']) assert.equal(meaning(word), null, word); });
test('damaged saves start again safely', () => { const good = cast(newMagic(), meaning('cat')); for (const bad of ['{', 'null', '{"version":1}', JSON.stringify({ ...good, sky: 'fog' }), JSON.stringify({ ...good, scene: [{ id: 'cat', spot: 99, tint: null, size: null }] }), JSON.stringify({ ...good, scene: [...good.scene, ...good.scene] }), JSON.stringify({ ...good, scene: [{ id: 'cat', spot: 0, tint: 'toString', size: null }] })]) assert.deepEqual(readMagic('amari', true, { getItem: () => bad }), newMagic(), bad); assert.deepEqual(readMagic('amari', true, { getItem: () => JSON.stringify(good) }), good); });
test('every line is recorded', () => { MAGIC_LINES.forEach((line) => assert.ok(getOfflineVoiceClip(line, 'en-US'), line)); TARGETS.forEach((id) => { assert.ok(MAGIC_LINES.includes(spellLine(id))); assert.ok(MAGIC_LINES.includes(doneLine(id))); }); });
