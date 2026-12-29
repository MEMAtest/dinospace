// Where a marble goes, and exactly where it is at every moment. The whole trip
// is worked out before the marble is let go: a list of short pieces, each with
// its own simple movement. The picture only asks "where is it now?", so the
// trip is the same on a fast tablet and a slow one, and it always ends.
import { carries, cellAt, cellOf, colOf, inside, laneAt, xOf, yOf } from './board.js';

export const GRAVITY = 7.5;
export const RADIUS = 0.125;
// How far in front of the wall a marble rolls.
export const FRONT = 0.33;
export const FUNNEL_FRONT = 0.46;
// A slope, measured from the middle of its square: the height of its two ends,
// where it starts, where the marble drops off, and the bumper it taps.
export const SLOPE = Object.freeze({ high: 0.02, low: -0.32, start: -0.46, end: 0.15, bumper: 0.3 });
export const RING = 0.33;
export const ORBIT = 0.31;
const RING_PATH = RING - 0.03 - RADIUS;
const TOP_SPEED = 2.1, ROCKET = 3.6, GAP = 0.85, BOUNCES = 2;
// How far up a balloon carries a marble, how long that takes, and how far a cannon shoots.
export const RISE = 2;
export const riseTime = (rows) => 0.35 + rows * 0.75;
export const riseAt = (u) => u * u * (3 - 2 * u);
export const FUSE = 0.62;
const SHOTS = [4, 3, 2, 1];
export const baseOf = (size) => yOf(size, size.rows - 1) - 0.5;
export const topOf = (size) => yOf(size, 0) + 0.5;
// The marble waits above the wall, and lands in a cup or on the cushions.
export const startOf = (size) => topOf(size) + 0.24;
export const cupRest = (size) => baseOf(size) - 0.42;
export const floorRest = (size) => baseOf(size) - 0.36;
export const footOf = (size) => baseOf(size) - 0.8;
const CUP_SPOTS = [[0, 0, 0.02], [0.13, 0.03, -0.1], [-0.13, 0.04, -0.08], [0.1, 0.17, 0.06], [-0.1, 0.19, 0.02]];

const mix = (a, b, t) => a + (b - a) * t;
export const slopeAt = (lane, s) => mix(SLOPE.high, SLOPE.low, (s - SLOPE.start) / (lane.n - 1 + SLOPE.end - SLOPE.start));

// Through the air: up by `rise`, over, and down on to a point. `via` is the
// bumper it touches on the way. `out` lets it pass in front of other parts.
function flight(from, to, { rise = 0, via = null, viaTime = 0, out = 0 } = {}) {
  const up = Math.max(rise, to[1] - from[1] + 0.02, 0), kick = Math.sqrt(2 * GRAVITY * up);
  const dur = kick / GRAVITY + Math.sqrt(2 * Math.max(0.004, from[1] + up - to[1]) / GRAVITY), touch = Math.min(viaTime, dur * 0.6);
  return {
    dur, touch,
    at: (t) => {
      const u = t / dur, x = via === null ? mix(from[0], to[0], u) : t < touch ? mix(from[0], via, t / touch) : mix(via, to[0], (t - touch) / (dur - touch));
      return [x, t >= dur ? to[1] : from[1] + kick * t - GRAVITY * t * t / 2, mix(from[2], to[2], u) + out * Math.sin(Math.PI * u)];
    },
  };
}

// Along a slope: quicker and quicker, up to a friendly top speed.
function rolling(from, to, speed, pull) {
  const far = Math.max(0, to - from), top = Math.max(speed, TOP_SPEED), rush = (top - speed) / pull, during = speed * rush + pull * rush * rush / 2;
  const dur = during >= far ? (Math.sqrt(speed * speed + 2 * pull * far) - speed) / pull : rush + (far - during) / top;
  const along = (t) => (t < rush ? speed * t + pull * t * t / 2 : during + top * (t - rush));
  const when = (s) => { const d = s - from; return d <= 0 ? 0 : during >= d ? (Math.sqrt(speed * speed + 2 * pull * d) - speed) / pull : rush + (d - during) / top; };
  return { dur, at: (t) => Math.min(to, from + along(t)), when, exit: Math.min(top, speed + pull * Math.min(dur, rush)) };
}

