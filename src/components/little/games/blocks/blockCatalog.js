// What a child can build with, and where. Pure data.
export const MAX_HEIGHT = 10;
export const MAX_BLOCKS = 400;
export const GRID = Object.freeze({ little: 8, big: 10 });

export const COLOURS = Object.freeze([
  { id: 'red', hex: '#ef4444' }, { id: 'orange', hex: '#f97316' }, { id: 'yellow', hex: '#facc15' },
  { id: 'green', hex: '#22c55e' }, { id: 'blue', hex: '#3b82f6' }, { id: 'purple', hex: '#a855f7' },
  { id: 'white', hex: '#f8ecd2' }, { id: 'brown', hex: '#a0602c' },
]);
export const COLOUR = Object.freeze(Object.fromEntries(COLOURS.map((c) => [c.id, c.hex])));

// `tall` is how many levels it fills. `fixed` pieces always keep their own colour.
export const PIECES = Object.freeze([
  { id: 'block', word: 'Block' },
  { id: 'roof', word: 'Roof' },
  { id: 'arch', word: 'Arch' },
  { id: 'dome', word: 'Dome' },
  { id: 'window', word: 'Window' },
  { id: 'door', word: 'Door', tall: 2 },
  { id: 'wheel', word: 'Wheel', fixed: 'white' },
  { id: 'face', word: 'Face' },
  { id: 'lamp', word: 'Lamp', fixed: 'yellow' },
  { id: 'jet', word: 'Jet', fixed: 'white' },
  { id: 'prop', word: 'Spinner', fixed: 'white' },
  { id: 'tree', word: 'Tree', tall: 2, fixed: 'green' },
  { id: 'dino', word: 'Dino', friend: true },
  { id: 'person', word: 'Friend', friend: true },
]);
export const PIECE = Object.freeze(Object.fromEntries(PIECES.map((p) => [p.id, p])));

export const WORLDS = Object.freeze([
  { id: 'meadow', word: 'Meadow', plate: '#7fc862', stud: '#8fd872', rim: '#8d6e4e', road: '#5b6472' },
  { id: 'river', word: 'River', plate: '#66c3a0', stud: '#78d4b0', rim: '#2f7d8c', road: '#8a7a63' },
  { id: 'dino', word: 'Island', plate: '#e4c176', stud: '#f0d28c', rim: '#8a5a2c', road: '#6f5136' },
  { id: 'moon', word: 'Moon', plate: '#bcc6d8', stud: '#ced7e6', rim: '#5b6685', road: '#3c4566' },
]);
export const WORLD = Object.freeze(Object.fromEntries(WORLDS.map((w) => [w.id, w])));
export const worldArt = (id) => `/art/blocks/world-${id}.webp`;
