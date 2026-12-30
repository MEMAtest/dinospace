// Three (or four) in a row against the friend who lives in this land, or against his brother.
import { addStar, keepNow } from './landPlan.js';
import { bestRow, freeOf, friendMove, newRow, oldest, playRow, rowOver, winAt } from './rowRules.js';
import { endRow } from './tablePlan.js';
import { OWL_ROW, ROW_SAY, SAY } from './tableWords.js';

export function rowGame(ctx) {
  const { save, store, lands, keep, land, say, sfx, soon, ui, done } = ctx,
    rules = land.row,
    KINDS = [null, rules.mine, rules.other].map((id) => id && (['dino', 'rocket'].includes(id) ? id : `toy-${id}`)),
    table = () => ctx.world().board('row'),
    alone = () => save().rival === 'dino',
    guided = () => alone() && ctx.mode().help,
    mine = () => !slip && (game.turn === 1 || !alone()),
    four = rules.need === 4;
  let game = newRow(rules),
    over = null,
    tip = null, // where the owl points
    slip = null, // the game before a move that he may take back
    turn = 0;
  const owl = (text, more = {}) => {
    say(text);
    ui({ owl: { text, ...more } });
  };
  // The last piece that came, and the one that melts next.
  function lit(last = game.order.at(-1)) {
    const melts = over ? null : oldest(rules, game, game.turn);
    table().light(
      over
        ? over.line.map((one) => [one, 'win'])
        : [
            ...(last === undefined ? [] : [[last, 'last']]),
            ...(melts === null ? [] : [[melts, 'melt']]),
            ...(tip === null ? [] : [[tip, 'tip']]),
          ],
    );
  }
  const draw = () => table().show(game.board.map((v) => KINDS[v]));
  function put(i) {
    const melts = oldest(rules, game, game.turn),
      before = game,
      // He could have stopped a row, and did not.
      missed = game.turn === 1 && guided() && winAt(rules, game, 2) !== null;
    turn += 1;
    tip = null;
    if (melts !== null) ctx.world().sparkle('row', [melts], 8);
    game = playRow(rules, game, i);
    over = rowOver(rules, game);
    draw();
    sfx('clank');
    lit(i);
    if (missed && !over && winAt(rules, game, 2) !== null) {
      keep(keepNow(lands(), 'row', { ...game, was: before }));
      sfx('tap');
      ask(before);
      return;
    }
    ui({ owl: null });
    if (!over) {
      keep(keepNow(lands(), 'row', game));
      go();
      return;
    }
    const won = over.who,
      // Only a game that the friend wins brings no star.
      star = won !== 2 || !alone();
    store(endRow(save(), ctx.little));
    keep(star ? addStar(lands(), 'row') : keepNow(lands(), 'row', null));
    ui({ turn: 0 });
    // The last toy lands first.
    soon(520, () => {
      const mine = won === 1 || (won && !alone());
      table().jump(over.line);
      ctx.world().cheer(won === 1);
      if (mine) ctx.world().sparkle('row', over.line);
      sfx(mine ? 'levelup-big' : 'chime');
      if (!won) say(SAY.rowDraw);
      else if (alone()) say(won === 1 ? (four ? SAY.fourWin : SAY.rowWin) : four ? SAY.fourLose : SAY.rowLose);
      else say(won === 1 ? SAY.oneWins : SAY.twoWins);
      ui({ end: true, turn: won, how: !won ? 'draw' : mine ? 'win' : 'dino' });
      done(won === 1);
    });
  }
  // Whose turn it is; the friend thinks for a moment, so that he can see what it does.
  function go() {
    const now = turn;
    ui({ turn: game.turn });
    if (game.turn !== 2 || !alone()) {
      // The last toy lands first, and what the land says is not cut off.
      if (guided()) soon(game.order.length ? 900 : 3600, () => now === turn && point());
      return;
    }
    ctx.world().nod();
    soon(1150, () => {
      if (now === turn && !over && !slip) put(friendMove(rules, game, ctx.mode().level));
    });
  }
  function ask(before) {
    slip = before;
    owl(OWL_ROW.slip, { ask: true });
    ui({ turn: 0 });
  }
  function point() {
    if (over || !mine()) return;
    const { cell, why } = bestRow(rules, game);
    tip = cell;
    lit();
    owl(OWL_ROW[why]);
  }
  function lay() {
    turn += 1;
    over = null;
    tip = null;
    slip = null;
    game = lands().row.now ?? newRow(rules, rules.begins ? 1 : save().row.first);
    table().lay(rules.size);
    draw();
    lit();
    ui({ end: false, owl: null, rival: save().rival, faces: KINDS.slice(1).map((kind) => ctx.picture(kind)) });
  }
  function start() {
    lay();
    const { was, ...now } = game;
    game = now;
    if (was && guided()) ask(was);
    else go();
  }
  return {
    enter() {
      say(ROW_SAY[land.id]);
      start();
    },
    peek: lay,
    waits: () => Boolean(lands().row.now?.order.length),
    next: start,
    tap({ cell }) {
      if (over || cell === null || !mine()) return;
      if (game.board[cell]) {
        table().shake(cell);
        sfx('tap');
        return;
      }
      put(cell);
    },
    undo() {
      if (!slip) return;
      game = slip;
      slip = null;
      keep(keepNow(lands(), 'row', game));
      turn += 1;
      sfx('whoosh');
      ui({ owl: null });
      draw();
      point();
      ui({ turn: 1 });
    },
    keep() {
      if (!slip) return;
      slip = null;
      ui({ owl: null });
      keep(keepNow(lands(), 'row', game));
      go();
    },
    owl: () => (slip ? say(OWL_ROW.slip) : point()),
    ask: () => say(ROW_SAY[land.id]),
    // Where the hand points when he does not know what to do.
    help() {
      if (over || guided() || !mine()) return null;
      const free = freeOf(game),
        mid = Math.floor(game.board.length / 2);
      return { cell: winAt(rules, game, game.turn) ?? winAt(rules, game, 3 - game.turn) ?? (free.includes(mid) ? mid : free[0]) };
    },
  };
}
