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
export const WONDER_IDS = Object.freeze(WONDERS.map(({ id }) => id));
export const wonderOf = (id) => WONDERS.find((one) => one.id === id);
// The nearest one that he has not found yet.
export const nextWonder = (found, x, z) =>
  WONDERS.filter(({ id }) => !found.includes(id))
    .map((one) => ({ one, far: Math.hypot(one.at[0] - x, one.at[1] - z) }))
    .sort((a, b) => a.far - b.far)[0]?.one ?? null;
