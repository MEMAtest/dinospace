// The missions of the four modes, made fresh from a seed and always checked that they can be done.
import { ARROWS, DRIVE, isBox } from './cadetProgram.js';
import { STOPS, act, begin, nextTo, simulate, solve } from './cadetRun.js';
import { dice } from './pipPlan.js';

export const MODES = Object.freeze(['plan', 'repeat', 'fix', 'make']);
export const SET = 4; // missions in one set
export const TOP_LEVEL = 15;

// Amari starts a bit further on. Past the top, the hardest missions go round.
export function stageOf(done, little) {
  const n = done + (little ? 0 : 2);
  return n <= TOP_LEVEL ? n : TOP_LEVEL - 3 + ((n - TOP_LEVEL - 1) % 4);
}
const pick = (list, roll) => list[Math.floor(roll() * list.length)],
  between = (low, high, roll) => low + Math.floor(roll() * (high - low + 1));
const turns = (way) => way.filter((c, i) => i && c !== way[i - 1]).length;
const plain = (w, h) => ({
  w,
  h,
  cells: '.'.repeat(w * h),
  start: 0,
  dir: 1,
  goal: 1,
  tunnel: null,
  friend: null,
  gem: null,
  machine: null,
  gate: null,
});
const paint = (board, c, letter) => ({ ...board, cells: board.cells.slice(0, c) + letter + board.cells.slice(c + 1) });

// The squares that a list of commands drives over.
export function trace(board, commands) {
  let s = begin(board);
  const cells = [s.at];
  for (const c of commands) {
    const did = act(board, s, c);
    s = did.state;
    if (did.how === 'drive') cells.push(s.at);
  }
  return cells;
}

// ---- a way across a board with rocks on it ---------------------------------------------------------------------
function wild(roll, { w, h, from, to, bends, rocks, pools = 0, commands = ARROWS, gem = false }) {
  const n = w * h,
    drive = commands === DRIVE;
  for (let go = 0; go < 3000; go += 1) {
    let board = plain(w, h);
    const cells = Array.from({ length: n }, () => {
      const v = roll();
      return v < rocks ? '#' : v < rocks + pools ? '~' : '.';
    });
    const free = cells.flatMap((one, c) => (one === '.' ? [c] : []));
    if (free.length < 4) continue;
    board = {
      ...board,
      cells: cells.join(''),
      start: pick(free, roll),
      goal: pick(free, roll),
      gem: gem ? pick(free, roll) : null,
      dir: drive ? Math.floor(roll() * 4) : 1,
    };
    if (board.start === board.goal || board.gem === board.start || board.gem === board.goal) continue;
    const way = solve(board, commands);
    if (!way || way.length < from || way.length > to) continue;
    if (drive ? !way.some((c) => c !== 'fwd') : turns(way) < bends) continue;
    // The crystal must take him out of his way.
    if (gem && go < 2000 && solve({ ...board, gem: null }, commands).length > way.length - 1) continue;
    return { board, way };
  }
  return null;
}
const asCards = (commands) => commands.map((c) => ({ c }));

// ---- planning a route --------------------------------------------------------------------------------------------
function planShape(stage, little) {
  if (little) {
    const at = Math.min(stage, 11);
    const [w, h] = at < 2 ? [3, 3] : at < 5 ? [4, 3] : [4, 4];
    const long = [2, 2, 3, 3, 3, 4, 4, 4, 5, 5, 5, 5][at];
    return { w, h, from: long, to: long, bends: at < 1 ? 0 : 1, rocks: at < 2 ? 0.08 : 0.16 };
  }
  const [w, h] = stage < 4 ? [4, 4] : stage < 8 ? [5, 5] : [6, 5];
  const long = Math.min(8, 3 + Math.floor(stage / 2));
  return { w, h, from: long, to: long + 1, bends: stage < 3 ? 1 : 2, rocks: 0.18, pools: stage > 5 ? 0.06 : 0 };
}
// Every other mission of the late stages brings something new: a crystal to fetch, then turning.
const planExtra = (stage, little) =>
  little || stage < 7 ? null : stage < 10 ? (stage % 2 ? 'gem' : null) : stage % 2 ? 'turns' : 'gem';
