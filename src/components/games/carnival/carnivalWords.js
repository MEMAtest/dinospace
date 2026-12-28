// Everything that is said at the carnival. Short, and never needed for reading.
export const SAY = Object.freeze({
  hello: 'It is carnival time! Tap the drum to march.',
  back: 'Welcome back to the carnival! Tap the drum to march.',
  march: 'Tap the drum. On we go!',
  join: 'It joins your parade!',
  fair: 'We are at the fair! Tap the sky for fireworks!',
  again: 'Tap the arrow for a new carnival.',
});
export const ASK = Object.freeze({
  line: 'Who comes next? Bring them to the empty place.',
  lineTwo: 'Who is missing? Bring them to the empty places.',
  drums: 'Tap the bear, and listen. Then play it on the drums.',
  mine: 'Now you!',
  paint: 'Choose a paint, and paint what comes next.',
  tower: 'The towers grow. How tall is the next one? Then ring the bell.',
  shrink: 'The towers get smaller. How tall is the next one? Then ring the bell.',
  dance: 'Look at the dance. Who dances next?',
  lights: 'One light has the wrong colour. Can you find it?',
  lightsTwo: 'Two lights have the wrong colour. Can you find them?',
  bulb: 'Good eyes! Which light belongs there?',
  stones: 'Help the frog across. Follow the shapes.',
  own: 'Now you make a pattern! Choose three friends.',
});
export const WRONG = Object.freeze({
  line: 'Look at the start of the line again.',
  drums: 'Listen once more.',
  paint: 'Nearly! Look at the start again.',
  pot: 'Choose a paint first.',
  low: 'It must be taller.',
  high: 'That is too tall.',
  dance: 'Look at the dance from the start.',
  lights: 'That one is right. Look for the wrong one.',
  bulb: 'Not that one. Look at the lights again.',
  stones: 'Splash! Look at the shapes again.',
});
export const DONE = Object.freeze({
  line: 'Everybody is in the right place!',
  drums: 'What a drummer you are!',
  paint: 'What a beautiful wagon!',
  tower: 'Ding ding! Just the right size!',
  dance: 'You know the whole dance!',
  lights: 'Now all the lights are right!',
  stones: 'The frog is across!',
  own: 'That is your very own pattern!',
});
export const CARNIVAL_LINES = [...Object.values(SAY), ...Object.values(ASK), ...Object.values(WRONG), ...Object.values(DONE)];
