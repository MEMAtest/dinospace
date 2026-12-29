// The small missions: one piece alone on a small board. It fetches stars, takes the blue pieces, sneaks past them
// to the golden gate, or steps out of danger. No pictures here, only the rules and boards that can always be won.
import { makeBoard, movesFor } from './starChess.js';

const TYPES = { p: 'pawn', r: 'rook', n: 'knight', b: 'bishop', q: 'queen', k: 'king' };
const list = (n) => Array.from({ length: n }, (_, i) => i);

// A board: { kind, size, piece, start, stars, foes: [[place, type]], rocks, gate }.
export const begin = (board) => ({ at: board.start, stars: board.stars, foes: board.foes });

// Does this blue piece watch over the place `to`? Blue pawns walk down the board, so they take slanting downwards.
function sees(board, state, [from, type], to) {
  const n = board.size;
  if (from === to) return false;
  if (type === 'p') return Math.floor(to / n) === Math.floor(from / n) + 1 && Math.abs((to % n) - (from % n)) === 1;
  const others = state.foes.filter(([at]) => at !== from && at !== to).map(([at]) => at),
    rocks = [...board.rocks, ...others, ...state.stars.filter((one) => one !== to)];
  return movesFor({ size: n, piece: TYPES[type], rocks }, from).includes(to);
}
// The blue pieces that would take him if he stood there. A piece that he takes watches nothing any more.
export function watchers(board, state, to) {
  if (!board.guards) return [];
  const left = { ...state, foes: state.foes.filter(([at]) => at !== to) };
  return left.foes.filter((one) => sees(board, left, one, to)).map(([at]) => at);
}
export const watched = (board, state) => list(board.size ** 2).filter((i) => watchers(board, state, i).length > 0);
// Everywhere the piece can go by its own rules, the dangerous places too.
export function ways(board, state) {
  return movesFor(
    { size: board.size, piece: board.piece, rocks: board.rocks, stars: [...state.stars, ...state.foes.map(([at]) => at)] },
    state.at,
  );
}
export function step(board, state, to) {
  return {
    at: to,
    stars: state.stars.filter((one) => one !== to),
    foes: state.foes.filter(([at]) => at !== to),
  };
}
export function won(board, state) {
  if (board.kind === 'escape') return state.at !== board.start;
  if (board.kind === 'sneak') return state.at === board.gate;
  return !state.stars.length && !state.foes.length;
}
const nameOf = ({ at, stars, foes }) => `${at}|${stars}|${foes.map(([i]) => i)}`;
// The first step of the shortest safe way to win, and how long that way is. Null when it cannot be won any more.
export function solveQuest(board, from = begin(board), most = 6000) {
  const seen = new Set([nameOf(from)]),
    line = [{ state: from, first: null, far: 0 }];
  for (let i = 0; i < line.length && i < most; i += 1) {
    const { state, first, far } = line[i];
    if (far && won(board, state)) return { to: first, far };
    for (const to of ways(board, state)) {
      if (watchers(board, state, to).length) continue;
      const next = step(board, state, to),
        name = nameOf(next);
      if (seen.has(name)) continue;
      seen.add(name);
      line.push({ state: next, first: first ?? to, far: far + 1 });
    }
  }
  return null;
}

const SIZES = { small: 4, big: 5 };
const any = (all, random) => all[Math.floor(random() * all.length)];
const mixed = (all, random) => {
  const out = [...all];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};
const empty = { stars: [], foes: [], rocks: [], gate: null, guards: false };

const starQuest = (piece, hard, little, random) => {
  const made = makeBoard(piece, hard, little, random);
  return { ...empty, kind: 'stars', piece, size: made.size, start: made.start, stars: made.stars, rocks: made.rocks };
};
// Take all the blue pieces. For Amari they watch over each other: he must find the order that is safe.
function eatQuest(piece, hard, little, random) {
  const from = makeBoard(piece, hard, little, random),
    plain = { ...empty, kind: 'eat', piece, size: from.size, start: from.start };
  const easy = { ...plain, foes: from.stars.map((at) => [at, 'p']) };
  if (little || piece === 'pawn') return easy;
  for (let go = 0; go < 260; go += 1) {
    const { size, start, stars } = makeBoard(piece, hard, false, random),
      types = hard > 1 ? ['p', 'p', 'n', 'b', 'r'] : ['p', 'p', 'p', 'n'],
      foes = stars.map((at) => [at, any(types, random)]),
      board = { ...plain, size, start, foes, guards: true },
      first = begin(board);
    // He does not begin in danger, somebody really is guarded, and there is a safe order.
    if (watchers(board, first, start).length || !foes.some(([at]) => watchers(board, first, at).length)) continue;
    const way = solveQuest(board);
    if (way && way.far <= foes.length + 3) return board;
  }
  return easy;
}
// Past the guards to the golden gate.
function sneakQuest(piece, hard, little, random) {
  const size = (little ? SIZES.small : SIZES.big) + (hard > 1 ? 1 : 0),
    need = piece === 'king' ? size - 1 : little ? 2 : 2 + (hard > 1 ? 1 : 0),
    types = little ? ['r', 'b', 'p'] : ['r', 'b', 'n', 'q'],
    many = little ? 1 + (hard > 1 ? 1 : 0) : 2 + (hard > 1 ? 1 : 0);
  let best = null;
  for (let go = 0; go < 500; go += 1) {
    const start = size * (size - 1) + Math.floor(random() * size),
      gate = Math.floor(random() * size),
      spots = mixed(
        list(size * size).filter((i) => i !== start && i !== gate && i < size * (size - 1)),
        random,
      ),
      foes = spots.slice(0, many).map((at) => [at, any(types, random)]),
      board = { ...empty, kind: 'sneak', piece, size, start, gate, foes, guards: true },
      first = begin(board);
    if (watchers(board, first, start).length) continue;
    const way = solveQuest(board);
    if (!way) continue;
    // Without the guards it would be shorter, or at least one of the places he can go to first is dangerous.
    const risky = ways(board, first).some((to) => watchers(board, first, to).length);
    if (risky && way.far >= need && way.far <= need + 3) return board;
    if (risky && (!best || way.far > best.far)) best = { board, far: way.far };
  }
  return best?.board ?? starQuest(piece, Math.min(2, hard), little, random);
}
// The king is in danger. One step takes him to a safe place.
function escapeQuest(hard, little, random) {
  const size = little ? SIZES.small : SIZES.big,
    types = little ? ['r', 'b'] : ['r', 'b', 'n', 'q'];
  for (let go = 0; go < 500; go += 1) {
    const start = any(list(size * size), random),
      spots = mixed(
        list(size * size).filter((i) => i !== start),
        random,
      ),
      foes = spots.slice(0, little ? 1 : 2 + (hard > 1 ? 1 : 0)).map((at) => [at, any(types, random)]),
      board = { ...empty, kind: 'escape', piece: 'king', size, start, foes, guards: true },
      first = begin(board),
      all = ways(board, first),
      safe = all.filter((to) => !watchers(board, first, to).length);
    if (watchers(board, first, start).length === 1 && safe.length && safe.length <= (little ? 5 : 3) && safe.length < all.length)
      return board;
  }
  return { ...empty, kind: 'escape', piece: 'king', size: 4, start: 5, foes: [[4, 'r']], guards: true };
}
export function makeQuest(kind, piece, hard, little, random = Math.random) {
  if (kind === 'eat') return eatQuest(piece, hard, little, random);
  if (kind === 'sneak') return sneakQuest(piece, hard, little, random);
  if (kind === 'escape') return escapeQuest(hard, little, random);
  return starQuest(piece, hard, little, random);
}
