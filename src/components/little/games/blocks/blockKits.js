// The boxes of special bricks: a castle, the whole world, space, pirates, snow and dinosaurs.
// Each one belongs with a place, but its bricks can be used anywhere. Pure data.
//
// roams   drives about on the open board, so it asks for no road
// perch   false: nobody sits on top of it
// wild    cannot open a door
const kit = (id, list) => list.map((piece) => ({ shelf: id, ...piece }));
const friend = (id, word, more = {}) => ({ id, word, friend: true, ...more });
const thing = (id, word, more = {}) => ({ id, word, loose: true, perch: false, ...more });

export const KITS = Object.freeze([
  { id: 'castle', word: 'Castle', show: 'turret', world: 'castle' },
  { id: 'globe', word: 'Globe', show: 'globe', world: 'globe' },
  { id: 'space', word: 'Space', show: 'ufo', world: 'moon' },
  { id: 'sea', word: 'Pirates', show: 'jolly', world: 'sea' },
  { id: 'snow', word: 'Snow', show: 'xmas', world: 'snow' },
  { id: 'dinos', word: 'Dinosaurs', show: 'trex', world: 'dino' },
]);

// Everything for cars, diggers and rescue trucks.
// rolls   a wheel: whatever stands on it can drive
// front   has a front, and the vehicle goes that way (along +x when r is 0); a number counts for so many
export const CAR_PIECES = kit('cars', [
  { id: 'tyre', word: 'Big wheel', fixed: 'black', rolls: true },
  { id: 'tread', word: 'Tracks', fixed: 'black', rolls: true, also: ['robots'] },
  { id: 'cabin', word: 'Cabin', front: true },
  { id: 'bonnet', word: 'Nose', front: true, works: 'lamp' },
  { id: 'guard', word: 'Over wheel' },
  { id: 'seat', word: 'Seat', front: true, bed: 0.42 },
  { id: 'lights', word: 'Lights', fixed: 'yellow', front: true, works: 'lamp' },
  { id: 'siren', word: 'Siren', fixed: 'blue' },
  { id: 'aid', word: 'Rescue box', fixed: 'blue' },
  { id: 'bars', word: 'Bars' },
  { id: 'ladder', word: 'Ladder' },
  { id: 'tank', word: 'Tank' },
  { id: 'scoop', word: 'Digger', front: true },
  { id: 'spoiler', word: 'Racing wing' },
]);

// Moving parts (blockMachine.js).
// axle    passes the turning of a motor on
export const MACHINE_PIECES = kit('moves', [
  { id: 'hinge', word: 'Hinge', works: 'hinge' },
  { id: 'motor', word: 'Motor', fixed: 'yellow', works: 'motor', also: ['power'] },
  { id: 'gear', word: 'Gear', axle: true },
  { id: 'axle', word: 'Axle', fixed: 'blue', axle: true },
  { id: 'fan', word: 'Propeller', axle: true },
  { id: 'pulley', word: 'Pulley', fixed: 'blue', works: 'pulley' },
  { id: 'belt', word: 'Conveyor', fixed: 'grey', works: 'belt' },
  { id: 'crate', word: 'Box', loose: true },
  { id: 'glowlamp', word: 'Light', works: 'lamp', also: ['power'] },
]);

// Electricity (blockCircuit.js): a battery, wires, and what they work.
export const POWER_PIECES = kit('power', [
  { id: 'battery', word: 'Battery', fixed: 'yellow' },
  { id: 'wire', word: 'Wire', loose: true, perch: false },
  { id: 'sensor', word: 'Sensor', fixed: 'blue', loose: true, perch: false, also: ['robots'] },
  { id: 'bulb', word: 'Bulb', loose: true, perch: false, works: 'lamp' },
  { id: 'disco', word: 'Disco ball', fixed: 'purple', loose: true, perch: false, works: 'lamp' },
  { id: 'bell', word: 'Bell', fixed: 'yellow', loose: true, perch: false, works: 'pop' },
]);

// Robots, and further down dinosaurs, that he builds himself (blockLimbs.js). Legs carry whatever stands on them, and
// wings lift it.
// limb    moves by itself, or as it walks
// flaps   wings: it flies about
export const ROBOT_PIECES = kit('robots', [
  { id: 'rhead', word: 'Head', front: 9, works: 'lamp', limb: true },
  { id: 'rbody', word: 'Body', front: true, limb: true },
  { id: 'rarm', word: 'Arm', front: true, limb: true },
  { id: 'rclaw', word: 'Claw', front: true, limb: true },
  { id: 'rleg', word: 'Legs', front: true, rolls: true, limb: true },
  { id: 'radar', word: 'Radar', limb: true },
]);

