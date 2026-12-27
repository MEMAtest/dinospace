// Music Party: the songs he makes, the beats, and the copying game. No drawing and no sound here.
import { KEYS, SOUNDS, midiOf } from './tunesPlan.js';

// ---- a song goes round and round: sixteen steps, two for every clap -----------------------
export const STEPS = 16;
export const STEP = 0.28; // seconds
export const COUNT_IN = 8; // steps of ticking before he plays
export const FIRST = STEPS - COUNT_IN; // so the song itself begins as it comes round
// These keys always sound nice together. Amari can use all eight.
export const EASY_KEYS = Object.freeze([0, 1, 2, 4, 5, 7]);
export const ALL_KEYS = Object.freeze(Array.from({ length: KEYS }, (_, i) => i));
export const studioKeys = (big) => (big ? ALL_KEYS : EASY_KEYS);
// A drum key is a drum; every other key is a note.
export const pitchOf = (sound, key, song) => (sound === 'drums' ? key : midiOf(key, song));

const row = (text) => [...text].map((one) => one === 'x');
const beat = (id, art, word, rows, bass) =>
  Object.freeze({ id, art, word, rows: Object.fromEntries(Object.entries(rows).map(([who, text]) => [who, row(text)])), bass });
// Each letter is one step. The low notes walk C, A, F, G, so any tune fits on top.
export const BEATS = Object.freeze([
  beat(
    'rock',
    'drum',
    'Rock beat',
    { kick: 'x...x...x.x.x...', snare: '..x...x...x...x.', tick: 'xxxxxxxxxxxxxxxx' },
    { 0: 36, 3: 36, 4: 45, 8: 41, 11: 41, 12: 43 },
  ),
  beat(
    'disco',
    'star',
    'Disco beat',
    { kick: 'x.x.x.x.x.x.x.x.', snare: '..x...x...x...x.', tick: '.x.x.x.x.x.x.x.x' },
    { 1: 36, 3: 48, 5: 45, 7: 57, 9: 41, 11: 53, 13: 43, 15: 55 },
  ),
  beat(
    'jungle',
    'lion',
    'Jungle beat',
    { kick: 'x..x..x.x..x..x.', wood: '.xx.x..x.xx.x..x', shake: 'x.x.x.x.x.x.x.x.' },
    { 0: 36, 6: 43, 8: 36, 14: 43 },
  ),
  beat(
    'stomp',
    'dinosaur',
    'Dinosaur stomp',
    { kick: 'x.x.....x.x.....', stomp: '....x.......x...', shake: '......xx......xx' },
    { 0: 36, 2: 36, 8: 41, 10: 41, 12: 43 },
  ),
  beat(
    'space',
    'rocket',
    'Space beat',
    { kick: 'x.......x.......', snare: '....x.......x...', tick: '..x...x...x...xx' },
    { 0: 48, 1: 55, 2: 60, 3: 55, 4: 45, 5: 52, 6: 57, 7: 52, 8: 41, 9: 48, 10: 53, 11: 48, 12: 43, 13: 50, 14: 55, 15: 50 },
  ),
  beat(
    'bus',
    'bus',
    'Bus beat',
    { kick: 'x...x...x...x...', shake: 'xxx.xxx.xxx.xxx.', wood: '......x.......x.' },
    { 0: 36, 4: 43, 8: 36, 12: 43 },
  ),
]);
export const beatOf = (id) => BEATS.find((one) => one.id === id) ?? null;
export function beatAt(id, step) {
  const found = beatOf(id);
  if (!found) return [];
  const out = Object.entries(found.rows).flatMap(([who, on]) => (on[step] ? [{ who, note: 0 }] : []));
  if (found.bass[step]) out.push({ who: 'bass', note: found.bass[step] });
  return out;
}

// ---- one song: a beat, and what each instrument plays ------------------------------------------
export const MOST_PARTS = 6;
export const MOST_SONGS = 20;
export const newSong = () => ({ beat: 'rock', parts: {}, off: [], at: 0 });
export const isEmpty = (song) => !Object.keys(song.parts).length;
const tidyNotes = (notes) =>
  [...new Map(notes.map(([step, key]) => [`${step}-${key}`, [step, key]])).values()].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