function plan(roll, stage, little) {
  const extra = planExtra(stage, little),
    shape = planShape(stage, little),
    commands = extra === 'turns' ? DRIVE : ARROWS;
  if (extra === 'turns') Object.assign(shape, { w: 5, h: 4, from: 4, to: 7, rocks: 0.14 });
  if (extra === 'gem') Object.assign(shape, { from: Math.min(shape.from, 6), to: 9 });
  const made = wild(roll, { ...shape, commands, gem: extra === 'gem' });
  if (!made) return null;
  const way = asCards(made.way);
  return { board: made.board, way, program: [], commands, slots: Math.min(10, way.length + (little ? 1 : 2)), cap: 1, extra };
}

// ---- repeat ---------------------------------------------------------------------------------------------------------
// `boxes`: how many times each box goes round. `body`: how many commands are inside one box.
function repeatShape(stage, little) {
  if (little)
    return stage < 2
      ? { w: 4, h: 3, boxes: 1, long: [2, 3], body: 1 }
      : stage < 4
        ? { w: 5, h: 3, boxes: 1, long: [3, 4], body: 1 }
        : { w: 4, h: 4, boxes: 2, long: [2, 3], body: 1 };
  if (stage < 5) return { w: 5, h: 5, boxes: 2, long: [2, 3], body: 1 };
  if (stage < 8) return { w: 6, h: 5, boxes: 2, long: [2, 4], body: 1 };
  if (stage % 2) return { w: 6, h: 5, boxes: 3, long: [2, 4], body: 1 };
  return { w: 6, h: 5, boxes: 1, long: [2, stage > 11 ? 4 : 3], body: 2 };
}
function loops(roll, { w, h, boxes, long, body }) {
  for (let go = 0; go < 3000; go += 1) {
    const way = [];
    let last = -1;
    for (let i = 0; i < boxes; i += 1) {
      const n = between(long[0], long[1], roll),
        first = pick(
          [0, 1, 2, 3].filter((d) => last < 0 || d % 2 !== last % 2),
          roll,
        ),
        list = [ARROWS[first]];
      if (body === 2) list.push(ARROWS[(first + (roll() < 0.5 ? 1 : 3)) % 4]);
      way.push({ n, body: list });
      last = first;
    }
    const start = Math.floor(roll() * w * h);
    let board = { ...plain(w, h), start, goal: -1 },
      at = start;
    const path = [start];
    for (const { n, body: list } of way)
      for (let lap = 0; lap < n && at >= 0; lap += 1)
        for (const c of list) {
          at = at < 0 ? -1 : nextTo(board, at, ARROWS.indexOf(c));
          if (path.includes(at)) at = -1;
          if (at >= 0) path.push(at);
        }
    if (at < 0) continue;
    board = { ...board, goal: at };
    // A rock just past a corner shows that counting matters, and a few more stand about.
    let end = start;
    way.forEach(({ n, body: list }, i) => {
      for (let k = 0; k < n * list.length; k += 1) end = nextTo(board, end, ARROWS.indexOf(list[k % list.length]));
      const over = nextTo(board, end, ARROWS.indexOf(list[0]));
      if (i < way.length - 1 && over >= 0 && !path.includes(over)) board = paint(board, over, '#');
    });
    for (let c = 0; c < w * h; c += 1) if (!path.includes(c) && roll() < 0.14) board = paint(board, c, '#');
    if (simulate(board, way).end !== 'home') continue;
    // Card by card there would not be room.
    if (solve(board, ARROWS).length <= way.length) continue;
    return { board, way };
  }
  return null;
}
function repeat(roll, stage, little) {
  const shape = repeatShape(stage, little),
    made = loops(roll, shape);
  if (!made) return null;
  return { ...made, program: [], commands: ARROWS, slots: made.way.length, cap: shape.body, extra: null };
}

