// The railway without any drawing: a grid, the squares the rails visit in
// order, and the smooth line a train follows. Everything here is pure.
export const COLS = 8;
export const ROWS = 6;
export const CELL = 2;
export const at = (row, col) => row * COLS + col;
export const rowOf = (cell) => Math.floor(cell / COLS);
export const colOf = (cell) => cell % COLS;
export const centre = (cell) => ({ x: (colOf(cell) - (COLS - 1) / 2) * CELL, z: (rowOf(cell) - (ROWS - 1) / 2) * CELL });
export const cellAt = (x, z) => {
  const col = Math.round(x / CELL + (COLS - 1) / 2), row = Math.round(z / CELL + (ROWS - 1) / 2);
  return col >= 0 && col < COLS && row >= 0 && row < ROWS ? at(row, col) : -1;
};
const inside = (cell) => Number.isInteger(cell) && cell >= 0 && cell < COLS * ROWS;
export const touching = (a, b) => Math.abs(rowOf(a) - rowOf(b)) + Math.abs(colOf(a) - colOf(b)) === 1;
const around = (cell) => [cell - COLS, cell + 1, cell + COLS, cell - 1].filter((next) => inside(next) && touching(cell, next));

const line = (...pairs) => pairs.map(([r, c]) => at(r, c));
const ring = (top, left, bottom, right) => {
  const cells = [];
  for (let c = left; c <= right; c += 1) cells.push(at(top, c));
  for (let r = top + 1; r <= bottom; r += 1) cells.push(at(r, right));
  for (let c = right - 1; c >= left; c -= 1) cells.push(at(bottom, c));
  for (let r = bottom - 1; r > top; r -= 1) cells.push(at(r, left));
  return cells;
};

// A loop drawn from corner to corner.
const tour = (...corners) => corners.flatMap(([r, c], i) => {
  const [r2, c2] = corners[(i + 1) % corners.length], n = Math.abs(r2 - r) + Math.abs(c2 - c);
  return Array.from({ length: n }, (_, k) => at(r + Math.sign(r2 - r) * k, c + Math.sign(c2 - c) * k));
});

// Rivers become bridges and mountains become tunnels when rails cross them.
// Blocked squares hold something a railway has to go around.
export const LANDS = Object.freeze([
  { id: 'meadow', water: [0, 1, 2, 3, 4, 5].map((r) => at(r, 4)), hills: line([1, 2]), blocked: [], stars: line([2, 6], [4, 2], [1, 5]), guide: ring(1, 1, 4, 6) },
  { id: 'dino', water: line([5, 0], [4, 0], [4, 1], [5, 1]), hills: line([1, 5], [4, 4]), blocked: line([2, 3], [2, 4], [3, 3], [3, 4]), stars: line([1, 3], [3, 6], [4, 3]), guide: ring(1, 2, 4, 6) },
  { id: 'snow', water: line([4, 0], [4, 1], [4, 2], [4, 3], [5, 3]), hills: line([0, 4], [1, 4], [2, 4]), blocked: line([2, 2]), stars: line([1, 6], [4, 5], [3, 1]), guide: ring(1, 1, 4, 6) },
  { id: 'beach', water: [...line([0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6], [0, 7]), ...line([1, 6], [1, 7], [2, 7])], hills: line([3, 1]), blocked: line([2, 4]), stars: line([1, 6], [4, 3], [2, 1]), guide: ring(1, 1, 4, 6) },
  { id: 'city', water: [0, 1, 2, 3, 4, 5, 6, 7].map((c) => at(3, c)), hills: line([2, 6]), blocked: line([2, 3], [2, 4]), stars: line([0, 4], [4, 5], [5, 2]), guide: tour([1, 1], [1, 3], [0, 3], [0, 6], [4, 6], [4, 4], [5, 4], [5, 1]) },
  { id: 'jungle', water: line([0, 2], [1, 2], [2, 2], [2, 3], [3, 3], [3, 4], [4, 4], [5, 4]), hills: line([2, 6], [3, 1]), blocked: line([2, 5]), stars: line([0, 5], [4, 2], [5, 6]), guide: tour([1, 1], [1, 4], [0, 4], [0, 6], [3, 6], [3, 7], [5, 7], [5, 5], [4, 5], [4, 1]) },
  { id: 'moon', water: line([1, 4], [3, 2], [3, 3], [5, 3]), hills: line([2, 1]), blocked: line([2, 3], [2, 4]), stars: line([2, 6], [5, 4], [3, 1]), guide: tour([1, 1], [1, 6], [3, 6], [3, 5], [5, 5], [5, 2], [4, 2], [4, 1]) },
  { id: 'candy', water: line([3, 0], [3, 1], [3, 2], [4, 2], [5, 2]), hills: line([1, 3], [4, 6]), blocked: line([3, 4]), stars: line([2, 6], [5, 4], [2, 1]), guide: tour([1, 1], [1, 5], [2, 5], [2, 6], [5, 6], [5, 1]) },
].map(Object.freeze));

