// Spoken lines which are new to the jigsaws. Everything else reuses a line
// that already has a recording.
export const SAY = Object.freeze({
  pick: 'Pick a picture to build!',
  build: 'Let’s build this picture!',
  edges: 'Edges first!',
  again: 'Tap again to start over.',
});
export const SIZE_LINES = Object.freeze({
  4: 'Four pieces.', 9: 'Nine pieces.', 16: 'Sixteen pieces.', 25: 'Twenty-five pieces.',
  49: 'Forty-nine pieces.', 100: 'One hundred pieces! The hardest!',
});
export const JIGSAW_LINES = Object.freeze([...Object.values(SAY), ...Object.values(SIZE_LINES)]);
