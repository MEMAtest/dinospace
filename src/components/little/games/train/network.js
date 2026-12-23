// More than one way round. A railway is one loop, plus up to two branches that
// leave the loop at one square and join it again at another. Points choose the
// way at each leaving square. Pure: no drawing and no React.
import { CAR_GAP, COLS, ROWS, canLay, carriagesFor, centre, colOf, pieceFrom, platform, stationsFor, touching } from './track.js';

export const MAX_BRANCHES = 2;
const plain = (land, cell) => !land.water.includes(cell) && !land.hills.includes(cell);
const inner = (branch) => branch.slice(1, -1);
const around = (cell) => [cell - COLS, cell + 1, cell + COLS, cell - 1].filter((next) => next >= 0 && next < COLS * ROWS && touching(cell, next));

// A square of the loop where another way may leave or join.
export const canJoin = (land, path, branches, cell) => path.includes(cell) && path.indexOf(cell) === path.lastIndexOf(cell) && plain(land, cell)
  && !branches.some((branch) => branch[0] === cell || branch[branch.length - 1] === cell);
const isFree = (land, path, branches, cell) => canLay(land, cell) && !path.includes(cell) && !branches.some((branch) => branch.includes(cell));

export function validBranch(land, path, others, branch) {
  if (!Array.isArray(branch) || branch.length < 3 || branch.length > COLS * ROWS || new Set(branch).size !== branch.length) return false;
  return canJoin(land, path, others, branch[0]) && canJoin(land, path, others, branch[branch.length - 1])
    && inner(branch).every((cell) => isFree(land, path, others, cell)) && branch.every((cell, i) => !i || touching(cell, branch[i - 1]));
}
export const validBranches = (land, path, branches) => Array.isArray(branches) && branches.length <= MAX_BRANCHES
  && branches.every((branch, i) => validBranch(land, path, branches.slice(0, i), branch)) && shortestLap(network({ path, branches }, land)) > CAR_GAP + 2.2;

// ---- the pieces and what follows what ----------------------------------
// m3 is a square of the loop, a0 the square where branch 0 leaves, b0.2 a
// square on it, and z0 the square where it joins again.
export function network({ path, branches = [] }, land) {
  const n = path.length, pieces = new Map(), at = (i) => path[(i + n) % n];
  path.forEach((cell, i) => pieces.set(`m${i}`, pieceFrom(cell, at(i - 1), at(i + 1), land)));
  const points = branches.map((branch, k) => {
    const from = path.indexOf(branch[0]), to = path.indexOf(branch[branch.length - 1]), cells = inner(branch);
    pieces.set(`a${k}`, pieceFrom(branch[0], at(from - 1), cells[0], land));
    cells.forEach((cell, i) => pieces.set(`b${k}.${i}`, pieceFrom(cell, branch[i], branch[i + 2], land)));
    pieces.set(`z${k}`, pieceFrom(branch[branch.length - 1], cells[cells.length - 1], at(to + 1), land));
    return { k, from, to, size: cells.length, cell: branch[0], end: branch[branch.length - 1] };
  });
  const enter = (i, on) => { const m = (i + n) % n, turn = points.find(({ from }) => from === m); return turn && on[turn.k] ? `a${turn.k}` : `m${m}`; };
  const next = (id, on) => {
    if (id[0] === 'm') return enter(Number(id.slice(1)) + 1, on);
    if (id[0] === 'a') return `b${id.slice(1)}.0`;
    if (id[0] === 'z') return enter(points[Number(id.slice(1))].to + 1, on);
    const [k, i] = id.slice(1).split('.').map(Number);
    return i + 1 < points[k].size ? `b${k}.${i + 1}` : `z${k}`;
  };
  return { path, branches, land, pieces, points, next, enter };
}