export const landAt = (index) => LANDS[((index % LANDS.length) + LANDS.length) % LANDS.length];
export const canLay = (land, cell) => inside(cell) && !land.blocked.includes(cell);

const straightAt = (path, i) => path[i] - path[i - 1] === path[i + 1] - path[i];

// Take up the last piece. A level crossing comes up with the piece after it.
export const undo = (path) => path.slice(0, path.length > 1 && path.indexOf(path[path.length - 2]) !== path.length - 2 ? -2 : -1);

// One step from the end of the line. Returns the new path, or null.
export function step(land, path, cell) {
  if (!canLay(land, cell)) return null;
  if (!path.length) return { path: [cell], closed: false };
  const end = path[path.length - 1];
  if (cell === path[path.length - 2]) return { path: undo(path), closed: false };
  if (!touching(end, cell)) return null;
  if (cell === path[0]) return path.length >= 4 ? { path, closed: true } : null;
  const crossed = path.indexOf(cell);
  if (crossed < 0) return { path: [...path, cell], closed: false };
  // Rails may cross on the level, straight over a straight piece.
  const move = cell - end, beyond = cell + move;
  const flat = !land.water.includes(cell) && !land.hills.includes(cell);
  if (!flat || path.lastIndexOf(cell) !== crossed || crossed === 0 || crossed >= path.length - 1 || !straightAt(path, crossed)
    || Math.abs(path[crossed] - path[crossed - 1]) === Math.abs(move) || !inside(beyond) || !touching(cell, beyond) || !canLay(land, beyond)) return null;
  if (beyond === path[0]) return { path: [...path, cell], closed: true };
  return path.includes(beyond) ? null : { path: [...path, cell, beyond], closed: false };
}

// Shortest free way from the end of the line to a square.
export function wayTo(land, path, goal) {
  const start = path[path.length - 1];
  const used = new Set(path);
  const from = new Map([[start, null]]);
  const queue = [start];
  while (queue.length) {
    const cell = queue.shift();
    for (const next of around(cell)) {
      if (from.has(next) || !canLay(land, next)) continue;
      if (next === goal && !(cell === start && goal === path[0] && path.length < 4)) {
        const way = [next];
        for (let back = cell; back !== start; back = from.get(back)) way.unshift(back);
        return way;
      }
      if (used.has(next) || next === goal) continue;
      from.set(next, cell);
      queue.push(next);
    }
  }
  return null;
}

// A tap or a fast finger can land further away than the next square.
export function reach(land, path, cell) {
  if (!path.length || touching(path[path.length - 1], cell)) return step(land, path, cell);
  if (path.includes(cell) && cell !== path[0]) return null;
  const way = canLay(land, cell) ? wayTo(land, path, cell) : null;
  if (!way) return null;
  if (cell === path[0]) return { path: [...path, ...way.slice(0, -1)], closed: true };
  return { path: [...path, ...way], closed: false };
}

