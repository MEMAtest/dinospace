import { ALL_WORDS, factsOf, kindOf } from './garagePlan.js';

// The English lines. The car itself speaks only German, from its own recordings.
export const SAY = Object.freeze({
  hello: 'Welcome to the German Garage! Press the spanner to build a car.',
  home: 'Build a new car, or race one of your cars!',
  wash: 'Oh no, it is so muddy! Rub it clean.',
  clean: 'Sparkly clean!',
  colour: 'What colour does the car want? Listen!',
  spray: 'Now paint the car! Rub it with your finger.',
  wheels: 'The car needs four wheels. Tap to put them on!',
  number: 'Which number does the car want? Listen!',
  shape: 'Which sticker does the car want? Listen!',
  friend: 'Who is coming for a ride? Listen!',
  ready: 'Your car is ready! Press the flag to race it.',
  race: 'Listen for the German word, and drive to the right picture!',
  start: 'Three, two, one, go!',
  again: 'Not that one. Look for the glow!',
  hunt: 'What shall we find? Pick a picture!',
  find: 'Listen, and find the picture!',
  found: 'You found them all! You know so many German words!',
  first: 'You came first! You are the champion!',
  second: 'You came second! What a race!',
  third: 'You came third! Great driving!',
  fourth: 'You finished the race! Great driving!',
});
export const PLACE_LINE = Object.freeze({ 1: SAY.first, 2: SAY.second, 3: SAY.third, 4: SAY.fourth });
export const PASSES = Object.freeze(['Zoom! You overtook one!', 'Zoom! You overtook another one!', 'You are in front!']);
// What a word means, said once when he first meets it.
export const meaning = (word) =>
  kindOf(word) === 'way'
    ? `That means ${factsOf(word).en}.`
    : kindOf(word) === 'number'
      ? `That is number ${factsOf(word).en}.`
      : `That is ${factsOf(word).en}.`;
export const GARAGE_LINES = Object.freeze([...new Set([...Object.values(SAY), ...PASSES, ...ALL_WORDS.map(meaning)])]);
export const sayTime = (line) => 650 + line.split(/\s+/).length * 330;