// The shortest circle the train could ever be sent round.
export function shortestLap(net) {
  let best = Infinity;
  for (let state = 0; state < 2 ** net.points.length; state += 1) {
    const on = net.points.map((_, k) => Boolean(state >> k & 1));
    for (const start of ['m0', ...net.points.map(({ k }) => `z${k}`)]) {
      const seen = new Map();
      let id = start, run = 0;
      while (!seen.has(id)) { seen.set(id, run); run += net.pieces.get(id).length; id = net.next(id, on); }
      best = Math.min(best, run - seen.get(id));
    }
  }
  return best;
}
export const carriagesOn = (track, land, big) => carriagesFor(shortestLap(network(track, land)), big);

// ---- stations ----------------------------------------------------------
export function stopsOn(net, count) {
  const { path, branches, land } = net, avoid = branches.flatMap((branch) => [branch[0], branch[branch.length - 1]]), busy = [...path, ...branches.flat()];
  const stops = stationsFor(path, land, count, { busy, avoid }).map((stop) => ({ ...stop, id: `m${stop.piece}` }));
  const mid = path.reduce((sum, cell) => { const c = centre(cell); return { x: sum.x + c.x / path.length, z: sum.z + c.z / path.length }; }, { x: 0, z: 0 });
  net.points.forEach(({ k, size }) => {
    // A branch has its own station, which gives a reason to go that way.
    const spots = Array.from({ length: size }, (_, i) => ({ id: `b${k}.${i}`, part: net.pieces.get(`b${k}.${i}`), off: Math.abs(i - (size - 1) / 2) })).filter(({ part }) => !part.water && !part.hill);
    const best = spots.sort((a, b) => (a.part.straight ? 0 : 4) + a.off - (b.part.straight ? 0 : 4) - b.off)[0];
    if (best) stops.push({ id: best.id, ...platform(best.part, mid, busy, land) });
  });
  return stops.map((stop, index) => ({ ...stop, index, offset: net.pieces.get(stop.id).length / 2 }));
}

// ---- laying a branch ---------------------------------------------------
// Shortest free way from the end of a draft to the loop, or to one square.
function wayBack(land, path, others, draft, goal = null) {
  const from = new Map([[draft[draft.length - 1], null]]), queue = [draft[draft.length - 1]];
  const ends = (cell) => (goal === null ? cell !== draft[0] && canJoin(land, path, others, cell) : cell === goal);
  while (queue.length) {
    const cell = queue.shift();
    for (const next of around(cell)) {
      if (from.has(next) || draft.includes(next)) continue;
      if (ends(next) && !(path.includes(next) && draft.length === 1 && cell === draft[0])) {
        const way = [next];
        for (let b = cell; from.get(b) !== null; b = from.get(b)) way.unshift(b);
        return way;
      }
      if (!isFree(land, path, others, next)) continue;
      from.set(next, cell);
      queue.push(next);
    }
  }
  return null;
}

// One move of a finger that is pulling a second way off the loop.
export function pull(land, { path, branches }, draft, cell) {
  if (cell === draft[draft.length - 2]) return { draft: draft.slice(0, -1) };
  if (draft.includes(cell) || (path.includes(cell) && !(canJoin(land, path, branches, cell) && draft.length > 1)) || !(path.includes(cell) || isFree(land, path, branches, cell))) return null;
  const way = touching(cell, draft[draft.length - 1]) ? [cell] : wayBack(land, path, branches, draft, cell);
  if (!way) return null;
  const next = [...draft, ...way];
  return path.includes(cell) ? { draft: next, done: true } : { draft: next };
}
export function settle(land, { path, branches }, draft) {
  if (draft.length < 2) return null;
  const way = wayBack(land, path, branches, draft);
  return way && [...draft, ...way];
}

