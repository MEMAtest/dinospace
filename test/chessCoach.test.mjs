import assert from 'node:assert/strict';
import test from 'node:test';
import { Chess } from 'chess.js';
import { chessGame } from '../src/components/games/chess/chessGame.js';
import { advise, inDanger, judge, reasonFor } from '../src/components/games/chess/coach.js';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
test('the owl says why a move is good', () => {
  const why = (fen, from, to, promotion) => reasonFor(fen, { from, to, ...(promotion ? { promotion } : {}) }).join(' ');
  assert.equal(why('6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', 'd1', 'd8'), 'mate');
  assert.equal(why(START, 'e2', 'e4'), 'middle');
  assert.equal(why(START, 'g1', 'f3'), 'out n');
  assert.equal(why('rnb1kbnr/pppp1ppp/8/4p1q1/4P3/3P4/PPP2PPP/RNBQKBNR w KQkq - 0 1', 'c1', 'g5'), 'take q');
  assert.equal(why('rnbqkbnr/ppp2ppp/8/3pp3/4P1Q1/8/PPPP1PPP/RNB1KBNR w KQkq - 0 1', 'g4', 'f3'), 'danger q');
  assert.equal(why('rnbqk2r/pppp1ppp/5n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 1', 'e1', 'g1'), 'castle');
  assert.equal(why('8/P6k/8/8/8/8/8/K7 w - - 0 40', 'a7', 'a8', 'q'), 'queen');
  assert.equal(why('4k3/8/8/8/4r3/8/8/3QK3 w - - 0 30', 'd1', 'e2'), 'save');
});
test('she sees what is in danger', () => {
  const game = new Chess('rnbqkbnr/ppp2ppp/8/3pp3/4P1Q1/8/PPPP1PPP/RNB1KBNR w KQkq - 0 1');
  assert.equal(inDanger(game, 'g4'), true);
  assert.equal(inDanger(game, 'g1'), false);
});
test('her moves are allowed, and she tells a slip from a good move', () => {
  const move = advise(START, { ms: 200 });
  assert.ok(new Chess(START).move({ from: move.from, to: move.to }));
  const fen = 'rnbqkbnr/ppp2ppp/8/3pp3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 3';
  assert.deepEqual(judge(fen, { from: 'd1', to: 'g4' }), { how: 'slip', what: 'q' });
  assert.notEqual(judge(fen, { from: 'g1', to: 'f3' }).how, 'slip');
});

test('he can leave a whole game when the board is already gone', () => {
  const game = chessGame({ world: () => null, mode: { who: 'dino' } });
  assert.doesNotThrow(() => game.leave());
  game.dispose();
});
