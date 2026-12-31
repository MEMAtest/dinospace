// What stands in the games room, and which game is the one of the day. No pictures here.
import { DAILY, readWords, waiting } from '../crossword/crosswordPlan.js';
import * as cards from '../solitaire/solitairePlan.js';
import { readBig } from '../sudoku/sudokuPlan.js';

export const ROOM_GAMES = Object.freeze([
  { id: 'crossword', title: 'Crossword', line: 'Clues, words and a quiet corner.' },
  { id: 'solitaire', title: 'Solitaire', line: 'Every deal can be won.' },
  { id: 'sudoku', title: 'Sudoku', line: 'Nine numbers, one way to fit.' },
  { id: 'chess', title: 'Chess', line: 'Play the computer, or a friend.' },
  { id: 'tictactoe', title: 'Tic-Tac-Toe', line: 'Brass against ivory, in a minute.' },
]);
export const isRoomGame = (id) => ROOM_GAMES.some((game) => game.id === id);
// A crossword one day and a deal of cards the next. The same for everybody, and new at midnight.
export function dailyGame(day = cards.today()) {
  return cards.dayNumber(day) % 2 === 1
    ? { id: 'solitaire', day, title: 'Today’s cards', line: 'A new deal every other day. It can be won!' }
    : { id: 'crossword', day, title: 'Today’s crossword', line: 'A new puzzle every other day.' };
}
// 'new', 'begun' or 'done'.
export function dailyState({ id, day }, player, storage) {
  const save = id === 'solitaire' ? cards.readCards(player, storage) : readWords(player, storage);
  if (save.day === day) return 'done';
  const game = id === 'solitaire' ? cards.waiting(save, cards.DAILY, day) : waiting(save, 'big', DAILY, day);
  return game?.day === day ? 'begun' : 'new';
}
// How often he has solved or won each of them.
export function wins(player, storage) {
  const sum = (list) => list.reduce((a, b) => a + b, 0);
  return {
    crossword: sum(readWords(player, storage).done.slice(3)),
    solitaire: sum(cards.readCards(player, storage).done.slice(1)),
    sudoku: sum(readBig(player, storage).done),
  };
}
