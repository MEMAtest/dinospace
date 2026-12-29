// The map of the Big Railway: where the lines run, where they part and meet, and where the train stops. Pure.
// Trains go one way round (east along the south, then north, west and south again), so nobody ever has to go backwards.

// Where lines meet or part. `dir`: which way the train is going there.
const NODES = {
  west: { at: [-118, 66, 0], dir: [0.34, 0.94] },
  middle: { at: [78, 88, 0], dir: [1, 0] },
  mountain: { at: [126, -36, 0], dir: [-0.05, -1] },
  north: { at: [22, -93, 0], dir: [-1, 0] },
  mill: { at: [-66, -92, 0], dir: [-1, 0] },
  harbour: { at: [-130, -36, 0], dir: [0, 1] },
  sky: { at: [-56, -30, 11], dir: [-0.1, 1] },
};
// The lines between them, with the places they pass: [x, z, height].
const LINES = {
  south: { from: 'west', to: 'middle', by: [[-102, 83], [-78, 88], [-30, 88], [24, 88]] }, // prettier-ignore
  bay: { from: 'middle', to: 'mountain', by: [[106, 82], [124, 62], [130, 34], [130, -2]] }, // prettier-ignore
  tunnel: { from: 'mountain', to: 'north', by: [[114, -64], [90, -84], [56, -92]] }, // prettier-ignore
  peak: { from: 'mountain', to: 'north', by: [[136, -66, 5], [126, -96, 10], [96, -110, 14], [64, -108, 9.5], [40, -98, 2.5]] }, // prettier-ignore
  old: { from: 'north', to: 'mill', by: [[-20, -95]] },
  corner: { from: 'mill', to: 'harbour', by: [[-98, -86], [-121, -66]] }, // prettier-ignore
  power: { from: 'harbour', to: 'west', by: [[-129, 0], [-125, 36]] }, // prettier-ignore
  quay: { from: 'harbour', to: 'west', by: [[-140, -16], [-157, 4], [-157, 28], [-139, 48]] }, // prettier-ignore
  inner: { from: 'middle', to: 'mill', by: [[95, 79], [97, 60], [82, 44], [56, 36], [28, 32], [2, 20], [-14, -4], [-26, -28], [-37, -56], [-48, -82]] }, // prettier-ignore
  sky: { from: 'sky', to: 'sky', by: [[-58, 0, 11], [-68, 36, 11], [-52, 62, 11], [-14, 66, 11], [30, 58, 11], [62, 22, 11], [46, -34, 11], [8, -62, 11], [-34, -58, 11]] }, // prettier-ignore
};
export const LINE_IDS = Object.freeze(Object.keys(LINES));

// Every stop of the railway, and what he can do there. `part`: how far along its line the front of the train stands.
// `side`: the platform is to the right (1) or to the left (-1).
export const STOPS = Object.freeze(
  [
    { id: 'shed', line: 'south', part: 0.42, side: 1, job: null },
    { id: 'town', line: 'south', part: 0.86, side: 1, job: 'town' },
    { id: 'bridge', line: 'bay', part: 0.83, side: 1, job: 'bridge' },
    { id: 'peak', line: 'peak', part: 0.6, side: 1, job: 'cogs' },
    { id: 'steam', line: 'old', part: 0.72, side: 1, job: 'steam' },
    { id: 'signals', line: 'corner', part: 0.72, side: -1, job: 'signals' },
    { id: 'power', line: 'power', part: 0.62, side: -1, job: 'power' },
    { id: 'harbour', line: 'quay', part: 0.6, side: 1, job: 'cargo' },
    { id: 'fuel', line: 'inner', part: 0.42, side: 1, job: 'fuel' },
    { id: 'magnets', line: 'inner', part: 0.8, side: 1, job: 'magnets' },
  ].map((one) => Object.freeze(one)),
);
export const stopOf = (id) => STOPS.find((one) => one.id === id);
export const JOBS = Object.freeze(STOPS.flatMap(({ job }) => (job ? [job] : [])));
export const SKY_STOP = Object.freeze({ id: 'sky', line: 'sky', part: 0.02 });

