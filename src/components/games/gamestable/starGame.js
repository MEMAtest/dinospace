// The star path: one chess piece, some stars, and dots wherever it can go.
import { BOARDS, PIECES, makeBoard, movesFor, solve } from './starChess.js';
import { starKind } from './tablePieces.js';
import { endStars, knows, nextPiece } from './tablePlan.js';
import { MOVES, SAY } from './tableWords.js';

export function starGame(ctx) {
  let piece = null,
    board = null,
    at = 0,
    stars = [],
    free = true,
    round = 0; // a new board: what was still to come on the old one is forgotten
  const { save, store, say, sfx, soon, ui, done } = ctx,
    later = (ms, run) => {
      const now = round;
      soon(ms, () => now === round && run());
    },
    table = () => ctx.world().board('stars'),
    ways = () => movesFor({ ...board, stars }, at),
    lit = () => table().light(ways().map((i) => [i, stars.includes(i) ? 'get' : 'go'])),
    kinds = (me = starKind(piece)) =>
      Array.from({ length: board.size ** 2 }, (_, i) =>
        i === at ? me : stars.includes(i) ? 'star' : board.rocks.includes(i) ? 'rock' : null,
      );
  function lay() {
    round += 1;
    at = board.start;
    stars = board.stars;
    free = true;
    table().lay(board.size);
    table().show(kinds());
    lit();
    ui({ end: false, piece, known: { ...save().stars } });
  }
  function start(which) {
    piece = which ?? nextPiece(save()) ?? PIECES[save().games % PIECES.length];
    const n = save().stars[piece] ?? 0;
    // Once he knows it, any of its boards may come.
    board = makeBoard(piece, n < BOARDS ? n : save().games % BOARDS, ctx.little);
    lay();
    say(n ? null : MOVES[piece], SAY.stars);
  }
  function finish() {
    const before = knows(save(), piece),
      crowned = piece === 'pawn' && at < board.size;
    free = false;
    store(endStars(save(), piece));
    table().light([]);
    later(520, () => {
      if (crowned) table().show(kinds('wq'));
      table().jump([at]);
      ctx.world().sparkle('stars', [at], 26);
      sfx('levelup-big');
      say(crowned ? SAY.pawnEnd : SAY.starsDone, !before && knows(save(), piece) ? SAY.knows : null);
      ui({ end: true, how: 'win', known: { ...save().stars } });
      done(true);
    });
  }
  return {
    enter() {
      ui({ shelf: PIECES.map((one) => ({ id: one, src: ctx.picture(starKind(one)) })) });
      start();
    },
    next: () => start(),
    choose(which) {
      sfx('tap');
      start(which);
    },
    tap({ cell, piece: body }) {
      if (!free) return;
      const all = ways(),
        to = all.includes(cell) ? cell : all.includes(body) ? body : null;
      if (to === null) {
        if (cell !== null) {
          table().shake(at);
          sfx('tap');
        }
        return;
      }
      const from = at,
        got = stars.includes(to);
      at = to;
      stars = stars.filter((one) => one !== to);
      table().show(kinds(), { move: { from, to }, hop: piece === 'knight' });
      sfx(got ? 'chime' : 'pop');
      if (got) later(420, () => ctx.world().sparkle('stars', [to], 10));
      if (!stars.length) {
        finish();
        return;
      }
      // Only a pawn can go past a star and never get back to it.
      if (!solve(board, at, stars)) {
        free = false;
        table().light([]);
        say(SAY.pawnStuck);
        later(1500, lay);
        return;
      }
      lit();
    },
    ask: () => say(MOVES[piece], SAY.stars),
    help: () => (free ? { cell: solve(board, at, stars)?.to ?? null } : null),
  };
}
