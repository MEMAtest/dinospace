// What a child can build with, and where. Pure data.
import { KIT_PIECES, KITS } from './blockKits.js';

export const MAX_HEIGHT = 12;
export const MAX_BLOCKS = 900;
export const GRID = Object.freeze({ little: 10, big: 12 });
export const FIRST_GRID = Object.freeze({ little: 8, big: 10 }); // the boards before v222
export const MAX_BUILDS = 40;

export const COLOURS = Object.freeze([
  { id: 'red', hex: '#ef4444' },
  { id: 'orange', hex: '#f97316' },
  { id: 'yellow', hex: '#facc15' },
  { id: 'lime', hex: '#a3e635' },
  { id: 'green', hex: '#22c55e' },
  { id: 'sky', hex: '#67d3f5' },
  { id: 'blue', hex: '#3b82f6' },
  { id: 'purple', hex: '#a855f7' },
  { id: 'pink', hex: '#f9a8d4' },
  { id: 'white', hex: '#f8ecd2' },
  { id: 'brown', hex: '#a0602c' },
  { id: 'grey', hex: '#94a3b8' },
  { id: 'black', hex: '#334155' },
]);
export const COLOUR = Object.freeze(Object.fromEntries(COLOURS.map((c) => [c.id, c.hex])));

// The shelves he picks from, each with one piece as its picture.
export const SHELVES = Object.freeze([
  { id: 'build', word: 'Blocks', show: 'block' },
  { id: 'go', word: 'Go', show: 'engine' },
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
// friend  walks about
// swims   is happy in the water
// works   what a switch can do with it: door, lamp, signal, jet, or pop (it does something for a moment)
const shelf = (id, list) => list.map((piece) => ({ shelf: id, ...piece }));
export const PIECES = Object.freeze([
  ...shelf('build', [
    { id: 'block', word: 'Block' },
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
    { id: 'switch', word: 'Button', fixed: 'red', loose: true },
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
    { id: 'wheel', word: 'Wheel', fixed: 'white' },
    { id: 'wing', word: 'Wing' },
    { id: 'jet', word: 'Jet', fixed: 'white', works: 'jet' },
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
  ...KIT_PIECES,
]);
export const PIECE = Object.freeze(Object.fromEntries(PIECES.map((p) => [p.id, p])));

export const WORLDS = Object.freeze([
  { id: 'meadow', word: 'Meadow', plate: '#7fc862', stud: '#8fd872', rim: '#8d6e4e', sky: '#a9dcff' },
  { id: 'river', word: 'River', plate: '#66c3a0', stud: '#78d4b0', rim: '#2f7d8c', sky: '#b8ecf5' },
  { id: 'dino', word: 'Island', plate: '#e4c176', stud: '#f0d28c', rim: '#8a5a2c', sky: '#ffe0b0' },
  { id: 'castle', word: 'Castle', plate: '#86bf5a', stud: '#98d06c', rim: '#7c6a58', sky: '#bfe0f7' },
  { id: 'globe', word: 'Sky', plate: '#8fd0f5', stud: '#a5dcf9', rim: '#5f93c9', sky: '#c6e8ff' },
  { id: 'sea', word: 'Sea', plate: '#f0d58f', stud: '#f7e2aa', rim: '#b98a4e', sky: '#bfeef7' },
  { id: 'snow', word: 'Snow', plate: '#eaf4fc', stud: '#ffffff', rim: '#9dc3de', sky: '#cfe6f7' },
  { id: 'moon', word: 'Moon', plate: '#bcc6d8', stud: '#ced7e6', rim: '#5b6685', sky: '#1d2450' },
]);
export const WORLD = Object.freeze(Object.fromEntries(WORLDS.map((w) => [w.id, w])));
export const worldArt = (id) => `/art/blocks/world-${id}.webp`;
