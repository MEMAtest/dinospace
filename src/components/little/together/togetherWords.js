// What is said when the two brothers play together. The lead records these.
export const TURN_SAY = Object.freeze({ askia: 'Askia’s turn!', amari: 'Amari’s turn!' });
export const PAIR_SAY = Object.freeze({
  like: 'What would you like?',
  find: 'Find the shopping!',
  pay: 'Time to pay!',
  swap: 'Change jobs!',
  done: 'You did it together!',
});
// Driving the train together.
export const RIDE_SAY = Object.freeze({
  load: 'Help them onto the train!',
  pick: 'Who wants to go there?',
  drive: 'Drive to this place!',
  press: 'Press the green button.',
  hold: 'Hold the green button.',
  stop: 'Let go! You are here!',
  past: 'Round we go again!',
  look: 'Look at the picture!',
  off: 'Help them off the train!',
});
export const TOGETHER_LINES = Object.freeze([...Object.values(TURN_SAY), ...Object.values(PAIR_SAY), ...Object.values(RIDE_SAY)]);
