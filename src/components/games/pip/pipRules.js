// How Pip follows a program, and how to find the shortest one. No pictures here.
//
// A puzzle: { w, h, cells, start, dir, goal, battery, twin }
//   cells    one letter for each square: '.' ground, '#' a tree, '~' the sea
//   battery  the square where it lies, or null when Pip has it already
//   twin     how many squares further on a second robot stands (it does everything Pip does), or 0
// A card: up, right, down, left (a number after it is how many steps), hopup, hopright…, step, lt, rt.
export const WAYS = Object.freeze(['up', 'right', 'down', 'left']);
const MOVE = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];
export const ROUNDS = 12; // a loop that goes round this often will never arrive
export const rowOf = (p, c) => Math.floor(c / p.w);
export const colOf = (p, c) => c % p.w;
export function nextTo(p, c, dir, far = 1) {
  const x = colOf(p, c) + MOVE[dir][0] * far,
    y = rowOf(p, c) + MOVE[dir][1] * far;
  return x < 0 || y < 0 || x >= p.w || y >= p.h ? -1 : y * p.w + x;
}
export const isGround = (p, c) => c >= 0 && p.cells[c] === '.';
export const readCard = (card) => {
  const [, name, n] = /^([a-z]+)(\d*)$/.exec(card) ?? [];
  const hop = Boolean(name?.startsWith('hop'));
  return { name, n: n ? Number(n) : 1, hop, way: WAYS.indexOf(hop ? name.slice(3) : name) };
};
// A card in words, for somebody who listens to the buttons.
const SAID = { up: 'up', right: 'right', down: 'down', left: 'left', step: 'forward', lt: 'turn left', rt: 'turn right' };
export function cardSaid(card) {
  const { name, hop, n } = readCard(card);
  if (hop) return `jump ${name.slice(3)}`;
  return /\d$/.test(card) ? `${SAID[name]}, ${n}` : SAID[name];
}
export const withCount = (card, n) => `${readCard(card).name}${n}`;

// What one card does, step by step: a list of { way, far, turn }.
function steps(card, dir) {
  const { name, n, way, hop } = readCard(card);
  if (hop) return [{ way, far: 2 }];
  if (way >= 0) return Array.from({ length: n }, () => ({ way, far: 1 }));
  if (name === 'step') return [{ way: dir, far: 1 }];
  if (name === 'lt') return [{ way: (dir + 3) % 4, far: 0 }];
  if (name === 'rt') return [{ way: (dir + 1) % 4, far: 0 }];
  return [];
}
const both = (p, c) => (p.twin ? [c, c + p.twin] : [c]);
// Where a move ends for one robot: 'go', 'bonk' (a tree) or 'splash' (the sea or over the edge).
const lands = (p, from, way, far) => {
  const to = nextTo(p, from, way, far);
  if (far === 2) {
    // It can jump over the sea, but not over a tree.
    const over = nextTo(p, from, way);
    if (over >= 0 && p.cells[over] === '#') return { to: from, how: 'bonk' };
  }
  if (to < 0 || p.cells[to] === '~') return { to, how: 'splash' };
  if (p.cells[to] === '#') return { to: from, how: 'bonk' };
  return { to, how: 'go' };
};
const begin = (p) => ({ at: p.start, dir: p.dir, got: p.battery === null });
// One small move of everybody. The two boards of a twin puzzle are kept apart by the sea.
function act(p, s, { way, far }) {
  if (!far) return { ...s, dir: way, how: 'turn' };
  const all = both(p, s.at).map((c) => lands(p, c, way, far)),
    bad = all.find(({ how }) => how !== 'go');
  if (bad) return { ...s, dir: way, how: bad.how, all };
  const at = all[0].to;
  return { at, dir: way, got: s.got || at === p.battery, how: far === 2 ? 'jump' : 'go', all };
}
const home = (p, s) => s.got && s.at === p.goal;

