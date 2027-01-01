import { oneSoon } from '../../../data/soon.js';

// Music Party: the tunes to learn. No drawing and no sound in this file.
// Eight keys: C D E F G A B and the next C. A tune is written as key numbers
// 1 to 8, each with how many beats it lasts when it isn't 1.
export const KEYS = 8;
const SCALE = [0, 2, 4, 5, 7, 9, 11, 12];
export const LETTERS = Object.freeze(['C', 'D', 'E', 'F', 'G', 'A', 'B', 'C']);
export const COLOURS = Object.freeze(['#ff4b5c', '#ff8a2a', '#ffc91f', '#46c04d', '#18b7b0', '#2f8cff', '#8d5cf6', '#ff5fae']);

const read = (text) =>
  Object.freeze(
    text
      .trim()
      .split(/\s+/)
      .filter((one) => one !== '|')
      .map((one) => {
        const [, key, beats] = /^(\d)(?::([\d.]+))?$/.exec(one);
        return Object.freeze({ key: Number(key) - 1, beats: Number(beats ?? 1) });
      }),
  );
// `short` is how many notes the little brother plays. `flat` lowers a key.
export const SONGS = Object.freeze(
  [
    {
      id: 'twinkle',
      word: 'Twinkle Twinkle Little Star',
      speed: 116,
      short: 14,
      notes: '1 1 5 5 6 6 5:2 | 4 4 3 3 2 2 1:2 | 5 5 4 4 3 3 2:2 | 5 5 4 4 3 3 2:2 | 1 1 5 5 6 6 5:2 | 4 4 3 3 2 2 1:2',
    },
    {
      id: 'mary',
      word: 'Mary Had a Little Lamb',
      speed: 126,
      short: 13,
      notes: '3 2 1 2 3 3 3:2 | 2 2 2:2 3 5 5:2 | 3 2 1 2 3 3 3 3 | 2 2 3 2 1:4',
    },
    {
      id: 'macdonald',
      word: 'Old MacDonald',
      speed: 132,
      short: 12,
      notes: '4 4 4 1 2 2 1:2 | 6 6 5 5 4:3 1 | 4 4 4 1 2 2 1:2 | 6 6 5 5 4:4',
    },
    {
      id: 'row',
      word: 'Row, Row, Row Your Boat',
      speed: 152,
      short: 10,
      notes:
        '1:2 1:2 1:1.5 2:0.5 3:2 | 3:1.5 2:0.5 3:1.5 4:0.5 5:4 | 8:0.67 8:0.67 8:0.66 5:0.67 5:0.67 5:0.66 3:0.67 3:0.67 3:0.66 1:0.67 1:0.67 1:0.66 | 5:1.5 4:0.5 3:1.5 2:0.5 1:4',
    },
    {
      id: 'london',
      word: 'London Bridge',
      speed: 132,
      short: 13,
      notes: '5:1.5 6:0.5 5 4 3 4 5:2 | 2 3 4:2 3 4 5:2 | 5:1.5 6:0.5 5 4 3 4 5:2 | 2:2 5:2 3 1:3',
    },
    {
      id: 'baabaa',
      word: 'Baa Baa Black Sheep',
      speed: 120,
      short: 14,
      notes:
        '1 1 5 5 6:0.5 7:0.5 8:0.5 6:0.5 5:2 | 4 4 3 3 2 2 1:2 | 5 5:0.5 5:0.5 4 4 3 3:0.5 3:0.5 2:2 | 5 5:0.5 5:0.5 4:0.5 5:0.5 6:0.5 4:0.5 3 2 1:2',
    },
    {
      id: 'frere',
      word: 'Are You Sleeping?',
      speed: 126,
      short: 14,
      notes:
        '1 2 3 1 | 1 2 3 1 | 3 4 5:2 | 3 4 5:2 | 5:0.5 6:0.5 5:0.5 4:0.5 3 1 | 5:0.5 6:0.5 5:0.5 4:0.5 3 1 | 1 5 1:2 | 1 5 1:2',
    },
    {
      id: 'jingle',
      word: 'Jingle Bells',
      speed: 152,
      short: 11,
      notes:
        '3 3 3:2 | 3 3 3:2 | 3 5 1:1.5 2:0.5 3:4 | 4 4 4:1.5 4:0.5 4 3 3 3:0.5 3:0.5 | 3 2 2 3 2:2 5:2 | 3 3 3:2 | 3 3 3:2 | 3 5 1:1.5 2:0.5 3:4 | 4 4 4:1.5 4:0.5 4 3 3 3:0.5 3:0.5 | 5 5 4 2 1:4',
    },
    {
      id: 'birthday',
      word: 'Happy Birthday',
      speed: 112,
      short: 12,
      flat: 6,
      notes: '1:0.75 1:0.25 2 1 4 3:2 | 1:0.75 1:0.25 2 1 5 4:2 | 1:0.75 1:0.25 8 6 4 3 2 | 7:0.75 7:0.25 6 4 5 4:3',
    },
    {
      id: 'joy',
      word: 'Song of Joy',
      speed: 132,
      short: 15,
      notes: '3 3 4 5 | 5 4 3 2 | 1 1 2 3 | 3:1.5 2:0.5 2:2 | 3 3 4 5 | 5 4 3 2 | 1 1 2 3 | 2:1.5 1:0.5 1:2',
    },
  ].map((song) => Object.freeze({ ...song, notes: read(song.notes) })),
);
export const songOf = (id) => SONGS.find((song) => song.id === id) ?? null;
export const notesFor = (song, big) => (big ? song.notes : song.notes.slice(0, song.short));
// The little brother only gets the keys his tune needs, so each one is wide.
export const keysFor = (song, big) => {
  if (big || !song) return Array.from({ length: KEYS }, (_, i) => i);
  return [...new Set(notesFor(song, big).map(({ key }) => key))].sort((a, b) => a - b);
};
export const midiOf = (key, song) => 60 + SCALE[key] - (song?.flat === key ? 1 : 0);
export const letterOf = (key, song) => (song?.flat === key ? 'B♭' : LETTERS[key]);
// When each note starts, in seconds, for playing the whole tune back.
export function timing(song, big) {
  const beat = 60 / song.speed;
  let at = 0;
  const list = notesFor(song, big).map(({ key, beats }) => {
    const one = { key, at: at * beat, long: beats * beat };
    at += beats;
    return one;
  });
  return { list, beat, long: at * beat };
}

