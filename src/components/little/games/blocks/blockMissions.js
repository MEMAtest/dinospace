// Little missions, easiest first. Each one has a place with something missing, one way to do it
// (`plan`, in the order it is built), and what must happen (`goal`, see blockGoals.js).
import { PIECE } from './blockCatalog.js';
import { castle, b, globe, lake, span } from './blockKitPlans.js';
import { fits, flatKey, occupied, tall } from './blockLogic.js';
import { isLive, progress } from './blockGoals.js';
import { MISSION_LINES } from './blockWords.js';
import { lay } from './blockTracks.js';

const line = (k, corners) => {
  let next = [],
    from = null;
  for (const [x, z] of corners) {
    next = lay(next, b(k, 0, 0, 0), from, [x, 0, z], 10).blocks;
    from = [x, 0, z];
  }
  return next;
};
const isAt = (cells) => (o) => cells.some(([x, z]) => o.x === x && o.z === z);
const without = (list, cells) => list.filter((o) => !isAt(cells)(o));
const only = (list, cells) => list.filter(isAt(cells));

const RAIL = line('track', [
  [1, 2],
  [8, 2],
  [8, 6],
  [1, 6],
  [1, 2],
]);
const RAIL_GAP = [
  [4, 2],
  [5, 2],
  [8, 4],
];
const ROAD = line('road', [
  [0, 5],
  [4, 5],
  [4, 2],
  [9, 2],
]);
const ROAD_GAP = [
  [3, 5],
  [4, 5],
  [4, 4],
];
const POND = lake(span(1, 8), span(1, 5));

const WALL = span(3, 6).flatMap((x) => span(2, 5).map((z) => [x, z])).filter(([x, z]) => x === 3 || x === 6 || z === 2 || z === 5); // prettier-ignore
const WALL_GAP = [
  [3, 5],
  [4, 5],
  [5, 5],
  [6, 5],
  [6, 4],
];
const PEN = [
  ...span(2, 6).flatMap((x) => [b('fence', x, 0, 1, 'brown'), b('fence', x, 0, 5, 'brown')]),
  ...[2, 3, 4].flatMap((z) => [b('fence', 2, 0, z, 'brown', 1), b('fence', 6, 0, z, 'brown', 1)]),
];
const PEN_GAP = [
  [4, 5],
  [5, 5],
  [6, 5],
  [6, 4],
];
const TOWERS = [
  [2, 3],
  [4, 3],
  [6, 3],
  [8, 3],
];
const CASTLE_GAP = [
  [1, 4, 1],
  [8, 4, 1],
  [1, 4, 7],
  [8, 4, 7],
  [2, 1, 7],
  [7, 1, 7],
];
const GLOBE_GAP = globe().filter((o) => o.y >= 5 && o.y <= 7 && o.z === 8 && o.x >= 3 && o.x <= 5);
const inGap = (o, list) => list.some(([x, y, z]) => o.x === x && o.y === y && o.z === z);

