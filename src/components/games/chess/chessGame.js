// A real game of chess. He has the pale pieces; the dinosaur, or his brother, has the dark ones.
// The owl may sit beside him: she shows a good move with a green arrow, and asks when he has made a slip.
import {
  applyChessMove,
  getChessStatus,
  legalMovesFrom,
  listLegalMoves,
  replayChessHistory,
} from '../../../data/chessGameRules.js';
import { chessKind } from '../gamestable/tablePieces.js';
import { endChess } from './chessPlan.js';
import { OWL, SAY } from './chessWords.js';
import { nameOf, placeOf } from './puzzle.js';
import { createThinker } from './thinker.js';
import { chosen, misses } from './touching.js';

const kindsOf = (game) => game.board().flat().map(chessKind);
// The board behind the first page shows the game as he left it.
export function layGame(world, moves) {
  world.board.lay(8);
  world.board.show(kindsOf(replayChessHistory(moves).game), { fresh: true });
  world.board.light([]);
}
// What is missing from a side has been taken. A pawn that became a queen is not missing.
export function takenFrom(game, side) {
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
export function lineOf([why, piece] = []) {
  const line = OWL[why];
  return typeof line === 'string' ? line : (line?.[piece] ?? OWL.strong[piece] ?? OWL.pawn);
}

export function chessGame(ctx) {
  let game = null,
    held = null,
    over = null,
    tip = null, // the move that the owl shows
    slip = false, // she has asked whether he wants his move back
    praised = 0,
    round = 0;
  const thinker = createThinker(),
    miss = misses(ctx),
    { save, store, say, sfx, soon, ui, done, mode } = ctx,
    table = () => ctx.world().board,
    alone = () => mode.who === 'dino',
    guided = () => alone() && mode.help,
    moves = () => save().chess.moves,
    mine = () => !slip && (game.turn() === 'w' || !alone()),
    seen = () => game.history({ verbose: true }).map((one) => one.after);
  const owl = (text, more = {}) => {
    say(text);
    ui({ owl: { text, ...more } });
  };
  const king = (side) =>
    game
      .board()
      .flat()
      .findIndex((one) => one?.type === 'k' && one.color === side);
  function lit() {
    const list = [],
      was = moves().at(-1);
    if (was && held === null) list.push([placeOf(was.from), 'last'], [placeOf(was.to), 'last']);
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
    ui({
      turn: over ? 0 : game.turn() === 'w' ? 1 : 2,
      back: moves().length > 0,
      lost: { w: takenFrom(game, 'w'), b: takenFrom(game, 'b') },
      said: game.history().map((text) => ({ text })),
      thinking: !over && !slip && !mine(),
    });
  }
  // Something has changed: old answers do not count any more, and the arrow goes away.
  function turnOver() {
    round += 1;
    held = null;
    tip = null;
    slip = false;
    thinker.forget();
    table().arrow();
  }
  function finish() {
    const who = over.result === 'draw' ? 0 : over.result === 'white' ? 1 : 2;
    store(endChess(save()));
    ui({ owl: null });
    // The last position stays to be seen for a moment.
    soon(1500, () => {
      const won = who === 1 || (who && !alone());
      if (who) table().jump([king(who === 1 ? 'w' : 'b')]);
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
      before = game.fen(),
      shown = tip?.from === from && tip?.to === to,
      kind = game.get(from)?.type,
      queen = kind === 'p' && /[18]/.test(to[1]),
      taken = Boolean(game.get(to)),
      move = applyChessMove(game, { from, to, ...(queen ? { promotion: 'q' } : {}) });
    if (!move.ok) return;
    turnOver();
    miss.yes();
    // What was said about the old position is not true any more.
    if (side === 'w' || !alone()) say();
    store({ ...save(), chess: { rival: mode.who, moves: [...moves(), move.move] } });
    table().show(kindsOf(game), { move: queen ? null : { from: placeOf(from), to: placeOf(to) }, hop: kind === 'n' || taken });
    sfx(taken ? 'pop' : 'clank');
    if (taken) soon(430, () => ctx.world().sparkle([placeOf(to)], 14));
    const status = getChessStatus(game);
    over = status.gameOver ? status : null;
    lit();
    tell();
    if (over) {
      finish();
      return;
    }
    if (side === 'w' && guided() && !shown) {
      look(before, move.move, queen);
      return;
    }
    if (status.inCheck && !(side === 'b' && guided())) say(side === 'w' && alone() ? SAY.checkOther : SAY.check);
    else if (queen && side === 'w') say(SAY.crown);
    if (side === 'w') ui({ owl: null });
    go();
  }
  // Was it a good move? When something can be taken now, he may have it back. The game waits for him.
  function look(before, move, queen) {
    const now = round;
    ui({ owl: null });
    thinker.ask('judge', { fen: before, move }, (what) => {
      if (now !== round) return;
      if (what?.how === 'slip') {
        slip = true;
        sfx('tap');
        tell();
        owl(OWL.slip[what.what] ?? OWL.slip.x, { ask: true });
        return;
      }
      if (game.isCheck()) say(SAY.checkOther);
      else if (queen) say(SAY.crown);
      else if (what?.how === 'great') {
        owl(OWL.great[praised % OWL.great.length]);
        praised += 1;
      }
      go(400);
    });
  }
  // Whoever is next: the dinosaur thinks, or the owl shows something.
  function go(rest = 700) {
    if (over || slip) return;
    if (mine()) {
      if (guided()) advise();
      return;
    }
    const now = round;
    thinker.ask('move', { fen: game.fen(), level: mode.level, seen: seen() }, (answer) => {
      soon(rest, () => {
        if (now !== round || over || mine()) return;
        const move = answer ?? listLegalMoves(game)[0];
        play(move.from, move.to);
      });
    });
  }
  function advise() {
    const now = round;
    thinker.ask('advise', { fen: game.fen(), seen: seen() }, (best) => {
      if (now !== round || over || !best) return;
      tip = best;
      table().arrow(placeOf(best.from), placeOf(best.to));
      owl(lineOf(best.why));
    });
  }
  function start() {
    round += 1;
    over = null;
    held = null;
    game = replayChessHistory(moves()).game;
    table().lay(8);
    table().show(kindsOf(game), { fresh: true });
    table().lost([], [], true);
    lit();
    tell();
    ui({ end: false, how: null, owl: null });
    // He went away before the dinosaur answered: the owl looks at his move again, and asks again when it was a slip.
    const was = game.history({ verbose: true }).at(-1);
    if (was && guided() && !mine()) look(was.before, moves().at(-1), false);
    else go();
  }
  return {
    enter() {
      if (guided()) owl(OWL.hello);
      else say(alone() ? SAY.chess : SAY.two);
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
      // His own move, and the answer to it.
      const n = alone() && game.turn() === 'w' ? 2 : 1;
      turnOver();
      store({ ...save(), chess: { rival: mode.who, moves: moves().slice(0, -n) } });
      game = replayChessHistory(moves()).game;
      sfx('whoosh');
      ui({ owl: null });
      if (!guided()) say(SAY.undo);
      table().show(kindsOf(game));
      lit();
      tell();
      go();
    },
    // He likes his move, and the dinosaur may answer.
    keep() {
      if (!slip) return;
      slip = false;
      ui({ owl: null });
      tell();
      go(300);
    },
    // He asks for a good move himself.
    hint() {
      if (!over && mine()) advise();
    },
    ask: () => say(SAY.chess),
    help: () => null,
    leave() {
      round += 1;
      // The board may be gone already, when he leaves the whole game at once.
      ctx.world()?.board.arrow();
    },
    dispose: () => thinker.dispose(),
  };
}