// The magic wand: whatever has been laid, make it a railway that works. It
// follows the land's own route if the child has, then tries to visit every
// star, then takes the shortest way home, lifting pieces if it must.
export function finish(land, path) {
  if (path.length < 2) return { path: [...land.guide], closed: true };
  for (const ring of [land.guide, [...land.guide].reverse()]) {
    const start = ring.indexOf(path[0]), turned = start < 0 ? [] : [...ring.slice(start), ...ring.slice(0, start)];
    if (path.every((cell, i) => cell === turned[i])) return { path: turned, closed: true };
  }
  const home = (line) => {
    const way = wayTo(land, line, line[0]);
    return way && { path: [...line, ...way.slice(0, -1)], closed: true };
  };
  let line = path;
  for (;;) {
    const from = line;
    const near = land.stars.filter((star) => !from.includes(star)).map((star) => wayTo(land, from, star)).filter(Boolean).sort((a, b) => a.length - b.length);
    const next = near.map((way) => [...from, ...way]).find(home);
    if (!next) break;
    line = next;
  }
  while (line.length > 2) {
    const done = home(line);
    if (done) return done;
    line = undo(line);
  }
  return { path: [...land.guide], closed: true };
}

// Take one piece out of a finished loop, leaving two ends to join again.
export function openAt(path, cell, land) {
  const i = path.indexOf(cell);
  if (i < 0 || path.lastIndexOf(cell) !== i) return null;
  const open = [...path.slice(i + 1), ...path.slice(0, i)];
  return validPath(land, open, false) ? open : null;
}

export function validPath(land, path, closed) {
  if (!Array.isArray(path) || path.length > COLS * ROWS * 2 || (closed && path.length < 4)) return false;
  let built = { path: [], closed: false };
  for (let i = 0; i < path.length; i += 1) {
    if (built.path.length > i) { if (built.path[i] !== path[i]) return false; continue; }
    const next = step(land, built.path, path[i]);
    if (!next || next.path.length <= built.path.length) return next?.closed === true && closed && i === path.length - 1;
    built = next;
  }
  if (built.path.length !== path.length) return false;
  return !closed || built.closed || touching(path[path.length - 1], path[0]);
}

const SAMPLES = 10;
const ease = (t) => t * t * (3 - 2 * t);

// One square of railway as evenly spaced points with a direction.
export function piece(path, i, closed, land) {
  const n = path.length;
  return pieceFrom(path[i], i > 0 ? path[i - 1] : closed ? path[n - 1] : null, i < n - 1 ? path[i + 1] : closed ? path[0] : null, land);
}

export function pieceFrom(cell, before, after, land) {
  const c = centre(cell);
  const towards = (other) => { const o = centre(other); return { x: (o.x - c.x) / 2, z: (o.z - c.z) / 2 }; };
  const a = before !== null ? towards(before) : after !== null ? (({ x, z }) => ({ x: -x, z: -z }))(towards(after)) : { x: -1, z: 0 };
  const b = after !== null ? towards(after) : { x: -a.x, z: -a.z };
  const straight = a.x === -b.x && a.z === -b.z;
  const water = land?.water.includes(cell) ?? false;
  // The bridge humps over the river; neighbours on the river share its crest.
  const wet = (other) => other !== null && (land?.water.includes(other) ?? false);
  const height = (t) => (water ? 0.34 * (t < 0.5 ? (wet(before) ? 1 : ease(t * 2)) : (wet(after) ? 1 : ease((1 - t) * 2))) : 0);
  const points = [];
  for (let k = 0; k <= SAMPLES; k += 1) {
    const t = k / SAMPLES;
    if (straight) points.push({ x: c.x + a.x * (1 - 2 * t), z: c.z + a.z * (1 - 2 * t), y: height(t), dx: b.x, dz: b.z });
    else {
      const angle = t * Math.PI / 2, cos = Math.cos(angle), sin = Math.sin(angle);
      points.push({ x: c.x + a.x + b.x - b.x * cos - a.x * sin, z: c.z + a.z + b.z - b.z * cos - a.z * sin, y: height(t), dx: b.x * sin - a.x * cos, dz: b.z * sin - a.z * cos });
    }
  }
  return { cell, straight, water, hill: land?.hills.includes(cell) ?? false, points, length: straight ? CELL : Math.PI / 2 * CELL / 2, key: `${cell}:${a.x},${a.z}:${b.x},${b.z}:${wet(before)}${wet(after)}` };
}

