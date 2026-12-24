// Build Lab — modular LEGO + Minecraft sandbox, step-by-step visual Build Challenges
// (Bridge, Rocket, House, Rover), and My Creations for Amari (5–6) and Askia (3).

export const GRID_BIG = 12;
export const GRID_LITTLE = 10;
export const MAX_HEIGHT = 12;
export const MAX_BLOCKS = 260;

// Five visual piece categories matching the Build Lab tool table.
export const PIECE_TABS = Object.freeze([
  { id: 'blocks', word: 'Blocks' },
  { id: 'shapes', word: 'Shapes' },
  { id: 'wheels', word: 'Wheels' },
  { id: 'moving', word: 'Moving' },
  { id: 'decor', word: 'People & Fun' },
]);

// size: [widthX, heightY, depthZ] before rotation (rot: 0, 1, 2, 3 quarter turns).
export const PIECES = Object.freeze([
  // Blocks — walls, foundations and structures
  { id: 'cube', name: 'Block', tab: 'blocks', size: [1, 1, 1], studs: true, little: true },
  { id: 'brick2', name: '2×1 Brick', tab: 'blocks', size: [2, 1, 1], studs: true, rotatable: true, little: true },
  { id: 'beam4', name: 'Long beam', tab: 'blocks', size: [4, 1, 1], studs: true, rotatable: true, little: false },
  { id: 'brick4', name: 'Big square', tab: 'blocks', size: [2, 1, 2], studs: true, little: true },
  { id: 'plate', name: 'Flat tile', tab: 'blocks', size: [2, 1, 2], studs: true, flat: true, little: false },
  // Shapes — slopes, curves and roofs
  { id: 'slope', name: 'Roof ramp', tab: 'shapes', size: [1, 1, 1], studs: false, rotatable: true, directional: true, little: true },
  { id: 'arch', name: 'Archway', tab: 'shapes', size: [2, 1, 1], studs: true, rotatable: true, little: false },
  { id: 'dome', name: 'Round dome', tab: 'shapes', size: [1, 1, 1], studs: false, little: false },
  // Wheels — cars, trains and rovers
  { id: 'wheel', name: 'Wheel', tab: 'wheels', size: [1, 1, 1], studs: false, rotatable: true, spins: true, little: true },
  { id: 'bumper', name: 'Car front', tab: 'wheels', size: [2, 1, 1], studs: true, rotatable: true, directional: true, little: false },
  // Moving parts — doors, hinges and propellers
  { id: 'door', name: 'Door', tab: 'moving', size: [1, 2, 1], studs: false, rotatable: true, directional: true, swings: true, little: false },
  { id: 'propeller', name: 'Propeller', tab: 'moving', size: [1, 1, 1], studs: false, flies: true, little: true },
  { id: 'booster', name: 'Rocket jet', tab: 'moving', size: [1, 1, 1], studs: false, flies: true, little: false },
  // People & Fun — LEGO people, windows, lights, trees and friends
  { id: 'person', name: 'Mini figure', tab: 'decor', size: [1, 1, 1], studs: false, rotatable: true, directional: true, explorer: true, alive: true, little: true },
  { id: 'window', name: 'Window', tab: 'decor', size: [1, 1, 1], studs: true, glows: true, little: true },
  { id: 'lamp', name: 'Glow lamp', tab: 'decor', size: [1, 1, 1], studs: false, glows: true, little: false },
  { id: 'tree', name: 'Tree', tab: 'decor', size: [1, 2, 1], studs: false, sways: true, little: true },
  { id: 'dino', name: 'Dino', tab: 'decor', size: [1, 1, 1], studs: false, rotatable: true, directional: true, alive: true, little: true },
  { id: 'astro', name: 'Bot pal', tab: 'decor', size: [1, 1, 1], studs: false, rotatable: true, directional: true, explorer: true, alive: true, little: false },
]);

export const PIECE_BY_ID = Object.freeze(Object.fromEntries(PIECES.map((p) => [p.id, p])));
export const LITTLE_PIECES = Object.freeze(PIECES.filter((p) => p.little));

export const COLOURS = Object.freeze([
  { id: 'cream', name: 'Cream', hex: '#f5e6c8', little: true },
  { id: 'slate', name: 'Slate', hex: '#64748b', little: true },
  { id: 'red', name: 'Red', hex: '#ef4444', little: true },
  { id: 'blue', name: 'Blue', hex: '#3b82f6', little: true },
  { id: 'yellow', name: 'Yellow', hex: '#facc15', little: true },
  { id: 'green', name: 'Green', hex: '#22c55e', little: true },
  { id: 'purple', name: 'Purple', hex: '#8b5cf6', little: false },
  { id: 'orange', name: 'Orange', hex: '#f97316', little: false },
  { id: 'aqua', name: 'Aqua', hex: '#06b6d4', little: false },
  { id: 'wood', name: 'Wood', hex: '#b45309', little: false },
  { id: 'gold', name: 'Gold', hex: '#eab308', metallic: true, little: false },
]);