const LIST = [
  {
    id: 'star',
    world: 'moon',
    shelf: 'build',
    scene: [
      b('star', 5, 3, 4),
      b('astro', 3, 0, 6),
      b('crystal', 1, 0, 2, 'purple'),
      b('crystal', 8, 0, 7, 'sky'),
      b('dish', 8, 0, 2, 'orange'),
    ],
    plan: [b('block', 5, 0, 4, 'red'), b('block', 5, 1, 4, 'yellow'), b('block', 5, 2, 4, 'blue')],
    goal: { do: 'fill', cells: [[5, 2, 4]] },
  },
  {
    id: 'bed',
    world: 'meadow',
    shelf: 'home',
    scene: [
      b('cat', 6, 0, 6),
      b('books', 3, 0, 3),
      b('lamp', 2, 0, 3),
      b('table', 7, 0, 3, 'red'),
      b('tree', 1, 0, 7),
      b('flower', 8, 0, 7, 'pink'),
    ],
    plan: [b('bed', 5, 0, 4, 'sky')],
    goal: { do: 'use', who: 'cat', thing: 'bed' },
  },
  {
    id: 'boat',
    world: 'river',
    shelf: 'go',
    scene: [...POND, b('dog', 4, 0, 7), b('tree', 8, 0, 7), b('palm', 1, 0, 7), b('duck', 7, 0, 2)],
    plan: [
      b('block', 3, 0, 4, 'orange'),
      b('block', 4, 0, 4, 'orange'),
      b('block', 5, 0, 4, 'orange'),
      b('sail', 4, 1, 4, 'red'),
    ],
    goal: { do: 'ride', who: 'dog', on: 'water' },
  },
  {
    id: 'rail',
    world: 'meadow',
    shelf: 'go',
    scene: [
      ...without(RAIL, RAIL_GAP),
      b('engine', 3, 0, 6, 'red', 2),
      b('coach', 4, 0, 6, 'yellow', 2),
      b('station', 6, 0, 3, 'blue'),
      b('tree', 3, 0, 4),
      b('cow', 5, 0, 4),
      b('person', 6, 0, 8, 'green'),
    ],
    plan: only(RAIL, RAIL_GAP),
    goal: { do: 'visit', k: 'engine', cell: [6, 2] },
  },
  {
    id: 'king',
    world: 'castle',
    shelf: 'castle',
    scene: [
      ...without(
        WALL.map(([x, z]) => b('battle', x, 0, z, 'grey')),
        WALL_GAP,
      ),
      b('king', 4, 0, 3, 'purple'),
      b('throne', 5, 0, 3, 'red'),
      b('dragon', 5, 0, 8, 'green'),
      b('tree', 1, 0, 7),
      b('torch', 8, 0, 3),
    ],
    plan: WALL_GAP.map(([x, z]) => b('battle', x, 0, z, 'grey')),
    goal: { do: 'safe', who: 'king', from: 'dragon' },
  },
  {
    id: 'rocket',
    world: 'moon',
    shelf: 'go',
    scene: [
      b('alien', 4, 0, 7, 'green'),
      b('crystal', 2, 0, 2, 'purple'),
      b('dish', 8, 0, 3, 'orange'),
      b('planet', 1, 0, 6, 'pink'),
    ],
    plan: [b('jet', 5, 0, 4), b('block', 5, 1, 4, 'white'), b('window', 5, 2, 4, 'red'), b('spike', 5, 3, 4, 'red')],
    goal: { do: 'ride', who: 'alien', on: 'air' },
  },
  {
    id: 'igloo',
    world: 'snow',
    shelf: 'snow',
    scene: [b('penguin', 5, 0, 4), b('pine', 1, 0, 2), b('pine', 8, 0, 6), b('icicle', 8, 0, 2), b('snowman', 2, 0, 7)],
    plan: [
      ...[
        [4, 4],
        [6, 4],
        [5, 3],
      ].flatMap(([x, z]) => [b('ice', x, 0, z), b('ice', x, 1, z)]),
      // The one over his head comes last.
      ...[4, 6, 5].map((x) => b('snow', x, 2, 4, 'sky')),
    ],
    goal: { do: 'roof', who: 'penguin' },
  },
  {
    id: 'pirate',
    world: 'sea',
    shelf: 'sea',
    scene: [
      ...POND,
      b('pirate', 4, 0, 7, 'red'),
      b('parrot', 6, 0, 7, 'green'),
      b('palm', 9, 0, 8),
      b('chest', 2, 0, 8),
      b('shark', 8, 0, 1),
    ],
    plan: [
      b('hull', 3, 0, 4, 'brown'),
      b('hull', 4, 0, 4, 'brown'),
      b('bow', 5, 0, 4, 'brown'),
      b('sail', 4, 1, 4, 'red'),
      b('jolly', 3, 1, 4),
    ],
    goal: { do: 'ride', who: 'pirate', on: 'water' },
  },
  {
    id: 'round',
    world: 'globe',
    shelf: 'globe',
    scene: [b('panda', 4, 0, 7), b('lion', 8, 0, 6), b('mill', 8, 0, 1, 'pink'), b('tree', 1, 0, 1)],
    plan: [
      b('spin', 5, 0, 4),
      b('block', 5, 1, 4, 'yellow'),
      ...[
        [4, 4],
        [6, 4],
        [5, 3],
        [5, 5],
      ].map(([x, z]) => b('block', x, 1, z, 'pink')),
    ],
    goal: { do: 'ride', who: 'panda', on: 'round' },
  },
  {
    id: 'trex',
    world: 'dino',
    shelf: 'home',
    scene: [
      ...without(PEN, PEN_GAP),
      b('trex', 4, 0, 3, 'red'),
      b('longneck', 7, 0, 8, 'green'),
      b('egg', 8, 0, 6, 'yellow'),
      b('fern', 1, 0, 8),
      b('palm', 9, 0, 2),
    ],
    plan: only(PEN, PEN_GAP),
    goal: { do: 'safe', who: 'trex', from: 'longneck' },
  },
  {
    id: 'torch',
    world: 'castle',
    night: true,
    shelf: 'castle',
    scene: [
      ...TOWERS.flatMap(([x, z], i) => span(0, i % 2 ? 2 : 1).map((y) => b('battle', x, y, z, i % 2 ? 'purple' : 'grey'))),
      b('knight', 4, 0, 6, 'red'),
      b('horse', 6, 0, 6, 'brown'),
    ],
    plan: TOWERS.map(([x, z], i) => b('torch', x, i % 2 ? 3 : 2, z)),
    goal: { do: 'fill', k: ['torch', 'lamp', 'beacon', 'campfire'], cells: TOWERS.map(([x, z], i) => [x, i % 2 ? 3 : 2, z]) },
  },
  {
    id: 'gifts',
    world: 'snow',
    shelf: 'home',
    scene: [b('xmas', 5, 0, 3), b('skier', 7, 0, 7, 'purple'), b('deer', 2, 0, 7), b('snowman', 8, 0, 2), b('pine', 1, 0, 2)],
    plan: [
      [4, 3, 'red'],
      [6, 3, 'blue'],
      [4, 4, 'yellow'],
      [5, 4, 'pink'],
      [6, 4, 'green'],
    ].map(([x, z, c]) => b('gift', x, 0, z, c)),
    goal: { do: 'have', k: ['gift'], n: 5 },
  },
  {
    id: 'fly',
    world: 'meadow',
    shelf: 'go',
    scene: [b('person', 3, 0, 7, 'blue'), b('tree', 1, 0, 2), b('tree', 8, 0, 7), b('flower', 7, 0, 2, 'pink')],
    plan: [
      b('block', 4, 0, 4, 'red'),
      b('block', 5, 0, 4, 'red'),
      b('window', 6, 0, 4, 'red'),
      b('block', 3, 0, 4, 'yellow'),
      b('prop', 5, 1, 4),
    ],
    goal: { do: 'act', on: 'air' },
  },
  {
    id: 'slide',
    world: 'snow',
    shelf: 'home',
    scene: [b('seal', 6, 0, 7), b('bear', 2, 0, 6, 'red'), b('igloo', 2, 0, 2), b('pine', 8, 0, 2)],
    plan: [b('slide', 5, 0, 4, 'sky', 3)],
    goal: { do: 'use', who: 'seal', thing: 'slide' },
  },
  {
    id: 'road',
    world: 'meadow',
    shelf: 'go',
    scene: [
      ...without(ROAD, ROAD_GAP),
      b('bus', 1, 0, 5, 'yellow'),
      ...[0, 1].flatMap((y) => [6, 7].map((x) => b(y ? 'window' : 'block', x, y, 0, 'orange'))),
      b('roof', 6, 2, 0, 'red', 0),
      b('roof', 7, 2, 0, 'red', 2),
      b('person', 6, 0, 4, 'green'),
      b('tree', 2, 0, 2),
    ],
    plan: only(ROAD, ROAD_GAP),
    goal: { do: 'visit', k: 'bus', cell: [7, 2] },
  },
  {
    id: 'volcano',
    world: 'dino',
    shelf: 'build',
    scene: [
      b('volcano', 5, 0, 3),
      b('horns', 7, 0, 7, 'orange'),
      b('flyer', 2, 0, 6, 'purple'),
      b('fern', 1, 0, 2),
      b('palm', 9, 0, 3),
    ],
    plan: [b('switch', 5, 0, 5)],
    goal: { do: 'pop', k: 'volcano' },
  },
  {
    id: 'stars',
    world: 'moon',
    shelf: 'build',
    scene: [
      b('star', 2, 2, 4),
      b('star', 4, 3, 4),
      b('star', 6, 4, 4),
      b('alien', 4, 0, 7, 'purple'),
      b('ufo', 8, 0, 7, 'green'),
    ],
    plan: [
      [2, 2, 'green'],
      [4, 3, 'yellow'],
      [6, 4, 'red'],
    ].flatMap(([x, n, c]) => span(0, n - 1).map((y) => b('block', x, y, 4, c))),
    goal: {
      do: 'fill',
      cells: [
        [2, 1, 4],
        [4, 2, 4],
        [6, 3, 4],
      ],
    },
  },
  {
    id: 'rover',
    world: 'moon',
    shelf: 'go',
    scene: [b('astro', 4, 0, 7), b('crystal', 1, 0, 2, 'sky'), b('crystal', 8, 0, 2, 'pink'), b('dish', 8, 0, 8, 'orange')],
    plan: [b('wheel', 4, 0, 4), b('block', 5, 0, 4, 'white'), b('wheel', 6, 0, 4), b('chair', 5, 1, 4, 'orange', 3)],
    goal: { do: 'ride', who: 'astro', on: 'road' },
  },
  {
    id: 'cannon',
    world: 'sea',
    shelf: 'sea',
    scene: [
      ...POND,
      ...[3, 4, 5].map((x) => b('hull', x, 0, 3, 'brown')),
      b('bow', 6, 0, 3, 'brown'),
      b('sail', 4, 1, 3, 'red'),
      b('pirate', 3, 1, 3, 'blue'),
      b('crab', 3, 0, 8),
      b('palm', 8, 0, 7),
    ],
    plan: [b('cannon', 5, 1, 3)],
    goal: { do: 'pop', k: 'cannon' },
  },
  {
    id: 'light',
    world: 'sea',
    night: true,
    shelf: 'build',
    scene: [
      ...lake(span(1, 8), span(3, 7)),
      b('rock', 4, 0, 1),
      b('rock', 6, 0, 1),
      b('boat', 3, 0, 5, 'red'),
      b('octopus', 7, 0, 6, 'purple'),
    ],
    plan: [b('block', 5, 0, 1, 'red'), b('block', 5, 1, 1, 'white'), b('block', 5, 2, 1, 'red'), b('lamp', 5, 3, 1)],
    goal: { do: 'high', y: 3 },
  },
  {
    id: 'mend',
    world: 'castle',
    shelf: 'castle',
    scene: castle().filter((o) => !inGap(o, CASTLE_GAP)),
    plan: castle().filter((o) => inGap(o, CASTLE_GAP)),
    goal: { do: 'fill', cells: CASTLE_GAP },
  },
  {
    id: 'places',
    world: 'globe',
    shelf: 'globe',
    scene: [b('elephant', 3, 0, 7), b('roo', 7, 0, 7), b('globe', 5, 0, 8), b('tree', 1, 0, 1)],
    plan: [b('paris', 2, 0, 3), b('london', 4, 0, 2), b('egypt', 6, 0, 3), b('japan', 8, 0, 2)],
    goal: { do: 'have', each: true, n: 4, k: ['paris', 'london', 'egypt', 'japan', 'india', 'mill'] },
  },
  {
    id: 'mydino',
    world: 'dino',
    shelf: 'friend',
    scene: [b('person', 2, 0, 7, 'blue'), b('fern', 1, 0, 2), b('palm', 8, 0, 1), b('egg', 8, 0, 7, 'yellow')],
    plan: [
      b('block', 4, 0, 4, 'green'),
      b('block', 6, 0, 4, 'green'),
      ...[3, 4, 5, 6].map((x) => b('block', x, 1, 4, 'green')),
      b('block', 6, 2, 4, 'green'),
      b('face', 6, 3, 4, 'green'),
      b('spike', 4, 2, 4, 'orange'),
    ],
    goal: { do: 'act', on: 'walk' },
  },
  {
    id: 'world',
    world: 'globe',
    shelf: 'build',
    scene: globe().filter((o) => !GLOBE_GAP.some((g) => g.x === o.x && g.y === o.y && g.z === o.z)),
    plan: GLOBE_GAP,
    goal: { do: 'fill', cells: GLOBE_GAP.map(({ x, y, z }) => [x, y, z]) },
  },
];
export const MISSIONS = Object.freeze(LIST.map((m) => ({ ...m, say: MISSION_LINES[m.id] })));
// Its picture shows what it is about, and leaves out what only stands around.
const WHOLE = new Set(['rail', 'road', 'king', 'trex', 'torch', 'mend', 'world', 'cannon', 'light']);
export const pictureOf = ({ id, scene, plan, goal }) => {
  const about = [goal.who, goal.k, 'star', 'xmas'].flat();
  return [
    ...scene.filter((o) => (WHOLE.has(id) ? !['tree', 'palm', 'crab', 'cow'].includes(o.k) : about.includes(o.k))),
    ...plan,
  ];
};
export const missionKey = (id) => `m-${id}`;

