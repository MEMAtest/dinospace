// Three (or four) in a row against the friend who lives in this land, or against his brother.
import { addStar, keepNow } from './landPlan.js';
import { freeOf, friendMove, newRow, oldest, playRow, rowOver, winAt } from './rowRules.js';
import { endRow } from './tablePlan.js';
import { ROW_SAY, SAY } from './tableWords.js';

export function rowGame(ctx) {
  const { save, store, lands, keep, land, say, sfx, soon, ui, done } = ctx,
    rules = land.row,
    KINDS = [null, rules.mine, rules.other].map((id) => id && (['dino', 'rocket'].includes(id) ? id : `toy-${id}`)),
    table = () => ctx.world().board('row'),
    alone = () => save().rival === 'dino',
    four = rules.need === 4;
  let game = newRow(rules),
    over = null;
  // The last piece that came, and the one that melts next.
  function lit(last = game.order.at(-1)) {
    const melts = over ? null : oldest(rules, game, game.turn);
    table().light(
      over
        ? over.line.map((one) => [one, 'win'])
        : [...(last === undefined ? [] : [[last, 'last']]), ...(melts === null ? [] : [[melts, 'melt']])],
    );
  }
  const draw = () => table().show(game.board.map((v) => KINDS[v]));
  function put(i) {
    const melts = oldest(rules, game, game.turn);
    if (melts !== null) ctx.world().sparkle('row', [melts], 8);
    game = playRow(rules, game, i);
    over = rowOver(rules, game);
    draw();
    sfx('clank');
    lit(i);
    if (!over) {
      keep(keepNow(lands(), 'row', game));
      go();
      return;
    }
    const won = over.who,
      // Only a game that the friend wins brings no star.
      star = won !== 2 || !alone();
    store(endRow(save(), won, ctx.little));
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
    ui({ turn: game.turn });
    if (game.turn !== 2 || !alone()) return;
    ctx.world().nod();
    soon(1150, () => {
      if (!over && alone() && game.turn === 2) put(friendMove(rules, game, save().row.level));
    });
  }
  function start() {
    over = null;
    game = lands().row.now ?? newRow(rules, rules.begins ? 1 : save().row.first);
    table().lay(rules.size);
    draw();
    lit();
    ui({ end: false, rival: save().rival, faces: KINDS.slice(1).map((kind) => ctx.picture(kind)) });
    go();
  }
  return {
    enter() {
      say(ROW_SAY[land.id]);
      start();
    },
    next: start,
    tap({ cell }) {
      if (over || cell === null || (alone() && game.turn === 2)) return;
      if (game.board[cell]) {
        table().shake(cell);
        sfx('tap');
        return;
      }
      put(cell);
    },
    swap() {
      const rival = alone() ? 'friend' : 'dino';
      store({ ...save(), rival });
      ctx.world().against(rival);
      ui({ rival });
      say(rival === 'friend' ? SAY.two : SAY.one);
      if (!over) go();
    },
    ask: () => say(ROW_SAY[land.id]),
    // Where the hand points when he does not know what to do.
    help() {
      if (over || (alone() && game.turn === 2)) return null;
      const free = freeOf(game),
        mid = Math.floor(game.board.length / 2);
      return { cell: winAt(rules, game, game.turn) ?? winAt(rules, game, 3 - game.turn) ?? (free.includes(mid) ? mid : free[0]) };
    },
  };
}