export const COLOUR_BY_ID = Object.freeze(Object.fromEntries(COLOURS.map((c) => [c.id, c])));
export const LITTLE_COLOURS = Object.freeze(COLOURS.filter((c) => c.little));

export const WORLDS = Object.freeze([
  { id: 'river', name: 'River Meadow', sky: '#bae6fd', nightSky: '#0f172a', plate: '#9bc963', rim: '#8d6e4e', ground: '#7cc4fa', accent: '#7c3aed', hasRiver: true },
  { id: 'meadow', name: 'Rocket Meadow', sky: '#93c5fd', nightSky: '#0f172a', plate: '#86cc66', rim: '#4f46e5', ground: '#86efac', accent: '#f97316' },
  { id: 'dino', name: 'Dino Island', sky: '#67e8f9', nightSky: '#131b2e', plate: '#4ade80', rim: '#15803d', ground: '#4d7c0f', accent: '#f97316' },
  { id: 'moon', name: 'Moon Base', sky: '#1e1b4b', nightSky: '#06071a', plate: '#cbd5e1', rim: '#64748b', ground: '#475569', accent: '#38bdf8' },
]);

export const WORLD_BY_ID = Object.freeze(Object.fromEntries(WORLDS.map((w) => [w.id, w])));

const b = (kind, dx, y, dz, colour, rot = 0) => Object.freeze({ kind, dx, y, dz, colour, rot });

