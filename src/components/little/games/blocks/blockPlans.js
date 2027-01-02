// Ready-made things to start from, and the pictures Amari can copy. All are
// lists of blocks in the order they are built, drawn on a small corner and
// moved to the middle of whichever board is in use.
import { PIECE } from './blockCatalog.js';
import { castle, dinopark, globe, moonbase, pirates, roundabout, village } from './blockKitPlans.js';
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

// `world`: the place it belongs in.
export const STARTS = Object.freeze([
  { id: 'castle', word: 'Castle', make: castle, world: 'castle' },
  { id: 'globe', word: 'Globe', make: globe, world: 'globe' },
  { id: 'roundabout', word: 'Roundabout', make: roundabout, world: 'globe' },
  { id: 'moonbase', word: 'Space', make: moonbase, world: 'moon' },
  { id: 'pirates', word: 'Pirates', make: pirates, world: 'sea' },
  { id: 'village', word: 'Snow', make: village, world: 'snow' },
  { id: 'dinopark', word: 'Dinosaurs', make: dinopark, world: 'dino' },
  { id: 'playground', word: 'Play', make: playground },
  { id: 'railway', word: 'Railway', make: railway },
  { id: 'town', word: 'Town', make: town },
  { id: 'harbour', word: 'Boats', make: harbour },
  { id: 'house', word: 'House', make: house },
  { id: 'dinosaur', word: 'Dinosaur', make: dinosaur },
  { id: 'rocket', word: 'Rocket', make: rocket },
  { id: 'car', word: 'Car', make: car },
  { id: 'copter', word: 'Helicopter', make: copter },
]);

