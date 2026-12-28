// Three in a row against the little dinosaur, or against his brother.
import { dinoMove, emptyRow, places, result, turnOf, winning } from './threeRow.js';
import { endRow } from './tablePlan.js';
import { SAY } from './tableWords.js';

const KINDS = [null, 'dino', 'rocket'];
export function rowGame(ctx) {
  let board = emptyRow(),
    over = null;
  const { save, store, say, sfx, soon, ui, done } = ctx,
    table = () => ctx.world().board('row'),
    first = () => save().row.first,
    turn = () => turnOf(board, first()),
    alone = () => save().rival === 'dino',
    draw = (more) =>
      table().show(
        board.map((v) => KINDS[v]),
        more,
      );
  function put(i, who) {
    board = board.map((v, j) => (j === i ? who : v));
    over = result(board);
    draw();
    sfx('clank');
    table().light(over ? over.line.map((one) => [one, 'win']) : [[i, 'last']]);
    if (!over) {
      store({ ...save(), row: { ...save().row, board } });
      go();
      return;
    }
    store(endRow(save(), over.who, ctx.little));
    ui({ turn: 0 });
    // The last toy lands first.
    soon(520, () => {
      const mine = over.who === 1 || (over.who && !alone());
      table().jump(over.line);
      ctx.world().cheer(over.who === 1);
      if (mine) ctx.world().sparkle('row', over.line);
      sfx(mine ? 'levelup-big' : 'chime');
      if (!over.who) say(SAY.rowDraw);
      else if (alone()) say(over.who === 1 ? SAY.rowWin : SAY.rowLose);
      else say(over.who === 1 ? SAY.dinos : SAY.rockets);
      ui({ end: true, turn: over.who, how: !over.who ? 'draw' : mine ? 'win' : 'dino' });
      done(over.who === 1);
    });
  }
  // Whose turn it is; the dinosaur thinks for a moment, so that he can see what it does.
  function go() {
    const now = turn();
    ui({ turn: now });
    if (now !== 2 || !alone()) return;
    ctx.world().nod();
    soon(1150, () => {
      if (!over && alone() && turn() === 2) put(dinoMove(board, save().row.level), 2);
    });
  }
  function start() {
    over = null;
    board = save().row.board ?? emptyRow();
    table().lay(3);
    table().light([]);
    draw();
    ui({ end: false, rival: save().rival });
    go();
  }
  return {
    enter() {
      say(SAY.row);
      start();
    },
    next: start,
    tap({ cell }) {
      if (over || cell === null || (alone() && turn() === 2)) return;
      if (board[cell]) {
        table().shake(cell);
        sfx('tap');
        return;
      }
      put(cell, alone() ? 1 : turn());
    },
    swap() {
      const rival = alone() ? 'friend' : 'dino';
      store({ ...save(), rival });
      ctx.world().against(rival);
      ui({ rival });
      say(rival === 'friend' ? SAY.two : SAY.one);
      if (!over) go();
    },
    ask: () => say(SAY.row),
    // Where the hand points when he does not know what to do.
    help() {
      if (over || (alone() && turn() === 2)) return null;
      const free = places(board);
      return { cell: winning(board, turn()) ?? winning(board, 3 - turn()) ?? (free.includes(4) ? 4 : free[0]) };
    },
  };
}
