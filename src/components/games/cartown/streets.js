// The streets of Car Town: where they run, where they meet and where he can stop. Pure.
// Everybody drives on the left. Seen from above, x goes east and z goes south.
export const LANE = 1.9; // from the middle of the street to the middle of a lane
export const HALF = 4; // half of a street, up to the kerb
export const BAY = 8.4; // from the middle of the street to where a car stands at a stop
export const REACH = 15; // so long before and after a stop it leaves the street

// Where streets meet. `kind`: a roundabout (ring), traffic lights, or an open corner.
export const NODES = Object.freeze({
  north: { x: -20, z: -62, r: 7.5, kind: 'open' },
  hill: { x: 46, z: -60, r: 7.5, kind: 'open' },
  sea: { x: -90, z: 2, r: 7.5, kind: 'open' },
  fountain: { x: -22, z: 0, r: 12, kind: 'ring' },
  market: { x: 44, z: 2, r: 8, kind: 'lights' },
  east: { x: 102, z: 8, r: 7.5, kind: 'open' },
  school: { x: -20, z: 64, r: 8, kind: 'lights' },
  park: { x: 46, z: 64, r: 12, kind: 'ring' },
});
const STREETS = {
  top: { a: 'north', b: 'hill' },
  beach: { a: 'sea', b: 'north', by: [[-92, -34], [-84, -60], [-58, -66]] }, // prettier-ignore
  woods: { a: 'hill', b: 'east', by: [[78, -62], [100, -54], [104, -26]] }, // prettier-ignore
  west: { a: 'sea', b: 'fountain' },
  main: { a: 'fountain', b: 'market' },
  mid: { a: 'market', b: 'east' },
  farm: { a: 'sea', b: 'school', by: [[-91, 38], [-82, 62], [-56, 66]] }, // prettier-ignore
  lake: { a: 'east', b: 'park', by: [[104, 40], [98, 62], [76, 66]] }, // prettier-ignore
  low: { a: 'school', b: 'park' },
  duck: { a: 'north', b: 'fountain' },
  oak: { a: 'fountain', b: 'school' },
  shop: { a: 'hill', b: 'market' },
  rose: { a: 'market', b: 'park' },
};
export const STREET_IDS = Object.freeze(Object.keys(STREETS));

// Every stop, with what there is to do. `part`: how far along the street from a to b. `side`: to the right (1) or the left (-1) of it.
export const STOPS = Object.freeze(
  [
    { id: 'garage', street: 'west', part: 0.5, side: -1, job: 'engine' },
    { id: 'fuel', street: 'top', part: 0.5, side: 1, job: 'energy' },
    { id: 'wash', street: 'main', part: 0.5, side: 1, job: 'wash' },
    { id: 'tyres', street: 'mid', part: 0.5, side: -1, job: 'tyres' },
    { id: 'signs', street: 'low', part: 0.5, side: -1, job: 'signs' },
    { id: 'digger', street: 'farm', part: 0.52, side: -1, job: 'digger' },
    { id: 'bus', street: 'woods', part: 0.5, side: 1, job: 'bus' },
    { id: 'ramp', street: 'lake', part: 0.5, side: 1, job: 'ramp' },
    { id: 'parking', street: 'oak', part: 0.5, side: 1, job: 'parking' },
    { id: 'beach', street: 'beach', part: 0.36, side: -1, job: null },
  ].map((one) => Object.freeze(one)),
);
export const stopOf = (id) => STOPS.find((one) => one.id === id);
export const JOBS = Object.freeze(STOPS.flatMap(({ job }) => (job ? [job] : [])));
// Where somebody may want to walk over the street.
export const ZEBRAS = Object.freeze([
  { id: 'duck', street: 'duck', part: 0.5 },
  { id: 'shop', street: 'shop', part: 0.5 },
  { id: 'rose', street: 'rose', part: 0.5 },
]);