export const CHALLENGES = Object.freeze([
  {
    id: 'bridge',
    name: 'Build a bridge',
    world: 'river',
    little: true,
    steps: Object.freeze([
      {
        title: 'Place the bridge feet.',
        piece: 'brick2',
        colour: 'slate',
        blocks: Object.freeze([
          b('brick2', -2, 0, 0, 'slate', 1),
          b('brick2', 2, 0, 0, 'slate', 1),
        ]),
      },
      {
        title: 'Stack the bridge pillars.',
        piece: 'cube',
        colour: 'cream',
        blocks: Object.freeze([
          b('cube', -2, 1, 0, 'cream'), b('cube', -2, 2, 0, 'cream'),
          b('cube', 2, 1, 0, 'cream'), b('cube', 2, 2, 0, 'cream'),
        ]),
      },
      {
        title: 'Add the pillar tops.',
        piece: 'brick2',
        colour: 'slate',
        blocks: Object.freeze([
          b('brick2', -2, 3, 0, 'slate', 1),
          b('brick2', 2, 3, 0, 'slate', 1),
        ]),
      },
      {
        title: 'Put the long beam here.',
        piece: 'beam4',
        colour: 'cream',
        blocks: Object.freeze([
          b('beam4', -2, 4, 0, 'cream', 0),
          b('cube', 2, 4, 0, 'cream', 0),
        ]),
      },
      {
        title: 'Add glowing lamps and a friend!',
        piece: 'person',
        colour: 'blue',
        blocks: Object.freeze([
          b('lamp', -2, 5, 0, 'yellow'),
          b('lamp', 2, 5, 0, 'yellow'),
          b('person', 0, 5, 0, 'blue'),
        ]),
      },
    ]),
  },
  {
    id: 'rocket',
    name: 'Build a rocket',
    world: 'moon',
    little: true,
    steps: Object.freeze([
      {
        title: 'Snap the rocket jet.',
        piece: 'booster',
        colour: 'orange',
        blocks: Object.freeze([b('booster', 0, 0, 0, 'orange')]),
      },
      {
        title: 'Add the four fins.',
        piece: 'slope',
        colour: 'red',
        blocks: Object.freeze([
          b('slope', -1, 0, 0, 'red', 1), b('slope', 1, 0, 0, 'red', 3),
          b('slope', 0, 0, -1, 'red', 0), b('slope', 0, 0, 1, 'red', 2),
        ]),
      },
      {
        title: 'Stack the rocket body.',
        piece: 'cube',
        colour: 'cream',
        blocks: Object.freeze([b('cube', 0, 1, 0, 'cream'), b('cube', 0, 2, 0, 'cream')]),
      },
      {
        title: 'Add the space window.',
        piece: 'window',
        colour: 'blue',
        blocks: Object.freeze([b('window', 0, 3, 0, 'blue')]),
      },
      {
        title: 'Top it with a round dome!',
        piece: 'dome',
        colour: 'red',
        blocks: Object.freeze([b('dome', 0, 4, 0, 'red')]),
      },
    ]),
  },
  {
    id: 'house',
    name: 'Build a house',
    world: 'meadow',
    little: true,
    steps: Object.freeze([
      {
        title: 'Build the front walls.',
        piece: 'brick2',
        colour: 'yellow',
        blocks: Object.freeze([
          b('brick2', -1, 0, -1, 'yellow', 0), b('cube', 1, 0, -1, 'yellow'),
          b('cube', -1, 0, 0, 'yellow'), b('cube', 1, 0, 0, 'yellow'),
        ]),
      },
      {
        title: 'Add the cosy door.',
        piece: 'door',
        colour: 'red',
        blocks: Object.freeze([b('door', 0, 0, 0, 'red', 0)]),
      },
      {
        title: 'Put in sunny windows.',
        piece: 'window',
        colour: 'aqua',
        blocks: Object.freeze([
          b('window', -1, 1, 0, 'aqua'),
          b('window', 1, 1, 0, 'aqua'),
          b('brick2', -1, 1, -1, 'yellow', 0), b('cube', 1, 1, -1, 'yellow'),
        ]),
      },
      {
        title: 'Snap on the red roof.',
        piece: 'slope',
        colour: 'red',
        blocks: Object.freeze([
          b('slope', -1, 2, 0, 'red', 1), b('cube', 0, 2, 0, 'red'), b('slope', 1, 2, 0, 'red', 3),
          b('slope', -1, 2, -1, 'red', 1), b('cube', 0, 2, -1, 'red'), b('slope', 1, 2, -1, 'red', 3),
        ]),
      },
      {
        title: 'Add a tree and a mini figure!',
        piece: 'person',
        colour: 'red',
        blocks: Object.freeze([
          b('tree', 2, 0, 1, 'green'),
          b('person', -2, 0, 1, 'red'),
        ]),
      },
    ]),
  },
  {
    id: 'rover',
    name: 'Build a rover',
    world: 'moon',
    little: false,
    steps: Object.freeze([
      {
        title: 'Put on four big wheels.',
        piece: 'wheel',
        colour: 'slate',
        blocks: Object.freeze([
          b('wheel', -1, 0, -1, 'slate', 0), b('wheel', 1, 0, -1, 'slate', 0),
          b('wheel', -1, 0, 1, 'slate', 0), b('wheel', 1, 0, 1, 'slate', 0),
        ]),
      },
      {
        title: 'Add the rover body.',
        piece: 'brick4',
        colour: 'blue',
        blocks: Object.freeze([b('brick4', -1, 1, -1, 'blue'), b('brick2', 1, 1, -1, 'blue', 1)]),
      },
      {
        title: 'Add the driver window.',
        piece: 'window',
        colour: 'aqua',
        blocks: Object.freeze([b('window', 0, 2, 0, 'aqua')]),
      },
      {
        title: 'Add a spinning propeller!',
        piece: 'propeller',
        colour: 'yellow',
        blocks: Object.freeze([b('propeller', 0, 3, 0, 'yellow'), b('lamp', 1, 2, 0, 'yellow')]),
      },
    ]),
  },
]);

export const CHALLENGE_BY_ID = Object.freeze(Object.fromEntries(CHALLENGES.map((c) => [c.id, c])));

export function pieceCells(kind, rot = 0) {
  const piece = PIECE_BY_ID[kind] ?? PIECE_BY_ID.cube;
  const [sx, sy, sz] = piece.size;
  const quarter = ((rot % 4) + 4) % 4;
  const swap = quarter % 2 === 1;
  const wx = swap ? sz : sx;
  const wz = swap ? sx : sz;
  const cells = [];
  for (let x = 0; x < wx; x += 1) {
    for (let y = 0; y < sy; y += 1) {
      for (let z = 0; z < wz; z += 1) {
        cells.push([x, y, z]);
      }
    }
  }
  return cells;
}

export function stepBlocks(challengeId, stepIndex, gridSize) {
  const ch = CHALLENGE_BY_ID[challengeId];
  const step = ch?.steps?.[stepIndex];
  if (!step) return [];
  const mid = Math.floor(gridSize / 2);
  return step.blocks.map((item, idx) => ({
    id: `ghost-${challengeId}-${stepIndex}-${idx}`,
    kind: item.kind,
    x: mid + item.dx,
    y: item.y,
    z: mid + item.dz,
    colour: item.colour,
    rot: item.rot ?? 0,
  }));
}
