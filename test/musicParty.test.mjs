import test from 'node:test';
import assert from 'node:assert/strict';
import {
  KEYS,
  SONGS,
  keysFor,
  letterOf,
  midiOf,
  newPlay,
  newTunes,
  nextSong,
  notesFor,
  played,
  press,
  readTunes,
  songOf,
  timing,
  validTunes,
} from '../src/components/games/tunes/tunesPlan.js';
import {
  BEATS,
  COUNT_IN,
  FIRST,
  LEVELS,
  MOST_PARTS,
  MOST_SONGS,
  STEPS,
  addNotes,
  afterCopy,
  beatAt,
  boxFor,
  mendMusic,
  canJoin,
  copyPress,
  copyRound,
  fromBand,
  hasRoom,
  isEmpty,
  newMusic,
  newSong,
  openSong,
  pitchOf,
  readMusic,
  recordFrom,
  shelfOf,
  songAt,
  songNow,
  studioKeys,
  toggleOff,
  withSong,
  withoutSong,
  writeMusic,
} from '../src/components/games/tunes/studioPlan.js';
import { AHEAD, createClock } from '../src/components/games/tunes/clock.js';
import { TUNE_VOICES } from '../src/components/games/tunes/instruments.js';
import { CEILING, pluck, softCap } from '../src/components/games/tunes/synth.js';
import { MERGED, tileFor } from '../src/data/journeys.js';
import { settle } from '../src/data/familySave.js';
import { existsSync } from 'node:fs';
import { SOUNDS, TUNE_SOUNDS } from '../src/components/games/tunes/tunesPlan.js';
import { PRAISE, SOUND_WORD, TUNE_LINES } from '../src/components/games/tunes/tunesWords.js';
import { getOfflineVoiceClip } from '../src/data/offlineVoice.js';

test('every tune fits the eight keys and is a sensible length', () => {
  assert.equal(new Set(SONGS.map(({ id }) => id)).size, SONGS.length);
  for (const song of SONGS) {
    assert.ok(
      song.notes.every(({ key, beats }) => key >= 0 && key < KEYS && beats > 0),
      song.id,
    );
    assert.ok(song.short >= 9 && song.short <= 15);
    assert.ok(timing(song, true).long < 30);
    assert.ok(notesFor(song, false).length < song.notes.length);
  }
});
test('well known openings are right, note by note', () => {
  const open = (id, n) =>
    songOf(id)
      .notes.slice(0, n)
      .map(({ key }) => midiOf(key, songOf(id)));
  assert.deepEqual(open('twinkle', 7), [60, 60, 67, 67, 69, 69, 67]);
  assert.deepEqual(open('mary', 7), [64, 62, 60, 62, 64, 64, 64]);
  assert.deepEqual(open('joy', 8), [64, 64, 65, 67, 67, 65, 64, 62]);
  assert.deepEqual(open('birthday', 6), [60, 60, 62, 60, 65, 64]);
  assert.equal(midiOf(6, songOf('birthday')), 70);
  assert.equal(letterOf(6, songOf('birthday')), 'B♭');
  assert.equal(midiOf(6), 71);
});
test('the little brother gets only the keys he needs', () => {
  for (const song of SONGS) {
    const keys = keysFor(song, false);
    assert.ok(keys.length >= 4);
    assert.ok(notesFor(song, false).every(({ key }) => keys.includes(key)));
  }
  assert.equal(keysFor(null, false).length, KEYS);
  assert.equal(keysFor(SONGS[0], true).length, KEYS);
});
test('a wrong key never loses his place, and the little one is never stuck', () => {
  const notes = notesFor(SONGS[0], false);
  let play = newPlay();
  for (let i = 0; i < 2; i += 1) {
    play = press(play, 7, notes, false);
    assert.equal(play.at, 0);
    assert.equal(play.ok, false);
  }
  play = press(play, 7, notes, false);
  assert.equal(play.ok, true);
  assert.equal(play.sound, notes[0].key);
  let big = newPlay();
  for (let i = 0; i < 9; i += 1) big = press(big, 7, notes, true);
  assert.equal(big.at, 0);
  for (const song of SONGS)
    for (const old of [true, false]) {
      const list = notesFor(song, old);
      let at = newPlay();
      list.forEach(({ key }) => {
        at = press(at, key, list, old);
      });
      assert.equal(at.done, true, song.id);
    }
});
test('songs he has not played are offered first', () => {
  let save = newTunes();
  const seen = new Set();
  for (let i = 0; i < SONGS.length; i += 1) {
    const id = nextSong(save);
    seen.add(id);
    save = played(save, id);
  }
  assert.equal(seen.size, SONGS.length);
  assert.ok(validTunes(save));
});
test('damaged saves start again safely', () => {
  for (const bad of [
    '{',
    'null',
    '{"version":1,"sound":"kazoo","played":{}}',
    '{"version":1,"sound":"piano","played":{"zz":1}}',
    '{"version":1,"sound":"piano","played":[]}',
  ])
    assert.deepEqual(readTunes('amari', { getItem: () => bad }), newTunes());
});
test('every line is recorded', () => TUNE_LINES.forEach((line) => assert.ok(getOfflineVoiceClip(line, 'en-US'), line)));

