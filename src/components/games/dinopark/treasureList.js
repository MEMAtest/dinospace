// The treasures of Dino Park. Each one lies where only one kind of dinosaur can get it, and each one is something new
// for the camp at home. Pure: no 3D here.
import { ORDER } from './parkList.js';

// What each can do that the others cannot. `maybe`: nobody is sure about these, so they are never a wrong answer.
const G = (can, maybe, taps) => Object.freeze({ can: Object.freeze(can), maybe: Object.freeze(maybe), taps });
export const GIFTS = Object.freeze({
  smash: G(['trike', 'ankylo', 'pachy'], ['trex', 'stego', 'brachio', 'spino'], 3),
  reach: G(['brachio'], ['trex', 'spino', 'ptero'], 3),
  swim: G(['spino'], ['para', 'ptero', 'raptor', 'trex'], 0), // he swims to it himself
  small: G(['babyrex'], ['raptor', 'pachy', 'trex'], 1), // on a card the big T. rex looks like the small one
  fly: G(['ptero'], [], 3),
});
export const GIFT_IDS = Object.freeze(Object.keys(GIFTS));
export const canDo = (gift, dino) => GIFTS[gift].can.includes(dino);

// `hides`: as in wonderList.js, how much of the ground behind it nobody can ride on.
const T = (id, gift, x, z, near, hides, prize, line) =>
  Object.freeze({ id, gift, at: Object.freeze([x, z]), near, hides: Object.freeze(hides), prize, line });
export const LAKE = 7.4; // how wide the lakes are, from the middle
const lake = LAKE + 4.4;
export const TREASURES = Object.freeze([
  T('rockhome', 'smash', -9, 38, 6.4, [1, 5], 'slide', 'A big slide for your camp!'),
  T('palmbeach', 'reach', 9, 50, 6.2, [1, 9], 'balloon', 'A hot air balloon for your camp!'),
  T('lakered', 'swim', -66, 24, lake, [0, 0], 'fountain', 'A fountain for your camp!'),
  T('logwood', 'small', -46, -34, 6.6, [2, 3], 'treehouse', 'A tree house for your camp!'),
  T('towersnow', 'fly', -84, -34, 6.6, [2, 10], 'rainbow', 'A rainbow for your camp!'),
  T('rockcrystal', 'smash', -84, 6, 6.4, [1, 5], 'windmill', 'A windmill for your camp!'),
  T('lakesea', 'swim', 89, 53, lake, [0, 0], 'swing', 'A swing for your camp!'),
  T('palmswamp', 'reach', 112, 32, 6.2, [1, 9], 'lamps', 'Coloured lamps for your camp!'),
  T('caveswamp', 'small', 114, 2, 6.6, [2, 3], 'fire', 'A camp fire for your camp!'),
  T('rockash', 'smash', 114, -36, 6.4, [1, 5], 'statue', 'A golden dinosaur for your camp!'),
  T('towerash', 'fly', 74, -46.5, 6.6, [2, 10], 'kite', 'A kite for your camp!'),
  T('cavered', 'small', -60, 50, 6.6, [2, 3], 'jumper', 'A trampoline for your camp!'),
]);
export const TREASURE_IDS = Object.freeze(TREASURES.map(({ id }) => id));
export const PRIZES = Object.freeze(TREASURES.map(({ prize }) => prize));
export const treasureOf = (id) => TREASURES.find((one) => one.id === id);
export const prizesOf = (ids) => TREASURES.filter(({ id }) => ids.includes(id)).map(({ prize }) => prize);

const mix = (list, random) =>
  list
    .map((one) => [random(), one])
    .sort((a, b) => a[0] - b[0])
    .map(([, one]) => one);
// Who can get it? One of these can, the others surely cannot. Nothing, when the one who can is lost just now.
export function whoCan(gift, { lost = null, little = false, random = Math.random } = {}) {
  const { can, maybe } = GIFTS[gift],
    right = mix(
      can.filter((id) => id !== lost),
      random,
    )[0];
  if (!right) return null;
  const others = mix(
    ORDER.filter((id) => id !== lost && !can.includes(id) && !maybe.includes(id)),
    random,
  );
  return mix([right, ...others.slice(0, little ? 1 : 2)], random);
}
// The treasures that he could get today, for the arrow.
export const openTo = (got, lost) =>
  TREASURES.filter(({ id, gift }) => !got.includes(id) && GIFTS[gift].can.some((one) => one !== lost));
