// Where the arrow points when he follows footprints. No pictures here, only places.
export const CHOOSE = 9, // so near to a fork he looks for himself
  BESIDE = 6.5; // so far from a trail he is still on it
// How far a place is from a trail.
export const beside = ({ from, to }, x, z) => {
  const dx = to[0] - from[0],
    dz = to[1] - from[1],
    t = Math.min(1, Math.max(0, ((x - from[0]) * dx + (z - from[1]) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(from[0] + dx * t - x, from[1] + dz * t - z);
};
// Along a trail the arrow goes with him, also along a wrong one: finding that out is the game.
// Beside the trails it always brings him back to `at`, where they part.
export function wayFor(legs, at, x, z) {
  if (Math.hypot(at[0] - x, at[1] - z) < CHOOSE) return null;
  const on = legs
    .filter((leg) => leg.fork >= 0 && !leg.gone && !leg.done)
    .map((leg) => ({ leg, off: beside(leg, x, z) }))
    .sort((a, b) => a.off - b.off)[0];
  return on && on.off < BESIDE ? on.leg.to : at;
}
