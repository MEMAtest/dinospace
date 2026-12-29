// The lands of Dino Park: where each one lies, its colours, and what grows there. Pure: no 3D here.
export const EDGE = Object.freeze([-92, 128, -62, 58]); // so far he can ride
export const SHORE = 63; // here the sea begins
// Each land is a round patch: its middle, how far it reaches, and its colours. The last one that fits wins.
const L = (id, x, z, w, d, colour, spots, low, tall) => Object.freeze({ id, x, z, w, d, colour, spots, low, tall });
export const LANDS = Object.freeze([
  L(
    'wood',
    -28,
    -38,
    27,
    28,
    '#549648',
    ['#478542', '#778343', '#62a34f'],
    ['fern', 'toad', 'leaves', 'mushroom', 'trunk', 'fern'],
    'giant',
  ),
  L(
    'snow',
    -82,
    -46,
    27,
    27,
    '#eaf4fc',
    ['#ffffff', '#cfe4f5', '#dcebf8'],
    ['snowrock', 'icicle', 'snowrock'],
    'pine',
  ),
  L(
    'crystal',
    -74,
    -4,
    21,
    19,
    '#a99bd8',
    ['#9a8bd0', '#bcb0e6', '#8f86c4'],
    ['shard', 'lilac', 'shard', 'lilac', 'lilac'],
    'spike',
  ),
  L(
    'red',
    -52,
    38,
    42,
    30,
    '#dc9560',
    ['#cf8450', '#eaae78', '#c97a4a'],
    ['cactus', 'redrock', 'drygrass', 'drygrass', 'cactus', 'bones'],
    'mesa',
  ),
  L(
    'swamp',
    104,
    18,
    34,
    27,
    '#5c8f5a',
    ['#4a7d52', '#6fa262', '#47785c'],
    ['reeds', 'leaves', 'fern', 'reeds', 'toad', 'trunk'],
    'willow',
  ),
  L(
    'ash',
    104,
    -44,
    36,
    32,
    '#6b5b60',
    ['#57494f', '#7d6a6a', '#4f434b'],
    ['ember', 'darkrock', 'darkrock', 'ember'],
    'stump',
  ),
  L(
    'beach',
    48,
    58,
    72,
    25,
    '#f1dba4',
    ['#f8e8bd', '#e8cd90', '#f4e0ae'],
    ['shell', 'starfish', 'shell', 'drift', 'coconut', 'starfish'],
    'palm',
  ),
]);
export const MEADOW = Object.freeze({
  id: 'meadow',
  colour: '#6cc057',
  spots: ['#5fb150', '#80cc66', '#76c560'],
  low: ['fern', 'leaves', 'bloom', 'rock', 'fern', 'mushroom', 'bloom'],
  tall: 'palm',
});
// How deep inside a land a place is: 1 in the middle, 0 at its edge, less than 0 outside.
export const inLand = ({ x, z, w, d }, px, pz) => 1 - Math.hypot((px - x) / w, (pz - z) / d);
export function landAt(x, z) {
  let best = MEADOW;
  for (const land of LANDS) if (inLand(land, x, z) > 0) best = land;
  return best;
}
// On soft ground his dinosaur leaves footprints.
export const SOFT = Object.freeze({ snow: '#9db8d4', beach: '#c39a5c', red: '#a55f35', ash: '#38292f', crystal: '#75689f' });
// The ways that lead from home into the lands, as lines on the ground. None goes where the footprint job is.
export const WAYS = Object.freeze([
  [
    [-15, 3],
    [-27, 9],
    [-46, 14],
    [-60, 10],
    [-72, 6],
  ],
  [
    [-13, -7],
    [-20, -13],
    [-37, -30],
    [-52, -40],
    [-70, -38],
  ],
  [
    [-10, 13],
    [-18, 24],
    [-22, 36],
    [-44, 48],
  ],
  [
    [8, 14],
    [14, 27],
    [26, 32],
    [44, 32],
    [66, 28],
    [78, 14],
    [98, 12],
  ],
  [
    [76, 16],
    [76, 0],
    [78, -20],
    [84, -36],
    [100, -36],
  ],
]);
