export const steps = ['Body', 'Nose', 'Wings', 'Engine', 'Colours', 'Stickers'];
export const stickers = ['⭐', '❤️', '🪐', '🦖', '⚡'];
export const variants = [
  ['Moon', 'Candy', 'Galaxy', 'Race', 'Ocean'],
  ['Classic', 'Tall', 'Dome', 'Slim', 'Wide'],
  ['Classic', 'Swept', 'Mini', 'Broad', 'Delta'],
  ['Single', 'Twin', 'Triple', 'Turbo', 'Mini'],
  ['Red', 'Purple', 'Green', 'Blue', 'Orange'],
  ['Star', 'Heart', 'Planet', 'Dinosaur', 'Lightning'],
];
const key = (player) => 'rocket_workshop_v1:' + encodeURIComponent(player);
export const validDesign = (values) =>
  Array.isArray(values) &&
  values.length === steps.length &&
  values.every((v, i) => v === null || (Number.isInteger(v) && !!variants[i][v]));
export const nextSlot = (values) => values.indexOf(null);
export function readDesign(player, storage) {
  try {
    const raw = (storage ?? globalThis.localStorage).getItem(key(player));
    if (raw === null) return Array(steps.length).fill(null);
    const values = JSON.parse(raw);
    return validDesign(values) ? values : null;
  } catch {
    return null;
  }
}
export function saveDesign(player, values, storage) {
  if (!validDesign(values) || !readDesign(player, storage)) return false;
  try {
    (storage ?? globalThis.localStorage).setItem(key(player), JSON.stringify(values));
    return true;
  } catch {
    return false;
  }
}

export const timings = {
  testing: [1500, 'ready'],
  three: [1000, 'two'],
  two: [1000, 'one'],
  one: [1000, 'flight'],
  flight: [2200, 'landing'],
  landing: [1800, 'landed'],
};

// The first four parts make a rocket that can fly. Paint and stickers are
// extras, so they never stand between a child and the launch.
export const readyToFly = (values) => validDesign(values) && values.slice(0, 4).every((v) => v !== null);

// Rockets that have flown wait on a shelf, newest first.
const hangarKey = (player) => 'rocket_hangar_v1:' + encodeURIComponent(player);
export const HANGAR_SIZE = 5;
export function readHangar(player, storage) {
  try {
    const list = JSON.parse((storage ?? globalThis.localStorage).getItem(hangarKey(player)) ?? '[]');
    return Array.isArray(list) ? list.filter(readyToFly).slice(0, HANGAR_SIZE) : [];
  } catch {
    return [];
  }
}
export function parkRocket(player, values, storage) {
  const shelf = readHangar(player, storage);
  if (!readyToFly(values)) return shelf;
  const same = JSON.stringify(values);
  const next = [values, ...shelf.filter((other) => JSON.stringify(other) !== same)].slice(0, HANGAR_SIZE);
  try {
    (storage ?? globalThis.localStorage).setItem(hangarKey(player), JSON.stringify(next));
    return next;
  } catch {
    return shelf;
  }
}
