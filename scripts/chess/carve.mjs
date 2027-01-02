// Fine shapes for fine games: things turned on a lathe with crisp rings, and things carved from a flat outline.
// Every shape knows where little light comes (its `color`), like in the folds of real wood.
import { BufferAttribute, BufferGeometry, LatheGeometry, Vector2 } from 'three';

// Points are [how wide, how high]; `|` between two parts is a sharp edge, everything else is one smooth curve.
export function halfOf(points, fine = 24) {
  const out = [];
  let run = [];
  const end = () => {
    if (run.length === 1) out.push([...run[0]]);
    for (let i = 0; i < run.length - 1; i += 1) {
      const [a, b, c, d] = [run[i - 1] ?? run[i], run[i], run[i + 1], run[i + 2] ?? run[i + 1]],
        steps = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) * fine) + 1);
      for (let s = 0; s < steps; s += 1) {
        const t = s / steps,
          at = (n) =>
            0.5 *
            (2 * b[n] +
              (c[n] - a[n]) * t +
              (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t +
              (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t * t * t);
        out.push([Math.max(0, at(0)), at(1)]);
      }
      if (i === run.length - 2) out.push([...c]);
    }
    run = [];
  };
  points.forEach((one) => (one === '|' ? end() : run.push(one)));
  end();
  return out;
}
// A round ring, as part of a half: it sits at `y`, `r` wide outside, `h` high, on something `core` wide.
export const ring = (y, core, r, h) => {
  const out = ['|', [core, y]];
  for (let i = 0; i <= 8; i += 1) {
    const a = -Math.PI / 2 + (i / 8) * Math.PI;
    out.push([r - h / 2 + Math.cos(a) * (h / 2), y + h / 2 + Math.sin(a) * (h / 2)]);
  }
  return [...out, [core, y + h], '|'];
};
// How much light comes to every point of a half: looks around from there, and counts what is in the way.
function lightOn(line) {
  const reach = 0.34,
    rays = 14;
  return line.map(([x, y], i) => {
    const a = line[Math.max(0, i - 1)],
      b = line[Math.min(line.length - 1, i + 1)],
      long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
      nx = (b[1] - a[1]) / long,
      ny = -(b[0] - a[0]) / long,
      base = Math.atan2(ny, nx),
      px = x + nx * 0.004,
      py = y + ny * 0.004;
    let open = 0,
      all = 0;
    for (let r = 0; r < rays; r += 1) {
      const turn = ((r + 0.5) / rays - 0.5) * Math.PI,
        dx = Math.cos(base + turn),
        dy = Math.sin(base + turn),
        much = Math.cos(turn);
      let near = reach;
      if (dy < 0) near = Math.min(near, -py / dy); // the board
      for (let s = 0; s < line.length - 1; s += 1) {
        if (Math.abs(s - i) < 2) continue;
        const [ax, ay] = line[s],
          ex = line[s + 1][0] - ax,
          ey = line[s + 1][1] - ay,
          det = dx * ey - dy * ex;
        if (Math.abs(det) < 1e-9) continue;
        const t = ((ax - px) * ey - (ay - py) * ex) / det,
          u = ((ax - px) * dy - (ay - py) * dx) / det;
        if (t > 0.002 && t < near && u >= 0 && u <= 1) near = t;
      }
      open += much * Math.min(1, Math.max(0, near) / reach) ** 0.6;
      all += much;
    }
    return open / all;
  });
}
const shade = (v) => 0.26 + 0.74 * Math.min(1, v * 1.08) ** 1.15;
export function turned(points, { sides = 48, fine = 24 } = {}) {
  const line = halfOf(points, fine),
    seen = lightOn(line),
    shape = new LatheGeometry(
      line.map(([x, y]) => new Vector2(x, y)),
      sides,
    ),
    n = shape.attributes.position.count,
    tint = new Float32Array(n * 3);
  for (let i = 0; i < n; i += 1) tint.fill(shade(seen[i % line.length]), i * 3, i * 3 + 3);
  shape.setAttribute('color', new BufferAttribute(tint, 3));
  return shape;
}
// Shapes that were not turned here get the same light everywhere.
export function evenly(shape, much = 0.96) {
  const n = shape.attributes.position.count;
  shape.setAttribute('color', new BufferAttribute(new Float32Array(n * 3).fill(much), 3));
  return shape;
}

