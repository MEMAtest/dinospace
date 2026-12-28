// What Pip says on Rescue Street. The first driving lines are in guideVoice.js.
export const STREET_WORDS = Object.freeze({
  spray: 'Touch the fire! Spray the water!',
  more: 'Keep spraying!',
  out: 'The fire is out!',
  floor: 'Touch the right window!',
  other: 'I’m fine up here!',
  next: 'Shall we save some more?',
});
// On the way there.
export const GO_WORDS = Object.freeze({
  flood: 'Oh no, a flood! Drive to the house.',
  stuck: 'A car is stuck in the mud! Drive there.',
  jump: 'Somebody wants to come down! Drive to the house.',
  torch: 'Somebody is lost in the dark! Drive there.',
  tree: 'A tree fell on the road! Drive there.',
  bridge: 'The bridge is broken! Drive there.',
});
export const JOB_WORDS = Object.freeze({
  pump: 'Push the handle down! Pump the water out!',
  pumpTwo: 'Every push takes two away. Pump the water out!',
  dry: 'All the water is gone!',
  hook: 'Put the hook on the car!',
  pull: 'Now pull the rope!',
  free: 'The car is out of the mud!',
  jump: 'Touch a friend. Then catch them!',
  oops: 'Oops! Let’s try again!',
  caught: 'You caught them!',
  allDown: 'Everybody is down!',
  torch: 'Move the light. Who is hiding?',
  found: 'There you are!',
  allFound: 'You found everybody!',
  saw: 'Touch the line. Then saw to and fro!',
  toAndFro: 'Saw to and fro!',
  clear: 'The road is clear!',
  holes: 'Fill the holes in the bridge!',
  boards: 'Which two boards fit?',
  tooLong: 'That is too long!',
  tooShort: 'That is not long enough. Try two others!',
  mended: 'The bridge is mended!',
});
const NAMES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
export const countWord = (n) => `${NAMES[n][0].toUpperCase()}${NAMES[n].slice(1)}!`;
export const cutWord = (n) => `Cut at ${NAMES[n]}!`;
export const gapWord = (n) => `The gap is ${NAMES[n]} long.`;
const from = (a, b, make) => Array.from({ length: b - a + 1 }, (_, i) => make(a + i));
export const STREET_LINES = Object.freeze([
  ...Object.values(STREET_WORDS),
  ...Object.values(GO_WORDS),
  ...Object.values(JOB_WORDS),
  ...from(1, 10, countWord),
  ...from(1, 9, cutWord),
  ...from(5, 10, gapWord),
]);
