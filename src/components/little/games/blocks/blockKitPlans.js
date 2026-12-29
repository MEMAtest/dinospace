// Ready-made places for the boxes of special bricks, drawn on a ten by ten board.
import { PIECE } from './blockCatalog.js';

export const b = (k, x, y, z, c = 'white', r = 0) => ({ k, x, y, z, c: PIECE[k].fixed ?? c, r });
export const span = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
const grid = (xs, zs, make) => zs.flatMap((z) => xs.flatMap((x) => make(x, z) ?? []));
export const lake = (xs, zs, land = () => false) => grid(xs, zs, (x, z) => (land(x, z) ? [] : [b('water', x, 0, z)]));

export const castle = () => {
  const towers = [
    [1, 1],
    [8, 1],
    [1, 7],
    [8, 7],
  ];
  const out = [];
  for (const y of [0, 1]) {
    for (const i of [2, 3, 4, 5, 6, 7]) {
      const k = y ? 'battle' : 'block';
      out.push(b(k, i, y, 1, 'grey'));
      if (i !== 4 && i !== 5) out.push(b(k, i, y, 7, 'grey'));
      if (i < 7) out.push(b(k, 1, y, i, 'grey'), b(k, 8, y, i, 'grey'));
    }
  }
  out.push(b('gate', 4, 0, 7, 'purple'), b('gate', 5, 0, 7, 'purple'), b('shield', 4, 2, 7, 'red'), b('shield', 5, 2, 7, 'blue'));
  towers.forEach(([x, z], i) => {
    for (const y of [0, 1, 2, 3]) out.push(b(y === 2 ? 'window' : 'block', x, y, z, 'white'));
    out.push(b('turret', x, 4, z, ['blue', 'red', 'red', 'blue'][i]));
  });
  // The keep, in the middle at the back.
  for (const y of [0, 1, 2, 3]) for (const x of [4, 5]) out.push(b(y === 2 ? 'window' : 'block', x, y, 2, 'white'));
  out.push(b('battle', 4, 4, 2, 'purple'), b('battle', 5, 4, 2, 'purple'), b('flag', 4, 5, 2, 'yellow'), b('torch', 5, 5, 2));
  return [
    ...out,
    b('throne', 4, 0, 3, 'red'),
    b('torch', 3, 0, 3),
    b('torch', 6, 0, 3),
    b('king', 5, 0, 4, 'purple'),
    b('knight', 3, 0, 5, 'red'),
    b('horse', 6, 0, 5, 'brown'),
    b('dragon', 7, 0, 9, 'green'),
    b('torch', 3, 0, 8),
    b('torch', 6, 0, 8),
  ];
};

// The world, 15 degrees to a square: sea, land, desert and ice.
const MAP = [
  '************************',
  '.########**..###########',
  '...######...###########.',
  '....####...###########..',
  '....###....oooo##.###...',
  '......###..#####..###...',
  '.......###...##....###..',
  '.......##....##....####.',
  '.......#.....#.....oo..#',
  '.......#................',
  '......*....*************',
  '************************',
];
const INK = { '*': 'white', '#': 'green', o: 'yellow', '.': 'blue' };
export const globe = () => {
  const out = [b('spin', 4, 0, 4), b('round', 4, 1, 4, 'white')];
  const { PI, hypot, atan2, asin, floor, min } = Math;
  for (const y of span(-4, 4))
    out.push(
      ...grid(span(-4, 4), span(-4, 4), (x, z) => {
        const far = hypot(x, y, z);
        if (far > 4.55 || far < 3.45) return [];
        const row = min(11, floor(((PI / 2 - asin(y / far)) / PI) * 12)),
          col = floor(((atan2(-z, x) + PI) / (2 * PI)) * 24) % 24;
        return [b('block', x + 4, y + 6, z + 4, INK[MAP[row][col]])];
      }),
    );
  return out;
};

export const roundabout = () => [
  b('spin', 4, 0, 4),
  ...grid(span(2, 6), span(2, 6), (x, z) =>
    Math.hypot(x - 4, z - 4) < 2.5 ? [b('block', x, 1, z, (x + z) % 2 ? 'pink' : 'white')] : [],
  ),
  ...[2, 3].map((y) => b('round', 4, y, 4, y % 2 ? 'yellow' : 'red')),
  ...grid(span(3, 5), span(3, 5), (x, z) => [
    b(x === 4 && z === 4 ? 'block' : 'battle', x, 4, z, (x + z) % 2 ? 'red' : 'yellow'),
  ]),
  b('turret', 4, 5, 4, 'pink'),
  b('horse', 2, 2, 4, 'brown', 1),
  b('elephant', 6, 2, 4, 'grey', 3),
  b('panda', 4, 2, 2, 'white', 2),
  b('lion', 4, 2, 6, 'orange', 0),
  b('mill', 8, 0, 1, 'pink'),
  b('roo', 8, 0, 6),
  b('person', 1, 0, 8, 'blue'),
  b('tree', 0, 0, 1),
  b('flower', 7, 0, 8, 'pink'),
];