// The Junction button: a good second way that nobody has to draw.
export function suggestBranch(land, { path, branches }, cars) {
  if (branches.length >= MAX_BRANCHES) return null;
  const need = Math.max(2, cars) * CAR_GAP + 2.2, n = path.length, found = [];
  for (const start of path) {
    if (!canJoin(land, path, branches, start)) continue;
    for (const first of around(start)) {
      if (!isFree(land, path, branches, first)) continue;
      const from = new Map([[first, null]]), queue = [first];
      while (queue.length) {
        const cell = queue.shift();
        for (const next of around(cell)) {
          if (next === start || from.has(next)) continue;
          if (canJoin(land, path, branches, next)) {
            const way = [cell];
            while (from.get(way[0]) !== null) way.unshift(from.get(way[0]));
            const branch = [start, ...way, next], ahead = (path.indexOf(next) - path.indexOf(start) + n) % n;
            const plainStraight = way.some((c, i) => { const p = pieceFrom(c, branch[i], branch[i + 2], land); return p.straight && !p.water && !p.hill; });
            const score = -Math.abs(way.length - 4) * 1.2 + (plainStraight ? 4 : 0) + Math.min(ahead, n - ahead, 5) + (colOf(start) === colOf(next) || way.length > 5 ? 0 : 0.5);
            if (way.length >= 2) found.push({ branch, score });
          } else if (isFree(land, path, branches, next)) { from.set(next, cell); queue.push(next); }
        }
      }
    }
  }
  found.sort((a, b) => b.score - a.score);
  for (const wanted of [need, 2 * CAR_GAP + 2.2]) {
    const good = found.find(({ branch }) => shortestLap(network({ path, branches: [...branches, branch] }, land)) >= wanted);
    if (good) return good.branch;
  }
  return null;
}

// ---- where the train is ------------------------------------------------
const push = (route, net, id) => { route.parts.push({ id, start: route.end, piece: net.pieces.get(id) }); route.end += net.pieces.get(id).length; };

// Puts the front of the train `back` before the middle of a station on the
// loop, with enough railway behind it for every carriage.
export function startRoute(net, index, back, tail) {
  const n = net.path.length, ids = [];
  let i = index, run = net.pieces.get(`m${i}`).length / 2;
  while (run < back + tail + 3) { i = (i - 1 + n) % n; ids.unshift(`m${i}`); run += net.pieces.get(`m${i}`).length; }
  const route = { parts: [], end: 0 };
  ids.forEach((id) => push(route, net, id));
  const middle = route.end + net.pieces.get(`m${index}`).length / 2, s = middle - back;
  while (route.parts.length > 1 && route.parts[route.parts.length - 1].start > s + 0.4) route.end = route.parts.pop().start;
  return { route, s };
}
export function extend(route, net, on, until) {
  while (route.end < until) push(route, net, net.next(route.parts[route.parts.length - 1].id, on));
  return route;
}
export function trim(route, before) { while (route.parts.length > 1 && route.parts[1].start < before) route.parts.shift(); }

export function placeOn(route, distance) {
  let i = route.parts.length - 1;
  while (i > 0 && route.parts[i].start > distance) i -= 1;
  const { start, piece } = route.parts[i], f = Math.max(0, Math.min(0.999999, (distance - start) / piece.length)) * 10, k = Math.floor(f), t = f - k, p = piece.points[k], q = piece.points[k + 1];
  return { x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t, z: p.z + (q.z - p.z) * t };
}

// Everything still to come, if nobody touches the points.
export function* ahead(route, net, on, limit) {
  for (const part of route.parts) yield part;
  let id = route.parts[route.parts.length - 1].id, start = route.end;
  while (start < limit) { id = net.next(id, on); yield { id, start, piece: net.pieces.get(id) }; start += net.pieces.get(id).length; }
}
// Stations met after leaving a junction one way, until it comes round again.
export function stationsAfter(net, stops, on, k, turn) {
  const { from } = net.points[k], start = turn ? `a${k}` : `m${from}`, seen = new Set(), list = [];
  let id = start;
  do {
    seen.add(id);
    const stop = stops.find((one) => one.id === id);
    if (stop) list.push(stop.index);
    id = net.next(id, on);
  } while (!seen.has(id) && id !== `a${k}` && id !== `m${from}`);
  return list;
}
// Left, right or straight on, as the driver sees it.
export function turnOf(piece) {
  const p = piece.points[0], q = piece.points[10], cross = p.dx * q.dz - p.dz * q.dx;
  return piece.straight ? 'straight' : cross > 0 ? 'right' : 'left';
}