export function railway(path, closed, land) {
  const pieces = path.map((_, i) => piece(path, i, closed, land));
  const starts = [];
  let total = 0;
  for (const part of pieces) { starts.push(total); total += part.length; }
  const along = (distance) => {
    const s = closed ? ((distance % total) + total) % total : Math.max(0, Math.min(total - 1e-6, distance));
    let i = starts.length - 1;
    while (i > 0 && starts[i] > s) i -= 1;
    const f = Math.min(0.999999, (s - starts[i]) / pieces[i].length) * SAMPLES, k = Math.floor(f), t = f - k;
    const p = pieces[i].points[k], q = pieces[i].points[k + 1];
    return { x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t, z: p.z + (q.z - p.z) * t, cell: pieces[i].cell, hill: pieces[i].hill };
  };
  return { pieces, starts, total, along };
}

export const CAR_GAP = 1.44;
export const carriagesFor = (total, big) => Math.max(1, Math.min(big ? 5 : 3, Math.floor((total - 2.2) / CAR_GAP)));

// Stations spread around whatever loop the child has made. `busy` squares hold
// other rails, and `avoid` squares are where two ways meet.
export function stationsFor(path, land, count, { busy = path, avoid = [] } = {}) {
  const line = railway(path, true, land);
  const once = (cell) => path.indexOf(cell) === path.lastIndexOf(cell);
  const grade = ({ cell, straight, water, hill }) => (avoid.includes(cell) ? 6 : water || hill || !once(cell) ? 2 : straight ? 0 : 1);
  const taken = new Set();
  const mid = path.reduce((sum, cell) => { const c = centre(cell); return { x: sum.x + c.x / path.length, z: sum.z + c.z / path.length }; }, { x: 0, z: 0 });
  return Array.from({ length: Math.min(count, path.length) }, (_, k) => {
    const wanted = (k + 0.25) * line.total / count;
    let best = -1, score = Infinity;
    line.pieces.forEach((part, i) => {
      if (taken.has(i)) return;
      const place = line.starts[i] + part.length / 2, gap = Math.min(Math.abs(place - wanted), line.total - Math.abs(place - wanted));
      const value = gap + grade(part) * 9;
      if (value < score) { score = value; best = i; }
    });
    taken.add(best);
    return { piece: best, distance: line.starts[best] + line.pieces[best].length / 2, ...platform(line.pieces[best], mid, busy, land) };
  }).sort((a, b) => a.distance - b.distance).map((stop, index) => ({ ...stop, index }));
}

// The platform stands on the free side of the rails, or else on the outside.
export function platform(part, mid, busy, land) {
  const p = part.points[SAMPLES / 2], size = Math.hypot(p.dx, p.dz), left = { x: p.dz / size, z: -p.dx / size };
  const free = (side) => { const cell = cellAt(p.x + left.x * side * CELL, p.z + left.z * side * CELL); return cell >= 0 && !busy.includes(cell) && !land.blocked.includes(cell) && !land.water.includes(cell); };
  const out = (p.x - mid.x) * left.x + (p.z - mid.z) * left.z >= 0 ? 1 : -1, side = free(out) || !free(-out) ? out : -out;
  return { cell: part.cell, x: p.x, z: p.z, nx: left.x * side, nz: left.z * side };
}