// ---- find and fix ------------------------------------------------------------------------------------------------
// One card is wrong, and where it leads there stands a rock.
function spoil(roll, board, way, stage) {
  const right = trace(
    board,
    simulate(board, way).list.map((one) => one.c),
  );
  const tries = [];
  way.forEach((card, i) => {
    if (isBox(card)) {
      card.body.forEach((was, j) =>
        ARROWS.forEach((c) => {
          if (c !== was)
            tries.push({
              i,
              program: way.map((one, k) => (k === i ? { ...one, body: one.body.map((x, m) => (m === j ? c : x)) } : one)),
            });
        }),
      );
      if (card.n < 5) tries.push({ i, count: true, program: way.map((one, k) => (k === i ? { ...one, n: one.n + 1 } : one)) });
    } else
      ARROWS.forEach((c) => {
        if (c !== card.c) tries.push({ i, program: way.map((one, k) => (k === i ? { c } : one)) });
      });
  });
  // Early on, the first card is right, so that there is something to watch before the bump.
  const wanted = tries.filter((t) => stage < 2 || way.length < 2 || t.i > 0);
  for (let go = 0; go < 60 && wanted.length; go += 1) {
    const one = wanted.splice(Math.floor(roll() * wanted.length), 1)[0],
      run = simulate(board, one.program),
      last = run.list.at(-1);
    if (run.end === 'home' || !last) continue;
    // Put a rock on the first square that is off the right way.
    let s = begin(board),
      off = null;
    for (const move of run.list) {
      const did = act(board, s, move.c);
      if (did.how === 'drive' && !right.includes(did.to)) {
        off = { cell: did.to, place: move.place };
        break;
      }
      s = did.state;
    }
    const made = off ? paint(board, off.cell, '#') : board,
      again = simulate(made, one.program);
    if (!STOPS.has(again.end) || again.list.at(-1).place[0] < one.i) continue;
    if (again.end === 'edge' && go < 30) continue;
    return { board: made, program: one.program };
  }
  return null;
}
function fix(roll, stage, little) {
  const boxes = !little && stage >= 8 && stage % 2 === 0;
  let made;
  if (boxes) made = loops(roll, { w: 6, h: 5, boxes: 2, long: [2, 3], body: 1 });
  else {
    const long = little ? Math.min(4, 2 + Math.floor(stage / 3)) : Math.min(7, 4 + Math.floor(stage / 4));
    const [w, h] = little ? (stage < 3 ? [3, 3] : [4, 4]) : stage < 8 ? [5, 5] : [6, 5];
    const found = wild(roll, { w, h, from: long, to: long, bends: 1, rocks: little ? 0.08 : 0.12 });
    made = found && { board: found.board, way: asCards(found.way) };
  }
  if (!made) return null;
  const bad = spoil(roll, made.board, made.way, stage);
  if (!bad) return null;
  return {
    board: bad.board,
    way: made.way,
    program: bad.program,
    commands: ARROWS,
    slots: made.way.length,
    cap: 1,
    extra: boxes ? 'loops' : null,
  };
}

