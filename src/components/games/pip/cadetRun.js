// What a robot does with a programme, and what stops it. No pictures here.
//
// A board: { w, h, cells, start, dir, goal, tunnel, friend, gem, machine, gate }
//   cells   one letter for each square: '.' ground, '#' a rock, '~' a pool
//   tunnel  a dark square: he needs his lights on to drive in (or null)
//   friend  someone waiting beside the way, found with the sensor (or null)
//   gem     a crystal that has to be picked up on the way (or null)
//   machine something he built, which opens the gate once it is started from a square beside it (or null)
//   gate    a shut gate on the way (or null)
// Directions: 0 up, 1 right, 2 down, 3 left.
import { ARROWS, COMMANDS, TIMES, isBox, unroll } from './cadetProgram.js';

const STEP = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];
export const xOf = (board, c) => c % board.w;
export const yOf = (board, c) => Math.floor(c / board.w);
export function nextTo(board, c, dir) {
  const x = xOf(board, c) + STEP[dir][0],
    y = yOf(board, c) + STEP[dir][1];
  return x >= 0 && x < board.w && y >= 0 && y < board.h ? y * board.w + x : -1;
}
export const begin = (board) => ({ at: board.start, dir: board.dir ?? 1, lit: false, found: false, gem: false, open: false });
export const arrived = (board, s) => s.at === board.goal && (board.friend === null || s.found) && (board.gem === null || s.gem);

// One command. `how` says what is seen: drive, turn, light, scan, work, or why he stopped.
export function act(board, s, command) {
  if (command === 'light') return { state: { ...s, lit: true }, how: 'light' };
  if (command === 'scan') {
    const near = board.friend !== null && !s.found && [0, 1, 2, 3].some((d) => nextTo(board, s.at, d) === board.friend);
    return { state: near ? { ...s, found: true } : s, how: 'scan', got: near ? 'friend' : null };
  }
  if (command === 'work') {
    const near = !s.open && [0, 1, 2, 3].some((d) => nextTo(board, s.at, d) === board.machine);
    return { state: near ? { ...s, open: true } : s, how: 'work', got: near ? 'machine' : null };
  }
  if (command === 'tl' || command === 'tr')
    return { state: { ...s, dir: (s.dir + (command === 'tl' ? 3 : 1)) % 4 }, how: 'turn' };
  const dir = command === 'fwd' ? s.dir : ARROWS.indexOf(command),
    to = nextTo(board, s.at, dir),
    face = { ...s, dir };
  if (to < 0) return { state: face, how: 'edge', to: null };
  if (board.cells[to] === '#') return { state: face, how: 'rock', to };
  if (board.cells[to] === '~') return { state: face, how: 'pool', to };
  // The friend is standing there.
  if (to === board.friend) return { state: face, how: 'friend', to };
  if (to === board.machine) return { state: face, how: 'machine', to };
  if (to === board.gate && !s.open) return { state: face, how: 'gate', to };
  if (to === board.tunnel && !s.lit) return { state: face, how: 'dark', to };
  const got = to === board.gem && !s.gem ? 'gem' : null;
  return { state: { ...face, at: to, gem: s.gem || Boolean(got) }, how: 'drive', to, got };
}
export const STOPS = Object.freeze(new Set(['edge', 'rock', 'pool', 'friend', 'dark', 'machine', 'gate']));

// The whole run: every thing that he does, and how it ends.
// end: 'home', one of STOPS, 'short' (not there yet), 'left' (at the star without what he had to bring), or 'empty'.
export function simulate(board, program) {
  const list = [];
  let s = begin(board);
  for (const move of unroll(program)) {
    const did = act(board, s, move.c);
    s = did.state;
    list.push({ ...move, how: did.how, to: did.to, got: did.got, at: s.at, state: s });
    if (STOPS.has(did.how)) return { end: did.how, list, state: s };
    if (arrived(board, s)) return { end: 'home', list, state: s };
  }
  const end = !list.length ? 'empty' : s.at === board.goal ? 'left' : 'short';
  return { end, list, state: s };
}

// Something is missing in front of this card: the lights before a dark tunnel, or the start of the machine before its gate.
export function holeIn(board, { end, list }) {
  const own = (i) => (list[i].place.length === 1 ? list[i].place[0] : null);
  if (end === 'dark') return own(list.length - 1);
  if (end !== 'gate') return null;
  for (let i = list.length - 1; i >= 0; i -= 1) {
    const at = i ? list[i - 1].at : board.start;
    if ([0, 1, 2, 3].some((d) => nextTo(board, at, d) === board.machine)) return own(i);
  }
  return null;
}

// Which single card should be changed? The one where it stopped, or the nearest before it that mends everything.
export function culprit(board, program) {
  const run = simulate(board, program);
  if (run.end === 'home' || run.end === 'empty') return null;
  const bad = run.list.at(-1),
    places = [];
  program.forEach((card, i) => {
    if (isBox(card)) card.body.forEach((_, j) => places.push([i, j]));
    places.push([i]);
  });
  const upTo = STOPS.has(run.end) ? bad.place[0] : program.length - 1,
    order = places.filter(([i]) => i <= upTo).sort((a, b) => b[0] - a[0] || b.length - a.length);
  const works = (list) => simulate(board, list).end === 'home';
  for (const place of order) {
    const [i, j] = place,
      card = program[i],
      swap = (next) => program.map((one, k) => (k === i ? next : one));
    if (isBox(card) && j === undefined) {
      for (let n = 1; n <= TIMES; n += 1) if (n !== card.n && works(swap({ ...card, n }))) return { place, times: n };
      continue;
    }
    const was = isBox(card) ? card.body[j] : card.c;
    for (const c of COMMANDS) {
      const next = isBox(card) ? { ...card, body: card.body.map((old, k) => (k === j ? c : old)) } : { c };
      if (c !== was && works(swap(next))) return { place, put: c };
    }
  }
  return { place: STOPS.has(run.end) ? bad.place : null };
}

// ---- the shortest way ----------------------------------------------------------------------------------------
// From any state, with the given commands. Returns a list of commands, or null.
export function solve(board, commands, from = begin(board)) {
  const key = (s) => `${s.at},${commands.includes('fwd') ? s.dir : 0},${+s.lit}${+s.found}${+s.gem}${+s.open}`,
    seen = new Set([key(from)]),
    queue = [{ s: from, way: [] }];
  if (arrived(board, from)) return [];
  for (const { s, way } of queue) {
    for (const c of commands) {
      const did = act(board, s, c);
      if (STOPS.has(did.how)) continue;
      const k = key(did.state);
      if (seen.has(k)) continue;
      seen.add(k);
      const next = { s: did.state, way: [...way, c] };
      if (arrived(board, did.state)) return next.way;
      queue.push(next);
    }
  }
  return null;
}
