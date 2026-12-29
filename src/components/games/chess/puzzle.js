// Real chess with only a few pieces: give check, save the king, and checkmate in one move.
import { Chess } from 'chess.js';
import { chessKind } from '../gamestable/tablePieces.js';
import { doneOn, endMission, puzzleFor } from './chessPlan.js';
import { SAY } from './chessWords.js';
import { chosen, misses } from './touching.js';

export const nameOf = (i) => `${'abcdefgh'[i % 8]}${8 - Math.floor(i / 8)}`,
  placeOf = (name) => 'abcdefgh'.indexOf(name[0]) + (8 - Number(name[1])) * 8;
const start = (place) => new Chess(`${place} w - - 0 1`);

// Does this move do what the puzzle asks for? With 'save', every move that is allowed saves the king.
export function solves(kind, place, move) {
  const game = start(place);
  game.move(move);
  if (kind === 'mate') return game.isCheckmate();
  return kind === 'save' || game.isCheck();
}
export const answers = (kind, place) =>
  start(place)
    .moves({ verbose: true })
    .filter((move) => solves(kind, place, { from: move.from, to: move.to, promotion: move.promotion }));

export function puzzleGame(ctx, island, mission) {
  const { save, store, say, sfx, soon, ui, done } = ctx,
    table = () => ctx.world().board,
    line = { check: SAY.putCheck, save: SAY.save, mate: SAY.mate }[mission.kind],
    place = puzzleFor(save(), mission),
    game = start(place);
  let held = null,
    free = true,
    slips = 0,
    round = 0;
  const miss = misses(ctx);
  const kinds = () => game.board().flat().map(chessKind),
    king = (side) => kinds().indexOf(`${side}k`),
    movesOf = (i) => (i === null ? [] : game.moves({ square: nameOf(i), verbose: true })),
    can = (i) => i !== null && movesOf(i).length > 0;
  function lit() {
    const list = [];
    if (game.isCheck()) list.push([king(game.turn()), 'bad']);
    if (held !== null) {
      list.push([held, 'pick']);
      new Set(movesOf(held).map(({ to }) => to)).forEach((to) => list.push([placeOf(to), game.get(to) ? 'take' : 'go']));
    }
    table().light(list);
    table().hold(held);
  }
  function play(from, to) {
    const move = { from: nameOf(from), to: nameOf(to), promotion: 'q' },
      taken = Boolean(game.get(move.to)),
      hop = game.get(move.from).type === 'n' || taken,
      good = solves(mission.kind, place, move);
    free = false;
    held = null;
    miss.yes();
    game.move(move);
    table().show(kinds(), { move: { from, to }, hop });
    sfx(taken ? 'pop' : 'clank');
    lit();
    const now = round;
    if (good) {
      const full = doneOn(save(), island) === 4;
      store(endMission(save(), island));
      soon(700, () => {
        table().jump([to]);
        if (mission.kind !== 'save') table().shake(king('b'));
        ctx.world().sparkle([to], 28);
        sfx(full || mission.kind === 'mate' ? 'levelup-big' : 'success');
        say({ check: SAY.isCheck, save: SAY.safe, mate: SAY.isMate }[mission.kind], full ? SAY.island : null);
        ui({ end: true, how: full ? 'crown' : 'win' });
        done(slips === 0);
      });
      return;
    }
    slips += 1;
    soon(900, () => {
      if (now !== round) return;
      say(game.isCheck() ? SAY.notYet : mission.kind === 'mate' ? SAY.notYet : SAY.notCheck);
      sfx('whoosh');
      game.undo();
      table().show(kinds());
      free = true;
      lit();
    });
  }
  return {
    enter() {
      table().lay(8);
      table().show(kinds(), { fresh: true });
      ui({ goal: { kind: mission.kind, piece: 'king', left: 0 } });
      lit();
      say(line);
    },
    lift(i) {
      if (!free || !can(i)) return null;
      held = i;
      lit();
      return i;
    },
    tap(finger) {
      if (!free) return;
      const { cell, piece } = finger,
        to = chosen(
          finger,
          movesOf(held).map((one) => placeOf(one.to)),
          can,
        );
      if (to !== null) {
        play(held, to);
        return;
      }
      const take = [piece, cell].find(can) ?? null;
      if (take === null && held !== null && cell !== null) {
        miss.no(held, game.get(nameOf(held)).type);
        return;
      }
      held = take === held ? null : take;
      sfx('tap');
      lit();
    },
    drop(cell) {
      if (!free || held === null) return;
      if (movesOf(held).some(({ to }) => placeOf(to) === cell)) play(held, cell);
      else miss.no(held, game.get(nameOf(held)).type);
    },
    ask: () => say(line),
    help() {
      if (!free) return null;
      const good = answers(mission.kind, place);
      if (held === null) return placeOf(good[0].from);
      return placeOf((good.find(({ from }) => from === nameOf(held)) ?? { to: good[0].from }).to);
    },
    leave() {
      round += 1;
    },
    state: () => ({ place, held, free }),
  };
}
