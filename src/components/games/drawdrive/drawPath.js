// Lines, and how to drive along them. Points are [x, z] on the ground.

const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
// Evenly spaced points along a stroke.
export function sample(points, step = 6) {
  const out = [points[0]];
  for (let i = 1; i < points.length; i += 1) {
    const [ax, ay] = points[i - 1],
      [bx, by] = points[i];
    const count = Math.ceil(Math.hypot(bx - ax, by - ay) / step);
    for (let k = 1; k <= count; k += 1) out.push([ax + ((bx - ax) * k) / count, ay + ((by - ay) * k) / count]);
  }
  if (out.length === 1) out.push(points[0]);
  return out;
}

// Only the next short piece of path can be reached, so a loop or a corner is
// never jumped. Anywhere else, the vehicle stays where it was.
export function advance(samples, cursor, finger, reach, step = 6) {
  const ahead = Math.min(samples.length - 1, cursor + Math.max(2, Math.round((reach * 1.5) / step)));
  let best = cursor,
    near = Infinity;
  for (let i = cursor; i <= ahead; i += 1) {
    const d = gap(samples[i], finger);
    if (d <= reach && d <= near) {
      near = d;
      best = i;
    }
  }
  return best;
}
export const reached = (samples, cursor, reach, step = 6) => cursor >= samples.length - 1 - Math.floor((reach * 0.35) / step);

export const lengthOf = (points) => points.reduce((sum, p, i) => (i ? sum + gap(p, points[i - 1]) : 0), 0);

// The middle of the drawing goes to the middle of the land, and its longest side fits.
export function layOut(strokes, size) {
  const all = strokes.flat(),
    xs = all.map(([x]) => x),
    ys = all.map(([, y]) => y),
    left = Math.min(...xs),
    top = Math.min(...ys),
    w = Math.max(...xs) - left,
    h = Math.max(...ys) - top,
    f = size / Math.max(w, h, 1);
  return strokes.map((stroke) => stroke.map(([x, y]) => [(x - left - w / 2) * f, (y - top - h / 2) * f]));
}
export const boxOf = (strokes) => {
  const xs = strokes.flat().map(([x]) => x),
    zs = strokes.flat().map(([, z]) => z);
  return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...zs), bottom: Math.max(...zs) };
};
// A dot is a very short road, so that it can be driven too.
export const isDot = (stroke) => lengthOf(stroke) < 0.01;

// A line from a finger is never quite smooth. Points too close together go, and the rest are rounded.
export function smoothLine(points, step = 1.6) {
  const out = [points[0]];
  for (const p of points) if (gap(p, out.at(-1)) >= step) out.push(p);
  if (gap(points.at(-1), out.at(-1)) > step * 0.4 || out.length === 1) out.push(points.at(-1));
  let line = out;
  for (let n = 0; n < 2; n += 1)
    line = line.map((p, i) =>
      i === 0 || i === line.length - 1
        ? p
        : [(line[i - 1][0] + 2 * p[0] + line[i + 1][0]) / 4, (line[i - 1][1] + 2 * p[1] + line[i + 1][1]) / 4],
    );
  return line;
}

// One long trip over every line, with a jump from the end of each to the start of the next.
export function makeTrip(strokes, { jump = 0.8 } = {}) {
  const legs = [];
  let at = 0;
  const add = (leg) => {
    leg.from = at;
    at += leg.long;
    legs.push(leg);
  };
  strokes.forEach((points, n) => {
    const before = strokes[n - 1]?.at(-1);
    if (before) {
      const d = gap(before, points[0]);
      if (d > jump) add({ air: true, a: before, b: points[0], long: Math.max(5, d), high: 2.4 + d * 0.13, n });
    }
    const marks = [0];
    for (let i = 1; i < points.length; i += 1) marks.push(marks[i - 1] + gap(points[i], points[i - 1]));
    add({ air: false, points, marks, long: marks.at(-1), n });
  });
  const long = at;
  const spot = (s) => {
    const d = Math.min(long, Math.max(0, s)),
      leg = legs.find((one) => d <= one.from + one.long) ?? legs.at(-1),
      t = d - leg.from;
    if (leg.air) {
      const f = t / leg.long;
      return {
        x: leg.a[0] + (leg.b[0] - leg.a[0]) * f,
        z: leg.a[1] + (leg.b[1] - leg.a[1]) * f,
        y: Math.sin(f * Math.PI) * leg.high,
        dx: leg.b[0] - leg.a[0],
        dz: leg.b[1] - leg.a[1],
        air: true,
        up: Math.cos(f * Math.PI),
        n: leg.n,
      };
    }
    const { points, marks } = leg;
    let lo = 0,
      hi = marks.length - 1;
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (marks[m] <= t) lo = m;
      else hi = m;
    }
    const p = points[lo],
      q = points[hi] ?? p,
      f = (t - marks[lo]) / (marks[hi] - marks[lo] || 1);
    return {
      x: p[0] + (q[0] - p[0]) * f,
      z: p[1] + (q[1] - p[1]) * f,
      y: 0,
      dx: q[0] - p[0],
      dz: q[1] - p[1],
      air: false,
      up: 0,
      n: leg.n,
    };
  };
  return { legs, long, spot };
}
// How far a place is from the nearest road.
export function clearOf(strokes, x, z) {
  let near = Infinity;
  for (const stroke of strokes) for (const p of stroke) near = Math.min(near, Math.hypot(p[0] - x, p[1] - z));
  return near;
}
