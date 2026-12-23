export const MEALS = ['meat', 'fish', 'plants'];
// Four bites, then the next search begins.
export const MEAL_MS = 1900;

// Screen fractions per second. The walk builds up over about a third of a
// second and eases off close to the target instead of stopping dead.
export const stride = (pace, distance, dt, reduced = false) => {
  if (reduced) return 1.45;
  const wanted = 0.72 * Math.min(1, 0.22 + distance / 0.16);
  return pace + (wanted - pace) * Math.min(1, dt * 7);
};