// The mission on this board: everything moved to the middle.
export function laidOut({ scene, plan, goal, ...mission }, size) {
  const by = Math.floor((size - 10) / 2);
  const move = (list) => list.map((o) => ({ ...o, x: o.x + by, z: o.z + by }));
  return {
    ...mission,
    scene: move(scene),
    plan: move(plan),
    goal: {
      ...goal,
      ...(goal.cells ? { cells: goal.cells.map(([x, y, z]) => [x + by, y, z + by]) } : {}),
      ...(goal.cell ? { cell: goal.cell.map((v) => v + by) } : {}),
    },
  };
}

const same = (a, o) => a.k === o.k && a.x === o.x && a.y === o.y && a.z === o.z;
const has = (blocks, o) => blocks.some((a) => same(a, o));
// What the mission needs stays where it is: he can paint it and build on it, but not lose it.
export const keepsScene = (mission, blocks) => mission.scene.every((o) => has(blocks, o));

// Something else stands where this has to go.
function inTheWay(used, o) {
  if (PIECE[o.k].flat) return used.get(flatKey(o.x, o.y, o.z));
  for (let h = 0; h < tall(o.k); h += 1) if (used.has(`${o.x},${o.y + h},${o.z}`)) return used.get(`${o.x},${o.y + h},${o.z}`);
  return undefined;
}

// How far he is. `missing` is what is left of one way to do it, as far as it still fits, and `extra` what is
// in the way of that. `spare` is everything else he added: fine, unless it does not work.
export function standing(mission, blocks, size, won) {
  const missing = mission.plan.filter((o) => !has(blocks, o) && fits(blocks, o, size));
  const seen = progress(mission.goal, blocks, size);
  const [found, total] = seen ?? [0, 0];
  const live = isLive(mission.goal),
    used = occupied(blocks);
  const added = (i) => i !== undefined && !has(mission.scene, blocks[i]) && !has(mission.plan, blocks[i]);
  const blocked = mission.plan.filter((o) => !has(blocks, o)).map((o) => inTheWay(used, o));
  return {
    found,
    total,
    missing,
    // While he can still do it in his own way, nobody complains.
    extra: live || !missing.length ? [...new Set(blocked.filter(added))] : [],
    spare: blocks.map((_, i) => i).filter(added),
    live,
    done: won || Boolean(seen && found === total),
  };
}
