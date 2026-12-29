// Bigger ready-made places, with trains, cars and boats that go.
import { PIECE } from './blockCatalog.js';
import { lay } from './blockTracks.js';

const b = (k, x, y, z, c = 'white', r = 0) => ({ k, x, y, z, c: PIECE[k].fixed ?? c, r });
const SIZE = 10;
// Lays track or road through these corners.
const line = (blocks, k, corners) => {
  let next = blocks,
    from = null;
  for (const [x, z] of corners) {
    next = lay(next, b(k, 0, 0, 0), from, [x, 0, z], SIZE).blocks;
    from = [x, 0, z];
  }
  return next;
};
const hut = (x, z, wall, top) => [
  b('door', x, 0, z + 1, top),
  b('block', x + 1, 0, z + 1, wall),
  b('window', x + 1, 1, z + 1, wall),
  ...[0, 1].flatMap((y) => [b('block', x, y, z, wall), b('block', x + 1, y, z, wall)]),
  ...[0, 1].flatMap((dz) => [b('roof', x, 2, z + dz, top, 0), b('roof', x + 1, 2, z + dz, top, 2)]),
];

export const railway = () => [
  ...line([], 'track', [
    [0, 1],
    [9, 1],
    [9, 8],
    [0, 8],
    [0, 1],
  ]),
  b('tunnel', 6, 0, 1, 'green'),
  b('tunnel', 7, 0, 1, 'green'),
  b('station', 3, 0, 7, 'red'),
  b('station', 4, 0, 7, 'red'),
  b('signal', 8, 0, 6),
  b('switch', 8, 0, 5),
  b('engine', 4, 0, 1, 'red'),
  b('wagon', 3, 0, 1, 'blue'),
  b('coach', 2, 0, 1, 'yellow'),
  b('dog', 3, 1, 1),
  ...hut(3, 3, 'yellow', 'red'),
  b('pine', 1, 0, 3),
  b('pine', 1, 0, 6),
  b('tree', 7, 0, 3),
  b('cow', 6, 0, 5),
  b('person', 6, 0, 7, 'blue'),
];

const streets = () => {
  const round = line([], 'road', [
    [0, 0],
    [9, 0],
    [9, 5],
    [0, 5],
    [0, 0],
  ]);
  const across = line(round, 'road', [
    [4, 0],
    [4, 9],
  ]);
  return line(across, 'road', [
    [4, 9],
    [0, 9],
    [0, 5],
  ]);
};

export const town = () => [
  ...streets(),
  b('car', 1, 0, 5, 'red'),
  b('bus', 7, 0, 0, 'yellow'),
  b('lorry', 4, 0, 7, 'blue', 3),
  b('gift', 4, 1, 7, 'pink'),
  ...hut(1, 2, 'sky', 'orange'),
  ...hut(6, 2, 'lime', 'purple'),
  ...hut(1, 7, 'pink', 'red'),
  b('lamp', 3, 0, 4),
  b('lamp', 5, 0, 6),
  b('tree', 8, 0, 8),
  b('tree', 5, 0, 1),
  b('flower', 7, 0, 7, 'pink'),
  b('bush', 6, 0, 9),
  b('slide', 6, 0, 7, 'red'),
  b('person', 7, 0, 8, 'green'),
  b('cat', 8, 0, 6),
];

// A lake with a little island in the middle.
const lake = () => {
  const land = new Set(['4,2', '5,2', '4,3']);
  return Array.from({ length: 60 }, (_, i) => [i % 10, Math.floor(i / 10)])
    .filter(([x, z]) => !land.has(`${x},${z}`))
    .map(([x, z]) => b('water', x, 0, z));
};

export const harbour = () => [
  ...lake(),
  b('palm', 4, 0, 2),
  b('rock', 5, 0, 2),
  b('chair', 4, 0, 3, 'red'),
  b('boat', 2, 0, 1, 'red'),
  b('boat', 7, 0, 4, 'yellow'),
  b('cat', 7, 1, 4),
  ...hut(1, 7, 'white', 'blue'),
  b('palm', 8, 0, 7),
  b('palm', 4, 0, 9),
  b('person', 5, 0, 7, 'orange'),
  b('duck', 7, 0, 8),
  b('penguin', 4, 0, 7),
  b('campfire', 6, 0, 9),
];

// Somewhere for his friends to play: a pond with a boat he could have built, a bike, a swing...
const pond = () =>
  Array.from({ length: 35 }, (_, i) => b('water', i % 7, 0, Math.floor(i / 7))).filter(({ x, z }) => !(x === 6 && z === 0));
export const playground = () => [
  ...pond(),
  b('block', 2, 0, 2, 'orange'),
  b('block', 3, 0, 2, 'orange'),
  b('block', 4, 0, 2, 'orange'),
  b('sail', 3, 1, 2, 'red'),
  b('swing', 8, 0, 2, 'purple'),
  b('slide', 8, 0, 5, 'sky', 3),
  b('bounce', 1, 0, 7, 'pink'),
  b('campfire', 9, 0, 9),
  b('wheel', 4, 0, 8),
  b('block', 5, 0, 8, 'green'),
  b('wheel', 6, 0, 8),
  b('chair', 5, 1, 8, 'yellow', 3),
  b('tree', 9, 0, 0),
  b('tree', 0, 0, 9),
  b('flower', 7, 0, 7, 'pink'),
  b('person', 5, 0, 6, 'blue'),
  b('person', 3, 0, 9, 'red'),
  b('robot', 7, 0, 3, 'sky'),
  b('dog', 2, 0, 5),
];
