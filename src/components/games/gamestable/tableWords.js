// Everything Sudoku and Tic-Tac-Toe say. One line, one recording.
export const SAY = Object.freeze({
  rowWin: 'Three in a row! You win!',
  rowLose: 'Three in a row for me! That was a good game!',
  rowDraw: 'Nobody has three in a row. It’s a draw!',
  fourWin: 'Four in a row! You win!',
  fourLose: 'Four in a row for me! That was a good game!',
  oneWins: 'Well played! The first player wins!',
  twoWins: 'Well played! The second player wins!',
  clash: 'That one is in this line already! Look!',
  box: 'That one is in this box already! Look!',
  other: 'Not that one. Try another toy!',
  gridDone: 'You did it! One of each in every line!',
  hide: 'Some are hiding! Tap to find them. Then fill in the gaps.',
  wrong: 'Oh dear! Something is in the wrong place. Look for two the same in a line!',
  right: 'Yes, that one was wrong! Which one should be there?',
  fine: 'That one is right. Look at the other one!',
  more: 'Good! There is one more in the wrong place.',
  two: 'Now play together! Take turns!',
  one: 'Now you play with me!',
  map: 'Where shall we play?',
  open: 'You have three stars! A new land is open!',
  all: 'You have all the stars in every land! Hooray!',
  shut: 'Win three stars first. Then this land opens.',
});
// What the owl says beside him.
export const OWL_ROW = Object.freeze({
  win: 'You can win now! Put it here!',
  stop: 'Look out! Stop them, right here!',
  two: 'Go here! Then you can win in two ways!',
  middle: 'The middle is the best place!',
  corner: 'A corner is a strong place!',
  build: 'Go here, and you nearly have a row!',
  safe: 'This is a good place!',
  slip: 'Careful! Now they can win. Do you want that move again?',
});
export const OWL_GRID = Object.freeze({
  row: 'Look along this line. Only one is missing!',
  col: 'Look up and down this line. Only one is missing!',
  box: 'Look in this box. Only one is missing!',
  both: 'Look at the line and the box. Which one is not there yet?',
  this: 'It is this one!',
  look: 'Look here!',
});
export const MENU = Object.freeze({
  row: 'Three in a row! Who do you want to play with?',
  grid: 'Sudoku! Which one do you want to play?',
  dino: 'Play against the friend who lives here!',
  friend: 'Two can play! Take turns!',
  junior: 'Sudoku with toys!',
  big: 'The big Sudoku, with numbers!',
  levels: ['This one is easy!', 'This one is medium!', 'This one is hard!'],
});
// What each land says when he comes there.
export const ROW_SAY = Object.freeze({
  clouds: 'Put three of your toys in a row!',
  jungle: 'Welcome to the jungle! Monkey wants to play. Put three frogs in a row!',
  beach: 'Hello from the beach! This board is bigger. Put three buckets in a row!',
  snow: 'Brr, it is cold here! You can only have three. Then the oldest one melts away!',
  moon: 'We are on the Moon! Up here you need four stars in a row!',
});
export const GRID_SAY = Object.freeze({
  clouds: 'Every line and every box needs one of each toy. Which one is missing?',
  jungle: 'Every line and every box needs one of each jungle friend. Which one is missing?',
  beach: 'Every line and every box needs one of each from the sea. Which one is missing?',
  snow: 'Every line and every box needs one of each snow thing. Which one is missing?',
  moon: 'Every line and every box needs one of each number. Which number is missing?',
});
export const TABLE_LINES = Object.freeze([
  ...Object.values(SAY),
  ...Object.values(ROW_SAY),
  ...Object.values(GRID_SAY),
  ...Object.values(OWL_ROW),
  ...Object.values(OWL_GRID),
  ...Object.values(MENU).flat(),
]);
