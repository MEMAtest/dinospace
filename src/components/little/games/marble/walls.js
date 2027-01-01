// Every wall: where the marble starts, the cups at the bottom, the goal, and
// one way of building it that is known to work. Walls are made from their
// number, so there is always another one and it is the same after a reload.
// The magic wand and the glowing "put it here" square live here too.
import { bare, carries, cellOf, colOf, count, inside, part, put, rowOf, same, sizeFor } from './board.js';
import { RISE, simulate, visited } from './motion.js';

export const THEMES = Object.freeze(['playroom', 'garden', 'ocean', 'space', 'snow', 'sweets']);
export const CUP_COLOURS = Object.freeze(['blue', 'red', 'yellow']);
export const GOALS = Object.freeze({
  cup: { need: 1, likes: [['loop'], ['wheel'], ['boost', 'loop'], ['music'], ['tunnel'], ['funnel', 'loop'], ['balloon'], ['splitter'], ['cannon']] },
  bells: { need: 3, likes: [['bell', 'bell', 'bell']] },
  stars: { need: 3, likes: [['loop'], ['bell'], ['wheel'], ['bouncer']] },
  loops: { need: 2, likes: [['loop', 'loop'], ['loop', 'loop', 'funnel']] },
  both: { need: 2, likes: [['splitter'], ['splitter', 'loop']] },
  music: { need: 3, likes: [['music', 'music', 'music'], ['music', 'music', 'music', 'bell']] },
  bounce: { need: 2, likes: [['bouncer', 'bouncer'], ['bouncer', 'bouncer', 'loop']] },
  tunnels: { need: 3, likes: [['tunnel', 'tunnel', 'tunnel'], ['tunnel', 'tunnel', 'tunnel', 'loop']] },
  fly: { need: 2, likes: [['balloon'], ['balloon', 'loop'], ['balloon', 'bell'], ['balloon', 'music']] },
  boom: { need: 2, likes: [['cannon', 'cannon'], ['cannon', 'cannon', 'loop']] },
});
export const GOAL_ORDER = Object.freeze(['cup', 'bells', 'boom', 'stars', 'loops', 'fly', 'both', 'music', 'tunnels', 'bounce']);
// Askia starts with cups; later every other wall asks for something else, always two of them.
const LITTLE_GOALS = Object.freeze({ bells: [['bell', 'bell'], ['bell', 'bell', 'loop']], stars: [['loop'], ['bell'], ['tunnel']], music: [['music', 'music']], tunnels: [['tunnel', 'tunnel'], ['tunnel', 'tunnel', 'bell']], loops: [['loop', 'loop']] });
const LITTLE_ORDER = Object.keys(LITTLE_GOALS);
const LITTLE_LIKES = [['bell'], ['loop'], ['music'], ['tunnel'], ['funnel'], ['balloon'], ['bouncer'], ['loop', 'bell'], ['music', 'bell'], ['funnel', 'loop']];

