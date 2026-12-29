// Everything Sudoku and Tic-Tac-Toe say. One line, one recording.
export const SAY = Object.freeze({
  row: 'Put three of your toys in a row!',
  rowWin: 'Three in a row! You win!',
  rowLose: 'Three in a row for me! That was a good game!',
  rowDraw: 'Nobody has three in a row. It’s a draw!',
  dinos: 'Three in a row! The dinosaurs win!',
  rockets: 'Three in a row! The rockets win!',
  grid: 'Every line and every box needs one of each toy. Which one is missing here?',
  clash: 'That one is in this line already! Look!',
  box: 'That one is in this box already! Look!',
  other: 'Not that one. Try another toy!',
  gridDone: 'You did it! One of each in every line!',
  two: 'Now play together! Take turns!',
  one: 'Now you play with me!',
});
export const TABLE_LINES = Object.freeze(Object.values(SAY));
