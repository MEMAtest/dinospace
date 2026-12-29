// Ready-made things to start from, and the pictures Amari can copy. All are
// lists of blocks in the order they are built, drawn on a small corner and
// moved to the middle of whichever board is in use.
import { PIECE } from './blockCatalog.js';
import { harbour, playground, railway, town } from './blockTowns.js';

const b = (k, x, y, z, c = 'white') => ({ k, x, y, z, c: PIECE[k].fixed ?? c, r: 0 });
const row = (k, xs, y, zs, c) => zs.flatMap((z) => xs.map((x) => b(k, x, y, z, c)));
const roof = (x, y, z, c, r) => ({ ...b('roof', x, y, z, c), r });

const house = () => [
  ...row('block', [1, 2, 3, 4], 0, [2], 'yellow'),
  b('block', 1, 0, 3, 'yellow'),
  b('block', 4, 0, 3, 'yellow'),
  b('block', 1, 0, 4, 'yellow'),
  b('door', 2, 0, 4, 'red'),
  b('block', 3, 0, 4, 'yellow'),
  b('block', 4, 0, 4, 'yellow'),
  ...row('block', [1, 2, 3, 4], 1, [2], 'yellow'),
  b('window', 1, 1, 3, 'blue'),
  b('window', 4, 1, 3, 'blue'),
  b('window', 1, 1, 4, 'blue'),
  b('window', 3, 1, 4, 'blue'),
  b('block', 4, 1, 4, 'yellow'),
  ...[2, 3, 4].flatMap((z) => [
    roof(1, 2, z, 'red', 0),
    b('block', 2, 2, z, 'red'),
    b('block', 3, 2, z, 'red'),
    roof(4, 2, z, 'red', 2),
  ]),
  ...[2, 3, 4].flatMap((z) => [roof(2, 3, z, 'red', 0), roof(3, 3, z, 'red', 2)]),
  b('tree', 6, 0, 2),
  b('lamp', 5, 0, 5),
  b('person', 2, 0, 6, 'blue'),
];

const dinosaur = () => [
  // A long-necked dinosaur, side on: legs, body, tail, neck and head.
  ...[
    [2, 3],
    [2, 4],
    [4, 3],
    [4, 4],
  ].map(([x, z]) => b('block', x, 0, z, 'green')),
  ...row('block', [2, 3, 4], 1, [3, 4], 'green'),
  b('block', 1, 1, 4, 'green'),
  roof(0, 1, 4, 'green', 0),
  b('block', 4, 2, 4, 'green'),
  b('block', 4, 3, 4, 'green'),
  b('block', 4, 4, 4, 'green'),
  b('face', 5, 4, 4, 'green'),
  roof(2, 2, 4, 'orange', 0),
  roof(3, 2, 4, 'orange', 2),
  b('tree', 7, 0, 1),
  b('tree', 0, 0, 1),
  b('dino', 6, 0, 6, 'orange'),
];

const rocket = () => [
  b('jet', 3, 0, 3),
  roof(2, 0, 3, 'red', 0),
  roof(4, 0, 3, 'red', 2),
  roof(3, 0, 2, 'red', 1),
  roof(3, 0, 4, 'red', 3),
  b('block', 3, 1, 3, 'white'),
  b('block', 3, 2, 3, 'white'),
  b('window', 3, 3, 3, 'blue'),
  b('block', 3, 4, 3, 'white'),
  b('block', 3, 5, 3, 'red'),
  roof(3, 6, 3, 'red', 1),
  // Press it, and off it goes.
  b('switch', 3, 0, 5),
  b('lamp', 1, 0, 1),
  b('lamp', 5, 0, 5),
  b('person', 5, 0, 2, 'orange'),
];

const castle = () => {
  const out = [];
  const towers = [
    [1, 1],
    [5, 1],
    [1, 5],
    [5, 5],
  ];
  for (let y = 0; y < 2; y += 1) {
    for (let i = 2; i <= 4; i += 1) {
      out.push(b('block', i, y, 1, 'white'), b('block', 1, y, i, 'white'), b('block', 5, y, i, 'white'));
      if (i !== 3) out.push(b('block', i, y, 5, 'white'));
    }
    if (y === 0) out.push(b('door', 3, 0, 5, 'brown'));
  }
  out.push(b('window', 3, 2, 5, 'blue'));
  for (let y = 0; y < 4; y += 1)
    for (const [x, z] of towers)
      out.push(b(y === 2 && z === 5 ? 'window' : 'block', x, y, z, y === 2 && z === 5 ? 'blue' : 'white'));
  for (const [x, z] of towers) out.push(roof(x, 4, z, 'purple', x === 1 ? 0 : 2));
  out.push(
    b('lamp', 2, 2, 5),
    b('lamp', 4, 2, 5),
    b('person', 1, 2, 3, 'red'),
    b('person', 5, 2, 3, 'blue'),
    b('dino', 3, 0, 7, 'green'),
    b('tree', 7, 0, 3),
  );
  return out;
};