export const moonbase = () => [
  b('jet', 2, 0, 2),
  b('block', 2, 1, 2, 'white'),
  b('window', 2, 2, 2, 'red'),
  b('block', 2, 3, 2, 'white'),
  b('spike', 2, 4, 2, 'red'),
  b('switch', 4, 0, 2),
  b('pod', 6, 0, 1, 'orange'),
  b('glass', 7, 0, 1),
  b('pod', 8, 0, 1, 'orange'),
  b('dish', 8, 0, 3, 'orange'),
  b('ufo', 7, 0, 6, 'green'),
  b('rover', 2, 0, 6, 'orange'),
  b('crystal', 0, 0, 4, 'purple'),
  b('crystal', 9, 0, 8, 'sky'),
  b('planet', 0, 0, 9, 'pink'),
  b('astro', 4, 0, 5),
  b('alien', 6, 0, 8, 'green'),
  b('alien', 3, 0, 8, 'purple'),
];

export const pirates = () => [
  ...lake(span(0, 9), span(0, 6), (x, z) => x > 7 && z < 2),
  ...[2, 3, 4].map((x) => b('hull', x, 0, 3, 'brown')),
  ...[2, 3, 4].map((x) => b('hull', x, 0, 4, 'brown')),
  b('bow', 5, 0, 3, 'brown'),
  b('bow', 5, 0, 4, 'brown'),
  b('sail', 4, 1, 3, 'red'),
  b('cannon', 3, 1, 4, 'black', 1),
  b('block', 2, 1, 3, 'brown'),
  b('block', 2, 1, 4, 'brown'),
  b('jolly', 2, 2, 3),
  b('helm', 2, 2, 4),
  b('beacon', 9, 0, 0, 'red'),
  b('rock', 8, 0, 1),
  b('shark', 8, 0, 5),
  b('octopus', 1, 0, 1, 'purple'),
  b('chest', 3, 0, 8),
  b('barrel', 5, 0, 9),
  b('barrel', 6, 0, 9),
  b('palm', 9, 0, 8),
  b('palm', 0, 0, 9),
  b('pirate', 5, 0, 7, 'red'),
  b('parrot', 7, 0, 8, 'red'),
  b('crab', 2, 0, 9),
];

export const village = () => [
  ...[0, 1].flatMap((y) =>
    grid([1, 2, 3], [1, 2, 3], (x, z) =>
      (x === 2 && z === 2) || (x === 2 && z === 3) ? [] : [b(y && x === 1 && z === 2 ? 'window' : 'block', x, y, z, 'red')],
    ),
  ),
  b('door', 2, 0, 3, 'yellow'),
  ...grid([1, 2, 3], [1, 2, 3], (x, z) => [b('snow', x, 2, z, 'brown')]),
  b('igloo', 7, 0, 1),
  b('ice', 9, 0, 3),
  b('icicle', 9, 0, 1),
  b('ice', 9, 0, 4),
  b('icicle', 9, 1, 3),
  b('xmas', 5, 0, 4),
  b('gift', 4, 0, 5, 'blue'),
  b('gift', 6, 0, 5, 'pink'),
  b('gift', 6, 0, 4, 'yellow'),
  b('snowman', 8, 0, 7),
  b('pine', 0, 0, 6),
  b('pine', 9, 0, 9),
  b('sledge', 2, 0, 7, 'red'),
  b('slide', 5, 0, 8, 'sky', 3),
  b('skier', 4, 0, 7, 'purple'),
  b('bear', 7, 0, 5, 'red'),
  b('seal', 7, 0, 9),
  b('deer', 1, 0, 9),
];

export const dinopark = () => [
  b('volcano', 1, 0, 1),
  b('switch', 3, 0, 1),
  // All the way round, so the big one stays in.
  ...span(4, 8).flatMap((x) => [b('fence', x, 0, 0, 'brown'), b('fence', x, 0, 4, 'brown')]),
  ...span(1, 3).flatMap((z) => [b('fence', 4, 0, z, 'brown', 1), b('fence', 8, 0, z, 'brown', 1)]),
  b('trex', 6, 0, 2, 'red'),
  b('bones', 7, 0, 1),
  b('fern', 5, 0, 1),
  b('palm', 9, 0, 2),
  ...lake([1, 2, 3], [5, 6]),
  b('longneck', 5, 0, 6, 'green'),
  b('horns', 7, 0, 7, 'orange'),
  b('flyer', 3, 0, 8, 'purple'),
  b('egg', 8, 0, 8, 'yellow'),
  b('egg', 9, 0, 7, 'pink'),
  b('fern', 0, 0, 8),
  b('fern', 6, 0, 9),
  b('palm', 0, 0, 4),
  b('person', 5, 0, 8, 'blue'),
];