// Everything that happens, one picture at a time, and how it ends:
// 'home', 'bonk', 'splash', 'short' (no cards left) or 'round' (a loop that never arrives).
export function runCards(p, cards, { loop = false } = {}) {
  const list = [];
  let s = begin(p);
  for (let round = 0; round < (loop ? ROUNDS : 1); round += 1)
    for (let i = 0; i < cards.length; i += 1)
      for (const move of steps(cards[i], s.dir)) {
        const from = s.at,
          had = s.got;
        s = act(p, s, move);
        list.push({ card: i, round, from, at: s.at, dir: s.dir, how: s.how, all: s.all, got: s.got, took: s.got && !had });
        if (s.how === 'bonk' || s.how === 'splash') return { list, end: s.how, card: i };
        if (home(p, s)) return { list, end: 'home', card: i };
      }
  return { list, end: loop && cards.length ? 'round' : 'short', card: cards.length };
}
// Signs on the ground: Pip rolls straight on until a sign sends him another way.
export function runSigns(p, signs) {
  const list = [],
    seen = new Set();
  let s = begin(p);
  for (;;) {
    const sign = signs.findIndex(({ c }) => c === s.at),
      way = sign >= 0 ? signs[sign].dir : s.dir,
      key = `${s.at},${way},${s.got}`;
    if (seen.has(key)) return { list, end: 'round', card: sign };
    seen.add(key);
    const from = s.at,
      had = s.got;
    s = act(p, s, { way, far: 1 });
    // The last sign that he passed is the one to look at.
    const last = sign >= 0 ? sign : (list.at(-1)?.card ?? -1);
    list.push({ card: last, round: 0, from, at: s.at, dir: s.dir, how: s.how, all: s.all, got: s.got, took: s.got && !had });
    if (s.how === 'bonk' || s.how === 'splash') return { list, end: s.how, card: last };
    if (home(p, s)) return { list, end: 'home', card: last };
  }
}

// ---- the shortest program --------------------------------------------------------------------------
export const KITS = Object.freeze({
  arrows: ['up', 'right', 'down', 'left'],
  count: ['up', 'right', 'down', 'left'],
  jump: [...WAYS, ...WAYS.map((way) => `hop${way}`)],
  turns: ['step', 'lt', 'rt'],
  loop: ['up', 'right', 'down', 'left'],
  twin: ['up', 'right', 'down', 'left'],
});
export const TOP_COUNT = 5;
const cardsOf = (kit) =>
  kit === 'count' ? WAYS.flatMap((w) => Array.from({ length: TOP_COUNT }, (_, i) => `${w}${i + 1}`)) : KITS[kit];
// Runs `cards` from state `s`; null when something goes wrong on the way.
function follow(p, s, card) {
  let now = s;
  for (const move of steps(card, now.dir)) {
    now = act(p, now, move);
    if (now.how === 'bonk' || now.how === 'splash') return null;
    if (home(p, now)) return now;
  }
  return now;
}
// The fewest cards that finish the puzzle, going on from what `done` has already done.
export function solve(p, kit, done = []) {
  let first = begin(p);
  for (const card of done) {
    first = follow(p, first, card);
    if (!first) return null;
    if (home(p, first)) return [];
  }
  const all = cardsOf(kit),
    seen = new Set(),
    // Which way it looks only matters for some cards.
    key = (s) => `${s.at},${s.got},${kit === 'turns' ? s.dir : ''}`,
    queue = [{ s: first, way: [] }];
  seen.add(key(first));
  for (const { s, way } of queue)
    for (const card of all) {
      const now = follow(p, s, card);
      if (!now) continue;
      if (home(p, now)) return [...way, card];
      if (seen.has(key(now))) continue;
      seen.add(key(now));
      queue.push({ s: now, way: [...way, card] });
    }
  return null;
}
// The shortest strip that arrives by going round and round. `done` is how it has to begin.
export function solveLoop(p, most, done = []) {
  for (let n = Math.max(1, done.length); n <= most; n += 1) {
    const go = (list) => {
      if (list.length === n) return runCards(p, list, { loop: true }).end === 'home' ? list : null;
      for (const card of KITS.loop) {
        const hit = go([...list, card]);
        if (hit) return hit;
      }
      return null;
    };
    const hit = go([...done]);
    if (hit) return hit;
  }
  return null;
}

// What to do next with the cards that lie there: { put: card, at }, { take: index } or null when it is right.
export function nextCard(p, kit, cards, slots) {
  const end = (list) => (kit === 'loop' ? runCards(p, list, { loop: true }).end : runCards(p, list).end);
  if (end(cards) === 'home') return null;
  // As many of his cards as possible are kept.
  for (let keep = cards.length; keep >= 0; keep -= 1) {
    const mine = cards.slice(0, keep),
      rest = kit === 'loop' ? solveLoop(p, slots, mine)?.slice(keep) : solve(p, kit, mine);
    if (!rest || keep + rest.length > slots) continue;
    // What follows is wrong: it goes first.
    if (keep < cards.length) return { take: keep, card: rest[0] ?? null };
    if (rest.length) return { put: rest[0], at: keep };
  }
  return null;
}
