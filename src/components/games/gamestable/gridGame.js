// The toy puzzle: a place is lit, and he picks the toy that is missing there.
import { GRIDS, TOYS, clashes, nextGap } from './toyGrid.js';
import { toyKind } from './tablePieces.js';
import { endGrid, startGrid } from './tablePlan.js';
import { SAY } from './tableWords.js';

export function gridGame(ctx) {
  let now = null,
    shape = null,
    at = null,
    slips = 0,
    look = 0;
  const { save, store, say, sfx, soon, ui, done } = ctx,
    table = () => ctx.world().board('grid'),
    lit = () => table().light(at === null ? [] : [[at, 'gap']]),
    left = () => Array.from({ length: shape.size }, (_, i) => shape.size - now.cells.filter((v) => v === i + 1).length);
  function start() {
    store(startGrid(save()));
    now = save().grid.now;
    shape = GRIDS[now.level];
    slips = 0;
    at = nextGap(now.cells);
    table().lay(shape.size, shape);
    table().show(now.cells.map(toyKind));
    lit();
    ui({ end: false, tray: TOYS.slice(0, shape.size).map((toy) => ctx.picture(`toy-${toy}`)), left: left() });
  }
  // Shows for a moment why it cannot be that one.
  function no(line, cells) {
    slips += 1;
    sfx('oops');
    say(line);
    table().light([...cells.map((i) => [i, 'bad']), [at, 'gap']]);
    cells.forEach((i) => table().shake(i));
    look += 1;
    const mine = look;
    soon(1700, () => mine === look && lit());
  }
  return {
    enter() {
      say(SAY.grid);
      start();
    },
    next() {
      say(SAY.grid);
      start();
    },
    tap({ cell }) {
      if (cell === null || at === null) return;
      if (now.cells[cell]) {
        table().shake(cell);
        return;
      }
      sfx('tap');
      look += 1;
      at = cell;
      lit();
    },
    // A toy from the tray. Says whether it was the right one.
    pick(i) {
      const toy = i + 1;
      if (at === null || !left()[i]) return false;
      const there = clashes(shape, now.cells, at, toy);
      if (there.length || now.full[at] !== toy) {
        no(there.length ? SAY.clash : SAY.other, there);
        return false;
      }
      look += 1;
      const put = at,
        cells = now.cells.map((v, j) => (j === put ? toy : v));
      now = { ...now, cells };
      sfx('clank');
      table().show(cells.map(toyKind));
      at = nextGap(cells, put);
      ui({ left: left() });
      if (at !== null) {
        store({ ...save(), grid: { ...save().grid, now } });
        lit();
        return true;
      }
      store(endGrid(save(), slips, ctx.little));
      table().light([]);
      soon(560, () => {
        const all = cells.map((_, j) => j);
        table().jump(all);
        ctx.world().sparkle('grid', [0, shape.size - 1, all.length - shape.size, all.length - 1], 12);
        sfx('levelup-big');
        say(SAY.gridDone);
        ui({ end: true });
        done(true);
      });
      return true;
    },
    ask: () => say(SAY.grid),
    help: () => (at === null ? null : { toy: now.full[at] - 1 }),
  };
}
