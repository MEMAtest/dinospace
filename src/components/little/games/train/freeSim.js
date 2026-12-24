// The trains on "my own" railway. Each train remembers the run of squares it is
// lying on, as legs from one side to another. Turning back is the same run read
// the other way. Trains never share a piece of rail. Nothing here draws.
import { CELL, bit, centre, lines, neighbour, opposite, pointsAt, riseAt, SIDES, sidesOf } from './freeTrack.js';

export const MAX_TRAINS = 4;
export const CAR_GAP = 1.44;
export const ENGINE = 1.24;
export const SPEED = 1.7;
export const END = 0.3; // how far past the middle a buffer stands
export const GAP = 1.08; // closest two trains' middles of rail may come
const CLEAR = 1.1; // this much higher or lower is a different piece of rail
const SLOW = 0.45; // how fast a slow train goes, of its full speed
const LOOK = 0.55;
export const lengthOf = (cars) => ENGINE + cars * CAR_GAP;

const legLength = (a, b) => (a === null || b === null ? CELL / 2 + END : (a + 2) % 4 === b ? CELL : Math.PI * CELL / 4);
const leg = (cell, a, b) => ({ cell, a, b, length: legLength(a, b), start: 0 });
const ease = (t) => t * t * (3 - 2 * t);

// A point `d` along a leg: where it is, which way it faces, how high it is.
export function pointOn({ cell, a, b, length }, d, bridge = false) {
  const c = centre(cell), t = Math.max(0, Math.min(1, d / length));
  const y = bridge ? 0.34 * ease(Math.min(1, Math.min(t, 1 - t) * 2)) : 0;
  if (a === null || b === null) {
    // Between the open side and the buffer.
    const side = SIDES[a ?? b], from = a === null ? -END : CELL / 2, to = a === null ? CELL / 2 : -END, k = from + (to - from) * t, way = Math.sign(to - from);
    return { x: c.x + side.x * k, z: c.z + side.z * k, y, dx: side.x * way, dz: side.z * way };
  }
  const A = SIDES[a], B = SIDES[b], half = CELL / 2;
  if (opposite(a) === b) return { x: c.x + A.x * half * (1 - 2 * t), z: c.z + A.z * half * (1 - 2 * t), y, dx: B.x, dz: B.z };
  const angle = t * Math.PI / 2, cos = Math.cos(angle), sin = Math.sin(angle);
  return { x: c.x + half * (A.x + B.x - B.x * cos - A.x * sin), z: c.z + half * (A.z + B.z - B.z * cos - A.z * sin), y, dx: B.x * sin - A.x * cos, dz: B.z * sin - A.z * cos };
}

// Which way out of a square, coming in from `entry`. Null at a buffer.
export function exitFrom(board, switches, cell, entry) {
  const mask = board.mask[cell], others = sidesOf(mask & ~bit(entry));
  if (!others.length) return null;
  if (others.length === 1) return others[0];
  if (others.length === 3) return opposite(entry);
  // Points nobody has touched send a train the way it has not been for longest.
  if (!switches.pinned?.[cell]) {
    const been = switches.used?.[cell] ?? [];
    return others.reduce((best, side) => ((been[side] ?? 0) < (been[best] ?? 0) ? side : best));
  }
  const { through, branch } = pointsAt(mask), on = Boolean(switches.way[cell]);
  if (entry === branch) return through[on ? 1 : 0];
  return on ? branch : opposite(entry);
}

// `slow` holds the colours a child has slowed down.
export const newSim = () => ({ trains: [], way: {}, pinned: {}, used: {}, turns: 0, slow: {} });
export function throwPoints(sim, cell) {
  sim.way[cell] = !sim.way[cell];
  sim.pinned[cell] = true;
  return sim.way[cell];
}

const restart = (train) => { let at = 0; for (const part of train.legs) { part.start = at; at += part.length; } train.end = at; };

// Lay more legs in front until the train can reach `until`, or a buffer.
function extend(board, sim, train, until, real = true) {
  while (train.end < until) {
    const last = train.legs[train.legs.length - 1];
    if (last.b === null) break;
    const cell = neighbour(last.cell, last.b), entry = opposite(last.b);
    if (cell < 0 || !(board.mask[cell] & bit(entry))) break;
    const exit = exitFrom(board, sim, cell, entry), part = leg(cell, entry, exit);
    part.start = train.end;
    train.legs.push(part);
    train.end += part.length;
    const points = real && exit !== null && !sim.pinned[cell] && pointsAt(board.mask[cell]);
    if (points) {
      const been = sim.used[cell] ??= [];
      been[entry] = been[exit] = sim.turns += 1;
      sim.way[cell] = entry === points.branch || exit === points.branch;
    }
  }
}
function trim(train) {
  const tail = train.s - lengthOf(train.cars);
  let dropped = false;
  while (train.legs.length > 1 && train.legs[1].start <= tail) { train.legs.shift(); dropped = true; }
  if (dropped) { const shift = train.legs[0].start; train.s -= shift; restart(train); }
}
export function turnBack(train) {
  const tail = train.s - lengthOf(train.cars), total = train.end;
  flip(train);
  train.s = total - tail;
  train.v = 0;
  train.wait = 0;
  train.halted = null;
  trim(train);
}