// What can be seen on the first screen, in the same soft colours. `lab`: these come first among the pictures.
const two = (k, x, y, c) => [b(k, x, y, 0, c), b(k, x, y, 1, c)];
// Turned to look at him instead of to the right.
const facing = (list) => list.map((p) => ({ ...p, x: 4 - p.z, z: p.x, r: (p.r + 1) % 4 }));
export const LAB = [
  {
    id: 'glider',
    blocks: [
      b('jet', 2, 0, 1),
      b('jet', 2, 0, 3),
      ...[0, 1, 2, 3].map((x) => b('block', x, 1, 2)),
      b('window', 4, 1, 2, 'blue'),
      b('block', 2, 1, 1, 'purple'),
      b('block', 2, 1, 3, 'purple'),
      b('block', 2, 1, 0, 'yellow'),
      b('block', 2, 1, 4, 'yellow'),
      roof(0, 2, 2, 'purple', 2),
      b('dome', 3, 2, 2, 'blue'),
    ],
  },
  {
    id: 'moonrover',
    blocks: [
      ...[0, 2].flatMap((z) => [b('wheel', 0, 0, z), b('wheel', 3, 0, z)]),
      ...[0, 1, 2, 3].map((x) => b('block', x, 0, 1, 'blue')),
      ...[0, 1, 2, 3].map((x) => b('block', x, 1, 1)),
      b('dish', 0, 2, 1),
      b('block', 1, 2, 1, 'blue'),
      b('window', 2, 2, 1, 'blue'),
      b('lamp', 3, 2, 1),
    ],
  },
  {
    id: 'drawbridge',
    blocks: [
      ...[3, 4, 5].flatMap((x) => [0, 1, 2].map((z) => b('water', x, 0, z))),
      ...[0, 1, 2].flatMap((z) => [
        b('block', 1, 0, z, 'blue'),
        b('block', 2, 0, z),
        b('block', 6, 0, z),
        b('block', 7, 0, z, 'blue'),
      ]),
      b('hinge', 2, 1, 1, 'blue'),
      ...[3, 4, 5].map((x) => b('block', x, 1, 1)),
      b('motor', 2, 1, 2),
      b('block', 1, 1, 0),
      b('block', 1, 2, 0),
      b('spike', 1, 3, 0, 'blue'),
      b('block', 7, 1, 1),
      b('block', 7, 2, 1),
      b('spike', 7, 3, 1, 'blue'),
      b('flag', 7, 4, 1, 'yellow'),
    ],
  },
  {
    id: 'windmill',
    blocks: facing([
      ...[0, 1].flatMap((x) => two('block', x, 0, 'blue')),
      ...[1, 2, 3].map((y) => b('block', 1, y, 0)),
      b('motor', 1, 4, 0),
      b('dome', 1, 5, 0, 'blue'),
      b('block', 2, 4, 0, 'yellow'),
      ...[1, 2].flatMap((n) => [
        b('block', 2, 4 + n, 0, 'purple'),
        b('block', 2, 4 - n, 0, 'purple'),
        b('block', 2, 4, n, 'purple'),
        b('block', 2, 4, -n, 'purple'),
      ]),
    ]),
  },
  {
    id: 'gearbox',
    blocks: facing([
      ...[0, 1, 2, 3, 4].map((z) => b('block', 0, 0, z, 'blue')),
      b('block', 0, 1, 0),
      b('motor', 0, 2, 0),
      b('gear', 1, 2, 0, 'yellow'),
      ...[1, 2, 3].map((z) => b('gear', 1, 2, z, ['purple', 'red', 'green'][z - 1])),
      ...[1, 2, 3].map((z) => b('block', 0, 1, z)),
      ...[1, 2, 3].map((z) => b('axle', 0, 2, z)),
      b('fan', 2, 2, 3, 'sky'),
      b('block', 0, 1, 4),
      b('glowlamp', 0, 2, 4),
    ]),
  },
  {
    id: 'mybot',
    blocks: [
      b('rleg', 1, 0, 1, 'blue'),
      b('rbody', 1, 1, 1, 'blue'),
      b('rarm', 1, 1, 0, 'blue'),
      b('rarm', 1, 1, 2, 'blue'),
      b('rhead', 1, 2, 1, 'yellow'),
    ],
  },
  {
    id: 'mydino',
    blocks: [
      b('dleg', 1, 0, 0, 'green'),
      b('dtail', 0, 1, 0, 'green'),
      b('dbody', 1, 1, 0, 'green'),
      b('dhead', 1, 2, 0, 'green'),
    ],
  },
  {
    id: 'mylongneck',
    blocks: [
      b('dleg', 1, 0, 0, 'purple'),
      b('dleg', 3, 0, 0, 'purple'),
      b('dtail', 0, 1, 0, 'purple'),
      ...[1, 2, 3].map((x) => b('dbody', x, 1, 0, 'purple')),
      b('dplate', 1, 2, 0, 'purple'),
      b('dplate', 2, 2, 0, 'purple'),
      b('dneck', 3, 2, 0, 'purple'),
      b('dneck', 3, 3, 0, 'purple'),
      b('dhead', 3, 4, 0, 'purple'),
    ],
  },
  {
    id: 'myflyer',
    blocks: [
      b('dleg', 1, 0, 0, 'orange'),
      b('dtail', 0, 1, 0, 'orange'),
      b('dbody', 1, 1, 0, 'orange'),
      b('dhead', 2, 1, 0, 'orange'),
      b('dwing', 1, 2, 0, 'orange'),
    ],
  },
  {
    id: 'lift',
    blocks: [
      ...[0, 1, 2].map((z) => b('block', 0, 0, z, 'blue')),
      ...[1, 2, 3, 4, 5].map((y) => b('block', 0, y, 1)),
      ...[0, 1, 2].map((x) => b('block', x, 6, 1, 'blue')),
      b('motor', 1, 5, 1),
      b('pulley', 2, 5, 1),
      ...[2, 3].flatMap((x) => [0, 1, 2].map((z) => b('block', x, 0, z, 'purple'))),
      b('person', 2, 1, 1, 'yellow'),
      b('dog', 3, 1, 1),
      b('crate', 3, 1, 2, 'red'),
      b('flag', 0, 7, 1, 'yellow'),
    ],
  },
  {
    id: 'factory',
    blocks: [
      ...[0, 1, 2, 3, 4].map((x) => b('block', x, 0, 1, x % 2 ? 'white' : 'blue')),
      ...[0, 1, 2, 3, 4].map((x) => b('belt', x, 1, 1)),
      { ...b('belt', 5, 0, 1), r: 1 },
      ...[5, 4, 3, 2, 1, 0].map((x) => ({ ...b('belt', x, 0, 2), r: 2 })),
      b('crate', 0, 2, 1, 'red'),
      b('crate', 2, 2, 1, 'green'),
      b('duck', 4, 2, 1),
      b('crate', 4, 1, 2, 'purple'),
      b('gift', 1, 1, 2, 'pink'),
    ],
  },
  {
    id: 'circuit',
    blocks: [
      b('battery', 0, 0, 1),
      b('switch', 1, 0, 1),
      ...[2, 3, 4].map((x) => b('wire', x, 0, 1, 'red')),
      b('bulb', 2, 1, 1, 'green'),
      b('bulb', 3, 1, 1, 'yellow'),
      b('bulb', 4, 1, 1, 'red'),
      b('disco', 3, 0, 2),
      b('bell', 4, 0, 2),
    ],
  },
  {
    id: 'smarthouse',
    blocks: [
      ...[0, 1, 2, 3].map((x) => b('block', x, 0, 0)),
      b('block', 0, 0, 1),
      b('door', 1, 0, 1, 'purple'),
      b('block', 2, 0, 1),
      b('block', 3, 0, 1),
      ...[0, 1, 2, 3].map((x) => b('block', x, 1, 0)),
      b('block', 0, 1, 1),
      b('window', 2, 1, 1, 'yellow'),
      b('block', 3, 1, 1),
      ...[0, 1].flatMap((z) => [0, 1, 2, 3].map((x) => b('block', x, 2, z, 'blue'))),
      b('bulb', 0, 3, 1, 'yellow'),
      b('bulb', 3, 3, 1, 'yellow'),
      b('sensor', 2, 0, 2),
      b('person', 3, 0, 6, 'red'),
      b('dog', 0, 0, 6),
    ],
  },
  {
    id: 'rescuerover',
    blocks: [
      ...[0, 2].flatMap((z) => [b('tyre', 0, 0, z), b('tyre', 3, 0, z)]),
      ...[0, 1, 2, 3].map((x) => b('block', x, 0, 1, 'blue')),
      ...[0, 2].flatMap((z) => [b('guard', 0, 1, z, 'blue'), b('guard', 3, 1, z, 'blue')]),
      b('aid', 0, 1, 1),
      b('block', 1, 1, 1),
      b('block', 2, 1, 1),
      b('bonnet', 3, 1, 1),
      b('cabin', 2, 2, 1),
      b('lights', 2, 3, 1),
      b('bars', 1, 2, 1),
    ],
  },
  {
    id: 'digger',
    blocks: [
      ...[0, 1, 2].flatMap((x) => [b('tread', x, 0, 0), b('tread', x, 0, 2)]),
      ...[0, 1, 2].map((x) => b('block', x, 0, 1, 'yellow')),
      ...[0, 1, 2].map((z) => b('scoop', 3, 0, z, 'yellow')),
      ...[0, 1].map((x) => b('block', x, 1, 1, 'yellow')),
      b('cabin', 2, 1, 1, 'yellow'),
      b('siren', 2, 2, 1),
      b('tank', 0, 2, 1),
      b('tank', 1, 2, 1),
    ],
  },
  {
    id: 'firetruck',
    blocks: [
      ...[0, 2].flatMap((z) => [b('wheel', 0, 0, z), b('wheel', 2, 0, z), b('wheel', 4, 0, z)]),
      ...[0, 1, 2, 3, 4].map((x) => b('block', x, 0, 1, 'red')),
      ...[0, 1, 2, 3].map((x) => b('block', x, 1, 1, 'red')),
      b('cabin', 4, 1, 1, 'red'),
      b('siren', 4, 2, 1),
      ...[0, 1, 2, 3].map((x) => b('ladder', x, 2, 1, 'yellow')),
    ],
  },
  {
    id: 'dinobuddy',
    blocks: [
      ...two('block', 1, 0, 'purple'),
      ...two('block', 3, 0, 'purple'),
      ...[1, 2, 3].flatMap((x) => two('block', x, 1)),
      roof(0, 1, 0, 'purple', 0),
      b('dome', 1, 2, 0, 'purple'),
      b('dome', 2, 2, 0, 'purple'),
      b('block', 3, 2, 0),
      b('block', 3, 3, 0),
      b('block', 3, 4, 0),
      b('face', 4, 4, 0),
    ],
  },
  {
    id: 'riverbridge',
    blocks: [
      ...[0, 1].flatMap((z) => [
        roof(0, 0, z, 'white', 0),
        b('block', 1, 0, z, 'blue'),
        b('arch', 2, 0, z),
        b('block', 3, 0, z, 'blue'),
        b('arch', 4, 0, z),
        b('block', 5, 0, z, 'blue'),
        roof(6, 0, z, 'white', 2),
      ]),
      ...[1, 2, 3, 4, 5].map((x) => b('fence', x, 1, 0, 'yellow')),
      b('person', 3, 1, 1, 'purple'),
    ],
  },
  {
    id: 'littlebase',
    blocks: [
      ...row('block', [0, 1, 2], 0, [0], 'blue'),
      ...row('block', [0, 2], 0, [1, 2], 'blue'),
      b('door', 1, 0, 2, 'yellow'),
      ...row('block', [0, 1, 2], 1, [0]),
      ...row('window', [0, 2], 1, [1], 'yellow'),
      ...row('block', [0, 2], 1, [2]),
      b('block', 1, 2, 1),
      b('dome', 0, 2, 1, 'sky'),
      b('dome', 2, 2, 1, 'sky'),
      b('dome', 1, 2, 0, 'sky'),
      b('dome', 1, 2, 2, 'sky'),
      b('dish', 1, 3, 1),
      b('flag', 4, 0, 0, 'purple'),
      b('robot', 4, 0, 3),
    ],
  },
  {
    id: 'littlehouse',
    blocks: [
      ...row('block', [0, 1, 2, 3], 0, [0]),
      b('block', 0, 0, 1),
      b('door', 1, 0, 1, 'purple'),
      b('block', 2, 0, 1),
      b('block', 3, 0, 1),
      ...row('block', [0, 1, 2, 3], 1, [0]),
      b('block', 0, 1, 1),
      b('window', 2, 1, 1, 'yellow'),
      b('block', 3, 1, 1),
      ...[0, 1].flatMap((z) => [
        roof(0, 2, z, 'purple', 0),
        b('block', 1, 2, z, 'purple'),
        b('block', 2, 2, z, 'purple'),
        roof(3, 2, z, 'purple', 2),
      ]),
      ...[0, 1].flatMap((z) => [roof(1, 3, z, 'purple', 0), roof(2, 3, z, 'purple', 2)]),
      b('tree', 5, 0, 0),
    ],
  },
].map((one) => ({ ...one, lab: true }));

// Easiest first. No reading: the picture is the whole instruction.
export const CHALLENGES = Object.freeze(
  [
    ...LAB,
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
