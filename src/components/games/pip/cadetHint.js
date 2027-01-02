// What a pointing hand would show: the next thing to press. It never presses it.
// { key: 'up' | 'repeat' | 'run' | 'plus' | 'minus' | 'delete', card: place, ghost: commands to draw on the ground }
import { isBox, samePlace } from './cadetProgram.js';
import { STOPS, act, begin, culprit, simulate, solve } from './cadetRun.js';

// Cards that can stay: they drive safely and the star can still be reached in the room that is left.
function keep(mission, program) {
  const { board, commands, slots } = mission;
  let s = begin(board),
    n = 0;
  let way = solve(board, commands, s);
  // Once he has driven past a machine, going back would do as well; but the start is missing further up.
  const most = board.gate === null || board.gate === undefined ? Infinity : way.length + 1;
  for (const card of program) {
    if (isBox(card)) break;
    const did = act(board, s, card.c);
    if (STOPS.has(did.how)) break;
    const rest = solve(board, commands, did.state);
    if (!rest || rest.length > Math.min(slots, most) - n - 1) break;
    s = did.state;
    way = rest;
    n += 1;
  }
  return { n, way, state: s };
}
function towards(program, way, pick, open) {
  // First the box that is open must be filled, then the cards are compared one by one.
  for (let i = 0; i < way.length; i += 1) {
    const want = way[i],
      have = program[i];
    if (!have) return open === null && pick === null ? { key: isBox(want) ? 'repeat' : want.c } : { card: null };
    if (isBox(want) !== isBox(have)) return { card: [i], key: 'delete' };
    if (!isBox(want)) {
      if (have.c === want.c) continue;
      return samePlace(pick, [i]) ? { card: [i], key: want.c } : { card: [i] };
    }
    for (let j = 0; j < want.body.length; j += 1) {
      if (have.body[j] === want.body[j]) continue;
      if (have.body[j] === undefined) {
        const ready = open === i || samePlace(pick, [i]);
        return ready ? { card: [i], key: want.body[j] } : { card: [i] };
      }
      return samePlace(pick, [i, j]) ? { card: [i, j], key: want.body[j] } : { card: [i, j] };
    }
    if (have.body.length > want.body.length) return { card: [i, want.body.length], key: 'delete' };
    if (have.n !== want.n) return { card: [i], key: have.n < want.n ? 'plus' : 'minus' };
  }
  return program.length > way.length ? { card: [way.length], key: 'delete' } : { key: 'run' };
}
export function hint(mission, program, { pick = null, open = null, before = null } = {}) {
  const run = simulate(mission.board, program);
  if (run.end === 'home') return { key: 'run' };
  if (mission.mode === 'fix') {
    const bad = culprit(mission.board, program);
    if (bad?.place) {
      if (bad.times) return { card: [bad.place[0]], key: bad.times > program[bad.place[0]].n ? 'plus' : 'minus' };
      if (bad.put) return samePlace(pick, bad.place) ? { card: bad.place, key: bad.put } : { card: bad.place };
    }
  }
  if (mission.way.some(isBox)) return towards(program, mission.way, pick, open);
  const { n, way, state } = keep(mission, program),
    ghost = (way ?? []).slice(0, 2),
    next = way?.[0];
  if (!next) return { key: 'run' };
  if (program.length > n) {
    if (before === n) return { key: next, ghost, state };
    return samePlace(pick, [n]) ? { card: [n], key: next, ghost, state } : { card: [n], ghost, state };
  }
  return pick ? { card: pick, ghost, state } : { key: next, ghost, state };
}