// ---- code my creation ----------------------------------------------------------------------------------------------
// A track with a flag; then a dark tunnel for the lights; then a friend for the sensor. With a machine (`works`)
// there is a gate that only it can open, and later one of the others as well.
export function trackTasks(stage, little, works = false) {
  const early = little ? stage : Math.max(0, stage - 1);
  if (works) return { gate: true, tunnel: early >= 4 && early % 3 === 1, friend: early >= 4 && early % 3 === 2, turns: false };
  return {
    gate: false,
    tunnel: early === 1 || early >= 3,
    friend: early === 2 || early >= 4,
    turns: !little && stage >= 9 && stage % 2 === 1,
  };
}
// Rocks on every way round that there are cards enough for, when he goes `without` this command.
const MOST = 11; // cards in one programme
function onlyThrough(board, commands, path, slots, without) {
  const rest = commands.filter((c) => c !== without);
  for (;;) {
    const round = solve(board, rest);
    if (!round || round.length > slots) return board;
    const cell = trace(board, round).find((c) => !path.includes(c));
    if (cell === undefined) return null;
    board = paint(board, cell, '#');
  }
}
// The gate is on the way, with the machine beside an earlier square of it. `back`: only at the back will do, where it can
// be big and hides nothing. Returns the board, or null.
function withGate(board, path, roll, back) {
  const way = (i) => path[i] - path[i - 1];
  // He drives straight through it, if that can be.
  const gates = path.map((_, i) => i).filter((i) => i >= 2 && i < path.length - 1 && path[i] !== board.tunnel),
    straight = gates.filter((i) => way(i) === way(i + 1));
  if (!gates.length) return null;
  const i = pick(straight.length ? straight : gates, roll),
    spots = [];
  path.slice(0, i).forEach((c) => {
    for (let d = 0; d < 4; d += 1) {
      const to = nextTo(board, c, d);
      if (to >= 0 && !path.includes(to) && to !== board.friend) spots.push(to);
    }
  });
  const good = spots.filter((c) => (back ? c < board.w && c + board.w !== path[i] : !path.includes(c - board.w)));
  if (!good.length) return null;
  const machine = pick(good, roll);
  return { ...paint(board, machine, '.'), machine, gate: path[i], across: Math.abs(way(i)) === 1 };
}
function make(roll, stage, little, works) {
  const tasks = trackTasks(stage, little, works),
    commands = [...(tasks.turns ? DRIVE : ARROWS), ...(tasks.tunnel ? ['light'] : []), ...(tasks.friend ? ['scan'] : [])];
  if (works) commands.push('work');
  const long = little
    ? Math.min(4, (works ? 3 : 2) + Math.floor(stage / 3))
    : Math.min(works ? 5 : 6, (works ? 4 : 3) + Math.floor(stage / 4));
  const [w, h] = little ? (stage < 2 ? [4, 3] : [4, 4]) : [5, 4];
  for (let go = 0; go < 200; go += 1) {
    const found = wild(roll, { w, h, from: long, to: long + 1, bends: 1, rocks: 0.1, commands: tasks.turns ? DRIVE : ARROWS });
    if (!found) continue;
    let { board } = found;
    const path = trace(board, found.way);
    if (tasks.tunnel) {
      const inside = path.slice(1, -1);
      if (!inside.length) continue;
      board = { ...board, tunnel: pick(inside, roll) };
    }
    if (tasks.friend) {
      const beside = [];
      path.slice(1).forEach((c) => {
        for (let d = 0; d < 4; d += 1) {
          const to = nextTo(board, c, d);
          if (to >= 0 && !path.includes(to)) beside.push(to);
        }
      });
      if (!beside.length) continue;
      const friend = pick(beside, roll);
      board = { ...paint(board, friend, '.'), friend };
    }
    if (tasks.gate) board = withGate(board, path, roll, go < 150);
    let way = board && solve(board, commands);
    if (!way) continue;
    for (const [task, command] of [
      [tasks.tunnel, 'light'],
      [tasks.gate, 'work'],
    ])
      if (task) board = board && onlyThrough(board, commands, path, MOST, command);
    way = board && solve(board, commands);
    if (!way) continue;
    const slots = Math.min(MOST, way.length + 2);
    if (way.length > slots) continue;
    return { board, way: asCards(way), program: [], commands, slots, cap: 1, extra: tasks.turns ? 'turns' : null, tasks };
  }
  return null;
}

const MAKERS = { plan, repeat, fix, make };
// `works`: what he chose is a machine, or has moving parts of its own.
export function makeMission({ mode, stage, seed, little, works = false }) {
  for (let go = 0; go < 20; go += 1) {
    const roll = dice(seed * 7919 + stage * 131 + MODES.indexOf(mode) * 17 + go * 100003);
    const made = MAKERS[mode](roll, stage, little, works);
    if (made) return { mode, stage, seed, little, ...made };
  }
  throw new Error(`No mission for ${mode} ${stage} ${seed}`);
}
