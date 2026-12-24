// Block Builder's spoken lines. The first group is new and needs recording; the
// rest already have clips.
export const BLOCK_LINES = Object.freeze([
  'Tap to build!',
  'Tap a block to take it off.',
  'Tap a block to paint it.',
  'Look, it’s alive!',
  'You copied it!',
  'Put one where it glows.',
]);
const [start, off, paint, alive, copied, hint] = BLOCK_LINES;

export const SAY = Object.freeze({
  start, off, paint, alive, copied, hint,
  choose: 'Pick a picture to build!',
  copy: 'Let’s build this picture!',
  worlds: 'Where shall we go? Tap a picture!',
  day: 'Good morning! The sun is up.',
  night: 'It is night time. Lights on!',
});
