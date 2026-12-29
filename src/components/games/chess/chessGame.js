// A real game of chess in the castle. He has the golden pieces; the dinosaur, or his brother, has the blue ones.
import {
  applyChessMove,
  getChessStatus,
  legalMovesFrom,
  listLegalMoves,
  replayChessHistory,
} from '../../../data/chessGameRules.js';
import { chessKind } from '../gamestable/tablePieces.js';
import { DEPTH, endChess } from './chessPlan.js';
import { SAY } from './chessWords.js';
import { nameOf, placeOf } from './puzzle.js';
import { chosen, misses } from './touching.js';

// Thinks beside the game, so the picture never stops. An old tablet without that thinks here.
function createThinker() {
  let worker = null,
    n = 0;
  try {
    worker = new Worker(new URL('../../../workers/chessAi.worker.js', import.meta.url), { type: 'module' });
  } catch {
    worker = null;
  }
  const here = async (ask) => (await import('../../../data/chessGameAi.js')).chooseComputerMove(ask);
  return {
    think(ask, then) {
      n += 1;
      const requestId = `t${n}`;
      let over = false;
      const end = (answer) => {
          if (over) return;
          over = true;
          clearTimeout(late);
          then(answer);
        },
        self = () => here(ask).then(end);
      const late = setTimeout(self, 5000);
      if (!worker) {
        self();
        return;
      }
      worker.onmessage = ({ data }) => data?.requestId === requestId && end(data);
      worker.onerror = () => {
        worker = null;
        self();
      };
      worker.postMessage({ requestId, ...ask });
    },
    dispose: () => worker?.terminate(),
  };
}
// A sensible move for the hand to show: something for nothing, or a piece that comes out. Never a walk with the king.
const WORTH = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 },
  OUT = { p: 1.2, n: 1.5, b: 1.3, r: 0.3, q: 0.2, k: -1 };