const STEP = 0.75;
// A smooth line through the places, that leaves and arrives exactly the way its two ends point.
function drawLine({ from, to, by }) {
  const a = NODES[from],
    b = NODES[to],
    points = [a.at, ...by.map(([x, z, y = 0]) => [x, z, y]), b.at],
    far = (i, j) => Math.hypot(points[i][0] - points[j][0], points[i][1] - points[j][1]),
    last = points.length - 1,
    lean = points.map((_, i) => {
      if (i === 0 || i === last) {
        const [dx, dz] = (i ? b : a).dir,
          long = Math.hypot(dx, dz);
        return [dx / long, dz / long, 0];
      }
      const long = far(i - 1, i) + far(i, i + 1);
      return [0, 1, 2].map((n) => (points[i + 1][n] - points[i - 1][n]) / long);
    }),
    list = [];
  let s = 0;
  for (let i = 0; i < last; i += 1) {
    const long = far(i, i + 1),
      n = Math.ceil(long / STEP);
    for (let j = i ? 1 : 0; j <= n; j += 1) {
      const t = j / n,
        t2 = t * t,
        t3 = t2 * t,
        [h0, h1, h2, h3] = [2 * t3 - 3 * t2 + 1, t3 - 2 * t2 + t, 3 * t2 - 2 * t3, t3 - t2],
        [x, z, y] = [0, 1, 2].map(
          (q) => h0 * points[i][q] + h1 * long * lean[i][q] + h2 * points[i + 1][q] + h3 * long * lean[i + 1][q],
        ),
        was = list[list.length - 1];
      if (was) s += Math.hypot(x - was.x, y - was.y, z - was.z);
      list.push({ x, y: Math.max(0, y), z, s });
    }
  }
  return { list, long: s };
}
export const MAP = Object.freeze(
  Object.fromEntries(
    LINE_IDS.map((id) => [id, Object.freeze({ id, from: LINES[id].from, to: LINES[id].to, ...drawLine(LINES[id]) })]),
  ),
);
// Which lines go on from here? The first is the one that is chosen when nobody chooses.
export const onward = (line) => LINE_IDS.filter((id) => MAP[id].from === MAP[line].to);
const back = (line) => LINE_IDS.filter((id) => MAP[id].to === MAP[line].from);
export const stopAt = ({ line, part }) => MAP[line].long * part;

// A place on a line. `side` is to the right of the driver, `up` above the rails. It also says which way the line goes there.
export function spot(line, s, side = 0, up = 0, out = {}) {
  const { list, long } = MAP[line],
    d = Math.min(long, Math.max(0, s));
  let lo = 0,
    hi = list.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (list[mid].s <= d) lo = mid;
    else hi = mid;
  }
  const p = list[lo],
    q = list[hi],
    gap = q.s - p.s || 1,
    f = (d - p.s) / gap,
    flat = Math.hypot(q.x - p.x, q.z - p.z) || 1,
    dx = (q.x - p.x) / flat,
    dz = (q.z - p.z) / flat;
  out.x = p.x + (q.x - p.x) * f - dz * side;
  out.y = p.y + (q.y - p.y) * f + up;
  out.z = p.z + (q.z - p.z) * f + dx * side;
  out.dx = dx;
  out.dz = dz;
  out.climb = Math.atan2(q.y - p.y, flat);
  return out;
}