const car = () => [
  b('wheel', 2, 0, 3),
  b('wheel', 5, 0, 3),
  b('wheel', 2, 0, 4),
  b('wheel', 5, 0, 4),
  b('block', 3, 0, 3, 'red'),
  b('block', 4, 0, 3, 'red'),
  b('block', 3, 0, 4, 'red'),
  b('block', 4, 0, 4, 'red'),
  ...row('block', [2, 3, 4, 5], 1, [3, 4], 'red'),
  b('window', 3, 2, 3, 'blue'),
  b('window', 3, 2, 4, 'blue'),
  b('block', 4, 2, 3, 'red'),
  b('block', 4, 2, 4, 'red'),
  b('lamp', 5, 2, 3),
  b('lamp', 5, 2, 4),
  b('person', 4, 3, 4, 'blue'),
  b('tree', 0, 0, 1),
  b('tree', 7, 0, 6),
];

// A little helicopter: body, tail, and a spinner on top.
const copter = () => [
  ...row('block', [2, 3, 4], 0, [3, 4], 'yellow'),
  b('window', 4, 1, 3, 'blue'),
  b('window', 4, 1, 4, 'blue'),
  ...row('block', [2, 3], 1, [3, 4], 'yellow'),
  b('block', 1, 1, 3, 'orange'),
  b('block', 0, 1, 3, 'orange'),
  roof(0, 2, 3, 'orange', 2),
  ...row('block', [2, 3, 4], 2, [3, 4], 'orange'),
  b('prop', 3, 3, 3),
  b('person', 6, 0, 5, 'red'),
  b('tree', 0, 0, 0),
  b('lamp', 7, 0, 1),
];

export const STARTS = Object.freeze([
  { id: 'playground', word: 'Play', make: playground },
  { id: 'railway', word: 'Railway', make: railway },
  { id: 'town', word: 'Town', make: town },
  { id: 'harbour', word: 'Boats', make: harbour },
  { id: 'house', word: 'House', make: house },
  { id: 'dinosaur', word: 'Dinosaur', make: dinosaur },
  { id: 'rocket', word: 'Rocket', make: rocket },
  { id: 'castle', word: 'Castle', make: castle },
  { id: 'car', word: 'Car', make: car },
  { id: 'copter', word: 'Helicopter', make: copter },
]);

