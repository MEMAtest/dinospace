import assert from 'node:assert/strict';
import test from 'node:test';
import { Chess } from 'chess.js';
import { LEVELS, chooseMove, createEngine, isMate, keysOf } from '../src/data/chessEngine.js';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
  odd = (seed) => () => {
    seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  },
  text = ({ from, to, promotion = '' }) => from + to + promotion;

test('it knows every move: the counts that every chess program agrees on', () => {
  assert.equal(createEngine(START).count(4), 197281);
  assert.equal(createEngine('r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1').count(3), 97862);
  assert.equal(createEngine('8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1').count(4), 43238);
  assert.equal(createEngine('r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1').count(3), 9467);
  assert.equal(createEngine('rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8').count(3), 62379);
});
test('in whole games it has the same moves as the rules of the app', () => {
  for (let seed = 1; seed < 7; seed += 1) {
    const game = new Chess(),
      random = odd(seed);
    while (!game.isGameOver() && game.history().length < 120) {
      const all = game.moves({ verbose: true });
      assert.deepEqual(createEngine(game.fen()).legal().map(text).sort(), all.map(text).sort(), game.fen());
      game.move(all[Math.floor(random() * all.length)]);
    }
  }
});
test('it finds mate, takes what is free, and saves what is in danger', () => {
  const mate = chooseMove('6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', 4, { ms: 400 });
  assert.equal(text(mate), 'd1d8');
  assert.ok(isMate(mate.score));
  const two = createEngine('7k/8/8/8/8/8/R7/1R4K1 w - - 0 1').think({ depth: 5, ms: 2000 });
  assert.ok(isMate(two.moves[0].score), 'mate with two rooks');
  assert.equal(
    text(chooseMove('rnb1kbnr/pppp1ppp/8/4p1q1/4P3/3P4/PPP2PPP/RNBQKBNR w KQkq - 0 1', 3, { ms: 800, random: () => 0.9 })),
    'c1g5',
  );
  const safe = chooseMove('rnbqkbnr/ppp2ppp/8/3pp3/4P1Q1/8/PPPP1PPP/RNB1KBNR w KQkq - 0 1', 3, { ms: 800, random: () => 0.9 });
  assert.equal(safe.from, 'g4', 'the queen gets away from the bishop');
});
test('a stronger one beats a weaker one, and nobody makes a move that is not allowed', { timeout: 60000 }, () => {
  const random = odd(5);
  let strong = 0;
  for (let n = 0; n < 4; n += 1) {
    const game = new Chess(),
      good = n % 2 ? 'b' : 'w';
    while (!game.isGameOver() && game.history().length < 90) {
      const move = chooseMove(game.fen(), game.turn() === good ? 3 : 0, { random, ms: game.turn() === good ? 60 : 30 });
      assert.ok(game.move({ from: move.from, to: move.to, promotion: move.promotion }));
    }
    const left = createEngine(game.fen()).worth() * (game.turn() === good ? 1 : -1);
    if (game.isCheckmate() ? game.turn() !== good : left > 500) strong += 1;
  }
  assert.ok(strong >= 3, `${strong} of 4`);
});
test('a board that has been there before is worth nothing to the one who is winning', () => {
  const fen = '7k/8/8/8/8/8/8/KQ6 w - - 0 1',
    first = createEngine(fen).think({ depth: 3, ms: 500 }).moves[0],
    game = new Chess(fen);
  game.move(first);
  const other = createEngine(fen).think({ depth: 3, ms: 500, seen: keysOf([game.fen()]) }).moves[0];
  assert.notEqual(text(other), text(first));
  assert.equal(LEVELS.length, 5);
});
