// What is said when the two brothers play together. The lead records these.
export const TURN_SAY = Object.freeze({ askia: 'Askia’s turn!', amari: 'Amari’s turn!' });
export const PAIR_SAY = Object.freeze({
  like: 'What would you like?',
  find: 'Find the shopping!',
  pay: 'Time to pay!',
  swap: 'Change jobs!',
  done: 'You did it together!',
});
export const TOGETHER_LINES = Object.freeze([...Object.values(TURN_SAY), ...Object.values(PAIR_SAY)]);
