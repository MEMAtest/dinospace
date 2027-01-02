// What a child can build with, and where. Pure data.
import { CAR_PIECES, KIT_PIECES, KITS, MACHINE_PIECES, POWER_PIECES, ROBOT_PIECES } from './blockKits.js';

export const MAX_HEIGHT = 12;
export const MAX_BLOCKS = 900;
export const GRID = Object.freeze({ little: 10, big: 12 });
export const FIRST_GRID = Object.freeze({ little: 8, big: 10 }); // the boards before v222
export const MAX_BUILDS = 40;

// Cream, purple and yellow come first: they go with everything.
export const COLOURS = Object.freeze([
  { id: 'white', hex: '#f5ecdf' },
  { id: 'purple', hex: '#9a78d3' },
  { id: 'yellow', hex: '#ffc53a' },
  { id: 'red', hex: '#ee6253' },
  { id: 'orange', hex: '#f5893f' },
  { id: 'pink', hex: '#f4a9cb' },
  { id: 'blue', hex: '#6188c6' },
  { id: 'sky', hex: '#85cdf3' },
  { id: 'green', hex: '#5dba5c' },
  { id: 'lime', hex: '#a9d64a' },
  { id: 'brown', hex: '#a9713f' },
  { id: 'grey', hex: '#9aa3b5' },
  { id: 'black', hex: '#45485f' },
]);
export const COLOUR = Object.freeze(Object.fromEntries(COLOURS.map((c) => [c.id, c.hex])));

// The shelves he picks from, each with one piece as its picture.
export const SHELVES = Object.freeze([
  { id: 'build', word: 'Blocks', show: 'block' },
  { id: 'go', word: 'Go', show: 'engine' },
  { id: 'cars', word: 'Cars', show: 'tyre' },
  { id: 'moves', word: 'Moving', show: 'gear' },
  { id: 'power', word: 'Electric', show: 'bulb' },
  { id: 'robots', word: 'Robots', show: 'rhead' },
  { id: 'land', word: 'Outside', show: 'pine' },
  { id: 'home', word: 'Home', show: 'bed' },
  { id: 'friend', word: 'Friends', show: 'dog' },
  ...KITS,
]);
// The box that belongs with a place comes first there.
export const kitOf = (world) => KITS.find((k) => k.world === world)?.id;
export const shelvesIn = (world) => {
  const first = kitOf(world);
  return [...SHELVES.filter((s) => s.id === first), ...SHELVES.filter((s) => s.id !== first)];
};

