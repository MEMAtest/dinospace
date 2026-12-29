// What a finger on the board means, for every kind of chess mission.
import { MOVES } from './chessWords.js';

const MIDDLE = 0.22, // so near to the middle of a square a finger means the square, whatever stands in front of it
  NAMES = { p: 'pawn', r: 'rook', n: 'knight', b: 'bishop', q: 'queen', k: 'king' };

// Where to go, or null. `can` are the squares where he may go. A head stands in front of the square behind it:
// a finger there means the piece (his own, or one that he can take), and not that square.
export function chosen({ cell, piece, off = 0 }, can, own) {
  if (piece !== null && piece !== cell && off > MIDDLE) {
    if (can.includes(piece)) return piece;
    if (own(piece)) return null;
  }
  return can.includes(cell) ? cell : can.includes(piece) ? piece : null;
}
// A place where the piece cannot go: it shakes its head. The second time it says how it goes.
export function misses({ say, sfx, world }) {
  let times = 0;
  return {
    no(at, type) {
      times += 1;
      world().board.shake(at);
      sfx('tap');
      if (times % 2 === 0) say(MOVES[NAMES[type] ?? type]);
    },
    yes() {
      times = 0;
    },
  };
}