// ---- carved from an outline ---------------------------------------------------------------------
// `outline` is a closed line of points; [x, y, 1] is a sharp corner. `thick(x, y)` is how thick it is to each side,
// `round` how far from the edge it starts to bend, `more(x, y, d)` adds to the thickness (d: how far from the edge).
export function outlineOf(points, each = 9) {
  const n = points.length,
    out = [];
  for (let i = 0; i < n; i += 1) {
    const b = points[i],
      c = points[(i + 1) % n],
      a = b[2] ? b : points[(i - 1 + n) % n],
      d = c[2] ? c : points[(i + 2) % n];
    for (let s = 0; s < each; s += 1) {
      const t = s / each,
        at = (k) =>
          0.5 *
          (2 * b[k] +
            (c[k] - a[k]) * t +
            (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t +
            (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
      out.push([at(0), at(1)]);
    }
  }
  return out;
}
export function edgeOf(line) {
  // How far inside the outline a point is; less than nothing outside.
  return (x, y) => {
    let near = Infinity,
      inside = false;
    for (let i = 0, j = line.length - 1; i < line.length; j = i, i += 1) {
      const [ax, ay] = line[j],
        [bx, by] = line[i],
        ex = bx - ax,
        ey = by - ay,
        t = Math.min(1, Math.max(0, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey || 1))),
        dx = x - ax - ex * t,
        dy = y - ay - ey * t,
        d = dx * dx + dy * dy;
      if (d < near) near = d;
      if (ay > y !== by > y && x < ax + ((y - ay) / (by - ay)) * (bx - ax)) inside = !inside;
    }
    return inside ? Math.sqrt(near) : -Math.sqrt(near);
  };
}
export function carved(outline, { thick, round = 0.12, more = () => 0, dark = () => 0, cell = 0.011, power = 2.1 }) {
  const line = outlineOf(outline),
    far = edgeOf(line),
    xs = line.map((p) => p[0]),
    ys = line.map((p) => p[1]),
    x0 = Math.min(...xs) - cell * 1.5,
    y0 = Math.min(...ys) - cell * 1.5,
    nx = Math.ceil((Math.max(...xs) - x0) / cell) + 2,
    ny = Math.ceil((Math.max(...ys) - y0) / cell) + 2,
    field = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j += 1) for (let i = 0; i < nx; i += 1) field[j * nx + i] = far(x0 + i * cell, y0 + j * cell);
  const spots = [], // x, y and how far from the edge
    rim = [],
    of = new Map(),
    slope = (x, y) => {
      const e = cell * 0.5,
        gx = far(x + e, y) - far(x - e, y),
        gy = far(x, y + e) - far(x, y - e),
        long = Math.hypot(gx, gy) || 1;
      return [gx / long, gy / long];
    };
  const put = (id, x, y, edge) => {
    if (!of.has(id)) {
      of.set(id, spots.length);
      spots.push([x, y]);
      rim.push(edge);
    }
    return of.get(id);
  };
  const corner = (i, j) => put(j * nx + i, x0 + i * cell, y0 + j * cell, false),
    cross = (i, j, k, l) => {
      const a = field[j * nx + i],
        b = field[l * nx + k],
        t = a / (a - b),
        id = `${Math.min(j * nx + i, l * nx + k)}-${Math.max(j * nx + i, l * nx + k)}`;
      return put(id, x0 + (i + (k - i) * t) * cell, y0 + (j + (l - j) * t) * cell, true);
    };
  const faces = [];
  for (let j = 0; j < ny - 1; j += 1)
    for (let i = 0; i < nx - 1; i += 1) {
      const round4 = [
          [i, j],
          [i + 1, j],
          [i + 1, j + 1],
          [i, j + 1],
        ],
        ring4 = [];
      round4.forEach(([a, b], n) => {
        const [c, d] = round4[(n + 1) % 4],
          here = field[b * nx + a] > 0,
          next = field[d * nx + c] > 0;
        if (here) ring4.push(corner(a, b));
        if (here !== next) ring4.push(cross(a, b, c, d));
      });
      for (let n = 1; n < ring4.length - 1; n += 1) faces.push(ring4[0], ring4[n], ring4[n + 1]);
    }
  const n = spots.length,
    position = new Float32Array(n * 6),
    tint = new Float32Array(n * 6),
    uv = new Float32Array(n * 4),
    index = [];
  spots.forEach(([x, y], i) => {
    let d = rim[i] ? 0 : Math.max(0, far(x, y)),
      [px, py] = [x, y];
    if (d > 0 && d < round) {
      // Closer together at the edge, where it bends most.
      const [gx, gy] = slope(x, y),
        next = round * (1 - Math.cos((Math.PI / 2) * (d / round)));
      px += gx * (next - d) * 0.92;
      py += gy * (next - d) * 0.92;
      d = d + (next - d) * 0.92;
    }
    const bend = d >= round ? 1 : (1 - (1 - d / round) ** power) ** (1 / power),
      z = rim[i] ? 0 : thick(px, py) * bend + more(px, py, d) * bend,
      light = 1 - dark(px, py, d);
    for (const s of [0, 1]) {
      position.set([px, py, s ? -z : z], (i + s * n) * 3);
      tint.fill(light, (i + s * n) * 3, (i + s * n) * 3 + 3);
      uv.set([px * 0.6 + 0.5, py * 0.6], (i + s * n) * 2);
    }
  });
  // Both sides share the points on the edge.
  const back = (i) => (rim[i] ? i : i + n);
  for (let f = 0; f < faces.length; f += 3) {
    const [a, b, c] = faces.slice(f, f + 3);
    index.push(a, b, c, back(a), back(c), back(b));
  }
  const shape = new BufferGeometry();
  shape.setAttribute('position', new BufferAttribute(position, 3));
  shape.setAttribute('color', new BufferAttribute(tint, 3));
  shape.setAttribute('uv', new BufferAttribute(uv, 2));
  shape.setIndex(index);
  shape.computeVertexNormals();
  return shape;
}
