// Block Builder's spoken lines. The first group belongs to this game; the rest
// already have clips.
export const BLOCK_LINES = Object.freeze([
  'Tap to build!',
  'Tap a block to take it off.',
  'Tap a block to paint it.',
  'Look, it’s alive!',
  'You copied it!',
  'Put one where it glows.',
  'Tap where you want it to go!',
  'Tap, tap, tap to build it!',
  'Tap a block to turn it.',
  'Tap the blocks you want. Then drag them!',
  'Draw a line with your finger!',
  'Put the train on the track!',
  'Put the car on the road!',
  'Put the boat on the water!',
  'Tap a train or a car to ride in it!',
  'Press the red button!',
  'Tap the bin again to throw it away.',
  'Your shelf is full. Throw one away first.',
]);
const [start, off, paint, alive, copied, hint, steer, together, turn, pick, line, train, car, boat, ride, button, bin, full] =
  BLOCK_LINES;

export const SAY = Object.freeze({
  start,
  off,
  paint,
  alive,
  copied,
  hint,
  steer,
  together,
  turn,
  pick,
  line,
  ride,
  button,
  bin,
  full,
  needs: { track: train, road: car, water: boat },
  choose: 'Pick a picture to build!',
  copy: 'Let’s build this picture!',
  worlds: 'Where shall we go? Tap a picture!',
  day: 'Good morning! The sun is up.',
  night: 'It is night time. Lights on!',
});
