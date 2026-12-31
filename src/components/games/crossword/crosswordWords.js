// What is said in the little crossword. One line, one recording.
import { JUNIOR_WORDS } from './juniorGrid.js';

export const nameLine = (word) => `${word[0].toUpperCase()}${word.slice(1).toLowerCase()}!`;
export const SAY = Object.freeze({
  menu: 'Let’s build some words!',
  begin: 'Look at the picture, then tap the letters!',
  won: 'You did it! All the words are there!',
});
export const CROSSWORD_LINES = Object.freeze([...Object.values(SAY), ...JUNIOR_WORDS.map(nameLine)]);
