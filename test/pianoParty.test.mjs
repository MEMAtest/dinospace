import test from 'node:test';
import assert from 'node:assert/strict';
import { KEYS, SONGS, keysFor, letterOf, midiOf, newPlay, newTunes, nextSong, notesFor, played, press, readTunes, songOf, timing, validTunes } from '../src/components/games/tunes/tunesPlan.js';
import { TUNE_LINES } from '../src/components/games/tunes/tunesWords.js';
import { getOfflineVoiceClip } from '../src/data/offlineVoice.js';

test('every tune fits the eight keys and is a sensible length', () => {
  assert.equal(new Set(SONGS.map(({ id }) => id)).size, SONGS.length);
  for (const song of SONGS) { assert.ok(song.notes.every(({ key, beats }) => key >= 0 && key < KEYS && beats > 0), song.id); assert.ok(song.short >= 9 && song.short <= 15); assert.ok(timing(song, true).long < 30); assert.ok(notesFor(song, false).length < song.notes.length); }
});
test('well known openings are right, note by note', () => {
  const open = (id, n) => songOf(id).notes.slice(0, n).map(({ key }) => midiOf(key, songOf(id)));
  assert.deepEqual(open('twinkle', 7), [60, 60, 67, 67, 69, 69, 67]); assert.deepEqual(open('mary', 7), [64, 62, 60, 62, 64, 64, 64]); assert.deepEqual(open('joy', 8), [64, 64, 65, 67, 67, 65, 64, 62]);
  assert.deepEqual(open('birthday', 6), [60, 60, 62, 60, 65, 64]); assert.equal(midiOf(6, songOf('birthday')), 70); assert.equal(letterOf(6, songOf('birthday')), 'B♭'); assert.equal(midiOf(6), 71);
});
test('the little brother gets only the keys he needs', () => { for (const song of SONGS) { const keys = keysFor(song, false); assert.ok(keys.length >= 4); assert.ok(notesFor(song, false).every(({ key }) => keys.includes(key))); } assert.equal(keysFor(null, false).length, KEYS); assert.equal(keysFor(SONGS[0], true).length, KEYS); });
test('a wrong key never loses his place, and the little one is never stuck', () => {
  const notes = notesFor(SONGS[0], false); let play = newPlay(); for (let i = 0; i < 2; i += 1) { play = press(play, 7, notes, false); assert.equal(play.at, 0); assert.equal(play.ok, false); } play = press(play, 7, notes, false); assert.equal(play.ok, true); assert.equal(play.sound, notes[0].key);
  let big = newPlay(); for (let i = 0; i < 9; i += 1) big = press(big, 7, notes, true); assert.equal(big.at, 0);
  for (const song of SONGS) for (const old of [true, false]) { const list = notesFor(song, old); let at = newPlay(); list.forEach(({ key }) => { at = press(at, key, list, old); }); assert.equal(at.done, true, song.id); }
});
test('songs he has not played are offered first', () => { let save = newTunes(); const seen = new Set(); for (let i = 0; i < SONGS.length; i += 1) { const id = nextSong(save); seen.add(id); save = played(save, id); } assert.equal(seen.size, SONGS.length); assert.ok(validTunes(save)); });
test('damaged saves start again safely', () => { for (const bad of ['{', 'null', '{"version":1,"sound":"tuba","played":{}}', '{"version":1,"sound":"piano","played":{"zz":1}}', '{"version":1,"sound":"piano","played":[]}']) assert.deepEqual(readTunes('amari', { getItem: () => bad }), newTunes()); });
test('every line is recorded', () => TUNE_LINES.forEach((line) => assert.ok(getOfflineVoiceClip(line, 'en-US'), line)));
