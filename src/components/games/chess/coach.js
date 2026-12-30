// The owl beside the board. She shows a good move and says why it is good, and she notices when something can be taken.
// Only rules and reasons here: the words are in chessWords.js.
import { Chess } from 'chess.js';
import { createEngine, isMate, keysOf } from '../../../data/chessEngine.js';

const WORTH = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 99 };
const them = (side) => (side === 'w' ? 'b' : 'w');
// Can the piece at `at` be taken for less than it is worth?
export function inDanger(game, at) {
  const one = game.get(at);
  if (!one || one.type === 'k') return false;
  const hunters = game.attackers(at, them(one.color));
  if (!hunters.length) return false;
  if (!game.attackers(at, one.color).length) return true;
  return Math.min(...hunters.map((from) => WORTH[game.get(from).type])) < WORTH[one.type];
}
// Why a move is good, as one word and sometimes the piece it is about.
export function reasonFor(fen, move, score = 0) {
  const game = new Chess(fen),
    check = game.isCheck(),
    danger = inDanger(game, move.from),
    { type, color } = game.get(move.from),
    done = game.move(move),
    safe = !inDanger(game, move.to),
    start = Number(fen.split(' ')[5]) < 12;
  if (game.isCheckmate()) return ['mate'];
  if (check) return ['save'];
  if (done.promotion) return ['queen'];
  if (done.captured && (safe || WORTH[done.captured] >= WORTH[type])) return ['take', done.captured];
  if (danger && safe) return ['danger', type];
  if (isMate(score)) return ['hunt'];
  if (done.san.startsWith('O-O')) return ['castle'];
  if (game.isCheck()) return ['check'];
  if ((type === 'n' || type === 'b') && move.from[1] === (color === 'w' ? '1' : '8')) return ['out', type];
  if (type === 'p' && start && /[de]/.test(move.from[0])) return ['middle'];
  // It goes where it attacks something that is worth more, or that nobody looks after.
  const back = new Chess(game.fen());
  back.load(
    game
      .fen()
      .replace(/ [wb] /, ` ${color} `)
      .replace(/ [a-h][36] /, ' - '),
    { skipValidation: true },
  );
  const prey = back
    .moves({ square: move.to, verbose: true })
    .filter((one) => one.captured && inDanger(game, one.to))
    .sort((a, b) => WORTH[b.captured] - WORTH[a.captured])[0];
  if (safe && prey) return ['chase', prey.captured];
  if (type === 'p') return ['pawn'];
  return ['strong', type];
}
export function advise(fen, { ms = 700, seen = [] } = {}) {
  const { moves } = createEngine(fen).think({ depth: 9, ms, seen: keysOf(seen) });
  if (!moves.length) return null;
  const { from, to, promotion, score } = moves[0],
    move = { from, to, ...(promotion ? { promotion } : {}) };
  return { ...move, score, why: reasonFor(fen, move, score) };
}
// What she thinks of the move that he made: 'great', 'fine' or a slip, and then what can be taken now.
export function judge(fen, move, { ms = 500 } = {}) {
  const { moves } = createEngine(fen).think({ depth: 5, ms }),
    mine = moves.find(({ from, to }) => from === move.from && to === move.to),
    best = moves[0];
  if (!mine || moves.length < 2) return { how: 'fine' };
  const game = new Chess(fen);
  game.move(move);
  if (game.isGameOver()) return { how: 'fine' };
  const reply = createEngine(game.fen()).think({ depth: 5, ms }).moves[0],
    drop = best.score - -reply.score;
  if (drop > 170 && best.score > -700) {
    if (isMate(reply.score)) return { how: 'slip', what: 'k' };
    const taken = game.get(reply.to);
    return { how: 'slip', what: taken && inDanger(game, reply.to) ? taken.type : 'x' };
  }
  return { how: drop < 14 ? 'great' : 'fine' };
}