export function bestOf(game, moves) {
  const them = game.turn() === 'w' ? 'b' : 'w',
    value = ({ from, to, san, captured }) => {
      const { type } = game.get(from),
        risk = game.isAttacked(to, them) ? WORTH[type] + (type === 'k' ? 9 : 0) : 0,
        middle = 3.5 - Math.abs('abcdefgh'.indexOf(to[0]) - 3.5),
        home = /[18]/.test(from[1]) || (type === 'p' && /[de]/.test(from[0]) && /[27]/.test(from[1]));
      if (san.includes('#')) return 100;
      return (WORTH[captured] ?? 0) - risk + (home ? OUT[type] : 0) + (san.startsWith('O-O') ? 3 : 0) + middle * 0.12;
    };
  return moves.reduce((best, one) => (value(one) > value(best) ? one : best), moves[0]);
}
export function chessGame(ctx) {
  let game = null,
    held = null,
    over = null,
    round = 0;
  const thinker = createThinker(),
    miss = misses(ctx),
    { save, store, say, sfx, soon, ui, done } = ctx,
    table = () => ctx.world().board,
    alone = () => save().chess.rival === 'dino',
    moves = () => save().chess.moves,
    mine = () => game.turn() === 'w' || !alone(),
    last = () => moves().at(-1);
  // What is missing from each side has been taken. A pawn that became a queen is not missing.
  function lost(side) {
    const left = game
        .board()
        .flat()
        .filter((one) => one?.color === side),
      full = { q: 1, r: 2, b: 2, n: 2, p: 8 },
      many = (type) => left.filter((one) => one.type === type).length,
      crowned = ['q', 'r', 'b', 'n'].reduce((sum, type) => sum + Math.max(0, many(type) - full[type]), 0);
    return Object.entries(full).flatMap(([type, all]) =>
      Array(Math.max(0, all - many(type) - (type === 'p' ? crowned : 0))).fill(`${side}${type}`),
    );
  }
  const show = (more) => {
    table().show(game.board().flat().map(chessKind), more);
    table().lost(lost('b'), lost('w'), more?.quick);
  };
  const king = (side) =>
    game
      .board()
      .flat()
      .findIndex((one) => one?.type === 'k' && one.color === side);
  function lit() {
    const list = [],
      was = last();
    if (was && !held) list.push([placeOf(was.from), 'last'], [placeOf(was.to), 'last']);
    if (game.isCheck()) list.push([king(game.turn()), 'bad']);
    if (held !== null) {
      list.push([held, 'pick']);
      new Set(legalMovesFrom(game, nameOf(held)).map(({ to }) => to)).forEach((to) => {
        list.push([placeOf(to), game.get(to) ? 'take' : 'go']);
      });
    }
    table().light(list);
    table().hold(held);
  }
  function tell() {
    ui({ turn: over ? 0 : game.turn() === 'w' ? 1 : 2, back: moves().length > 0 });
  }
  function finish() {
    const who = over.result === 'draw' ? 0 : over.result === 'white' ? 1 : 2;
    store(endChess(save(), who));
    soon(620, () => {
      const won = who === 1 || (who && !alone());
      if (who) table().jump([king(who === 1 ? 'w' : 'b')]);
      ctx.world().cheer(who === 1);
      if (won) ctx.world().sparkle([king(who === 1 ? 'w' : 'b'), 27, 36], 18);
      sfx(won ? 'levelup-big' : 'chime');
      if (!who) say(SAY.chessDraw);
      else if (alone()) say(who === 1 ? SAY.chessWin : SAY.chessLose);
      else say(who === 1 ? SAY.gold : SAY.blue);
      ui({ end: true, turn: who, how: !who ? 'draw' : won ? 'win' : 'dino' });
      done(who === 1);
    });
  }
  function play(from, to) {
    const side = game.turn(),
      kind = game.get(from)?.type,
      queen = kind === 'p' && /[18]/.test(to[1]),
      taken = Boolean(game.get(to)),
      move = applyChessMove(game, { from, to, ...(queen ? { promotion: 'q' } : {}) });
    if (!move.ok) return false;
    held = null;
    miss.yes();
    store({ ...save(), chess: { ...save().chess, moves: [...moves(), move.move] } });
    show({ move: queen ? null : { from: placeOf(from), to: placeOf(to) }, hop: kind === 'n' || taken });
    sfx(taken ? 'pop' : 'clank');
    if (taken) soon(430, () => ctx.world().sparkle([placeOf(to)], 14));
    if (taken && side === 'b') ctx.world().cheer(false, 0.9);
    const status = getChessStatus(game);
    over = status.gameOver ? status : null;
    lit();
    tell();
    if (over) finish();
    else {
      if (status.inCheck && alone()) say(side === 'w' ? SAY.checkOther : SAY.check);
      else if (queen && side === 'w') say(SAY.crown);
      go();
    }
    return true;
  }
  function go() {
    if (over || mine()) return;
    round += 1;
    const now = round;
    ctx.world().think();
    const ask = {
      history: moves(),
      difficulty: DEPTH[save().chess.level],
      computerColor: 'black',
      seed: moves().length + save().games,
    };
    thinker.think(ask, (answer) => {
      // He may have gone away, taken a move back or asked his brother to play.
      soon(700, () => {
        if (now !== round || over || mine()) return;
        const move = answer.ok ? answer.move : listLegalMoves(game)[0];
        play(move.from, move.to);
      });
    });
  }
  function start(fresh = true) {
    round += 1;
    over = null;
    held = null;
    game = replayChessHistory(moves()).game;
    table().lay(8);
    show({ fresh });
    lit();
    tell();
    ui({ end: false, how: null, rival: save().chess.rival, goal: { kind: 'chess', piece: 'king', left: 0 } });
    go();
  }
  return {
    enter() {
      say(SAY.chess);
      start();
    },
    // What a finger may pick up and carry.
    lift(i) {
      if (over || !mine() || i === null || game.get(nameOf(i))?.color !== game.turn()) return null;
      if (!legalMovesFrom(game, nameOf(i)).length) return null;
      held = i;
      lit();
      return i;
    },
    drop(cell) {
      if (over || !mine() || held === null || cell === null) return;
      if (legalMovesFrom(game, nameOf(held)).some(({ to }) => placeOf(to) === cell)) play(nameOf(held), nameOf(cell));
      else miss.no(held, game.get(nameOf(held)).type);
    },
    tap(finger) {
      if (over || !mine()) return;
      const { cell, piece } = finger,
        can = held === null ? [] : legalMovesFrom(game, nameOf(held)).map(({ to }) => placeOf(to)),
        own = (i) => i !== null && game.get(nameOf(i))?.color === game.turn();
      // Castling: some touch the rook, and not the place where the king will be.
      const rook = held !== null && game.get(nameOf(held)).type === 'k' && own(cell) && game.get(nameOf(cell)).type === 'r',
        castle = rook && Math.abs(cell - held) < 8 ? held + (cell > held ? 2 : -2) : null;
      const to = can.includes(castle) ? castle : chosen(finger, can, own);
      if (to !== null) {
        play(nameOf(held), nameOf(to));
        return;
      }
      // The king's crown stands in front of the square behind him: a finger there means the piece that can go.
      const free = (i) => own(i) && legalMovesFrom(game, nameOf(i)).length > 0,
        take = [piece, cell].find(free) ?? [piece, cell].find(own) ?? null;
      if (take === null && held !== null && cell !== null) {
        miss.no(held, game.get(nameOf(held)).type);
        return;
      }
      if (take === null || take === held) held = null;
      else if (legalMovesFrom(game, nameOf(take)).length) {
        held = take;
        sfx('tap');
      } else {
        // It cannot go anywhere now.
        held = null;
        table().shake(take);
        sfx('tap');
      }
      lit();
    },
    undo() {
      if (over || !moves().length) return;
      round += 1;
      // His own move, and the answer to it.
      const n = alone() && game.turn() === 'w' ? 2 : 1;
      store({ ...save(), chess: { ...save().chess, moves: moves().slice(0, -n) } });
      held = null;
      game = replayChessHistory(moves()).game;
      sfx('whoosh');
      say(SAY.undo);
      show();
      lit();
      tell();
      go();
    },
    swap() {
      const rival = alone() ? 'friend' : 'dino';
      round += 1;
      store({ ...save(), chess: { ...save().chess, rival } });
      ctx.world().against(rival);
      held = null;
      lit();
      ui({ rival });
      say(rival === 'friend' ? SAY.two : SAY.one);
      go();
    },
    ask: () => say(SAY.chess),
    help() {
      if (over || !mine()) return null;
      if (held !== null) return placeOf(bestOf(game, legalMovesFrom(game, nameOf(held))).to);
      return placeOf(bestOf(game, listLegalMoves(game)).from);
    },
    leave() {
      round += 1;
    },
    dispose: () => thinker.dispose(),
  };
}
