// A small battle against the dinosaur: a few golden pieces and pawns, and just as many blue ones.
import { armyFor, crowned, endBattle, tourOf } from './chessPlan.js';
import { SAY } from './chessWords.js';
import { chosen, misses } from './touching.js';
import { allMoves, warAnswer, warHint, warMoves, warResult, warStep } from './miniWar.js';
import { luckOf } from '../../../data/luck.js';

export function battleGame(ctx, island) {
  const { save, store, say, sfx, soon, ui, done, little } = ctx,
    table = () => ctx.world().board;
  let war = null,
    held = null,
    over = null,
    past = [], // to take a move back
    last = null,
    round = 0;
  const miss = misses(ctx);
  const mine = () => !over && war.turn === 'w';
  function lit() {
    const list = [];
    if (last && held === null) list.push([last.from, 'last'], [last.to, 'last']);
    if (held !== null) {
      list.push([held, 'pick']);
      warMoves(war, held).forEach((i) => list.push([i, war.cells[i] ? 'take' : 'go']));
    } else if (mine() && !past.length) allMoves(war).forEach(({ from }) => list.push([from, 'near']));
    table().light(list);
    table().hold(held);
  }
  const tell = () => ui({ turn: over ? 0 : war.turn === 'w' ? 1 : 2, back: past.length > 0 && !over });
  function start() {
    round += 1;
    war = armyFor(island === 'castle' ? tourOf(save(), luckOf(ctx.playerId, 'castle')) : island);
    held = null;
    over = null;
    past = [];
    last = null;
    table().lay(war.size);
    table().show(war.cells, { fresh: true });
    ui({ end: false, how: null, goal: { kind: 'battle', piece: 'pawn', left: 0 } });
    lit();
    tell();
  }
  function finish() {
    const won = over.who === 'w' ? 1 : over.who === 'b' ? 2 : 0,
      before = crowned(save(), island);
    store(endBattle(save(), island, won, little));
    const crown = !before && crowned(save(), island),
      at = last.to,
      row = Math.floor(at / war.size),
      queen = over.why === 'across' && (row === 0 || row === war.size - 1);
    soon(700, () => {
      if (queen) table().show(war.cells.map((one, i) => (i === at ? `${one[0]}q` : one)));
      table().jump(war.cells.flatMap((one, i) => (one?.[0] === over.who ? [i] : [])));
      ctx.world().cheer(won === 1);
      if (won === 1) ctx.world().sparkle([at, 7, 17], 20);
      sfx(crown ? 'levelup-big' : won === 1 ? 'success' : 'chime');
      const line = {
        1: { across: SAY.battleAcross, all: SAY.battleAll, stuck: SAY.battleMore },
        2: { across: SAY.battleLost, all: SAY.battleGone, stuck: SAY.battleLess },
        0: { stuck: SAY.chessDraw },
      }[won][over.why];
      say(line, crown ? SAY.island : null);
      ui({ end: true, turn: won, how: crown ? 'crown' : ['draw', 'win', 'dino'][won] });
      done(won === 1);
    });
  }
  function play(move) {
    const taken = Boolean(war.cells[move.to]),
      kind = war.cells[move.from];
    if (war.turn === 'w') past.push({ war, last });
    war = warStep(war, move);
    last = move;
    held = null;
    miss.yes();
    over = warResult(war);
    table().show(war.cells, { move, hop: kind[1] === 'n' || taken });
    sfx(taken ? 'pop' : 'clank');
    if (taken) soon(430, () => ctx.world().sparkle([move.to], 14));
    if (taken && war.turn === 'w') ctx.world().cheer(false, 0.9);
    lit();
    tell();
    if (over) finish();
    else answer();
  }
  function answer() {
    if (over || war.turn === 'w') return;
    round += 1;
    const now = round;
    ctx.world().think();
    soon(1050, () => {
      if (now === round && !over && war.turn === 'b') play(warAnswer(war, save().battle.level, Math.random, little));
    });
  }
  const free = (i) => i !== null && war.cells[i]?.[0] === 'w' && warMoves(war, i).length > 0;
  return {
    enter() {
      start();
      say(SAY.battle);
    },
    lift(i) {
      if (!mine() || !free(i)) return null;
      held = i;
      lit();
      return i;
    },
    tap(finger) {
      if (!mine()) return;
      const { cell, piece } = finger,
        to = chosen(finger, held === null ? [] : warMoves(war, held), (i) => war.cells[i]?.[0] === 'w');
      if (to !== null) {
        play({ from: held, to });
        return;
      }
      const take = [piece, cell].find(free) ?? null;
      if (take === null && war.cells[piece ?? cell]?.[0] === 'w') table().shake(piece ?? cell);
      else if (take === null && held !== null && cell !== null) {
        miss.no(held, war.cells[held][1]);
        return;
      }
      held = take === held ? null : take;
      sfx('tap');
      lit();
    },
    drop(cell) {
      if (!mine() || held === null) return;
      if (warMoves(war, held).includes(cell)) play({ from: held, to: cell });
      else miss.no(held, war.cells[held][1]);
    },
    undo() {
      if (over || !past.length) return;
      round += 1;
      ({ war, last } = past.pop());
      held = null;
      table().show(war.cells);
      sfx('whoosh');
      say(SAY.undo);
      lit();
      tell();
    },
    ask: () => say(SAY.battle),
    help() {
      if (!mine()) return null;
      if (held !== null) return warHint(war, held)?.to ?? null;
      return warHint(war)?.from ?? null;
    },
    leave() {
      round += 1;
    },
    state: () => ({ war, held, over }),
  };
}