export const KIT_PIECES = [
  ...kit('castle', [
    { id: 'battle', word: 'Wall' },
    { id: 'turret', word: 'Top', perch: false },
    { id: 'gate', word: 'Gate', tall: 2, works: 'door' },
    { id: 'shield', word: 'Shield' },
    thing('torch', 'Torch', { fixed: 'orange', works: 'lamp' }),
    { id: 'throne', word: 'Throne', bed: 0.48 },
    friend('king', 'King'),
    friend('knight', 'Knight'),
    friend('horse', 'Horse'),
    friend('dragon', 'Dragon', { wild: true }),
  ]),
  ...kit('globe', [
    thing('spin', 'Turner', { fixed: 'red' }),
    thing('globe', 'Globe', { fixed: 'blue' }),
    thing('paris', 'Paris', { tall: 3, fixed: 'brown' }),
    thing('london', 'London', { tall: 3, fixed: 'brown' }),
    thing('egypt', 'Egypt', { fixed: 'yellow' }),
    thing('japan', 'Japan', { tall: 3, fixed: 'red' }),
    thing('india', 'India', { tall: 2, fixed: 'white' }),
    thing('mill', 'Holland', { tall: 2 }),
    friend('panda', 'Panda', { fixed: 'white' }),
    friend('lion', 'Lion', { fixed: 'orange' }),
    friend('elephant', 'Elephant', { fixed: 'grey' }),
    friend('roo', 'Kangaroo', { fixed: 'brown' }),
  ]),
  ...kit('space', [
    friend('astro', 'Astro', { fixed: 'white' }),
    friend('alien', 'Alien'),
    { id: 'ufo', word: 'Saucer' },
    { id: 'rover', word: 'Rover', rides: 'road', loose: true, bed: 0.56, roams: true },
    thing('dish', 'Dish'),
    { id: 'pod', word: 'Pod' },
    thing('crystal', 'Crystal'),
    thing('planet', 'Planet'),
    thing('star', 'Star', { fixed: 'yellow' }),
  ]),
  ...kit('sea', [
    { id: 'hull', word: 'Ship' },
    { id: 'bow', word: 'Front' },
    thing('jolly', 'Flag', { tall: 2, fixed: 'black' }),
    thing('helm', 'Wheel', { fixed: 'brown' }),
    { id: 'cannon', word: 'Cannon', fixed: 'black', loose: true, perch: false, works: 'pop' },
    { id: 'chest', word: 'Treasure', fixed: 'brown', loose: true, perch: false, works: 'pop' },
    thing('barrel', 'Barrel', { fixed: 'brown' }),
    thing('beacon', 'Lighthouse', { tall: 3, works: 'lamp' }),
    friend('pirate', 'Pirate'),
    friend('parrot', 'Parrot'),
    friend('crab', 'Crab', { fixed: 'red' }),
    friend('shark', 'Shark', { fixed: 'grey', swims: true }),
    friend('octopus', 'Octopus', { swims: true }),
  ]),
  ...kit('snow', [
    { id: 'snow', word: 'Snow' },
    { id: 'ice', word: 'Ice', fixed: 'sky' },
    thing('icicle', 'Icicle', { fixed: 'sky' }),
    thing('igloo', 'Igloo', { fixed: 'white' }),
    thing('xmas', 'Lights', { tall: 2, fixed: 'green' }),
    { id: 'sledge', word: 'Sledge', rides: 'road', loose: true, bed: 0.33, roams: true },
    friend('skier', 'Skier'),
    friend('bear', 'Bear'),
    friend('seal', 'Seal', { fixed: 'grey', swims: true }),
    friend('deer', 'Reindeer', { fixed: 'brown' }),
  ]),
  ...kit('dinos', [
    { id: 'dhead', word: 'Head', front: 9, works: 'pop', limb: true },
    { id: 'dneck', word: 'Neck', front: true },
    { id: 'dbody', word: 'Body', front: true },
    { id: 'dleg', word: 'Legs', front: true, rolls: true, limb: true },
    { id: 'dtail', word: 'Tail', front: true, limb: true },
    { id: 'dplate', word: 'Spikes', front: true },
    { id: 'dwing', word: 'Wings', front: true, limb: true, flaps: true },
    friend('trex', 'T. rex', { wild: true }),
    friend('longneck', 'Long neck'),
    friend('horns', 'Horns'),
    friend('flyer', 'Flyer'),
    { id: 'egg', word: 'Egg', loose: true, perch: false, works: 'pop' },
    { id: 'volcano', word: 'Volcano', tall: 2, fixed: 'brown', loose: true, perch: false, works: 'pop' },
    thing('bones', 'Bones', { fixed: 'white' }),
    thing('fern', 'Fern', { fixed: 'green', shelf: 'land' }),
  ]),
];
