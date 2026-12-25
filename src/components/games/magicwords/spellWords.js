import { SPELLS, TARGETS, THINGS } from './magicPlan.js';

export const SAY = Object.freeze({
  hello: 'Type a word, and watch it come alive!', free: 'Type any word you like, then press the magic wand!', empty: 'Type some letters first!',
  silly: 'Boing! That is a silly word! Try another one.', first: 'Make something first, then try that word!',
});
const NAMES = Object.freeze({ amari: 'Amari', askia: 'Askia', pip: 'Pip' });
export const spellLine = (id) => `Let’s spell ${NAMES[id] ?? id}!`;
const a = (id) => (['sun', 'moon'].includes(id) ? `the ${id}` : NAMES[id] ?? `${/^[aeiou]/.test(id) ? 'an' : 'a'} ${id}`);
const DO = Object.freeze({ fly: 'Whoosh! Up it goes!', jump: 'Jump, jump, jump!', spin: 'Round and round!', dance: 'Everybody dance!', big: 'Wow! It is huge!', tiny: 'Oh! It is so tiny!', red: 'Now it is red!', blue: 'Now it is blue!', pink: 'Now it is pink!', green: 'Now it is green!', gold: 'Now it is gold!', rain: 'Splish, splash! It is raining!', snow: 'Brrr! It is snowing!', night: 'Shh! It is night time!', day: 'Good morning!' });
export const doneLine = (id) => DO[id] ?? (NAMES[id] ? `Look! It’s ${NAMES[id]}!` : `Wow! It’s ${a(id)}!`);
export const TELL = Object.freeze({
  word: { word: 'Word', line: 'This is the word to spell. Tap it to hear it again.' }, keys: { word: 'Keys', line: 'Tap the letters to spell the word.' },
  wand: { word: 'My words', line: 'Tap this to type any word you like!' }, sound: { word: 'Sound', line: 'This turns the sound on and off.' },
});
export const MAGIC_LINES = Object.freeze([...new Set([...Object.values(SAY), ...TARGETS.map(spellLine), ...THINGS.map(doneLine), ...Object.keys(SPELLS).map(doneLine), ...Object.values(TELL).map(({ line }) => line)])]);
