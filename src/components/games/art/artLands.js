// Where each picture lives when the magic wand wakes it up, and how it moves. Pure, so it can be tested.
import { stickerOf } from '../../../data/artStickers.js';

// walk: on legs · hop: jumps · drive: rolls · swim: bends its body · fly: straight on · flutter: beats its wings
// float: hangs in the air · sway: stands still like a flower
export const MOVES = Object.freeze(['walk', 'hop', 'drive', 'swim', 'fly', 'flutter', 'float', 'sway']);
export const GROUNDED = Object.freeze(['walk', 'hop', 'drive', 'sway']);
export const LANDS = Object.freeze(['meadow', 'sea', 'sky', 'space', 'town']);

// [land, how it moves, which way it looks: 1 right, -1 left, 0 at us, how big, parts that stay on the paper]
const LIVES = {
  trex: ['meadow', 'walk', 1, 1.15, ['ground']],
  stegosaurus: ['meadow', 'walk', 1, 1.1, ['ground', 'sun']],
  longneck: ['meadow', 'walk', 1, 1.2, ['water', 'cloud']],
  dragon: ['meadow', 'walk', 1, 1.1],
  tiger: ['meadow', 'hop', 0, 1, ['leaves']],
  unicorn: ['meadow', 'walk', 1, 1.05],
  owl: ['meadow', 'hop', 0, 0.85, ['branch']],
  elephant: ['meadow', 'walk', -1, 1.05],
  'red-panda': ['meadow', 'hop', 0, 0.95],
  robot: ['meadow', 'hop', 0, 1],
  'shape-flower': ['meadow', 'sway', 0, 0.95],
  'shape-garden': ['meadow', 'sway', 0, 1],
  fish: ['sea', 'swim', 1, 0.95],
  octopus: ['sea', 'float', 0, 1],
  whale: ['sea', 'swim', 1, 1.2],
  turtle: ['sea', 'swim', 1, 1],
  submarine: ['sea', 'fly', 1, 1.05],
  sailboat: ['sea', 'float', 1, 1],
  butterfly: ['sky', 'flutter', 0, 1],
  balloon: ['sky', 'float', 0, 1.1],
  kite: ['sky', 'float', 0, 1],
  plane: ['sky', 'fly', 1, 1.1],
  hexagons: ['sky', 'float', 0, 0.9],
  'shape-mosaic': ['sky', 'float', 0, 0.95],
  rocket: ['space', 'fly', 0, 1.1],
  'colour-star': ['space', 'float', 0, 1],
  car: ['town', 'drive', 1, 1],
  truck: ['town', 'drive', 1, 1.1],
  train: ['town', 'drive', 1, 1.1],
};
export const PLACED = Object.freeze(Object.keys(LIVES));
export function lifeOf(id) {
  const [land, move, looks, size, leave = []] = LIVES[id] ?? ['meadow', 'hop', 0, 1];
  return { land, move, looks, size, leave };
}
// His own drawing on the white paper goes where its stickers feel at home.
const HOME = { swim: 'sea', drive: 'town', fly: 'sky', flutter: 'sky' };
const SEA_ONES = ['pic-jellyfish', 'pic-crab', 'pic-turtle'],
  SPACE_ONES = ['pic-astronaut-amari', 'pic-alien', 'pic-flying-saucer', 'pic-ringed-planet', 'pic-shooting-star'];
export function landOfDrawing(stamps = []) {
  const votes = {};
  for (const { kind } of stamps) {
    const one = stickerOf(kind);
    if (!one) continue;
    const land = SEA_ONES.includes(kind) ? 'sea' : SPACE_ONES.includes(kind) ? 'space' : (HOME[one.move] ?? 'meadow');
    votes[land] = (votes[land] ?? 0) + 1;
  }
  return Object.entries(votes).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'meadow';
}
// Who comes along: his other painted pictures that live in the same land, newest ideas first.
export function friendsIn(land, art, mainId, most = 4) {
  return PLACED.filter((id) => id !== mainId && LIVES[id][0] === land && painted(art.sheets[id])).slice(0, most);
}
export const painted = (sheet) =>
  Boolean(sheet && (Object.keys(sheet.colours).length || sheet.strokes.some(({ erasing }) => !erasing) || sheet.stamps.length));
// How it moves in this land: nobody walks under water, and nobody swims on grass.
export function moveIn(land, move) {
  if (land === 'sea') return { walk: 'swim', hop: 'float', drive: 'fly', sway: 'sway' }[move] ?? move;
  if (land === 'space')
    return { walk: 'float', hop: 'float', swim: 'fly', drive: 'fly', sway: 'float', flutter: 'float' }[move] ?? move;
  if (land === 'sky') return { walk: 'float', hop: 'float', swim: 'fly', drive: 'fly', sway: 'float' }[move] ?? move;
  return move === 'swim' ? 'hop' : move;
}