export function at(board, train, distance) {
  let i = train.legs.length - 1;
  while (i > 0 && train.legs[i].start > distance) i -= 1;
  const part = train.legs[i];
  const along = distance - part.start, point = pointOn(part, along, board.things[part.cell] === 'bridge');
  point.y += riseAt(board, part.cell, part.a, part.b, Math.max(0, Math.min(1, along / part.length)), part.length);
  return { ...point, cell: part.cell };
}
// Points down the middle of a whole train.
export function body(board, train) {
  const long = lengthOf(train.cars), n = Math.ceil(long / 0.2);
  return Array.from({ length: n + 1 }, (_, i) => at(board, train, train.s - long * i / n));
}
const near = (points, p) => points.some((q) => (q.x - p.x) ** 2 + (q.z - p.z) ** 2 < GAP * GAP && Math.abs(q.y - p.y) < CLEAR);

// ---- putting a train down -----------------------------------------------
export const carsFor = (size) => (size >= 7 ? 2 : size >= 5 ? 1 : 0);
export const roomFor = (size) => Math.max(1, Math.floor(size / 6));

// Read the same run of rails from the other end.
function flip(train) {
  train.legs = train.legs.reverse().map((part) => ({ ...part, a: part.b, b: part.a }));
  restart(train);
}

// A train standing as near to the middle of `cell` as the rails allow.
function fit(board, sim, cell, cars, exit) {
  const sides = sidesOf(board.mask[cell]);
  if (!sides.includes(exit)) return null;
  const a = sides.includes(opposite(exit)) ? opposite(exit) : sides.find((side) => side !== exit) ?? null;
  const core = leg(cell, a, exit), long = lengthOf(cars), train = { legs: [core], s: 0, cars, v: 0, wait: 0, pause: 0, halted: null };
  restart(train);
  extend(board, sim, train, core.length / 2 + long / 2, false);
  const middle = train.end - core.length / 2; // counted from the front end
  flip(train);
  extend(board, sim, train, Math.max(long, middle + long / 2), false);
  flip(train);
  extend(board, sim, train, long, false);
  if (train.end + 1e-6 < long) return null;
  train.s = Math.max(long, Math.min(train.end, train.end - middle + long / 2));
  trim(train);
  return train;
}

// Try to set a train of one colour on the line through `cell`.
export function place(board, sim, colour, cell, exit) {
  const line = lines(board).find((cells) => cells.includes(cell));
  if (!line || line.length < 2) return null;
  const others = sim.trains.filter((train) => train.colour !== colour);
  if (others.filter((train) => train.legs.some((part) => line.includes(part.cell))).length >= roomFor(line.length)) return null;
  const taken = others.map((train) => body(board, train));
  for (let cars = carsFor(line.length); cars >= 0; cars -= 1) {
    for (const side of exit === undefined ? sidesOf(board.mask[cell]) : [exit, ...sidesOf(board.mask[cell])]) {
      const train = fit(board, sim, cell, cars, side);
      if (!train) continue;
      train.colour = colour;
      if (body(board, train).some((p) => taken.some((points) => near(points, p)))) continue;
      sim.trains = [...others, train];
      return train;
    }
  }
  return null;
}
// The longest line with the fewest trains, and somewhere free along it.
export function placeAnywhere(board, sim, colour) {
  const count = (cells) => sim.trains.filter((train) => train.colour !== colour && train.legs.some((part) => cells.includes(part.cell))).length;
  const ranked = lines(board).filter((cells) => cells.length > 1 && count(cells) < roomFor(cells.length)).sort((a, b) => count(a) - count(b) || b.length - a.length);
  for (const cells of ranked) {
    // A line with stations gets its train by one of them, so people can ride.
    const order = [...cells].sort((a, b) => a - b), middle = order.slice(order.length >> 1).concat(order.slice(0, order.length >> 1));
    for (const cell of [...order.filter((at) => board.things[at] === 'station'), ...middle]) {
      const train = place(board, sim, colour, cell);
      if (train) return train;
    }
  }
  return null;
}
export const remove = (sim, colour) => { sim.trains = sim.trains.filter((train) => train.colour !== colour); };
export const front = (board, train) => at(board, train, train.s);
export const whereIs = (train) => {
  const part = [...train.legs].reverse().find((one) => one.start <= train.s + 1e-6) ?? train.legs[0];
  return { colour: train.colour, cell: part.cell, side: part.b ?? part.a };
};
export const trainOn = (board, sim, x, z, reach = 0.9) => sim.trains.find((train) => body(board, train).some((p) => Math.hypot(p.x - x, p.z - z) < reach)) ?? null;

