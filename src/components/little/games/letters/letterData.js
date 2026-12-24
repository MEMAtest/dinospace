// The pure letter sounds which have a real recording, and a picture for every
// letter. A letter with no recorded sound is taught through a second word that
// starts the same way: the voice never tries to spell a sound out.
import { SOUND_SAFARI_PHONEME_AUDIO } from '../../../../data/soundSafariAdventure.js';
import { KNOWN, NEW_WORDS } from './letterWords.js';

export const soundClip = (letter) => SOUND_SAFARI_PHONEME_AUDIO[String(letter).toLowerCase()] ?? null;

const picture = (name, emoji) => Object.freeze({ name, emoji, line: KNOWN[name] ?? NEW_WORDS[name] });
const entry = (letter, word, emoji, other, otherEmoji) => Object.freeze({
  letter, ...picture(word, emoji), example: other ? picture(other, otherEmoji) : null,
});

// In the order he meets them: s a t p i n, then the k of his name, then the rest.
export const LETTERS = Object.freeze([
  entry('s', 'sun', '☀️'), entry('a', 'ant', '🐜'), entry('t', 'tiger', '🐯'), entry('p', 'pig', '🐷'),
  entry('i', 'insect', '🐞'), entry('n', 'nose', '👃'), entry('k', 'king', '🤴', 'key', '🔑'),
  entry('m', 'moon', '🌙', 'monkey', '🐵'), entry('d', 'dog', '🐶', 'duck', '🦆'), entry('g', 'goat', '🐐', 'grapes', '🍇'),
  entry('o', 'orange', '🍊', 'octopus', '🐙'), entry('c', 'cat', '🐱', 'cup', '☕'), entry('e', 'egg', '🥚', 'elephant', '🐘'),
  entry('u', 'umbrella', '☂️', 'up', '⬆️'), entry('r', 'rocket', '🚀', 'rain', '🌧️'), entry('h', 'hat', '🎩', 'hen', '🐔'),
  entry('b', 'ball', '⚽', 'bus', '🚌'), entry('f', 'fish', '🐟', 'frog', '🐸'), entry('l', 'lion', '🦁', 'leaf', '🍃'),
  entry('j', 'jigsaw', '🧩', 'jeans', '👖'), entry('v', 'van', '🚐', 'violin', '🎻'), entry('w', 'whale', '🐳', 'web', '🕸️'),
  entry('y', 'yellow', '💛', 'yes', '👍'), entry('z', 'zebra', '🦓', 'zip', '🤐'), entry('q', 'queen', '👸', 'question', '❓'),
]);
// x starts almost no word a small child knows, so it lives on the shelf only.
export const SHELF = Object.freeze([...LETTERS, entry('x', 'fox', '🦊')].sort((a, b) => a.letter.localeCompare(b.letter)));
export const getLetter = (letter) => SHELF.find((item) => item.letter === letter) ?? null;

// Letters which begin with the same sound must never be offered against each other.
const SAME_SOUND = [['c', 'k', 'q']];
export const soundsAlike = (a, b) => a === b || SAME_SOUND.some((group) => group.includes(a) && group.includes(b));