// ---- the train on its way ---------------------------------------------------------------------------------------------
// `trail`: the lines under it, the newest first. `s`: how far its front is along the first of them.
export const startAt = (stop) => {
  const line = stop.line;
  return { trail: [line, back(line)[0]], s: stopAt(stop) };
};
// Moves the front on by `d`. `choose(lines)` says which line it takes where they part.
export function goOn(way, d, choose = (lines) => lines[0]) {
  let { trail, s } = way;
  s += d;
  while (s > MAP[trail[0]].long) {
    s -= MAP[trail[0]].long;
    const next = onward(trail[0]);
    trail = [next.length > 1 ? (next.find((id) => id === choose(next)) ?? next[0]) : next[0], ...trail].slice(0, 5);
  }
  return { trail, s };
}
// A place `behind` the front of the train, back over the lines it came along.
export function behind(way, far, side = 0, up = 0, out = {}) {
  let i = 0,
    s = way.s - far;
  while (s < 0 && i < way.trail.length - 1) {
    i += 1;
    s += MAP[way.trail[i]].long;
  }
  out.line = way.trail[i];
  out.s = s;
  return spot(out.line, s, side, up, out);
}
// The next stop on this line, and how far it is. Nothing when the line ends first.
export function nextStop({ trail: [line], s }, only = null) {
  const list = line === 'sky' ? [SKY_STOP] : STOPS.filter((one) => one.line === line && (!only || one.id === only)),
    ahead = list.map((stop) => ({ stop, far: stopAt(stop) - s })).filter(({ far }) => far > 0.01);
  return ahead.sort((a, b) => a.far - b.far)[0] ?? null;
}
// How far it is to the next place where he can choose, and between what.
export function nextFork({ trail: [line], s }) {
  const lines = onward(line);
  return lines.length > 1 ? { lines, far: MAP[line].long - s } : null;
}
// The shortest way from here to a stop: the lines it takes, one after the other, and how far that is.
export function routeTo({ trail: [line], s }, id) {
  const goal = stopOf(id),
    there = stopAt(goal);
  if (goal.line === line && there > s + 0.01) return { lines: [], far: there - s };
  const best = new Map(),
    open = onward(line).map((next) => ({ lines: [next], far: MAP[line].long - s }));
  while (open.length) {
    open.sort((a, b) => a.far - b.far);
    const one = open.shift(),
      at = one.lines[one.lines.length - 1];
    if (at === goal.line) return { lines: one.lines, far: one.far + there };
    if (best.has(at)) continue;
    best.set(at, one.far);
    onward(at).forEach((next) => open.push({ lines: [...one.lines, next], far: one.far + MAP[at].long }));
  }
  return null;
}
// What he can reach down each way before the lines meet again: the pictures on the arrows.
export function lookAhead(line, many = 2) {
  const out = STOPS.filter((one) => one.line === line)
    .sort((a, b) => a.part - b.part)
    .map(({ id }) => id);
  let at = line;
  for (let i = 0; out.length < many && i < 4; i += 1) {
    [at] = onward(at);
    STOPS.filter((one) => one.line === at).forEach(({ id }) => out.push(id));
  }
  return out.slice(0, many);
}
// Which of these lines goes to the left, and which to the right?
export function sides(lines) {
  const [a] = lines,
    far = 22,
    { x, z, dx, dz } = spot(a, 0),
    right = (id) => {
      const p = spot(id, far);
      return (p.x - x) * -dz + (p.z - z) * dx;
    };
  return [...lines].sort((p, q) => right(p) - right(q));
}

// ---- the lie of the land ----------------------------------------------------------------------------------------------
export const SEA = -1.7;
export const LAKE = Object.freeze({ x: -13, z: -3, r: 19 });
export const PEAK = Object.freeze({ x: 94, z: -72, r: 50, high: 36 });
// The waterfall runs from the mountain down to the lake.
export const RIVER = Object.freeze([[62, -50], [42, -34], [20, -22], [0, -10]]); // prettier-ignore
// Where the line runs on a bridge or in a tunnel: [line, from, to].
export const BRIDGES = Object.freeze([
  { id: 'bay', line: 'bay', from: 62, to: 108, kind: 'hanging' },
  { id: 'lake', line: 'inner', from: 158, to: 206, kind: 'arch' },
  { id: 'falls', line: 'peak', from: 122, to: 152, kind: 'viaduct' },
]);
export const TUNNEL = Object.freeze({ line: 'tunnel', from: 16, to: 78 });
const within = (list, line, s, more = 0) => list.find((one) => one.line === line && s > one.from - more && s < one.to + more);
export const bridgeAt = (line, s, more = 0) => within(BRIDGES, line, s, more) ?? null;
export const inTunnel = (line, s, more = 0) => Boolean(within([TUNNEL], line, s, more));