// The board has changed. Trains whose rails are still there carry on; the rest
// move to the nearest track. Returns the colours which had nowhere to go.
export function mend(board, sim) {
  const good = (part) => [part.a, part.b].every((side) => side === null || board.mask[part.cell] & bit(side))
    && ((part.a !== null && part.b !== null) || sidesOf(board.mask[part.cell]).length === 1);
  const lost = [];
  for (const train of [...sim.trains]) {
    // Rails laid ahead may simply be chosen again.
    const head = train.legs.findIndex((part) => train.s <= part.start + part.length + 1e-6);
    const keep = train.legs.slice(0, head < 0 ? train.legs.length : head + 1);
    if (keep.every(good)) { train.legs = keep; restart(train); continue; }
    const here = whereIs(train), cells = [here.cell, ...train.legs.map((part) => part.cell).reverse()];
    remove(sim, train.colour);
    if (!cells.some((cell) => board.mask[cell] && place(board, sim, train.colour, cell, here.side)) && !placeAnywhere(board, sim, train.colour)) lost.push(train.colour);
  }
  return lost;
}

// ---- moving ---------------------------------------------------------------
// One tick. Returns what happened: { toot: [colours], stopped: [colours] }.
export function tick(board, sim, dt, going) {
  const happened = { toot: [], stopped: [] };
  const turn = (train) => { turnBack(train); train.pause = 0.45; if (!happened.toot.includes(train.colour)) happened.toot.push(train.colour); };
  for (const train of sim.trains) {
    if (train.pause > 0) { train.pause -= dt; train.v = 0; continue; }
    const top = sim.slow?.[train.colour] ? SPEED * SLOW : SPEED;
    if (!going) train.v = Math.max(0, train.v - dt * 5);
    else train.v = train.v > top ? Math.max(top, train.v - dt * 3) : Math.min(top, train.v + dt * 1.6);
    if (!train.v) continue;
    let move = train.v * dt;
    extend(board, sim, train, train.s + move + LOOK);
    const head = train.legs.find((part) => train.s < part.start + part.length - 1e-6) ?? train.legs[train.legs.length - 1];

    // Anybody in the way?
    const ahead = [];
    const far = Math.min(train.end, train.s + move + LOOK);
    for (let d = train.s + 0.1; d < far; d += 0.15) ahead.push(at(board, train, d));
    ahead.push(at(board, train, far));
    const other = sim.trains.find((one) => one !== train && (() => { const points = body(board, one); return ahead.some((p) => near(points, p)); })());
    if (other) {
      train.v = 0;
      train.wait += dt;
      const mine = front(board, train), theirs = front(board, other);
      const facing = mine.dx * theirs.dx + mine.dz * theirs.dz < -0.3 && Math.hypot(mine.x - theirs.x, mine.z - theirs.z) < GAP + LOOK + 0.5;
      if (facing) { turn(train); turn(other); }
      // Waiting too long: go back the other way instead. The colours wait
      // different lengths of time so that two never dither together.
      else if (train.wait > 2.2 + train.colour * 0.7) turn(train);
      continue;
    }
    train.wait = 0;

    // A station makes the train stop for a moment.
    // `halts`, when given, names the only stations where trains stop by themselves.
    if (board.things[head.cell] === 'station' && train.halted !== head.cell && (!sim.halts || sim.halts.includes(head.cell))) {
      const mark = head.start + (head.a === null || head.b === null ? head.length * 0.8 : head.length * 0.82);
      if (train.s <= mark && train.s + move >= mark) {
        train.s = mark; train.v = 0; train.pause = 1.8; train.halted = head.cell;
        happened.stopped.push(train.colour);
        trim(train);
        continue;
      }
    }
    if (train.halted !== null && head.cell !== train.halted) train.halted = null;

    // The buffers: stop, and set off back the other way.
    const last = train.legs[train.legs.length - 1];
    if (train.s + move >= train.end - 1e-6 && (last.b === null || train.end < train.s + move)) {
      train.s = train.end;
      turnBack(train);
      train.pause = 0.6;
      continue;
    }
    train.s += move;
    trim(train);
  }
  return happened;
}
