// Everything Code Cadets says. One line, one recording.
export const SAY = Object.freeze({
  hello: 'Where shall Pip go?',
  closed: 'That island is still asleep under its cloud!',
  more2: 'It needs two more batteries!',
  more1: 'It needs one more battery!',
  first: 'Put down a card first!',
  full: 'That is all the cards. Press go, or change one!',
  splash: 'Splash! Pip fell in the water!',
  bonk: 'Bump! Something is in the way!',
  short: 'Pip stopped too soon! He needs more cards!',
  round: 'Pip goes round and round! Try another way!',
  empty: 'Pip has no battery yet! Get it first!',
  card: 'Look at the red card. Change it!',
  sign: 'Turn an arrow another way!',
  hat: 'And Pip has a new hat!',
  maze: 'Make a maze for Pip! Pick something, then touch a square!',
  mazeBad: 'Pip cannot get to the plug! Make a way for him!',
  mazeTry: 'Now show Pip the way through your maze!',
  mazeDone: 'Your maze works! Now your brother can try it!',
  mazeOther: 'Your brother made this maze! Can you do it?',
  mazeWon: 'You did your brother’s maze!',
  night: 'It is night time. Lights on!',
  star: 'Drive to the star!',
  hiding: 'Somebody is hiding!',
  go: 'Tap the button to make it go!',
  power: 'The power is on!',
});
export const IDEA = Object.freeze({
  signs: 'Touch the arrows to turn them. Show Pip the way, then press go!',
  signfetch: 'Turn the arrows, so that Pip gets the battery and then the plug!',
  fork: 'Be careful! Some ways go into the water. Turn the arrows, then press go!',
  cards: 'Pick arrows to show Pip the way. Then press go!',
  cardfetch: 'First Pip gets the battery. Then he goes to the plug!',
  arrows: 'Pick arrows to show Pip the way. Then press go!',
  fetch: 'First Pip gets the battery. Then he goes to the plug!',
  fix: 'One card is wrong! Find it and change it!',
  count: 'Pick an arrow, then how many steps. Count the squares!',
  jump: 'Pip can jump over the water! Press the spring, then an arrow!',
  turns: 'Now you drive Pip! Go forward, turn left or turn right!',
  loop: 'These cards go round and round! What does Pip do again and again?',
  twin: 'Pip and Pop both do the same! Find a way that is good for both!',
});
export const WON = Object.freeze(['You did it!', 'You got Pip there!', 'Great thinking!']);
const NAMES = ['lighthouse', 'bubble machine', 'carousel', 'fountain', 'firework machine', 'big wheel', 'little train', 'rocket'];
export const ASLEEP = Object.freeze(NAMES.map((name) => `The ${name} is asleep. It needs three batteries!`));
export const AWAKE = Object.freeze(NAMES.map((name) => `You woke up the ${name}!`));
export const TITLES = Object.freeze([...NAMES.map((name) => name[0].toUpperCase() + name.slice(1)), 'Make a maze']);
export const TURN = Object.freeze({ lt: 'Turn left!', rt: 'Turn right!', step: 'Forward!' });
export const PIP_LINES = Object.freeze([
  ...new Set([...Object.values(SAY), ...Object.values(IDEA), ...WON, ...ASLEEP, ...AWAKE, ...Object.values(TURN)]),
]);
