import { SONGS, SOUNDS } from './tunesPlan.js';
import { BEATS } from './studioPlan.js';

export const SAY = Object.freeze({
  hello: 'Tap the keys, or pick a song!',
  listen: 'Now everybody, all together!',
  done: 'What a song! You played it all!',
  learn: 'Pick a song to learn!',
  copy: 'Listen to the band, then copy the tune.',
  turn: 'Now it is your turn!',
  miss: 'Listen again, and follow the glow.',
  make: 'Press the red button, then play. Your music goes round and round!',
  ready: 'Get ready to play!',
  added: 'Now pick another instrument, and play on top!',
  empty: 'I heard nothing. Press the red button, and tap the keys!',
  full: 'Six players is a full band!',
  shelf: 'Your shelf is full. Throw one away first!',
  sure: 'Throw this song away? Tap the bin again.',
});
export const SOUND_WORD = Object.freeze({
  piano: 'Piano',
  guitar: 'Guitar',
  xylophone: 'Xylophone',
  drums: 'Drums',
  trumpet: 'Trumpet',
  violin: 'Violin',
  flute: 'Flute',
  harp: 'Harp',
  bells: 'Bells',
  steel: 'Steel drum',
  cat: 'Singing cats',
  robot: 'Robot',
});
export const PRAISE = Object.freeze(['Well done!', 'Great job!', 'Super!', 'Brilliant!']);
export const DRUM_WORD = Object.freeze(['Boom', 'Snap', 'Tick', 'Clap', 'Low drum', 'High drum', 'Crash', 'Cowbell']);
export const soundLine = (id) => `${SOUND_WORD[id]}!`;
export const beatLine = ({ word }) => `${word}!`;
export const songLine = ({ word }) => `Let’s play ${word}${word.endsWith('?') ? '' : '!'}`;
export const TABS = Object.freeze([
  { id: 'free', word: 'Play' },
  { id: 'learn', word: 'Learn' },
  { id: 'copy', word: 'Copy' },
  { id: 'make', word: 'Make' },
]);
export const TELL = Object.freeze({
  free: { word: 'Play', line: 'Play any way you like.' },
  learn: { word: 'Learn', line: 'Learn to play a real song.' },
  copy: { word: 'Copy', line: SAY.copy },
  make: { word: 'Make', line: 'Make your very own song.' },
  voice: { word: 'Instruments', line: 'Tap this to pick another instrument!' },
  songs: { word: 'Songs', line: 'Tap a picture to learn that song.' },
  beat: { word: 'Beat', line: 'Pick a beat to play along with.' },
  hear: { word: 'Listen', line: 'Hear the tune one more time.' },
  record: { word: 'Record', line: 'Press the red button, then play your part.' },
  go: { word: 'Go', line: 'Press here and the band plays your song.' },
  undo: { word: 'Undo', line: 'This takes back the last thing you did, if you change your mind.' },
  shelf: { word: 'My songs', line: 'All the songs you made are here.' },
  band: { word: 'Band', line: 'Tap an animal and it goes to sleep. Tap again to wake it up!' },
  keys: { word: 'Keys', line: 'Tap the coloured keys to play music.' },
  sound: { word: 'Sound', line: 'This turns the sound on and off.' },
});
export const TUNE_LINES = Object.freeze([
  ...new Set([
    ...Object.values(SAY),
    ...SOUNDS.map(soundLine),
    ...BEATS.map(beatLine),
    ...SONGS.map(songLine),
    ...Object.values(TELL).map(({ line }) => line),
  ]),
]);