export const dice = (seed) => {
  let a = (seed * 2654435761 + 1013904223) >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
};
const shuffle = (random, list) => { const out = [...list]; for (let i = out.length - 1; i > 0; i -= 1) { const j = Math.floor(random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; } return out; };

// How much of the goal some marbles have done. `events` may be cut short, to
// light the pictures up while the marble is still on its way.
export function goalCount(wall, events) {
  const { goal } = wall;
  if (wall.own) return Number(events.some((e) => e.type === 'cup'));
  const only = (type, key) => new Set(events.filter((e) => e.type === type).map((e) => e[key])).size;
  const home = () => Number(events.some((e) => e.type === 'cup' && e.cup === goal.cup));
  // A balloon first, and only then the cup.
  const got = goal.id === 'cup' ? home()
    : goal.id === 'bounce' ? events.filter((e) => e.type === 'bounce' && !e.tired).length
      : { bells: () => only('bell', 'cell'), stars: () => only('star', 'cell'), loops: () => only('loop', 'cell'), music: () => only('tune', 'cell'), tunnels: () => only('tunnel', 'cell'), fly: () => (only('balloon', 'cell') ? 1 + home() : 0), boom: () => only('boom', 'cell'), both: () => only('cup', 'cup') }[goal.id]();
  return Math.min(goal.need, got);
}
export const marblesFor = (wall, marbles) => (wall.goal.id === 'both' ? Math.max(2, marbles) : marbles);
export const solved = (wall, parts, marbles = 1) => goalCount(wall, simulate(wall, parts, marblesFor(wall, marbles)).flatMap((run) => run.events)) >= wall.goal.need;

// One try at a run that wanders down the wall, using the parts it is given.
function wander(random, size, start, likes, { most, skip }) {
  let parts = bare(size), row = likes.includes('balloon') && random() < 0.6 ? 1 + Math.floor(random() * 2) : random() < skip ? 1 : 0, col = start, turn = random() < 0.5 ? 1 : -1, todo = shuffle(random, likes);
  const set = (r, c, one) => { parts = put(parts, cellOf(size, r, c), one); };
  const free = (r, c) => inside(size, r, c) && !parts[cellOf(size, r, c)];
  while (row < size.rows) {
    const next = todo[0], room = turn > 0 ? size.cols - 1 - col : col;
    if (!free(row, col)) return null;
    const lane = !next || carries({ kind: next }) || (random() < 0.45 && size.rows - row > todo.length);
    if (lane) {
      if (room < 1) turn = -turn;
      const reach = Math.min(turn > 0 ? size.cols - col : col + 1, most), n = 2 + Math.floor(random() * (reach - 1));
      const spots = shuffle(random, Array.from({ length: n }, (_, i) => i));
      const kinds = Array(n).fill('ramp');
      for (const spot of spots) { if (!carries({ kind: todo[0] }) || (random() < 0.35 && size.rows - row > todo.length)) break; kinds[spot] = todo.shift(); }
      for (let i = 0; i < n; i += 1) { if (!free(row, col + turn * i)) return null; set(row, col + turn * i, part(kinds[i], turn)); }
      col += turn * (n - 1); turn = -turn; row += 1;
    } else {
      todo = todo.slice(1);
      if (next === 'balloon') {
        // It goes up to a free place on either side, and carries on from there.
        const top = row - Math.min(RISE, row), side = [turn, -turn].find((one) => free(top, col + one));
        if (row < 1 || !side) return null;
        set(row, col, part(next, side)); col += side; row = top; turn = side;
        continue;
      }
      if (next === 'bouncer' || next === 'cannon') {
        const most = next === 'cannon' ? 4 : 2;
        if (room < most) turn = -turn;
        const far = Math.min(most, turn > 0 ? size.cols - 1 - col : col);
        if (far < 2 || !free(row, col + turn * far)) return null;
        set(row, col, part(next, turn)); col += turn * far;
        if (row === size.rows - 1) return todo.length ? null : parts;
        continue;
      }
      if (['wheel', 'splitter'].includes(next) && room < 1) turn = -turn;
      set(row, col, part(next, turn)); row += 1;
      if (next === 'wheel' || next === 'splitter') col += turn;
    }
    if (random() < skip) row += 1;
  }
  return todo.length ? null : parts;
}

const made = new Map();
// The number says how hard it is and what the goal is. `luck` says how it is laid out: another wall for everybody.
export function makeWall(number, big, luck = 0) {
  const id = `${number}${Boolean(big)}${luck}`;
  if (!made.has(id)) { if (made.size > 40) made.clear(); made.set(id, buildWall(number, Boolean(big), luck)); }
  return made.get(id);
}
function buildWall(number, big, luck) {
  const size = sizeFor(big), odd = !big && number > 2 && number % 2, goalId = big ? GOAL_ORDER[number % GOAL_ORDER.length] : odd ? LITTLE_ORDER[((number - 3) / 2) % LITTLE_ORDER.length] : 'cup', round = big ? Math.floor(number / GOAL_ORDER.length) : odd ? Math.floor((number - 3) / 2 / LITTLE_ORDER.length) : number > 2 ? 1 + number / 2 : number, need = goalId === 'cup' ? 1 : big ? GOALS[goalId].need : 2;
  const shape = big ? { most: 5, skip: 0.12 } : { most: 3, skip: number < 3 ? 0.62 : 0.42 };
  for (let attempt = 0; attempt < 9000; attempt += 1) {
    const random = dice(number * 7919 + attempt * 104729 + (big ? 17 : 3) + luck * 611953), list = big ? GOALS[goalId].likes : odd ? LITTLE_GOALS[goalId] : LITTLE_LIKES;
    const start = 1 + Math.floor(random() * (size.cols - 2)), guide = wander(random, size, start, list[round % list.length], shape);
    if (!guide) continue;
    const total = count(guide), wall = { number, size, theme: THEMES[(number + luck) % THEMES.length], start, cups: [], stars: [], goal: { id: goalId, need, cup: 0 } };
    if (big ? total < (goalId === 'fly' ? 8 : 9) || total > 19 : total < (number < 3 ? 4 : 5) || total > (number < 3 ? 6 : 10)) continue;
    const runs = simulate(wall, guide, goalId === 'both' ? 2 : 1), ends = [...new Set(runs.map((run) => run.end.col))];
    const used = new Set(runs.flatMap((run) => visited(size, run)));
    // Nothing in the plan may be there for show only.
    if (guide.some((one, cell) => one && !used.has(cell)) || ends.length < (goalId === 'both' ? 2 : 1) || (goalId !== 'both' && ends[0] === start)) continue;
    const colour = big ? round % CUP_COLOURS.length : number % CUP_COLOURS.length;
    const cups = ends.map((col, i) => ({ col, colour: CUP_COLOURS[(colour + i) % 3] }));
    // Other cups make the right one a choice.
    if (big) for (const col of shuffle(random, Array.from({ length: size.cols }, (_, c) => c))) if (cups.length < 3 && goalId !== 'both' && cups.every((cup) => Math.abs(cup.col - col) > 1)) cups.push({ col, colour: CUP_COLOURS[(colour + cups.length) % 3] });
    if (big && (goalId === 'cup' || goalId === 'fly') && cups.length < 2) continue;
    wall.cups = cups;
    if (goalId === 'stars') {
      const rows = shuffle(random, [...new Set([...used].map((cell) => rowOf(size, cell)))]).slice(0, need);
      wall.stars = rows.map((r) => { const spots = [...used].filter((cell) => rowOf(size, cell) === r); return [...spots].sort((a, b) => Math.abs(colOf(size, b) - start) - Math.abs(colOf(size, a) - start))[0]; }).sort((a, b) => a - b);
      if (wall.stars.length < need || new Set(wall.stars.map((cell) => colOf(size, cell))).size < 2) continue;
    }
    if (!solved(wall, guide) || solved(wall, bare(size))) continue;
    // Built in order, it must need every part: no wall is over after two taps.
    let sofar = bare(size);
    const steps = [...used].filter((cell) => guide[cell]);
    if (steps.slice(0, -1).some((cell) => { sofar = put(sofar, cell, guide[cell]); return solved(wall, sofar); })) continue;
    return Object.freeze({ ...wall, cups: Object.freeze(wall.cups), stars: Object.freeze(wall.stars), guide });
  }
  throw new Error(`No wall ${number}`);
}

const matches = (parts, guide) => parts.every((one, cell) => !one || same(one, guide[cell]));

// Keep everything the child has built and add slopes until the marble reaches
// the cup. The end of the last fall is where the gap is.
function extend(wall, parts, deep = 2) {
  const { size } = wall, target = wall.cups[wall.goal.cup].col, { end } = simulate(wall, parts)[0], tries = [];
  if (end.col === target) return parts;
  for (let row = end.from; row < size.rows; row += 1) for (const dir of [-1, 1]) for (let n = 1; n <= size.cols; n += 1) {
    const col = end.col + dir * (n - 1);
    if (!inside(size, row, col) || parts[cellOf(size, row, col)]) break;
    const joins = (c) => { const one = inside(size, row, c) ? parts[cellOf(size, row, c)] : null; return carries(one) && one.dir === dir; };
    if (n === 1 || joins(end.col - dir) || joins(col + dir)) continue;
    let next = parts;
    for (let i = 0; i < n; i += 1) next = put(next, cellOf(size, row, end.col + dir * i), part('ramp', dir));
    const got = simulate(wall, next)[0].end;
    if (got.col === target) return next;
    if (got.col !== end.col) tries.push(next);
  }
  if (deep > 1) for (const next of tries) { const far = extend(wall, next, deep - 1); if (far) return far; }
  return null;
}

// The last word: a slope right across the bottom row, moving what is in the way.
function sweep(wall, parts) {
  const { size } = wall, target = wall.cups[wall.goal.cup].col, row = size.rows - 1;
  for (let from = 0; from < size.cols; from += 1) {
    const dir = target > from ? 1 : -1;
    let next = parts;
    if (from === target) continue;
    for (let c = from; c !== target + dir; c += dir) next = put(next, cellOf(size, row, c), part('ramp', dir));
    for (const c of [from - dir, target + dir]) if (inside(size, row, c) && carries(parts[cellOf(size, row, c)])) next = put(next, cellOf(size, row, c), null);
    if (solved(wall, next)) return next;
  }
  return null;
}

// The known plan laid over whatever is there. Only things in its way go.
function overlay(wall, parts) {
  const { size, guide } = wall, path = new Set(simulate(wall, guide, marblesFor(wall, 1)).flatMap((run) => visited(size, run)));
  let next = parts;
  parts.forEach((one, cell) => {
    if (!one || guide[cell]) return;
    const beside = [cell - 1, cell + 1].some((side) => rowOf(size, side) === rowOf(size, cell) && side >= 0 && guide[side] && carries(guide[side]) && guide[side].dir === one.dir);
    if (path.has(cell) || (carries(one) && beside)) next = put(next, cell, null);
  });
  guide.forEach((one, cell) => { if (one) next = put(next, cell, one); });
  return solved(wall, next) ? next : guide;
}

// What the magic wand builds. It always reaches the goal.
export function complete(wall, parts) {
  if (solved(wall, parts)) return parts;
  if (matches(parts, wall.guide)) return wall.guide;
  return (wall.goal.id === 'cup' ? extend(wall, parts) ?? sweep(wall, parts) : null) ?? overlay(wall, parts);
}

// The changes between two walls, in the order the marble meets them.
export function changes(wall, before, after) {
  const { size } = wall, order = simulate(wall, after, marblesFor(wall, 1)).flatMap((run) => visited(size, run)), place = (cell) => (order.includes(cell) ? order.indexOf(cell) : 999 + cell);
  return after.flatMap((one, cell) => (same(one, before[cell]) ? [] : [{ cell, part: one }])).sort((a, b) => place(a.cell) - place(b.cell));
}
// The one square to look at next. Without a part, something there is in the way.
export const suggest = (wall, parts) => { const list = changes(wall, parts, complete(wall, parts)); return list.find((one) => one.part) ?? list[0] ?? null; };

// ---- a wall of his own ------------------------------------------------
// More room, three cups, no goal: he builds what he likes. The machine on top can be moved.
export const ownWall = (big, start) => {
  const size = sizeFor(big, true), cols = big ? [1, 4, 6] : [0, 2, 5];
  return Object.freeze({ number: big ? 'own-big' : 'own', own: true, size, theme: 'playroom', start, cups: Object.freeze(cols.map((col, i) => ({ col, colour: CUP_COLOURS[i] }))), stars: Object.freeze([]), goal: Object.freeze({ id: 'own', need: 1, cup: 0 }), guide: bare(size) });
};
// What the wand builds there: something long and full of surprises, different every time.
export function surprise(wall, seed, kinds) {
  const { size, start } = wall, nice = kinds.filter((kind) => kind !== 'ramp');
  let best = bare(size), most = 0;
  for (let attempt = 0; attempt < 400 && (attempt < 60 || most < 6); attempt += 1) {
    const random = dice(seed * 6151 + attempt * 7907), plan = wander(random, size, start, shuffle(random, nice).slice(0, 3 + Math.floor(random() * 2)), { most: 5, skip: 0.1 });
    if (!plan) continue;
    const runs = simulate(wall, plan, 2), used = new Set(runs.flatMap((run) => visited(size, run)));
    const good = plan.filter((one, cell) => one && used.has(cell)).length + new Set(plan.filter(Boolean).map((one) => one.kind)).size * 2 + (runs[0].end.type === 'cup' ? 6 : 0);
    if (plan.every((one, cell) => !one || used.has(cell)) && good > most) { most = good; best = plan; }
  }
  return best;
}