function follow(wall, parts, splits, fill) {
  const { size } = wall, steps = [], events = [], visits = {};
  let clock = 0, end = null;
  const step = (dur, at) => { steps.push({ from: clock, dur, at }); clock += dur; };
  const tell = (type, more = {}, later = 0) => events.push({ t: clock + later, type, ...more });
  const splitSide = (cell, dir) => { splits[cell] = (splits[cell] ?? 0) + 1; return splits[cell] % 2 ? dir : -dir; };
  let at = [xOf(size, wall.start), startOf(size), FRONT], col = wall.start, row = 0, leap = {}, last = -1;
  const fly = (to) => { const air = flight(at, to, leap); if (leap.via !== undefined && leap.via !== null) tell('tok', { cell: last }, air.touch); step(air.dur, air.at); at = to; leap = {}; };
  { const [x, y, z] = at; step(0.34, (t) => [x, y + 0.05 * Math.sin(Math.PI * Math.min(1, t / 0.34)), z]); }

  while (!end) {
    const left = row;
    while (row < size.rows && !parts[cellOf(size, row, col)]) row += 1;
    const x0 = xOf(size, col);
    if (row >= size.rows) {
      const cup = wall.cups.findIndex((one) => one.col === col);
      if (cup >= 0) {
        const spot = CUP_SPOTS[Math.min(fill[cup] ?? 0, CUP_SPOTS.length - 1)], y = cupRest(size) + spot[1], x = x0 + spot[0], z = FRONT + spot[2];
        fill[cup] = (fill[cup] ?? 0) + 1;
        fly([x, y, z]);
        tell('cup', { cup, col });
        step(0.34, (t) => [x, y + 0.13 * Math.sin(Math.PI * Math.min(1, t / 0.34)), z]);
      } else {
        const y = floorRest(size), x = x0;
        fly([x, y, FRONT + 0.06]);
        tell('plop', { col });
        // Two soft bounces on the cushion, then it rolls a little way and rests.
        step(0.62, (t) => { const u = Math.min(1, t / 0.62); return [x + 0.12 * u, y + 0.36 * 4 * u * (1 - u), FRONT + 0.06]; });
        step(0.4, (t) => { const u = Math.min(1, t / 0.4); return [x + 0.12 + 0.07 * u, y + 0.13 * 4 * u * (1 - u), FRONT + 0.06]; });
        step(0.5, (t) => { const u = Math.min(1, t / 0.5); return [x + 0.19 + 0.05 * Math.sin(u * Math.PI / 2), y, FRONT + 0.06]; });
      }
      end = { type: cup >= 0 ? 'cup' : 'floor', col, cup, from: left };
      break;
    }

    const cell = cellOf(size, row, col), here = parts[cell], { kind, dir } = here, y0 = yOf(size, row);
    last = cell;
    if (carries(here)) {
      const lane = laneAt(size, parts, cell), k = Math.abs(col - lane.first), lead = (at[0] - x0) * dir;
      const land = kind === 'loop' || kind === 'boost' ? -0.36 : col === lane.last ? (lead <= -0.1 ? Math.max(lead, -0.34) : -0.2) : Math.min(0.3, Math.max(-0.3, lead * 0.6));
      const xs = (s) => xOf(size, lane.first) + dir * s, ys = (s) => y0 + slopeAt(lane, s) + RADIUS;
      let s = k + land, speed = lead > 0 && leap.via == null ? 1 : 0.6;
      if (kind === 'loop') leap.out = 0.3;
      fly([xs(s), ys(s), FRONT]);
      tell('land', { cell });
      const stop = lane.n - 1 + SLOPE.end, pull = Math.max(0.9, GRAVITY * 0.6 * (SLOPE.high - SLOPE.low) / (stop - SLOPE.start));
      let hop = 0.06;
      const dark = new Set();
      const roll = (to) => {
        const go = rolling(s, to, speed, pull), high = hop, land0 = Math.min(0.22, go.dur);
        for (let i = 0; i < lane.n; i += 1) {
          const one = cellOf(size, row, lane.first + dir * i);
          if (parts[one].kind === 'tunnel' && i >= s - 0.3 && i < to && !dark.has(one)) { dark.add(one); tell('tunnel', { cell: one, dir }, go.when(i - 0.3)); }
          if (parts[one].kind !== 'music' || i + 0.5 <= s || i - 0.3 >= to) continue;
          tell('tune', { cell: one, dir, col: colOf(size, one) }, go.when(i - 0.3));
          for (let bar = 0; bar < 3; bar += 1) { const w = i - 0.3 + bar * 0.3; if (w >= s - 0.01 && w <= to + 0.01) tell('bar', { cell: one, bar: dir > 0 ? bar : 2 - bar }, go.when(w)); }
        }
        step(go.dur, (t) => { const w = go.at(t), b = t / land0; return [xs(w), ys(w) + (b < 1 ? high * 4 * b * (1 - b) : 0), FRONT]; });
        s = to; speed = go.exit; hop = 0;
      };
      for (let i = k; i < lane.n; i += 1) {
        const one = cellOf(size, row, lane.first + dir * i);
        if (parts[one].kind === 'boost') { roll(i - 0.12); tell('boost', { cell: one, dir }); speed = ROCKET; continue; }
        if (parts[one].kind !== 'loop') continue;
        roll(i);
        // Round the loop: slower over the top, back to full speed at the foot.
        const quick = Math.max(speed, 1.7), dur = 2 * Math.PI * RING_PATH * 1.32 / quick, cx = xs(i), cy = ys(i) + RING_PATH;
        tell('loop', { cell: one, dur });
        step(dur, (t) => { const u = Math.min(1, t / dur), a = 2 * Math.PI * u + 0.32 * Math.sin(2 * Math.PI * u); return [cx + dir * RING_PATH * Math.sin(a), cy - RING_PATH * Math.cos(a), FRONT + 0.05 * Math.sin(a)]; });
        speed = quick;
      }
      roll(stop);
      at = [xs(stop), ys(stop), FRONT];
      col = lane.last; row += 1; last = cellOf(size, lane.row, col);
      leap = { via: xOf(size, col) + dir * SLOPE.bumper, viaTime: (SLOPE.bumper - SLOPE.end) / speed };
    } else if (kind === 'bell') {
      const side = at[0] - x0 > 0.02 ? 1 : at[0] - x0 < -0.02 ? -1 : cell % 2 ? 1 : -1;
      fly([x0 + side * 0.06, y0 + 0.33, FRONT]);
      tell('bell', { cell, side });
      leap = { rise: 0.15, via: x0 + side * 0.38, viaTime: 0.36, out: 0.12 };
      row += 1;
    } else if (kind === 'funnel') {
      const side = at[0] >= x0 ? 1 : -1, wide = 0.25, high = y0 + 0.34, low = y0 - 0.06, dur = 1.55;
      fly([x0 + side * wide, high, FUNNEL_FRONT]);
      tell('swirl', { cell, dur });
      step(dur, (t) => { const u = Math.min(1, t / dur), r = wide * (1 - u ** 1.7), a = 2 * Math.PI * 2.5 * u ** 1.25; return [x0 + side * r * Math.cos(a), mix(high, low, u ** 1.5), FUNNEL_FRONT + r * Math.sin(a)]; });
      at = [x0, low, FUNNEL_FRONT];
      row += 1;
    } else if (kind === 'bouncer') {
      visits[cell] = (visits[cell] ?? 0) + 1;
      const y = y0 - 0.06;
      fly([x0, y, FRONT]);
      tell('bounce', { cell, tired: visits[cell] > BOUNCES });
      step(0.17, (t) => [x0, y - 0.09 * Math.sin(Math.PI * Math.min(1, t / 0.17)), FRONT]);
      // A spring gets tired, so two of them can never play catch for ever.
      if (visits[cell] > BOUNCES) { leap = { rise: 0.2, out: 0.5 }; row += 1; } else {
        const to = [2, 1].map((n) => col + dir * n).find((c) => inside(size, row, c)) ?? col;
        leap = { rise: 1.2, out: to === col ? 0.2 : 0.55 };
        col = to;
      }
    } else if (kind === 'balloon') {
      visits[cell] = (visits[cell] ?? 0) + 1;
      const tired = visits[cell] > BOUNCES, rows = tired ? 0 : Math.min(RISE, row), dur = riseTime(rows), y = y0 - 0.2;
      fly([x0, y, FRONT + 0.1]);
      tell('balloon', { cell, dur, rows, tired });
      // It gets tired as well, so a marble cannot go up and down for ever.
      if (!rows) { step(0.3, () => [x0, y, FRONT + 0.1]); at = [x0, y, FRONT + 0.1]; } else {
        const out = (u) => FRONT + 0.1 + 0.45 * riseAt(Math.min(1, u * 4)), spot = (t) => { const u = Math.min(1, t / dur); return [x0 + 0.05 * Math.sin(u * 2 * Math.PI), y + (rows + 0.55) * riseAt(u), out(u)]; };
        step(dur, spot);
        at = spot(dur);
        row -= rows;
      }
      // At the edge of the wall there is only one side to let it go.
      const side = inside(size, 0, col + dir) ? dir : -dir;
      if (!tired) { col += side; leap = { rise: 0.12, out: 0.2 }; } else { row += 1; leap = { rise: 0.1, out: 0.45 }; }
    } else if (kind === 'cannon') {
      visits[cell] = (visits[cell] ?? 0) + 1;
      const tired = visits[cell] > BOUNCES, y = y0 + 0.06;
      fly([x0 - dir * 0.05, y, FRONT]);
      tell('cannon', { cell, tired });
      step(FUSE, (t) => { const u = Math.min(1, t / FUSE); return [x0 - dir * (0.05 + 0.1 * u), y - 0.13 * u, FRONT]; });
      at = [x0 - dir * 0.15, y - 0.13, FRONT];
      if (tired) { leap = { rise: 0.2, out: 0.5 }; row += 1; } else {
        // Shot against the frame, it bounces back beside the cannon.
        const to = SHOTS.map((n) => col + dir * n).find((c) => inside(size, row, c)) ?? col - dir, back = (to - col) * dir < 0;
        tell('boom', { cell, dir });
        leap = { rise: 1.15, out: 0.6, ...(back ? { via: x0 + dir * 0.36, viaTime: 0.3 } : {}) };
        col = to;
      }
    } else if (kind === 'wheel') {
      const dur = 0.8;
      fly([x0, y0 + ORBIT, FRONT]);
      tell('wheel', { cell, dir, dur });
      const spot = (t) => { const a = Math.PI / 2 - 1.92 * Math.min(1, t / dur) ** 1.5; return [x0 + dir * ORBIT * Math.cos(a), y0 + ORBIT * Math.sin(a), FRONT]; };
      step(dur, spot);
      at = spot(dur);
      row += 1;
      if (inside(size, 0, col + dir)) { col += dir; leap = { out: 0.3 }; }
    } else {
      const side = splitSide(cell, dir), dur = 0.36;
      fly([x0, y0 + 0.36, FRONT]);
      tell('split', { cell, side });
      step(dur, (t) => { const u = Math.min(1, t / dur) ** 1.6; return [x0 + side * 0.36 * u, y0 + mix(0.36, -0.02, u), FRONT]; });
      at = [x0 + side * 0.36, y0 - 0.02, FRONT];
      row += 1;
      if (inside(size, 0, col + side)) { col += side; leap = { out: 0.3 }; }
    }
  }
  const run = { steps, events, end, dur: clock };
  // Stars are taken as the marble passes through their square.
  if (wall.stars.length) {
    const wanted = new Set(wall.stars);
    for (let t = 0; t <= clock && wanted.size; t += 0.02) { const [x, y] = placeAt(run, t), one = cellAt(size, x, y); if (wanted.delete(one)) events.push({ t, type: 'star', cell: one }); }
  }
  events.sort((a, b) => a.t - b.t);
  return run;
}