// Easiest first. No reading: the picture is the whole instruction.
export const CHALLENGES = Object.freeze(
  [
    { id: 'tower', blocks: [b('block', 0, 0, 0, 'red'), b('block', 0, 1, 0, 'yellow'), b('block', 0, 2, 0, 'blue')] },
    {
      id: 'steps',
      blocks: [
        b('block', 0, 0, 0, 'green'),
        b('block', 1, 0, 0, 'green'),
        b('block', 2, 0, 0, 'green'),
        b('block', 1, 1, 0, 'yellow'),
        b('block', 2, 1, 0, 'yellow'),
        b('block', 2, 2, 0, 'orange'),
      ],
    },
    {
      id: 'bike',
      blocks: [
        b('wheel', 0, 0, 0),
        b('block', 1, 0, 0, 'red'),
        b('wheel', 2, 0, 0),
        roof(0, 1, 0, 'yellow', 2),
        b('lamp', 2, 1, 0),
        b('person', 1, 1, 0, 'blue'),
        b('dog', 4, 0, 1),
      ],
    },
    {
      id: 'hut',
      blocks: [
        b('block', 0, 0, 0, 'yellow'),
        b('door', 1, 0, 0, 'red'),
        b('block', 2, 0, 0, 'yellow'),
        b('window', 0, 1, 0, 'blue'),
        b('window', 2, 1, 0, 'blue'),
        roof(0, 2, 0, 'red', 0),
        b('block', 1, 2, 0, 'red'),
        roof(2, 2, 0, 'red', 2),
      ],
    },
    {
      id: 'truck',
      blocks: [
        b('wheel', 0, 0, 0),
        b('block', 1, 0, 0, 'blue'),
        b('wheel', 2, 0, 0),
        b('block', 0, 1, 0, 'orange'),
        b('block', 1, 1, 0, 'orange'),
        b('window', 2, 1, 0, 'blue'),
        b('person', 0, 2, 0, 'red'),
        b('lamp', 2, 2, 0),
      ],
    },
    {
      id: 'gate',
      blocks: [
        ...[0, 1, 2].flatMap((y) => [b('block', 0, y, 0, 'purple'), b('block', 4, y, 0, 'purple')]),
        ...[0, 1, 2, 3, 4].map((x) => b('block', x, 3, 0, x % 2 ? 'white' : 'purple')),
        b('lamp', 0, 4, 0),
        b('lamp', 4, 4, 0),
        b('dino', 2, 4, 0, 'green'),
      ],
    },
    {
      id: 'robot',
      blocks: [
        b('block', 1, 0, 0, 'blue'),
        b('block', 3, 0, 0, 'blue'),
        ...[1, 2, 3].map((x) => b('block', x, 1, 0, 'white')),
        ...[0, 1, 2, 3, 4].map((x) => b('block', x, 2, 0, x === 2 ? 'red' : 'white')),
        b('face', 2, 3, 0, 'yellow'),
        roof(0, 3, 0, 'orange', 0),
        roof(4, 3, 0, 'orange', 2),
        b('lamp', 2, 4, 0),
      ],
    },
    {
      id: 'plane',
      blocks: [
        b('block', 2, 0, 1, 'red'),
        b('block', 1, 0, 1, 'red'),
        b('block', 0, 0, 1, 'red'),
        b('block', 2, 0, 0, 'white'),
        b('block', 2, 0, 2, 'white'),
        b('window', 3, 0, 1, 'blue'),
        roof(0, 1, 1, 'red', 2),
        b('prop', 2, 1, 1),
      ],
    },
    {
      id: 'bridge',
      blocks: [
        b('block', 0, 0, 0, 'brown'),
        b('arch', 1, 0, 0, 'brown'),
        b('block', 2, 0, 0, 'brown'),
        b('arch', 3, 0, 0, 'brown'),
        b('block', 4, 0, 0, 'brown'),
        roof(0, 1, 0, 'orange', 0),
        b('block', 1, 1, 0, 'orange'),
        b('block', 2, 1, 0, 'orange'),
        b('block', 3, 1, 0, 'orange'),
        roof(4, 1, 0, 'orange', 2),
        b('person', 2, 2, 0, 'blue'),
      ],
    },
    {
      id: 'rover',
      blocks: [
        ...[0, 2].flatMap((z) => [b('wheel', 0, 0, z), b('wheel', 2, 0, z)]),
        b('block', 0, 0, 1, 'white'),
        b('block', 1, 0, 1, 'white'),
        b('block', 2, 0, 1, 'white'),
        ...[0, 1, 2].map((x) => b('block', x, 1, 1, 'blue')),
        b('face', 2, 2, 1, 'blue'),
        b('dome', 1, 2, 1, 'yellow'),
        b('lamp', 0, 2, 1),
      ],
    },
    {
      id: 'palace',
      blocks: [
        ...[0, 3].flatMap((x) => [0, 1, 2].map((y) => b('block', x, y, 0, 'white'))),
        b('arch', 1, 0, 0, 'purple'),
        b('arch', 2, 0, 0, 'purple'),
        b('window', 1, 1, 0, 'blue'),
        b('window', 2, 1, 0, 'blue'),
        b('dome', 0, 3, 0, 'yellow'),
        b('dome', 3, 3, 0, 'yellow'),
        b('block', 1, 2, 0, 'purple'),
        b('block', 2, 2, 0, 'purple'),
        b('dome', 1, 3, 0, 'red'),
        b('dome', 2, 3, 0, 'red'),
      ],
    },
    {
      id: 'train',
      blocks: [
        ...[0, 1, 2, 3].map((x) => ({ ...b('track', x, 0, 0), l: x === 0 ? 1 : x === 3 ? 4 : 5 })),
        b('coach', 0, 0, 0, 'yellow'),
        b('wagon', 1, 0, 0, 'blue'),
        b('engine', 2, 0, 0, 'red'),
        b('gift', 1, 1, 0, 'green'),
      ],
    },
  ].sort((one, two) => one.blocks.length - two.blocks.length),
);

// Moved to the middle of the board, roofs leaning the way they were drawn.
export function centred(blocks, size) {
  const xs = blocks.map((p) => p.x),
    zs = blocks.map((p) => p.z);
  const dx = Math.floor((size - Math.min(...xs) - Math.max(...xs)) / 2);
  const dz = Math.floor((size - Math.min(...zs) - Math.max(...zs)) / 2);
  return blocks.map((p) => ({ ...p, x: p.x + dx, z: p.z + dz }));
}
