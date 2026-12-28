// Pip's islands: what each one teaches, how its puzzles are made, and what is remembered. No pictures here.
import {
  KITS,
  WAYS,
  isGround,
  nextTo,
  readCard,
  runCards,
  runSigns,
  solve,
  solveLoop,
  withCount,
  TOP_COUNT,
} from './pipRules.js';

export const ISLES = Object.freeze(['lighthouse', 'bubbles', 'carousel', 'fountain', 'fireworks', 'wheel', 'train', 'rocket']);
export const EACH = 3; // batteries that a machine needs
export const MOST = 8; // cards on the strip
const TOP = 2;

// The one new idea of each island.
const BIG = ['arrows', 'fetch', 'fix', 'count', 'jump', 'turns', 'loop', 'twin'],
  SMALL = ['signs', 'signs', 'signfetch', 'fork', 'cards', 'cards', 'cardfetch', 'cards'];
export const ideaOf = (isle, little) => (little ? SMALL : BIG)[isle];

// ---- chance that can be repeated: the same seed always gives the same puzzle ------------------------
export function dice(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = (list, roll) => list[Math.floor(roll() * list.length)],
  whole = (n, low = 0, high = 99999) => Number.isInteger(n) && n >= low && n <= high,
  bends = (cards) => cards.filter((card, i) => i && readCard(card).name !== readCard(cards[i - 1]).name).length;

// Squares that nobody can reach become sea, so that the board shows only what matters.
function trim(p, jumps) {
  const seen = new Set([p.start]);
  for (const c of seen)
    for (let d = 0; d < 4; d += 1)
      for (const far of jumps ? [1, 2] : [1]) {
        const to = nextTo(p, c, d, far);
        if (isGround(p, to)) seen.add(to);
      }
  return { ...p, cells: [...p.cells].map((one, c) => (one === '.' && !seen.has(c) ? '~' : one)).join('') };
}
// A board with trees and sea on it, and a way across that is as long as asked.
function wild(roll, { kit, w, h, from, to, turns = 1, trees = 0.14, sea = 0.22, fetch = false, needs = null }) {
  const n = w * h;
  for (let go = 0; go < 4000; go += 1) {
    const cells = Array.from({ length: n }, () => {
        const v = roll();
        return v < trees ? '#' : v < trees + sea ? '~' : '.';
      }),
      spots = cells.flatMap((one, c) => (one === '.' ? [c] : []));
    if (spots.length < 5) continue;
    const start = pick(spots, roll),
      goal = pick(spots, roll),
      battery = fetch ? pick(spots, roll) : null;
    if (new Set([start, goal, battery]).size < 3) continue;
    const p = trim(
        { w, h, cells: cells.join(''), start, dir: kit === 'turns' ? Math.floor(roll() * 4) : 1, goal, battery, twin: 0 },
        kit === 'jump',
      ),
      way = solve(p, kit);
    if (!way || way.length < from || way.length > to || bends(way) < turns) continue;
    if (needs && !way.some((card) => needs.test(card))) continue;
    // An island for jumping has no way round.
    if (kit === 'jump' && solve(p, 'arrows')) continue;
    // Pip must really go and fetch it, not only pass by.
    if (fetch && solve({ ...p, battery: null }, kit).length >= way.length - 1 && go < 2500) continue;
    return { p, way };
  }
  return null;
}
// Two small boards side by side, and one program for both.
function pair(roll, { from, to }) {
  const k = 3,
    h = 5,
    w = 2 * k + 1;
  for (let go = 0; go < 6000; go += 1) {
    const cells = Array.from({ length: w * h }, (_, c) => {
      if (c % w === k) return '~';
      const v = roll();
      return v < 0.14 ? '#' : v < 0.3 ? '~' : '.';
    });
    const mine = cells.flatMap((one, c) => (one === '.' && c % w < k && cells[c + k + 1] === '.' ? [c] : []));
    if (mine.length < 4) continue;
    const start = pick(mine, roll),
      goal = pick(mine, roll),
      p = { w, h, cells: cells.join(''), start, dir: 1, goal, battery: null, twin: k + 1 },
      way = start === goal ? null : solve(p, 'twin');
    if (!way || way.length < from || way.length > to || bends(way) < 2) continue;
    // What is right for one of them alone must be wrong for the other.
    const alone = solve({ ...p, twin: 0 }, 'twin'),
      other = solve({ ...p, twin: 0, start: start + k + 1, goal: goal + k + 1 }, 'twin');
    if (runCards(p, alone).end === 'home' && runCards(p, other).end === 'home') continue;
    return { p, way };
  }
  return null;
}
// A staircase or a zigzag: the same few cards again and again.
function stairs(roll, { cards, rounds }) {
  const w = 6,
    h = 5;
  for (let go = 0; go < 6000; go += 1) {
    const list = Array.from({ length: cards }, () => pick(WAYS, roll));
    if (new Set(list).size < 2) continue;
    const cells = Array(w * h).fill('~'),
      start = Math.floor(roll() * w * h),
      p = { w, h, cells: '.'.repeat(w * h), start, dir: 1, goal: -1, battery: null, twin: 0 };
    let at = start;
    const path = [start];
    for (let i = 0; i < cards * rounds && at >= 0; i += 1) {
      at = nextTo(p, at, WAYS.indexOf(list[i % cards]));
      if (path.includes(at)) at = -1;
      path.push(at);
    }
    if (at < 0) continue;
    cells.forEach((_, c) => {
      const v = roll();
      cells[c] = path.includes(c) ? '.' : v < 0.62 ? '~' : v < 0.8 ? '#' : '.';
    });
    const made = trim({ ...p, cells: cells.join(''), goal: at }),
      way = solveLoop(made, cards);
    if (!way || way.length !== cards) continue;
    // Cards laid out one by one must not fit on the strip.
    if ((solve(made, 'arrows')?.length ?? 0) <= cards + 2) continue;
    return { p: made, way };
  }
  return null;
}
// A path over the sea with a sign at each corner. Every sign begins the wrong way round.
function trail(roll, { corners, fetch = false, stubs = 0, w, h }) {
  for (let go = 0; go < 8000; go += 1) {
    const p = {
        w,
        h,
        cells: '.'.repeat(w * h),
        start: Math.floor(roll() * w * h),
        dir: Math.floor(roll() * 4),
        goal: -1,
        battery: null,
        twin: 0,
      },
      path = [p.start],
      signs = [];
    let dir = p.dir,
      at = p.start,
      ok = true;
    for (let leg = 0; ok && leg <= corners; leg += 1) {
      const long = 1 + Math.floor(roll() * 3);
      if (long < 2 && (leg === 0 || leg === corners)) ok = false;
      for (let i = 0; ok && i < long; i += 1) {
        at = nextTo(p, at, dir);
        // The path never touches itself.
        const near = at < 0 ? [] : [0, 1, 2, 3].map((d) => nextTo(p, at, d)).filter((c) => path.includes(c));
        if (at < 0 || path.includes(at) || near.length > 1) ok = false;
        path.push(at);
      }
      if (ok && leg < corners) {
        const turned = (dir + (roll() < 0.5 ? 1 : 3)) % 4;
        signs.push({ c: at, ahead: dir, right: turned });
        dir = turned;
      }
    }
    if (!ok) continue;
    const ground = new Set(path);
    // Ways that lead nowhere, at some of the signs.
    let left = stubs;
    for (const { c, ahead, right } of signs) {
      for (const d of [ahead, (right + 2) % 4]) {
        const end = nextTo(p, c, d);
        if (!left || end < 0 || ground.has(end)) continue;
        if ([0, 1, 2, 3].map((x) => nextTo(p, end, x)).filter((x) => ground.has(x)).length > 1) continue;
        ground.add(end);
        left -= 1;
      }
    }
    if (left) continue;
    const cells = Array.from({ length: w * h }, (_, c) => (ground.has(c) ? '.' : '~')).join(''),
      battery = fetch ? path[1 + Math.floor(roll() * (path.length - 2))] : null;
    if (fetch && signs.some(({ c }) => c === battery)) continue;
    const made = { ...p, cells, goal: at, battery },
      right = signs.map(({ c, right: d }) => ({ c, dir: d }));
    if (runSigns(made, right).end !== 'home') continue;
    return {
      p: made,
      way: right,
      signs: right.map(({ c, dir: d }) => ({ c, dir: (d + 1 + Math.floor(roll() * 3)) % 4 })),
    };
  }
  return null;
}

// ---- the puzzle for one place -----------------------------------------------------------------------
const wide = (level) => (level ? { w: 6, h: 5 } : { w: 5, h: 5 });
// The first time round it is the new idea alone. After that there is always something else to it:
// a battery to fetch, then a mistake to find, then either of them.
function twist(round, roll) {
  const which = round > 2 ? 1 + Math.floor(roll() * 2) : round;
  return { fetch: which === 1, wrong: which === 2 };
}
function recipe(idea, isle, n, level) {
  const more = n + level;
  switch (idea) {
    case 'signs':
      return {
        kit: 'signs',
        make: trail,
        corners: Math.min(4, isle + 1 + (more > 1 ? 1 : 0)),
        ...(isle + more > 2 ? { w: 6, h: 5 } : { w: 5, h: 4 }),
      };
    case 'signfetch':
      return { kit: 'signs', make: trail, corners: Math.min(4, 2 + (more > 1 ? 1 : 0)), fetch: true, w: 6, h: 5 };
    case 'fork':
      return { kit: 'signs', make: trail, corners: Math.min(4, 2 + (more > 1 ? 1 : 0)), stubs: Math.min(3, 1 + n), w: 6, h: 5 };
    case 'cards': {
      const long = Math.min(6, [2, 3, 3, 4][isle - 4] + (more > 1 ? 1 : 0));
      return { kit: 'arrows', make: wild, from: long, to: long, w: 4, h: isle > 5 ? 4 : 3, trees: 0.12, sea: 0.3, room: 0 };
    }
    case 'cardfetch': {
      const long = Math.min(6, 3 + (more > 1 ? 1 : 0));
      return { kit: 'arrows', make: wild, from: long, to: long, w: 4, h: 4, trees: 0.1, sea: 0.3, fetch: true, room: 0 };
    }
    case 'arrows':
      return {
        kit: 'arrows',
        make: wild,
        from: 3 + more,
        to: Math.min(7, 4 + more),
        turns: 1 + (n > 0),
        ...wide(level),
        room: 1,
      };
    case 'fetch':
      return {
        kit: 'arrows',
        make: wild,
        from: 4 + more,
        to: Math.min(8, 5 + more),
        turns: 2,
        fetch: true,
        ...wide(level),
        room: 1,
      };
    case 'fix':
      return {
        kit: 'arrows',
        make: wild,
        from: 4 + more,
        to: Math.min(8, 4 + more),
        turns: 2,
        ...wide(level),
        room: 0,
        wrong: true,
      };
    case 'count':
      return { kit: 'count', make: wild, from: 2 + Math.min(3, more), to: 2 + Math.min(3, more), turns: 1, w: 6, h: 5, room: 1 };
    case 'jump':
      return {
        kit: 'jump',
        make: wild,
        from: 3 + Math.min(3, more),
        to: 4 + Math.min(3, more),
        needs: /^hop/,
        sea: 0.34,
        trees: 0.1,
        ...wide(level),
        room: 1,
      };
    case 'turns':
      return {
        kit: 'turns',
        make: wild,
        from: 3 + more,
        to: Math.min(8, 4 + more),
        needs: /^[lr]t$/,
        ...wide(level),
        room: 1,
      };
    case 'loop':
      return { kit: 'loop', make: stairs, cards: more < 2 ? 2 : more < 4 ? 3 : 4, rounds: more < 2 ? 3 + n : 2, room: 0 };
    default:
      return { kit: 'twin', make: pair, from: 3 + Math.min(3, more), to: 4 + Math.min(3, more), room: 1 };
  }
}
const others = (kit, card) =>
  (kit === 'count'
    ? WAYS.map((name) => withCount(name, readCard(card).n)).concat([1, 2, 3].map((n) => withCount(card, n)))
    : KITS[kit]
  ).filter((one) => one !== card);
const TWISTS = new Set(['arrows', 'count', 'jump', 'turns', 'cards']);
// { p, kit, slots, cards, signs, way }: `cards` and `signs` are what lies there when it begins, `way` is one answer.
export function makePuzzle({ isle, n, level = 0, seed, round = 0 }, little) {
  const idea = ideaOf(isle, little),
    roll = dice(seed * 7919 + isle * 101 + n * 13 + level + round * 1009),
    extra = round && TWISTS.has(idea) ? twist(round, roll) : {},
    plan = recipe(idea, isle, n, level),
    {
      kit,
      make,
      room = 0,
      ...how
    } = {
      ...plan,
      ...extra,
      fetch: Boolean(plan.fetch || extra.fetch),
      wrong: Boolean(plan.wrong || extra.wrong),
    };
  // Signs get a battery and more ways to go wrong.
  if (round && kit === 'signs') Object.assign(how, { fetch: true, stubs: Math.max(how.stubs ?? 0, 1), w: 6, h: 5 });
  // A battery to fetch needs room for the way there.
  if (extra.fetch) Object.assign(how, { from: Math.max(3, how.from), to: Math.min(MOST, how.to + 2) });
  const { wrong, ...rest } = how;
  const made = make(roll, { kit, ...rest });
  if (!made) return null;
  const { p, way, signs = [] } = made;
  let cards = [];
  if (wrong) {
    // One card is wrong. He finds it and puts another one there.
    const tries = way.flatMap((card, i) => others(kit, card).map((one) => way.map((was, j) => (j === i ? one : was))));
    cards = pick(
      tries.filter((list) => runCards(p, list).end !== 'home' && !(n + level > 0 && list[0] !== way[0])),
      roll,
    );
  }
  return { p, kit, slots: kit === 'signs' ? 0 : Math.min(MOST, way.length + room), cards, signs, way };
}

// ---- a maze of his own ---------------------------------------------------------------------------------
export const MAZE = Object.freeze({ w: 5, h: 5 });
export const newMaze = () => ({
  ...MAZE,
  cells: '.'.repeat(MAZE.w * MAZE.h),
  start: 20,
  dir: 1,
  goal: 4,
  battery: null,
  twin: 0,
});
const SHORT = 5;
export const BRUSHES = Object.freeze(['tree', 'sea', 'ground', 'battery', 'pip', 'plug']);
// Pip, the battery and the plug always stand on ground, and never on top of each other.
export function paintMaze(p, brush, c) {
  const put = (one) => p.cells.slice(0, c) + one + p.cells.slice(c + 1),
    taken = [p.start, p.goal, p.battery].includes(c);
  if (brush === 'tree' || brush === 'sea') {
    if (c === p.battery) return { ...p, battery: null, cells: put(brush === 'tree' ? '#' : '~') };
    if (taken) return p;
    const one = brush === 'tree' ? '#' : '~';
    // The same again takes it away.
    return { ...p, cells: put(p.cells[c] === one ? '.' : one) };
  }
  if (brush === 'ground' && p.cells[c] === '.' && c !== p.battery) return p;
  if (brush === 'ground') return { ...p, cells: put('.'), battery: c === p.battery ? null : p.battery };
  if (brush === 'battery') return c === p.battery ? { ...p, battery: null } : taken ? p : { ...p, cells: put('.'), battery: c };
  if (taken) return p;
  return { ...p, cells: put('.'), [brush === 'pip' ? 'start' : 'goal']: c };
}
export function mendMaze(v) {
  if (!v || typeof v !== 'object') return null;
  const n = MAZE.w * MAZE.h,
    ground = (c) => whole(c, 0, n - 1) && v.cells[c] === '.';
  if (typeof v.cells !== 'string' || v.cells.length !== n || /[^.#~]/.test(v.cells)) return null;
  if (!ground(v.start) || !ground(v.goal) || v.start === v.goal) return null;
  const battery = ground(v.battery) && v.battery !== v.start && v.battery !== v.goal ? v.battery : null;
  return { ...newMaze(), cells: v.cells, start: v.start, goal: v.goal, battery };
}
// Can it be done with the cards that there are?
// His little brother can only be asked to visit a maze with a short way.
export function mazePuzzle(p, little = false) {
  const way = solve(p, 'arrows'),
    counted = way && way.length > MOST ? solve(p, 'count') : null,
    best = counted ?? way;
  if (!best || best.length > MOST || (little && way.length > SHORT)) return null;
  return { p, kit: counted ? 'count' : 'arrows', slots: Math.min(MOST, best.length + 2), cards: [], signs: [], way: best };
}

// ---- what is remembered ------------------------------------------------------------------------------------
const VERSION = 1;
// `won` is how many puzzles he has done on each island; from three on the machine runs.
export const emptyPip = () => ({
  v: VERSION,
  won: ISLES.map(() => 0),
  level: 0,
  run: 0,
  games: 0,
  now: null,
  maze: null,
  mazeOk: false,
  hat: 0,
});
export const runs = (save, isle) => save.won[isle] >= EACH;
export const nextIsle = (save) => {
  const i = save.won.findIndex((n) => n < EACH);
  return i < 0 ? null : i;
};
// The next island and the one after it are open too, so that he can always choose.
export const isOpen = (save, isle) => {
  const next = nextIsle(save);
  return next === null || isle <= next + 1 || save.won[isle] > 0;
};
export function startPuzzle(save, isle, random = Math.random) {
  if (save.now?.isle === isle) return save;
  return {
    ...save,
    now: {
      isle,
      n: save.won[isle] % EACH,
      round: Math.min(9, Math.floor(save.won[isle] / EACH)),
      level: save.level,
      seed: 1 + Math.floor(random() * 90000),
      cards: null,
      signs: null,
    },
  };
}
export const keepWork = (save, cards, signs) => (save.now ? { ...save, now: { ...save.now, cards, signs } } : save);
// Two easy ones in a row make the next ones longer, two hard ones make them shorter.
export function endPuzzle(save, slips) {
  const { isle } = save.now,
    good = slips <= 1 ? 1 : slips > 4 ? -1 : 0,
    run = good > 0 ? Math.max(0, save.run) + 1 : good < 0 ? Math.min(0, save.run) - 1 : save.run,
    step = run >= 3 ? 1 : run <= -2 ? -1 : 0;
  return {
    ...save,
    won: save.won.map((n, i) => (i === isle ? n + 1 : n)),
    level: Math.max(0, Math.min(TOP, save.level + step)),
    run: step ? 0 : run,
    games: save.games + 1,
    now: null,
  };
}
// The next hat that he has: his own aerial, and one from each machine that runs.
export function nextHat(save) {
  for (let i = 1; i <= ISLES.length; i += 1) {
    const hat = (save.hat + i) % (ISLES.length + 1);
    if (hat === 0 || runs(save, hat - 1)) return { ...save, hat };
  }
  return save;
}
const fits = (kit, card) => {
  const { name, n } = readCard(card);
  return (
    typeof card === 'string' &&
    KITS[kit].includes(name) &&
    (kit === 'count' ? /\d$/.test(card) && n >= 1 && n <= TOP_COUNT : card === name)
  );
};
function mendNow(now, little) {
  if (
    !now ||
    !whole(now.isle, 0, ISLES.length - 1) ||
    !whole(now.n, 0, EACH - 1) ||
    !whole(now.level, 0, TOP) ||
    !whole(now.seed, 1) ||
    !whole(now.round, 0, 9)
  )
    return null;
  const { isle, n, level, seed, round } = now,
    puzzle = makePuzzle({ isle, n, level, seed, round }, little);
  if (!puzzle) return null;
  const cards =
      puzzle.kit !== 'signs' &&
      Array.isArray(now.cards) &&
      now.cards.length <= puzzle.slots &&
      now.cards.every((card) => fits(puzzle.kit, card))
        ? now.cards
        : null,
    signs =
      puzzle.kit === 'signs' &&
      Array.isArray(now.signs) &&
      now.signs.length === puzzle.signs.length &&
      now.signs.every((d) => whole(d, 0, 3))
        ? now.signs
        : null;
  return { isle, n, round, level, seed, cards, signs };
}
export function mendPip(v, little = false) {
  if (!v || typeof v !== 'object' || v.v !== VERSION) return null;
  const clean = emptyPip();
  if (Array.isArray(v.won)) clean.won = ISLES.map((_, i) => (whole(v.won[i]) ? v.won[i] : 0));
  if (whole(v.level, 0, TOP)) clean.level = v.level;
  if (whole(v.run, -2, 3)) clean.run = v.run;
  if (whole(v.games)) clean.games = v.games;
  clean.now = mendNow(v.now, little);
  clean.maze = mendMaze(v.maze);
  clean.mazeOk = Boolean(clean.maze && v.mazeOk === true && mazePuzzle(clean.maze));
  if (whole(v.hat, 1, ISLES.length) && runs(clean, v.hat - 1)) clean.hat = v.hat;
  return clean;
}
const keyOf = (id) => `${id || 'amari'}_pip_islands_v1`,
  store = () => {
    try {
      return globalThis.localStorage ?? null;
    } catch {
      return null;
    }
  };
export function readPip(id, little = false, storage = store()) {
  try {
    return mendPip(JSON.parse(storage?.getItem(keyOf(id)) ?? 'null'), little) ?? emptyPip();
  } catch {
    return emptyPip();
  }
}
export function writePip(id, value, storage = store()) {
  try {
    storage.setItem(keyOf(id), JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
