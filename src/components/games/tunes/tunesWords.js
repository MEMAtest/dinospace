import { SONGS } from './tunesPlan.js';

export const SAY = Object.freeze({ hello: 'Tap the keys, or pick a song!', follow: 'Press the key that glows!', listen: 'Now everybody, all together!', done: 'What a song! You played it all!' });
export const SOUND_WORD = Object.freeze({ piano: 'Piano', guitar: 'Guitar', bells: 'Bells', cat: 'Singing cats', robot: 'Robot' });
export const soundLine = (id) => `${SOUND_WORD[id]}!`;
export const songLine = ({ word }) => `Let’s play ${word}${word.endsWith('?') ? '' : '!'}`;
export const TELL = Object.freeze({
  songs: { word: 'Songs', line: 'Tap a picture to learn that song.' },
  voice: { word: 'Sound', line: 'Tap this to change to a guitar, bells, cats or a robot!' },
  keys: { word: 'Keys', line: 'Tap the coloured keys to play music.' },
  sound: { word: 'Sound', line: 'This turns the sound on and off.' },
});
export const TUNE_LINES = Object.freeze([...new Set([...Object.values(SAY), ...Object.keys(SOUND_WORD).map(soundLine), ...SONGS.map(songLine), ...Object.values(TELL).map(({ line }) => line)])]);