// ---- lines made of short steps ------------------------------------------------------------------------------------------
function soft(points, times = 4) {
  let list = points;
  for (let go = 0; go < times && list.length > 2; go += 1)
    list = [
      list[0],
      ...list.slice(0, -1).flatMap(([ax, az], i) => {
        const [bx, bz] = list[i + 1];
        return [[ax * 0.75 + bx * 0.25, az * 0.75 + bz * 0.25], [ax * 0.25 + bx * 0.75, az * 0.25 + bz * 0.75]]; // prettier-ignore
      }),
      list[list.length - 1],
    ];
  return list;
}
function measure(points, step = 1) {
  const marks = [0];
  for (let i = 1; i < points.length; i += 1)
    marks.push(marks[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  const long = marks[marks.length - 1],
    n = Math.max(2, Math.round(long / step)),
    list = [];
  let at = 0;
  for (let i = 0; i <= n; i += 1) {
    const s = (i / n) * long;
    while (at < points.length - 2 && marks[at + 1] < s) at += 1;
    const f = (s - marks[at]) / (marks[at + 1] - marks[at] || 1);
    list.push([points[at][0] + (points[at + 1][0] - points[at][0]) * f, points[at][1] + (points[at + 1][1] - points[at][1]) * f]);
  }
  return { list, long };
}
const place = ({ list, long }, s, side = 0, out = {}) => {
  const n = list.length - 1,
    d = (Math.min(long, Math.max(0, s)) / long) * n,
    i = Math.min(n - 1, Math.floor(d)),
    f = d - i,
    [ax, az] = list[i],
    [bx, bz] = list[i + 1],
    // The way it goes is taken from a little further away, so that a car turns smoothly.
    [px, pz] = list[Math.max(0, i - 1)],
    [qx, qz] = list[Math.min(n, i + 2)],
    far = Math.hypot(qx - px, qz - pz) || 1;
  out.dx = (qx - px) / far;
  out.dz = (qz - pz) / far;
  out.x = ax + (bx - ax) * f - out.dz * side;
  out.z = az + (bz - az) * f + out.dx * side;
  return out;
};
// The middle of each street, between its two corners.
export const MIDDLE = Object.freeze(
  Object.fromEntries(
    STREET_IDS.map((id) => {
      const { a, b, by = [] } = STREETS[id],
        A = NODES[a],
        B = NODES[b],
        whole = measure(soft([[A.x, A.z], ...by, [B.x, B.z]])),
        cut = [];
      for (let s = A.r; s <= whole.long - B.r; s += 0.5) {
        const { x, z } = place(whole, s);
        cut.push([x, z]);
      }
      return [id, { id, a, b, ...measure(cut) }];
    }),
  ),
);
export const onStreet = (id, s, side = 0, out = {}) => place(MIDDLE[id], s, side, out);

// ---- the lanes, and the ways over each corner ----------------------------------------------------------------------------
// `top+` goes from a to b, `top-` goes back. `top+>shop+` leads from one lane to the next.
export const LEGS = {};
STREET_IDS.forEach((id) => {
  const { list, long, a, b } = MIDDLE[id];
  for (const dir of [1, -1]) {
    const points = list.map((_, i) => {
      const { x, z } = place({ list, long }, (i / (list.length - 1)) * long, -LANE * dir);
      return [x, z];
    });
    if (dir < 0) points.reverse();
    LEGS[`${id}${dir > 0 ? '+' : '-'}`] = { kind: 'street', street: id, dir, from: dir > 0 ? a : b, to: dir > 0 ? b : a, ...measure(points) }; // prettier-ignore
  }
});
const LANES = Object.keys(LEGS);
const curve = (p, q, bend) => {
  // A soft way from the end of one lane to the start of the next.
  const h = Math.hypot(q.x - p.x, q.z - p.z) * bend;
  return Array.from({ length: 17 }, (_, i) => {
    const t = i / 16,
      u = 1 - t,
      [a, b, c, d] = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
    return [
      a * p.x + b * (p.x + p.dx * h) + c * (q.x - q.dx * h) + d * q.x,
      a * p.z + b * (p.z + p.dz * h) + c * (q.z - q.dz * h) + d * q.z,
    ];
  });
};
export const RING = 7.4; // from the middle of a roundabout to where a car drives round it
const TAU = Math.PI * 2;
function round(node, p, q) {
  // On paper z goes down, so an angle that grows turns with the clock, and so do the cars.
  const { x, z } = node,
    a = Math.atan2(p.z - z, p.x - x) + 0.34;
  let b = Math.atan2(q.z - z, q.x - x) - 0.34;
  while (b < a + 0.1) b += TAU;
  const n = Math.ceil((b - a) / 0.16),
    ring = Array.from({ length: n + 1 }, (_, i) => {
      const t = a + ((b - a) * i) / n;
      return [x + Math.cos(t) * RING, z + Math.sin(t) * RING];
    });
  return soft([[p.x, p.z], ...ring, [q.x, q.z]], 2);
}
LANES.forEach((one) =>
  LANES.forEach((two) => {
    const A = LEGS[one],
      B = LEGS[two];
    // Never back the way he came.
    if (A.to !== B.from || A.street === B.street) return;
    const node = NODES[A.to],
      p = place(A, A.long),
      q = place(B, 0),
      cross = p.dx * q.dz - p.dz * q.dx,
      ahead = p.dx * q.dx + p.dz * q.dz,
      turn = ahead > 0.6 ? 0 : cross > 0 ? 1 : -1;
    LEGS[`${one}>${two}`] = { kind: 'turn', node: A.to, turn, next: two, ...measure(node.kind === 'ring' ? round(node, p, q) : curve(p, q, turn ? 0.42 : 0.33)) }; // prettier-ignore
  }),
);
Object.entries(LEGS).forEach(([id, leg]) => {
  leg.id = id;
  leg.ways = leg.kind === 'turn' ? [leg.next] : Object.keys(LEGS).filter((other) => other.startsWith(`${id}>`));
  Object.freeze(leg);
});
Object.freeze(LEGS);
// From left to right: the lanes that he can take at the end of this one.
export const choices = (leg) =>
  LEGS[leg].kind === 'turn'
    ? []
    : LEGS[leg].ways.map((id) => ({ lane: LEGS[id].next, turn: LEGS[id].turn, by: id })).sort((a, b) => a.turn - b.turn);

// ---- stops ----------------------------------------------------------------------------------------------------------------
// Where a stop is on a lane, in the way that lane goes.
export const stopAt = (stop, leg) => {
  const { street, dir, long } = LEGS[leg];
  if (street !== stop.street) return null;
  return dir > 0 ? long * stop.part : long * (1 - stop.part);
};
const smooth = (t) => t * t * (3 - 2 * t);
// How far to the side of its lane a car is that pulls in at this stop. 0 further away.
export function pull(stop, leg, s) {
  const there = stop && stopAt(stop, leg);
  if (there === null || there === undefined || !stop) return 0;
  const far = Math.abs(s - there),
    much = far < 4.6 ? 1 : far > REACH ? 0 : smooth(1 - (far - 4.6) / (REACH - 4.6));
  return much * (stop.side * LEGS[leg].dir * BAY + LANE);
}
// Does he have to drive over the lane of those who come from the front?
export const crosses = (stop, leg) => stop.side * LEGS[leg].dir > 0;
export const inZone = (stop, leg, s) => {
  const there = stopAt(stop, leg);
  return there !== null && Math.abs(s - there) < REACH + 3;
};
// A place on the way: `stop` is the one where he pulls in or out, if there is one.
const beside = {};
export function spot(leg, s, stop = null, side = 0, out = {}) {
  const line = LEGS[leg],
    off = pull(stop, leg, s);
  place(line, s, side + off, out);
  if (!off) return out;
  place(line, s + 0.8, side + pull(stop, leg, s + 0.8), beside);
  const far = Math.hypot(beside.x - out.x, beside.z - out.z) || 1;
  out.dx = (beside.x - out.x) / far;
  out.dz = (beside.z - out.z) / far;
  return out;
}

// ---- on the way -----------------------------------------------------------------------------------------------------------
// `trail`: the lanes under it, the newest first. `s`: how far its front is along the first of them.
export function startAt(stop, dir = stop.side < 0 ? 1 : -1) {
  const leg = `${stop.street}${dir > 0 ? '+' : '-'}`,
    before = Object.keys(LEGS).find((id) => id.endsWith(`>${leg}`));
  return { trail: [leg, before], s: stopAt(stop, leg) };
}
export function goOn(way, d, choose = (list) => list[0].lane) {
  let { trail, s } = way;
  s += d;
  while (s > LEGS[trail[0]].long) {
    s -= LEGS[trail[0]].long;
    const now = LEGS[trail[0]];
    let next = now.next;
    if (now.kind === 'street') {
      const list = choices(now.id),
        lane = choose(list, now.id);
      next = (list.find((one) => one.lane === lane) ?? list[0]).by;
    }
    trail = [next, ...trail].slice(0, 5);
  }
  return { trail, s };
}
export function behind(way, far, stop = null, side = 0, out = {}) {
  let i = 0,
    s = way.s - far;
  while (s < 0 && i < way.trail.length - 1) {
    i += 1;
    s += LEGS[way.trail[i]].long;
  }
  out.leg = way.trail[i];
  out.s = s;
  return spot(out.leg, s, stop, side, out);
}
// The next stop on this street, and how far it is.
export function nextStop({ trail: [leg], s }, only = null) {
  if (LEGS[leg].kind === 'turn') return null;
  return (
    STOPS.filter((one) => one.street === LEGS[leg].street && (!only || one.id === only))
      .map((stop) => ({ stop, far: stopAt(stop, leg) - s }))
      .filter(({ far }) => far > 0.01)
      .sort((a, b) => a.far - b.far)[0] ?? null
  );
}
export const nextZebra = ({ trail: [leg], s }) => {
  const line = LEGS[leg],
    one = line.kind === 'street' && ZEBRAS.find(({ street }) => street === line.street);
  // He waits a little before the stripes.
  const far = one ? line.long * (line.dir > 0 ? one.part : 1 - one.part) - 4.4 - s : -1;
  return far > -0.4 ? { zebra: one, far: Math.max(0, far) } : null;
};
// The shortest way from here to a stop: the lanes he takes, one after the other, and how far that is.
export function routeTo({ trail: [leg], s }, id) {
  const stop = stopOf(id),
    here = stopAt(stop, leg);
  if (LEGS[leg].kind === 'street' && here !== null && here > s + 0.01) return { lanes: [], far: here - s };
  const best = new Set(),
    open =
      LEGS[leg].kind === 'turn'
        ? [{ lanes: [LEGS[leg].next], far: LEGS[leg].long - s }]
        : choices(leg).map(({ lane, by }) => ({ lanes: [lane], far: LEGS[leg].long - s + LEGS[by].long }));
  while (open.length) {
    open.sort((a, b) => a.far - b.far);
    const one = open.shift(),
      at = one.lanes[one.lanes.length - 1],
      there = stopAt(stop, at);
    if (there !== null) return { lanes: one.lanes, far: one.far + there };
    if (best.has(at)) continue;
    best.add(at);
    choices(at).forEach(({ lane, by }) =>
      open.push({ lanes: [...one.lanes, lane], far: one.far + LEGS[at].long + LEGS[by].long }),
    );
  }
  return null;
}
// What he comes to when he turns into this lane: the pictures on the arrows.
export function lookAhead(lane, many = 2) {
  const out = [],
    seen = new Set();
  let open = [lane];
  while (open.length && out.length < many) {
    open.forEach((id) => {
      const stop = STOPS.find(({ street }) => street === LEGS[id].street);
      seen.add(LEGS[id].street);
      if (stop && !out.includes(stop.id)) out.push(stop.id);
    });
    open = open.flatMap((id) => choices(id).map((one) => one.lane)).filter((id) => !seen.has(LEGS[id].street));
  }
  return out.slice(0, many);
}