export function placeAt(run, t) {
  const { steps } = run;
  let low = 0, high = steps.length - 1;
  while (low < high) { const mid = (low + high + 1) >> 1; if (steps[mid].from <= t) low = mid; else high = mid - 1; }
  const one = steps[low];
  return one.at(Math.min(one.dur, Math.max(0, t - one.from)));
}

// Let some marbles go, one after another.
export function simulate(wall, parts, marbles = 1) {
  const splits = {}, fill = {};
  return Array.from({ length: marbles }, (_, i) => ({ ...follow(wall, parts, splits, fill), wait: i * GAP }));
}

// The squares a marble visits, in order, for the dotted line and for the wand.
export function trail(size, run, every = 0.16) {
  const points = [];
  let before = null;
  for (let t = 0.34; t <= run.dur; t += 0.012) {
    const p = placeAt(run, t);
    if (!before || Math.hypot(p[0] - before[0], p[1] - before[1]) >= every) { points.push(p); before = p; }
    if (run.events.some((e) => ['cup', 'plop'].includes(e.type) && e.t <= t)) break;
  }
  return points;
}
export function visited(size, run) {
  const cells = [], seen = new Set();
  for (let t = 0; t <= run.dur; t += 0.02) { const [x, y] = placeAt(run, t), cell = cellAt(size, x, y); if (cell >= 0 && !seen.has(cell)) { seen.add(cell); cells.push(cell); } }
  return cells;
}
