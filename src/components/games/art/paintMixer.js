// The mixing bowl: two paints make a new one. Pure.

export const PAINTS = Object.freeze([
  ['#e45152', 'Red'],
  ['#ed833c', 'Orange'],
  ['#f2c94c', 'Yellow'],
  ['#3b9e64', 'Green'],
  ['#4386cf', 'Blue'],
  ['#8658b8', 'Purple'],
  ['#293343', 'Black'],
  ['#fffdf7', 'White'],
]);

export const NAME_OF = new Map(PAINTS.map(([hex, name]) => [hex, name]));
const HEX_OF = new Map(PAINTS.map(([hex, name]) => [name, hex]));
export const hexOf = (name) => HEX_OF.get(name) ?? MIXED.get(name);

const RECIPES = [
  ['Red', 'White', 'Pink'],
  ['Blue', 'White', 'Light blue'],
  ['Green', 'White', 'Light green'],
  ['Yellow', 'White', 'Cream'],
  ['Orange', 'White', 'Peach'],
  ['Purple', 'White', 'Lilac'],
  ['Black', 'White', 'Grey'],
  ['Yellow', 'Green', 'Lime'],
  ['Blue', 'Green', 'Turquoise'],
  ['Yellow', 'Orange', 'Gold'],
  ['Red', 'Orange', 'Tomato red'],
  ['Red', 'Purple', 'Berry'],
  ['Blue', 'Purple', 'Violet'],
  ['Red', 'Yellow', 'Orange'],
  ['Blue', 'Yellow', 'Green'],
  ['Red', 'Blue', 'Purple'],
  ['Red', 'Green', 'Brown'],
  ['Blue', 'Orange', 'Brown'],
  ['Yellow', 'Purple', 'Brown'],
  ['Green', 'Orange', 'Brown'],
  ['Orange', 'Purple', 'Brown'],
  ['Green', 'Purple', 'Brown'],
  ['Black', 'Red', 'Dark red'],
  ['Black', 'Blue', 'Dark blue'],
  ['Black', 'Green', 'Dark green'],
  ['Black', 'Purple', 'Dark purple'],
  ['Black', 'Yellow', 'Olive'],
  ['Black', 'Orange', 'Dark brown'],
];
export const MIXED = new Map([
  ['Pink', '#f58fb8'],
  ['Light blue', '#8fcdf2'],
  ['Light green', '#a4dd97'],
  ['Cream', '#fcebb0'],
  ['Peach', '#f9c199'],
  ['Lilac', '#c9abeb'],
  ['Grey', '#9aa4b2'],
  ['Lime', '#b4d545'],
  ['Turquoise', '#2ab5ae'],
  ['Gold', '#f3a92f'],
  ['Tomato red', '#ea6440'],
  ['Berry', '#b83c86'],
  ['Violet', '#6a63c9'],
  ['Brown', '#8d5f3c'],
  ['Dark red', '#8e2c36'],
  ['Dark blue', '#263f7a'],
  ['Dark green', '#22603f'],
  ['Dark purple', '#50306f'],
  ['Olive', '#8d8231'],
  ['Dark brown', '#5e3a26'],
]);
const key = (a, b) => [a, b].sort().join('+');
const BOOK = new Map(RECIPES.map(([a, b, made]) => [key(a, b), made]));
// The name and colour of what two paints make. The same paint twice stays what it is.
export function mix(a, b) {
  const name = a === b ? a : BOOK.get(key(a, b));
  return name ? { name, hex: hexOf(name), fresh: MIXED.has(name) } : null;
}
export const recipeFor = (name) => RECIPES.find(([, , made]) => made === name)?.slice(0, 2) ?? null;
export const nameOf = (hex) => NAME_OF.get(hex) ?? [...MIXED].find(([, one]) => one === hex)?.[0] ?? null;
export const MOST_OWN = 6;
export const keepPaint = (own, hex) => (MIXED_HEX.has(hex) ? [hex, ...own.filter((one) => one !== hex)].slice(0, MOST_OWN) : own);
export const MIXED_HEX = new Set(MIXED.values());
