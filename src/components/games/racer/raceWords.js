import { ALL_QUESTIONS, lineFor } from './racePlan.js';

export const SAY = Object.freeze({
  pick: 'Pick your kart, then press go!',
  ready: 'Three, two, one, go!',
  how: 'Tap the right picture to drive there!',
  again: 'Not that one. Look for the glow!',
  first: 'You came first! You are the champion!',
  second: 'You came second! What a race!',
  third: 'You came third! Great driving!',
  fourth: 'You finished the race! Great driving!',
  fresh: 'Look! Here is a new kart for you!',
  locked: 'Finish more races to win this kart!',
});
export const PASSES = Object.freeze(['Zoom! You overtook one!', 'Zoom! You overtook another one!', 'You are in front!']);
export const PRAISE = Object.freeze(['Yes!', 'That’s it!', 'Brilliant!', 'Well done!']);
export const PLACE_LINE = Object.freeze({ 1: SAY.first, 2: SAY.second, 3: SAY.third, 4: SAY.fourth });
export const KART_WORD = Object.freeze({ racer: 'Racer', dino: 'Dino', rocket: 'Rocket', shark: 'Shark', fire: 'Fire engine', candy: 'Cupcake', monster: 'Monster truck', saucer: 'Flying saucer' });
export const TELL = Object.freeze({
  karts: { word: 'Karts', line: 'Tap a kart to choose it.' },
  tracks: { word: 'Tracks', line: 'Tap a picture to choose where to race.' },
  go: { word: 'Go', line: 'Press the green button to start the race!' },
  sound: { word: 'Sound', line: 'This turns the sound on and off.' },
});
export const RACE_LINES = Object.freeze([...new Set([...ALL_QUESTIONS.map(lineFor), ...Object.values(SAY), ...PASSES, ...PRAISE, ...Object.values(TELL).map(({ line }) => line)])]);
export const sayTime = (line) => 650 + line.split(/\s+/).length * 330;