const memory = () => {
  const map = new Map();
  return { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, String(v)) };
};
const dice = (seed) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

test('twelve instruments, each with a sound, a name and a picture', () => {
  assert.equal(SOUNDS.length, 12);
  for (const id of SOUNDS) {
    assert.equal(typeof TUNE_VOICES[id], 'function', id);
    assert.ok(SOUND_WORD[id]);
    assert.ok(existsSync(`public/art/instruments/${id}.webp`), id);
  }
  assert.ok(!TUNE_SOUNDS.includes('drums'));
});
test('every beat has sounds that exist, and a picture', () => {
  for (const beat of BEATS) {
    assert.ok(existsSync(`public/art/things/${beat.art}.webp`), beat.art);
    for (const row of Object.values(beat.rows)) assert.equal(row.length, STEPS, beat.id);
    let n = 0;
    for (let i = 0; i < STEPS; i += 1)
      for (const { who } of beatAt(beat.id, i)) {
        n += 1;
        assert.equal(typeof TUNE_VOICES[who], 'function', who);
      }
    assert.ok(n > 10, beat.id);
  }
  assert.deepEqual(beatAt(null, 0), []);
});
test('recording starts on the next strong beat, with time to get ready', () => {
  assert.equal(recordFrom(null) - FIRST, COUNT_IN);
  for (let at = STEPS; at < STEPS * 4; at += 0.3) {
    const from = recordFrom(at);
    assert.equal(from % 4, 0);
    // He is never left wondering: the red light comes within three seconds or so.
    assert.ok(from - at >= COUNT_IN - 1 && from - at < COUNT_IN + 4);
  }
  assert.equal(boxFor(31.6, 32), 0);
  assert.equal(boxFor(30.9, 32), null);
  assert.equal(boxFor(35.4, 32), 3);
  assert.equal(boxFor(47.7, 32), 0, 'a little early for the next time round');
  assert.equal(boxFor(49, 32), null);
  // Starting part of the way round, a note still lands where he heard it.
  assert.equal(boxFor(40.2, 40), 8);
  assert.equal(boxFor(49.1, 40), 1);
  assert.equal(boxFor(56.2, 40), 8);
});
test('layers: added, undone, rested, and never more than the stage holds', () => {
  let song = addNotes(newSong(), 'drums', [
    [0, 1],
    [0, 1],
    [4, 0],
  ]);
  assert.deepEqual(song.parts.drums, [
    [0, 1],
    [4, 0],
  ]);
  song = addNotes(song, 'harp', [[4, 2]]);
  assert.deepEqual(songAt(song, 4), [
    { sound: 'drums', key: 0 },
    { sound: 'harp', key: 2 },
  ]);
  assert.deepEqual(songAt(toggleOff(song, 'drums'), 4), [{ sound: 'harp', key: 2 }]);
  assert.deepEqual(toggleOff(toggleOff(song, 'drums'), 'drums'), song);
  assert.equal(addNotes(song, 'flute', []), song);
  for (const id of SOUNDS) song = addNotes(song, id, [[1, 0]]);
  assert.equal(Object.keys(song.parts).length, MOST_PARTS);
  assert.ok(canJoin(song, 'drums'));
  assert.ok(!canJoin(song, 'robot'));
  assert.equal(pitchOf('drums', 3), 3);
  assert.equal(pitchOf('piano', 0), 60);
  assert.ok(studioKeys(false).every((key) => studioKeys(true).includes(key)));
});
test('the shelf keeps every song, and an empty one takes no room', () => {
  let save = newMusic();
  assert.equal(withSong(save, newSong()), save);
  for (let i = 0; i < MOST_SONGS; i += 1) save = withSong(openSong(save, null), addNotes(newSong(), 'piano', [[i % STEPS, 0]]));
  assert.equal(shelfOf(save).length, MOST_SONGS);
  assert.equal(new Set(shelfOf(save).map(({ at }) => at)).size, MOST_SONGS);
  assert.ok(!hasRoom(save));
  const box = memory();
  assert.ok(writeMusic('amari', save, box));
  assert.deepEqual(readMusic('amari', true, box), save);
  const { now } = save;
  save = withoutSong(save, now);
  assert.equal(save.now, null);
  assert.ok(isEmpty(songNow(save)));
  assert.ok(hasRoom(save));
  assert.equal(openSong(save, 'nope'), save);
});
test('damaged songs are mended, and good ones beside them are kept', () => {
  const box = memory(),
    good = addNotes(newSong(), 'harp', [[3, 4]]);
  box.setItem(
    'askia_music_v1',
    JSON.stringify({
      songs: {
        a: { ...good, at: 2 },
        b: 7,
        c: { parts: { harp: [[99, 0], 'x'] } },
        d: {
          parts: {
            harp: [
              [1, 1],
              [2, 50],
            ],
          },
          beat: 'nope',
          off: ['drums'],
        },
      },
      now: 'b',
      level: 99,
      rounds: -3,
    }),
  );
  const save = readMusic('askia', false, box);
  assert.deepEqual(Object.keys(save.songs), ['a', 'd']);
  assert.deepEqual(save.songs.d, { beat: null, parts: { harp: [[1, 1]] }, off: [], at: 0 });
  assert.deepEqual([save.now, save.level, save.rounds], [null, 0, 0]);
  for (const text of ['{', 'null', '[]', '7', '""']) {
    box.setItem('askia_music_v1', text);
    assert.deepEqual(readMusic('askia', false, box), newMusic());
  }
  const locked = {
    getItem: () => {
      throw Error('no');
    },
    setItem: () => {
      throw Error('no');
    },
  };
  assert.deepEqual(readMusic('askia', false, locked), newMusic());
  assert.equal(writeMusic('askia', newMusic(), locked), false);
});
test('songs from the old Band game come with him, and its save is left alone', () => {
  const row = (...on) => Array.from({ length: 8 }, (_, i) => on.find(([at]) => at === i)?.[1] ?? 0),
    none = Array(5).fill(row());
  const old = {
    version: 1,
    level: 2,
    streak: 0,
    rounds: 7,
    slot: 0,
    songs: [[row([0, 1], [2, 5]), row(), row([0, 1]), row([1, 3]), row([3, 1])], none, none],
  };
  const save = fromBand(old, false);
  assert.deepEqual(Object.keys(save.songs), ['band-1']);
  assert.equal(save.rounds, 7);
  assert.deepEqual(save.songs['band-1'].parts, {
    guitar: [
      [0, 0],
      [4, 5],
    ],
    drums: [
      [0, 0],
      [6, 2],
    ],
    trumpet: [[2, 2]],
  });
  const box = memory(),
    text = JSON.stringify(old);
  box.setItem('amari_band_v1', text);
  assert.equal(shelfOf(readMusic('amari', false, box)).length, 1);
  assert.equal(box.getItem('amari_band_v1'), text);
  assert.equal(MERGED.band, 'tunes');
  assert.equal(tileFor('band', true), 'tunes');
});
test('two tablets: no song is lost', () => {
  const one = addNotes(newSong(), 'harp', [[3, 4]]),
    a = JSON.stringify({ ...newMusic(), songs: { x: one } }),
    b = JSON.stringify({ ...newMusic(), songs: { y: one, z: one } });
  assert.deepEqual(Object.keys(JSON.parse(settle('amari_music_v1', a, b)).songs).sort(), ['x', 'y', 'z']);
});
test('copying: tunes grow and shrink, and every tune can be finished', () => {
  for (const big of [false, true]) {
    const levels = LEVELS[big ? 'big' : 'little'];
    levels.forEach((size, level) => {
      for (let seed = 1; seed < 40; seed += 1) {
        let round = copyRound(level, big, dice(seed * 77));
        assert.equal(round.notes.length, size);
        assert.ok(round.notes.every((key, i) => round.keys.includes(key) && key !== round.notes[i - 1]));
        const wrong = round.keys.find((key) => key !== round.notes[0]),
          slip = copyPress(round, wrong);
        assert.ok(!slip.ok && slip.round.at === 0 && slip.round.wrong === 1);
        let done = false;
        for (const key of round.notes) ({ round, done } = copyPress(round, key));
        assert.ok(done);
      }
    });
    let save = newMusic();
    for (let i = 0; i < 40; i += 1) save = afterCopy(save, 0, big);
    assert.equal(save.level, levels.length - 1);
    assert.equal(save.rounds, 40);
    assert.equal(afterCopy(save, 3, big).level, levels.length - 2);
    assert.equal(afterCopy(newMusic(), 9, big).level, 0);
  }
});
test('beats are booked on the audio clock, a little early and exactly spaced', () => {
  let now = 0;
  const booked = [],
    seen = [],
    clock = createClock({
      now: () => now,
      every: 0.25,
      sound: (e) => booked.push({ ...e, at: now }),
      look: (e) => seen.push({ ...e, at: now }),
    });
  assert.equal(clock.at(), null);
  assert.ok(!clock.busy());
  clock.start(8, 0.1);
  for (now = 0; now < 3; now += 0.03) {
    clock.tick();
    clock.frame();
  }
  assert.ok(booked.length >= 12);
  booked.forEach((e, i) => {
    assert.equal(e.step, 8 + i);
    assert.ok(Math.abs(e.time - (0.1 + i * 0.25)) < 1e-9);
    assert.ok(e.time - e.at <= AHEAD + 1e-9);
  });
  seen.forEach((e) => assert.ok(e.at >= e.time && e.at - e.time < 0.05));
  assert.ok(Math.abs(clock.at(1.1) - 12) < 1e-9);
  // After a stall it carries on from now instead of rushing to catch up.
  now = 100;
  const before = booked.length;
  clock.tick();
  assert.equal(booked.length, before + 1);
  clock.stop();
  assert.ok(!clock.busy());
});
test('the string and the safety cap stay inside their limits', () => {
  const string = pluck(261.63, 44100);
  assert.ok(string.some((v) => Math.abs(v) > 0.3) && string.every((v) => Math.abs(v) <= 1.0001));
  assert.ok(softCap().every((v) => Math.abs(v) <= CEILING));
});
test('the praise is recorded too, and lines are short', () => {
  PRAISE.forEach((line) => assert.ok(getOfflineVoiceClip(line, 'en-US'), line));
  assert.ok(TUNE_LINES.every((line) => line.length <= 72));
});
test('a damaged save never names a song that is not there', () => {
  for (const now of ['__proto__', 'toString', 'nope', 7]) assert.equal(mendMusic({ songs: {}, now }, true).now, null);
});