// One press. The little brother can never be stuck: after two wrong keys, the
// next press counts, whichever key it is.
export const newPlay = () => ({ at: 0, slips: 0 });
export function press(play, key, notes, big) {
  const want = notes[play.at]?.key;
  if (want === undefined) return { ...play, ok: false, done: true };
  const ok = key === want || (!big && play.slips >= 2);
  return ok
    ? { at: play.at + 1, slips: 0, ok, sound: want, done: play.at + 1 >= notes.length }
    : { at: play.at, slips: play.slips + 1, ok, sound: key, done: false };
}

export const SOUNDS = Object.freeze([
  'piano',
  'guitar',
  'xylophone',
  'drums',
  'trumpet',
  'violin',
  'flute',
  'harp',
  'bells',
  'steel',
  'cat',
  'robot',
]);
// A tune needs notes, so the drums sit out of the lessons.
export const TUNE_SOUNDS = Object.freeze(SOUNDS.filter((id) => id !== 'drums'));
export const SINGERS = Object.freeze(['cat', 'dog', 'duck', 'frog', 'cow', 'mouse', 'pig', 'bunny']);
const key = (id) => `${id || 'amari'}_tunes_v1`;
export const newTunes = () => ({ version: 1, sound: 'piano', played: {} });
export const validTunes = (v) =>
  Boolean(v) &&
  typeof v === 'object' &&
  v.version === 1 &&
  SOUNDS.includes(v.sound) &&
  Boolean(v.played) &&
  typeof v.played === 'object' &&
  !Array.isArray(v.played) &&
  Object.entries(v.played).every(([id, n]) => songOf(id) && Number.isInteger(n) && n > 0 && n < 1e6);
export function readTunes(id, storage) {
  try {
    const v = JSON.parse((storage ?? globalThis.localStorage).getItem(key(id)));
    return validTunes(v) ? v : newTunes();
  } catch {
    return newTunes();
  }
}
export function writeTunes(id, value, storage) {
  try {
    (storage ?? globalThis.localStorage).setItem(key(id), JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
export const played = (save, id) => ({ ...save, played: { ...save.played, [id]: (save.played[id] ?? 0) + 1 } });
// One of the songs he has played least, and not always the first of them.
export const nextSong = (save) => {
  const times = ({ id }) => save.played[id] ?? 0,
    least = Math.min(...SONGS.map(times));
  return oneSoon(
    SONGS.filter((song) => times(song) === least),
    SONGS.reduce((n, song) => n + times(song), 0),
  ).id;
};
