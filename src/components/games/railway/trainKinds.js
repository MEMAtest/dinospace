// The trains and wagons of the Big Railway: pure, without their models.
// `long`: how much of the line it takes, with the gap behind it.
// Who waits at the stops and rides along.
export const FRIENDS = Object.freeze([
  'cat',
  'dog',
  'panda',
  'bunny',
  'fox',
  'bear',
  'duck',
  'pig',
  'frog',
  'sheep',
  'mouse',
  'cow',
]);
export const ENGINES = Object.freeze({
  steam: { long: 5.7, tail: 'tender' },
  diesel: { long: 6.1 },
  electric: { long: 6.1 },
  bullet: { long: 5.9, own: 'bulletCar' },
  metro: { long: 5.5, own: 'metroCar' },
  cog: { long: 4.5 },
  maglev: { long: 5.9, own: 'maglevCar' },
});
export const WAGONS = Object.freeze({
  tender: { long: 3.3 },
  coach: { long: 5.3 },
  dining: { long: 5.3 },
  post: { long: 5 },
  animals: { long: 5 },
  logs: { long: 5 },
  tanker: { long: 5 },
  boxes: { long: 5 },
  bulletCar: { long: 5.5 },
  metroCar: { long: 5.4 },
  maglevCar: { long: 5.5 },
});