export const canJoin = (song, sound) => Boolean(song.parts[sound]) || Object.keys(song.parts).length < MOST_PARTS;
const withPart = (song, sound, notes) => {
  const parts = { ...song.parts };
  if (notes.length) parts[sound] = tidyNotes(notes);
  else delete parts[sound];
  return { ...song, parts, off: song.off.filter((one) => parts[one] && one !== sound) };
};
export const addNotes = (song, sound, notes) =>
  notes.length && canJoin(song, sound) ? withPart(song, sound, [...(song.parts[sound] ?? []), ...notes]) : song;
export const clearPart = (song, sound) => withPart(song, sound, []);
export const isOff = (song, sound) => song.off.includes(sound);
export const toggleOff = (song, sound) => ({
  ...song,
  off: isOff(song, sound) ? song.off.filter((one) => one !== sound) : [...song.off, sound],
});
export const songAt = (song, step) =>
  Object.entries(song.parts).flatMap(([sound, notes]) =>
    isOff(song, sound) ? [] : notes.filter(([s]) => s === step).map(([, key]) => ({ sound, key })),
  );
// Which box a press goes in. `at` is where the song was, `from` is where recording began.
// A press a little early or late still counts; one just before the end belongs to the start.
export function boxFor(at, from) {
  const step = Math.round(at - from);
  return step >= 0 && step <= STEPS ? (from + step) % STEPS : null;
}
// Recording starts on the next strong beat that leaves time to count him in. It goes
// once round from there, so he never waits for the song to come back to the start.
const STRONG = 4;
export function recordFrom(at) {
  return at === null ? STEPS : Math.ceil((at + COUNT_IN - 1) / STRONG) * STRONG;
}

// ---- copy the band --------------------------------------------------------------------------------
export const LEVELS = Object.freeze({ little: [2, 2, 3, 3, 4], big: [3, 3, 4, 4, 5, 5, 6, 7, 8] });
const levelsFor = (big) => (big ? LEVELS.big : LEVELS.little);
export const copyKeys = (level, big) => (big ? (level > 3 ? ALL_KEYS : EASY_KEYS) : level > 1 ? EASY_KEYS : [0, 2, 4, 7]);
export const copyGap = (big) => (big ? 0.55 : 0.8);
export function copyRound(level, big, random = Math.random) {
  const keys = copyKeys(level, big),
    notes = [];
  while (notes.length < levelsFor(big)[level]) {
    // Small steps are easier to hear, and easier to sing.
    const last = keys.indexOf(notes.at(-1)),
      near = keys.filter((_, i) => last < 0 || (i !== last && Math.abs(i - last) <= 2));
    notes.push(near[Math.min(near.length - 1, Math.floor(random() * near.length))]);
  }
  return { notes, keys, at: 0, wrong: 0 };
}
export function copyPress(round, key) {
  if (round.at >= round.notes.length) return { round, ok: false, done: true };
  const ok = key === round.notes[round.at];
  return ok
    ? { round: { ...round, at: round.at + 1 }, ok, done: round.at + 1 === round.notes.length }
    : { round: { ...round, at: 0, wrong: round.wrong + 1 }, ok, done: false };
}
// Longer tunes after good rounds, shorter ones after hard ones.
export function afterCopy(save, wrong, big) {
  const top = levelsFor(big).length - 1,
    rounds = save.rounds + 1;
  if (wrong > 2) return { ...save, rounds, streak: 0, level: Math.max(0, save.level - 1) };
  if (wrong) return { ...save, rounds, streak: 0 };
  return save.streak >= 1 && save.level < top
    ? { ...save, rounds, streak: 0, level: save.level + 1 }
    : { ...save, rounds, streak: Math.min(1, save.streak + 1) };
}

