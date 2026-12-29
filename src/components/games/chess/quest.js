// The small missions: one golden piece, and dots wherever it can go. Stars, blue pieces, guards and a golden gate.
import { doneOn, endMission } from './chessPlan.js';
import { MOVES, SAY } from './chessWords.js';
import { begin, makeQuest, solveQuest, step, watched, watchers, ways, won } from './questBoard.js';

export const goldKind = (piece) => `w${{ pawn: 'p', rook: 'r', knight: 'n', bishop: 'b', queen: 'q', king: 'k' }[piece]}`;
const ESCAPES = 3; // the king must get away three times

export function questGame(ctx, island, mission) {
  const { save, store, say, sfx, soon, ui, done, little } = ctx,
    piece = island,
    line = { stars: SAY.stars, eat: SAY.eat, sneak: SAY.sneak, escape: SAY.escape }[mission.kind];
  let board = null,
    now = null,
    free = true,
    slips = 0,
    turn = 0,
    round = 0; // a new board: what was still to come on the old one is forgotten
  const later = (ms, run) => {
      const mine = round;
      soon(ms, () => mine === round && run());
    },
    table = () => ctx.world().board,
    told = () => (board.kind === 'eat' && board.guards ? SAY.eatGuard : line);
  function kinds(me = goldKind(piece)) {
    const all = Array(board.size ** 2).fill(null);
    if (board.gate !== null) all[board.gate] = 'gate';
    now.stars.forEach((i) => (all[i] = 'star'));
    now.foes.forEach(([i, type]) => (all[i] = `b${type}`));
    board.rocks.forEach((i) => (all[i] = 'rock'));
    all[now.at] = me;
    return all;
  }
  function lit() {
    const open = ways(board, now),
      red = watched(board, now),
      list = red.map((i) => [i, 'watch']);
    open.forEach((i) => {
      if (red.includes(i)) return;
      list.push([i, now.foes.some(([at]) => at === i) ? 'take' : now.stars.includes(i) || i === board.gate ? 'get' : 'go']);
    });
    table().light(list);
  }
  const left = () => ui({ goal: { kind: board.kind, piece, left: now.stars.length + now.foes.length } });
  function lay(next) {
    round += 1;
    if (next) board = next;
    now = begin(board);
    free = true;
    table().lay(board.size);
    table().show(kinds(), { fresh: true });
    lit();
    left();
  }
  function finish() {
    free = false;
    const end = Math.floor(now.at / board.size) === 0 && piece === 'pawn';
    table().light([]);
    if (board.kind === 'escape' && turn < ESCAPES - 1) {
      turn += 1;
      sfx('chime');
      table().jump([now.at]);
      say(SAY.safe, SAY.again);
      later(1700, () => lay(makeQuest('escape', piece, mission.hard, little)));
      return;
    }
    const full = doneOn(save(), island) === 4;
    store(endMission(save(), island));
    later(560, () => {
      if (end) table().show(kinds('wq'));
      table().jump([now.at]);
      ctx.world().sparkle([now.at], 28);
      sfx(full ? 'levelup-big' : 'success');
      say(end ? SAY.pawnEnd : ({ sneak: SAY.gate, escape: SAY.safe }[board.kind] ?? SAY.done), full ? SAY.island : null);
      ui({ end: true, how: full ? 'crown' : 'win' });
      done(slips < 3);
    });
  }
  function go(to) {
    const from = now.at,
      foe = now.foes.some(([at]) => at === to),
      star = now.stars.includes(to),
      who = watchers(board, now, to);
    if (who.length) {
      // It goes there and is chased back: he sees who was watching.
      slips += 1;
      sfx('whoosh');
      say(SAY.guarded);
      table().bounce(from, to);
      who.forEach((i) => table().shake(i));
      return;
    }
    now = step(board, now, to);
    table().show(kinds(), { move: { from, to }, hop: piece === 'knight' || foe });
    sfx(foe ? 'pop' : star ? 'chime' : 'clank');
    left();
    if (foe || star) later(430, () => ctx.world().sparkle([to], foe ? 16 : 10));
    if (won(board, now)) finish();
    // Only a pawn can go past something and never get back to it.
    else if (!solveQuest(board, now)) {
      free = false;
      table().light([]);
      say(piece === 'pawn' ? SAY.stuck : SAY.guarded);
      later(1500, () => lay());
    } else lit();
  }
  return {
    enter() {
      lay(makeQuest(mission.kind, piece, mission.hard, little));
      say(mission.n === 0 || mission.kind === 'stars' ? MOVES[piece] : null, told());
    },
    // What a finger may pick up and carry.
    lift: (i) => (free && i === now.at ? i : null),
    tap({ cell, piece: body }) {
      if (!free) return;
      const all = ways(board, now),
        to = all.includes(cell) ? cell : all.includes(body) ? body : null;
      if (to !== null) go(to);
      else if (cell !== null && cell !== now.at) {
        table().shake(now.at);
        sfx('tap');
      }
    },
    drop(cell) {
      if (free && ways(board, now).includes(cell)) go(cell);
    },
    ask: () => say(MOVES[piece], told()),
    help: () => (free ? (solveQuest(board, now)?.to ?? null) : null),
    leave() {
      round += 1;
    },
    state: () => ({ board, now, free }),
  };
}
