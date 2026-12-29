// The wonders of Dino Park: things to find when he rides about by himself. Pure: no pictures in the 3D sense here.
// `at`: where it is. `near`: how close he must come. `pic` is shown once he has found it.
const W = (id, x, z, near, pic, line) => Object.freeze({ id, at: Object.freeze([x, z]), near, pic, line });
export const WONDERS = Object.freeze([
  W('mushrooms', -27, -24, 8, '🍄', 'Boing! Giant mushrooms! You can bounce on them.'),
  W('amber', -24, -58, 7, '🟠', 'Amber! A tiny fly got stuck in it, long, long ago.'),
  W('geysers', -38, 6, 9, '💨', 'Whoosh! Hot water shoots up out of the ground!'),
  W('fossil', 28, 38, 7, '🐚', 'A fossil! This shell is millions of years old.'),
  W('nest', 57, 38, 8, '🥚', 'Crack, crack! The eggs are hatching! Hello, babies!'),
  W('sleeper', -32, 36, 8.5, '💤', 'Shh! Somebody is asleep. Oh! Now it is awake!'),
  W('waterfall', -50, -56, 11, '💦', 'A waterfall! Look at the fish jump!'),
  W('pond', 86, 32, 9, '🪷', 'Dragonflies! Long ago, some of them were as big as birds.'),
  W('crystals', -58, -14, 9, '💎', 'Wow! Crystals! They shine in every colour.'),
  W('flower', 88, 6, 8, '🌺', 'Look, it opens! The biggest flower in the park!'),
  W('mud', 90, -22, 9, '🟤', 'Splish, splosh! Somebody is having a mud bath!'),
  W('lava', 90, -55, 11, '🌋', 'Hot lava! Look at it glow, but do not touch!'),
]);
// Behind the tall ones he would be out of sight. [how far to each side of the middle, how far back] nobody can ride.
const HIDES = {
  mushrooms: [2, 7],
  amber: [0, 3],
  geysers: [1, 3],
  fossil: [0, 4],
  waterfall: [8, 40],
  crystals: [1, 7],
  flower: [0, 6],
  lava: [2, 8],
};
// Where he is, seen from the nearest part of the wonder.
export function besideWonder({ id, at: [x, z], hides }, px, pz) {
  const [wide, back] = hides ?? HIDES[id] ?? [0, 0],
    dx = px - Math.min(x + wide, Math.max(x - wide, px)),
    dz = pz - Math.min(z, Math.max(z - back, pz));
  return { dx, dz, far: Math.hypot(dx, dz), mid: [x, z - back / 2] };
}
// Moves him round it on the side where he wants to be. `rider`: x, z, to (or nothing) and speed.
export function roundWonder(one, rider, dt) {
  const least = one.near - 2.6;
  let { dx, dz, far, mid } = besideWonder(one, rider.x, rider.z);
  if (far >= least) return;
  if (rider.to) {
    const [mx, mz] = mid;
    let d = Math.atan2(rider.to[0] - mx, rider.to[1] - mz) - Math.atan2(rider.x - mx, rider.z - mz);
    d -= Math.round(d / (Math.PI * 2)) * Math.PI * 2;
    // He is behind it and wants to come to the front: straight through does not work, so round the nearest side.
    if (dz < 0 && rider.to[1] > rider.z + 2 && Math.abs(d) < 0.6) d = rider.x < mx ? 1 : -1;
    if (Math.abs(d) > 0.12) {
      const a = Math.atan2(dx, dz),
        go = Math.sign(d) * dt * rider.speed * 0.8;
      rider.x += Math.cos(a) * go;
      rider.z -= Math.sin(a) * go;
      ({ dx, dz, far } = besideWonder(one, rider.x, rider.z));
    }
  }
  // Right in the middle of it: out at the front.
  if (far < 0.01) {
    rider.z = one.at[1] + least;
    return;
  }
  rider.x += (dx / far) * (least - far);
  rider.z += (dz / far) * (least - far);
}
export const WONDER_IDS = Object.freeze(WONDERS.map(({ id }) => id));
export const wonderOf = (id) => WONDERS.find((one) => one.id === id);
// The nearest one that he has not found yet. `more`: treasures that he can get.
export const nextWonder = (found, x, z, more = []) =>
  [...WONDERS.filter(({ id }) => !found.includes(id)), ...more]
    .map((one) => ({ one, far: Math.hypot(one.at[0] - x, one.at[1] - z) }))
    .sort((a, b) => a.far - b.far)[0]?.one ?? null;
