// One small thing to do away from the screen, for a grown-up to read.
export const TOGETHER = Object.freeze({
  counting: 'Count the stairs together, or the peas on a plate.',
  addition: 'Put out 3 toys, add 2 more, and ask how many there are now.',
  subtraction: 'Start with 6 grapes, eat 2, and ask how many are left.',
  numberline: 'Chalk 0 to 10 on the ground and jump forwards and back.',
  make10: 'Hold up some fingers. How many more make ten?',
  math: 'Share snacks fairly between two plates.',
  shop: 'Tap the button with both faces in the Shop: one boy buys, the other keeps shop.',
  timeteller: 'Look at a real clock together at the next o’clock.',
  phonics: 'Play I spy with sounds: “something that starts with sss”.',
  letters: 'Pick a sound and find three things at home that start with it.',
  firstletters: 'Pick a sound and find three things at home that start with it.',
  dinorescue: 'Play I spy with sounds: “something that starts with sss”.',
  words: 'Make cat, then change one letter: hat, sat, mat.',
  hangman: 'Say a word in slow sounds, c-a-t, and let him guess it.',
  trace: 'Write big letters with a wet paintbrush outside.',
  bigtrace: 'Draw big letters in flour or sand with one finger.',
  pattern: 'Line up spoons and forks in a pattern. What comes next?',
  memory: 'Put five things on a tray, hide one, and ask what is gone.',
  spot: 'Move one thing in the room while he shuts his eyes.',
  oddoneout: 'Put out three fruits and a sock. Which one does not belong?',
  german: 'Name car colours in German on a walk: Rot, Blau, Grün.',
  worldmap: 'Look at an old family photo. What is different now?',
  jigsaws: 'Do a real jigsaw together. Find the corners first.',
  dino: 'Take turns giving clues about an animal.',
  dinopark: 'Press toy feet into flour and guess who walked there.',
  chess: 'Set up a real board and play with only the pawns.',
  tictactoe: 'Draw a grid on paper and play three in a row with buttons and coins.',
  sudoku: 'Lay out four kinds of toy so that every line has one of each.',
  solitaire: 'Sort a real pack of cards into four suits, from the ace up.',
  crossword: 'Write a word on squared paper and find another one that crosses it.',
  funnyfaces: 'Sit face to face. One of you pulls a face, and the other one is the mirror!',
  eagleeyes: 'Put five toys on a tray. One of you shuts your eyes while the other takes one away!',
  codecadets: 'Be a robot! Take turns saying forward, turn and jump to each other.',
});
const IDEAS = Object.freeze({
  amari: ['shop', 'timeteller', 'dinorescue', 'jigsaws', 'numberline', 'memory', 'words', 'pattern'],
  askia: ['counting', 'dinopark', 'dinorescue', 'pattern', 'bigtrace', 'memory', 'shop', 'jigsaws'],
});
// What he finds tricky comes first. Otherwise a different idea each day.
export function tryTogether(childId, tricky = [], day = 0) {
  const hard = tricky.find(({ id }) => TOGETHER[id]);
  if (hard) return TOGETHER[hard.id];
  const ideas = IDEAS[childId] || IDEAS.amari;
  return TOGETHER[ideas[day % ideas.length]];
}
