// Everything the Art Studio says. Colour names use clips that already exist.
export const STUDIO_LINES = Object.freeze([
  'Pick a colour, then tap the picture!',
  'All clean! Undo brings it back.',
  'Smooth!', 'Furry!', 'Scaly!', 'Shiny!', 'Spotty!', 'Wood!', 'Metal!',
  'Stamp, stamp!',
]);
export const [HELLO_LINE, CLEAN_LINE] = STUDIO_LINES;
export const STAMP_LINE = STUDIO_LINES[9];
export const MATERIAL_LINES = Object.freeze({
  smooth: 'Smooth!', fur: 'Furry!', scales: 'Scaly!', shiny: 'Shiny!', spots: 'Spotty!', grain: 'Wood!', metal: 'Metal!',
});
export const PAINTS = Object.freeze([
  ['#e45152', 'Red'], ['#ed833c', 'Orange'], ['#f2c94c', 'Yellow'], ['#3b9e64', 'Green'],
  ['#4386cf', 'Blue'], ['#8658b8', 'Purple'], ['#293343', 'Black'], ['#fffdf7', 'White'],
]);
export const SIZES = Object.freeze([
  { label: 'Small', brush: 7, eraser: 18 },
  { label: 'Medium', brush: 16, eraser: 34 },
  { label: 'Big', brush: 32, eraser: 60 },
]);
