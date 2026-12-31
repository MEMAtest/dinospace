// The new spoken lines of the four older games. Everything else they say
// already has a recording.
export const OLDER_WORDS = Object.freeze({
  own: 'Make your own parade!',
  amariTurn: 'Amari’s turn!',
  askiaTurn: 'Askia’s turn!',
  // The eagle says this too; it is one recording.
  look: 'Look carefully at everybody. Then touch the eye!',
  amariWins: 'Amari wins!',
  askiaWins: 'Askia wins!',
  bothWin: 'You both won!',
  morning: 'Good morning!',
  night: 'Night night!',
  turnClock: 'Turn the clock.',
  paint: 'Paint the car!',
  park: 'Park the car!',
  fit: 'Fit it on the car!',
  bring: 'Bring it to the garage!',
  drive: 'Drive to the star!',
  find: 'Find it!',
});
export const OCLOCK_WORDS = Object.freeze(Object.fromEntries(
  Array.from({ length: 12 }, (_, i) => [i + 1, `${i + 1} o’clock!`]),
));
export const OLDER_LINES = Object.freeze([...Object.values(OLDER_WORDS), ...Object.values(OCLOCK_WORDS)]);