// tall    how many levels it fills
// fixed   always keeps its own colour
// flat    lies on the ground, and something may stand on it in the same square
// open    may stand on something flat, with room to pass through
// rides   goes along this kind of flat piece
// bed     how high the thing on top sits, when that is not the top of the square
// loose   never glues its neighbours together
// cells   a bigger piece: the blocks it is made of (blockBundles.js). It is never on the board itself
// friend  walks about
// also    lies in these boxes as well
// swims   is happy in the water
// works   what a switch can do with it: door, lamp, signal, jet, or pop (it does something for a moment)
const shelf = (id, list) => list.map((piece) => ({ shelf: id, ...piece }));
export const PIECES = Object.freeze([
  ...shelf('build', [
    { id: 'block', word: 'Block' },
    { id: 'two', word: 'Two', cells: [[0, 0, 0], [1, 0, 0]] }, // prettier-ignore
    { id: 'beam', word: 'Beam', cells: [[0, 0, 0], [1, 0, 0], [2, 0, 0], [3, 0, 0]] }, // prettier-ignore
    { id: 'square', word: 'Square', cells: [[0, 0, 0], [1, 0, 0], [0, 0, 1], [1, 0, 1]] }, // prettier-ignore
    { id: 'corner', word: 'Corner', cells: [[0, 0, 0], [1, 0, 0], [0, 0, 1]] }, // prettier-ignore
    { id: 'pillar', word: 'Tall', cells: [[0, 0, 0], [0, 1, 0]] }, // prettier-ignore
    { id: 'roof', word: 'Roof' },
    { id: 'spike', word: 'Point' },
    { id: 'arch', word: 'Arch' },
    { id: 'dome', word: 'Dome' },
    { id: 'round', word: 'Round' },
    { id: 'stairs', word: 'Stairs' },
    { id: 'window', word: 'Window' },
    { id: 'glass', word: 'Glass', fixed: 'sky' },
    { id: 'door', word: 'Door', tall: 2, works: 'door' },
    { id: 'fence', word: 'Fence', loose: true },
    { id: 'flag', word: 'Flag', tall: 2, loose: true },
    { id: 'switch', word: 'Button', fixed: 'red', loose: true, also: ['moves', 'power'] },
  ]),
  ...shelf('go', [
    { id: 'track', word: 'Track', fixed: 'brown', flat: true, loose: true },
    { id: 'engine', word: 'Train', rides: 'track', loose: true },
    { id: 'coach', word: 'Coach', rides: 'track', loose: true },
    { id: 'wagon', word: 'Wagon', rides: 'track', loose: true, bed: 0.42 },
    { id: 'tunnel', word: 'Tunnel', tall: 2, open: true },
    { id: 'station', word: 'Station', tall: 2, loose: true },
    { id: 'signal', word: 'Light', tall: 2, fixed: 'white', loose: true, works: 'signal' },
    { id: 'road', word: 'Road', fixed: 'black', flat: true, loose: true },
    { id: 'car', word: 'Car', rides: 'road', loose: true, bed: 0.72 },
    { id: 'bike', word: 'Bike', rides: 'road', loose: true, bed: 0.62 },
    { id: 'bus', word: 'Bus', rides: 'road', loose: true },
    { id: 'lorry', word: 'Truck', rides: 'road', loose: true, bed: 0.42 },
    { id: 'water', word: 'Water', fixed: 'sky', flat: true, loose: true },
    { id: 'boat', word: 'Boat', rides: 'water', loose: true, bed: 0.36 },
    { id: 'sail', word: 'Sail', tall: 2 },
    { id: 'wheel', word: 'Wheel', fixed: 'white', rolls: true },
    { id: 'wing', word: 'Wing' },
    { id: 'jet', word: 'Jet', fixed: 'white', works: 'jet', also: ['robots'] },
    { id: 'prop', word: 'Spinner', fixed: 'white' },
  ]),
  ...shelf('land', [
    { id: 'tree', word: 'Tree', tall: 2, fixed: 'green', loose: true },
    { id: 'pine', word: 'Pine', tall: 2, fixed: 'green', loose: true },
    { id: 'palm', word: 'Palm', tall: 2, fixed: 'lime', loose: true },
    { id: 'bush', word: 'Bush', fixed: 'green', loose: true },
    { id: 'flower', word: 'Flower', loose: true },
    { id: 'mushroom', word: 'Mushroom', loose: true },
    { id: 'rock', word: 'Rock', fixed: 'grey', loose: true },
    { id: 'snowman', word: 'Snowman', fixed: 'white', loose: true },
    { id: 'campfire', word: 'Fire', fixed: 'orange', loose: true },
  ]),
  ...shelf('home', [
    { id: 'lamp', word: 'Lamp', fixed: 'yellow', works: 'lamp' },
    { id: 'bed', word: 'Bed', bed: 0.46 },
    { id: 'chair', word: 'Chair', bed: 0.42 },
    { id: 'table', word: 'Table', bed: 0.6 },
    { id: 'tv', word: 'TV', fixed: 'black' },
    { id: 'bath', word: 'Bath', fixed: 'white', bed: 0.3 },
    { id: 'books', word: 'Books', fixed: 'brown' },
    { id: 'slide', word: 'Slide' },
    { id: 'swing', word: 'Swing', tall: 2, loose: true },
    { id: 'bounce', word: 'Bounce', loose: true },
    { id: 'gift', word: 'Present' },
  ]),
  ...shelf('friend', [
    { id: 'person', word: 'Friend', friend: true },
    { id: 'dog', word: 'Dog', fixed: 'brown', friend: true },
    { id: 'cat', word: 'Cat', fixed: 'orange', friend: true },
    { id: 'cow', word: 'Cow', fixed: 'white', friend: true },
    { id: 'duck', word: 'Duck', fixed: 'yellow', friend: true, swims: true },
    { id: 'penguin', word: 'Penguin', fixed: 'black', friend: true, swims: true },
    { id: 'dino', word: 'Dino', friend: true },
    { id: 'robot', word: 'Robot', friend: true },
    { id: 'face', word: 'Face' },
  ]),
  ...CAR_PIECES,
  ...MACHINE_PIECES,
  ...POWER_PIECES,
  ...ROBOT_PIECES,
  ...KIT_PIECES,
]);
export const PIECE = Object.freeze(Object.fromEntries(PIECES.map((p) => [p.id, p])));

// `tile`: has a picture of its own on the first screen.
export const WORLDS = Object.freeze([
  { id: 'moon', word: 'Space base', tile: true, plate: '#c3bfd6', rim: '#6f6a92', sky: '#1d2450' },
  { id: 'dino', word: 'Dino valley', tile: true, plate: '#9ccb62', rim: '#a0744a', sky: '#cdeaf7' },
  { id: 'city', word: 'City', tile: true, plate: '#cfc9d8', rim: '#8d86a3', sky: '#bcdcfb' },
  { id: 'blank', word: 'Blank', tile: true, plate: '#e6dbd0', rim: '#c4b3a6', sky: '#c5dffb' },
  { id: 'meadow', word: 'Meadow', plate: '#7fc862', rim: '#8d6e4e', sky: '#a9dcff' },
  { id: 'river', word: 'River', plate: '#66c3a0', rim: '#2f7d8c', sky: '#b8ecf5' },
  { id: 'castle', word: 'Castle', plate: '#86bf5a', rim: '#7c6a58', sky: '#bfe0f7' },
  { id: 'globe', word: 'Sky', plate: '#8fd0f5', rim: '#5f93c9', sky: '#c6e8ff' },
  { id: 'sea', word: 'Sea', plate: '#f0d58f', rim: '#b98a4e', sky: '#bfeef7' },
  { id: 'snow', word: 'Snow', plate: '#eaf4fc', rim: '#9dc3de', sky: '#cfe6f7' },
]);
export const WORLD = Object.freeze(Object.fromEntries(WORLDS.map((w) => [w.id, w])));
export const worldArt = (id) => `/art/blocks/${WORLD[id]?.tile ? 'place' : 'world'}-${id}.webp`;
export const tileArt = ({ id, tile }) => `/art/blocks/${tile ? 'tile' : 'world'}-${id}.webp`;
