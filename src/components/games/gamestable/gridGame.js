// The toy puzzle. Three missions take turns: fill the gaps, find the toys that hide, and find the ones that stand wrong.
import { GRIDS, clashes, easyGap, hideSome, lineOf, makeGrid, makeWrong, wrongPlaces } from './toyGrid.js';
import { addStar, keepNow, missionOf } from './landPlan.js';
import { endGrid } from './tablePlan.js';
import { GRID_SAY, OWL_GRID, SAY } from './tableWords.js';
import { luckOf } from '../../../data/luck.js';

export function gridGame(ctx) {
  let now = null,
    shape = null,
    at = null,
    slips = 0,
    look = 0;
  const { save, store, lands, keep, land, say, sfx, soon, ui, done } = ctx,
    table = () => ctx.world().board('grid'),
    kind = (v, i) => (!v ? null : now.hid.includes(i) ? `toy-${land.cover}` : `toy-${land.toys[v - 1]}`),
    draw = () => table().show(now.cells.map(kind)),
    guided = () => ctx.mode().help,
    lit = () => {
      if (at === null) table().light([]);
      else table().light([...(guided() ? reason().cells : lineOf(shape, at)).map((i) => [i, 'near']), [at, 'gap']]);
    },
    wrong = () => wrongPlaces(now.full, now.cells),
    // How many of each toy still have to come. Where wrong ones stand on the board, counting them says nothing.
    left = () =>
      Array.from({ length: shape.size }, (_, i) => {
        if (at === null) return 0;
        return now.mission === 'wrong' ? 1 : shape.size - now.cells.filter((v) => v === i + 1).length;
      }),
    // What he has to do now, in words.
    task = () =>
      now.mission === 'wrong'
        ? at === null
          ? SAY.wrong
          : SAY.right
        : now.mission === 'hide' && now.hid.length
          ? SAY.hide
          : GRID_SAY[land.id];
  // Where he should look to find what belongs in the gap: a line or a box with nothing else missing, or all of them.
  function reason() {
    const { size, tall, wide } = shape,
      [r, c] = [Math.floor(at / size), at % size],
      all = now.cells.map((_, i) => i),
      parts = {
        row: all.filter((i) => Math.floor(i / size) === r),
        col: all.filter((i) => i % size === c),
        box: all.filter(
          (i) => Math.floor(i / size / tall) === Math.floor(r / tall) && Math.floor((i % size) / wide) === Math.floor(c / wide),
        ),
      },
      one = Object.keys(parts).find((id) => parts[id].filter((i) => !now.cells[i]).length === 1);
    return { why: one ?? 'both', cells: (one ? parts[one] : lineOf(shape, at)).filter((i) => i !== at) };
  }
  // She says it when there is something new to say; the words beside her always fit.
  let told = null;
  function coach() {
    if (!guided() || ctx.over()) return;
    if (at === null || now.hid.length) {
      ui({ owl: { text: task() } });
      return;
    }
    const { why } = reason(),
      text = OWL_GRID[why];
    ui({ owl: { text } });
    if (why !== told) say(text);
    told = why;
  }
  const sameLine = (i) => i % shape.size === at % shape.size || Math.floor(i / shape.size) === Math.floor(at / shape.size);
  function fresh() {
    const { level } = save().grid,
      mission = missionOf(lands().grid.stars, lands().grid.land, luckOf(ctx.playerId, 'sudoku'));
    if (mission === 'wrong') return { ...makeWrong(level, level < 1 ? 1 : level < 3 ? 2 : 3), mission, hid: [] };
    const made = makeGrid(level);
    return { ...made, mission, hid: mission === 'hide' ? hideSome(made, level < 1 ? 4 : level < 3 ? 5 : 8) : [] };
  }
  function start(only = false) {
    now = lands().grid.now ?? fresh();
    told = null;
    if (!only) keep(keepNow(lands(), 'grid', now));
    shape = GRIDS[now.level];
    slips = 0;
    at = now.mission === 'wrong' && !now.cells.includes(0) ? null : easyGap(shape, now.cells);
    table().lay(shape.size, shape);
    draw();
    lit();
    const toys = land.toys.slice(0, shape.size);
    ui({ end: false, tray: toys.map((toy) => ({ toy, src: ctx.picture(`toy-${toy}`) })), left: left() });
  }
  // Shows for a moment why it cannot be that one.
  function no(line, cells) {
    slips += 1;
    sfx('oops');
    say(line);
    now = { ...now, hid: now.hid.filter((i) => !cells.includes(i)) };
    draw();
    table().light([...cells.map((i) => [i, 'bad']), ...(at === null ? [] : [[at, 'gap']])]);
    cells.forEach((i) => table().shake(i));
    look += 1;
    const mine = look;
    soon(1700, () => mine === look && lit());
  }
  // Looking for the wrong one: he taps it, and it flies off the board.
  function judge(cell) {
    const twins = clashes(shape, now.cells, cell, now.cells[cell]);
    if (!wrong().includes(cell)) {
      if (!twins.length) {
        table().shake(cell);
        sfx('tap');
        return;
      }
      slips += 1;
      sfx('oops');
      say(SAY.fine);
      table().light([cell, ...twins].map((i) => [i, 'same']));
      look += 1;
      const mine = look;
      soon(2200, () => mine === look && lit());
      return;
    }
    look += 1;
    sfx('success');
    ctx.world().sparkle('grid', [cell], 10);
    now = { ...now, cells: now.cells.map((v, j) => (j === cell ? 0 : v)) };
    keep(keepNow(lands(), 'grid', now));
    at = cell;
    draw();
    lit();
    ui({ left: left(), ...(guided() ? { owl: { text: SAY.right } } : {}) });
    say(SAY.right);
  }
  function finish() {
    const cells = now.cells.map((_, j) => j);
    if (now.hid.length) {
      now = { ...now, hid: [] };
      draw();
    }
    store(endGrid(save(), slips, ctx.little));
    keep(addStar(lands(), 'grid'));
    table().light([]);
    ui({ left: [], owl: null });
    soon(560, () => {
      table().jump(cells);
      ctx.world().sparkle('grid', [0, shape.size - 1, cells.length - shape.size, cells.length - 1], 12);
      sfx('levelup-big');
      say(SAY.gridDone);
      ui({ end: true, how: 'win' });
      done(true);
    });
  }
  const enter = () => {
    start();
    say(task());
    if (guided()) ui({ owl: { text: task() } });
  };
  return {
    enter,
    next: enter,
    peek: () => start(true),
    waits: () => Boolean(lands().grid.now),
    tap({ cell }) {
      if (cell === null || !now || ctx.over()) return;
      if (now.hid.includes(cell)) {
        now = { ...now, hid: now.hid.filter((i) => i !== cell) };
        keep(keepNow(lands(), 'grid', now));
        sfx('sparkle');
        ctx.world().sparkle('grid', [cell], 8);
        draw();
        if (!now.hid.length) coach();
        return;
      }
      if (at === null) {
        judge(cell);
        return;
      }
      if (now.cells[cell]) {
        table().shake(cell);
        return;
      }
      sfx('tap');
      look += 1;
      at = cell;
      lit();
      coach();
    },
    // A toy from the tray, for the lit place or for the place he drops it on. Says whether it was the right one.
    pick(i, cell = at) {
      const toy = i + 1;
      if (at === null || ctx.over() || !left()[i]) return false;
      if (now.cells[cell]) {
        table().shake(cell);
        sfx('tap');
        return false;
      }
      at = cell;
      const there = clashes(shape, now.cells, at, toy);
      if (now.full[at] !== toy) {
        no(there.length ? (there.some(sameLine) ? SAY.clash : SAY.box) : SAY.other, there);
        return false;
      }
      look += 1;
      const put = at;
      now = { ...now, cells: now.cells.map((v, j) => (j === put ? toy : v)) };
      sfx('clank');
      draw();
      const more = now.mission === 'wrong' ? wrong().length > 0 : now.cells.includes(0);
      if (!more) {
        at = null;
        finish();
        return true;
      }
      at = now.mission === 'wrong' ? null : easyGap(shape, now.cells, put);
      keep(keepNow(lands(), 'grid', now));
      lit();
      ui({ left: left() });
      if (at === null) say(SAY.more);
      coach();
      return true;
    },
    ask: () => say(task()),
    // He asks her: she shows which one it is, or where to look.
    owl() {
      if (ctx.over()) return null;
      const one = at === null ? { cell: wrong()[0] } : now.hid.length ? { cell: now.hid[0] } : { toy: now.full[at] - 1 },
        text = one.toy === undefined ? OWL_GRID.look : OWL_GRID.this;
      ui({ owl: { text } });
      say(text);
      return one;
    },
    // First the ones that hide: without them he cannot know what is missing.
    help: () => (at === null ? { cell: wrong()[0] } : now.hid.length ? { cell: now.hid[0] } : { toy: now.full[at] - 1 }),
  };
}