// ---- the save ---------------------------------------------------------------------------------------
const whole = (v, low, high) => Number.isInteger(v) && v >= low && v <= high;
const record = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
export const newMusic = () => ({ version: 1, songs: {}, now: null, level: 0, streak: 0, rounds: 0 });
function mendSong(v) {
  if (!record(v) || !record(v.parts)) return null;
  let song = { ...newSong(), beat: beatOf(v.beat) ? v.beat : null, at: whole(v.at, 0, 1e9) ? v.at : 0 };
  for (const [sound, notes] of Object.entries(v.parts))
    if (SOUNDS.includes(sound) && Array.isArray(notes))
      song = addNotes(
        song,
        sound,
        notes
          .filter((one) => Array.isArray(one) && whole(one[0], 0, STEPS - 1) && whole(one[1], 0, KEYS - 1))
          .map(([s, k]) => [s, k]),
      );
  song.off = (Array.isArray(v.off) ? v.off : []).filter((sound) => song.parts[sound]);
  return isEmpty(song) ? null : song;
}
export function mendMusic(v, big) {
  if (!record(v)) return newMusic();
  const songs = Object.fromEntries(
    Object.entries(record(v.songs) ? v.songs : {})
      .map(([id, song]) => [id, mendSong(song)])
      .filter(([, song]) => song),
  );
  return {
    version: 1,
    songs,
    now: Object.keys(songs).includes(v.now) ? v.now : null,
    level: whole(v.level, 0, levelsFor(big).length - 1) ? v.level : 0,
    streak: whole(v.streak, 0, 1) ? v.streak : 0,
    rounds: whole(v.rounds, 0, 1e9) ? v.rounds : 0,
  };
}
// The songs he made in the old Band game come with him. Its save is only read, never changed.
const OLD_BAND = ['guitar', 'xylophone', 'drums', 'trumpet', 'shaker'];
export function fromBand(v, big) {
  const save = newMusic();
  if (!record(v) || !Array.isArray(v.songs)) return save;
  v.songs.forEach((rows, n) => {
    if (!Array.isArray(rows)) return;
    let song = { ...newSong(), beat: null, at: n + 1 };
    rows.forEach((cells, r) => {
      const who = OLD_BAND[r];
      if (!who || !Array.isArray(cells)) return;
      const apart = cells.length > 8 ? 1 : 2;
      cells.forEach((cell, i) => {
        if (!whole(cell, 1, 5) || i * apart >= STEPS) return;
        if (who === 'shaker') song = addNotes(song, 'drums', [[i * apart, 2]]);
        else song = addNotes(song, who, [[i * apart, who === 'drums' ? 0 : EASY_KEYS[cell - 1]]]);
      });
    });
    if (!isEmpty(song)) save.songs[`band-${n + 1}`] = song;
  });
  return mendMusic({ ...save, rounds: v.rounds }, big);
}
const keyFor = (id) => `${id || 'amari'}_music_v1`;
export function readMusic(id, big, storage) {
  try {
    const box = storage ?? globalThis.localStorage,
      mine = box.getItem(keyFor(id));
    return mine === null ? fromBand(JSON.parse(box.getItem(`${id || 'amari'}_band_v1`)), big) : mendMusic(JSON.parse(mine), big);
  } catch {
    return newMusic();
  }
}
export function writeMusic(id, value, storage) {
  try {
    (storage ?? globalThis.localStorage).setItem(keyFor(id), JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

// ---- his shelf of songs ---------------------------------------------------------------------------
export const shelfOf = (save) =>
  Object.entries(save.songs)
    .map(([id, song]) => ({ id, ...song }))
    .sort((a, b) => b.at - a.at);
export const hasRoom = (save) => Object.keys(save.songs).length < MOST_SONGS;
export const songNow = (save) => save.songs[save.now] ?? newSong();
const lastAt = (save) => Math.max(0, ...Object.values(save.songs).map(({ at }) => at));
// An empty song takes no room on the shelf.
export function withSong(save, song) {
  if (save.now === null && (isEmpty(song) || !hasRoom(save))) return save;
  const songs = { ...save.songs },
    at = save.songs[save.now]?.at ?? lastAt(save) + 1,
    id = save.now ?? `song-${at}`;
  if (isEmpty(song)) {
    delete songs[id];
    return { ...save, songs, now: null };
  }
  songs[id] = { ...song, at };
  return { ...save, songs, now: id };
}
export const openSong = (save, id) => (id === null || save.songs[id] ? { ...save, now: id } : save);
export function withoutSong(save, id) {
  const songs = { ...save.songs };
  delete songs[id];
  return { ...save, songs, now: save.now === id ? null : save.now };
}
