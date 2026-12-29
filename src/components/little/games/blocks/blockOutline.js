// The whole outline of something long that drives or sails, from nose to tail, and what it would bump into.
const { cos, sin, abs, ceil, floor, min, max } = Math;

// `open(x, z)` says where it may be, `people()` who is standing about.
export function createOutline({ wide, deep }, { open, people }) {
  const long = max(wide, deep) / 2 - 0.12,
    half = min(wide, deep) / 2 - 0.12;
  const steps = (r) => {
    const n = ceil(r * 4);
    return Array.from({ length: n + 1 }, (_, i) => (2 * r * i) / n - r);
  };
  // Only its edge: nothing gets inside without crossing that.
  const spots = steps(long).flatMap((u) =>
    steps(half)
      .filter((v) => abs(u) === long || abs(v) === half)
      .map((v) => [u, v]),
  );
  const axis = (turn) => (wide >= deep ? [cos(turn), -sin(turn)] : [sin(turn), cos(turn)]);
  const place = (x, z, turn) => {
    const [c, s] = axis(turn);
    return {
      spots: spots.map(([u, v]) => [x + u * c - v * s, z + u * s + v * c]),
      covers: (px, pz) => abs((px - x) * c + (pz - z) * s) < long + 0.35 && abs((pz - z) * c - (px - x) * s) < half + 0.35,
    };
  };
  const key = ([x, z]) => `${floor(x)},${floor(z)}`;

  // From where it is now: would it bump into something there? What it touches already doesn't
  // count, so it can always get away.
  return (x, z, turn) => {
    const now = place(x, z, turn),
      touching = new Set(now.spots.map(key)),
      near = people().filter((p) => !now.covers(p.x, p.z));
    return (...there) => {
      const next = place(...there);
      return next.spots.some((p) => !open(...p) && !touching.has(key(p))) || near.some((p) => next.covers(p.x, p.z));
    };
  };
}
