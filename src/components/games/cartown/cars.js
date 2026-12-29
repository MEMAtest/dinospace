// The cars of Car Town: what runs them and how long they are. Pure, without their models.
export const KINDS = Object.freeze(['mini', 'electric', 'sports', 'jeep', 'bus', 'tipper', 'tractor', 'icecream']);
export const FUEL = Object.freeze({ mini: 'petrol', electric: 'plug', sports: 'petrol', jeep: 'diesel', bus: 'plug', tipper: 'diesel', tractor: 'diesel', icecream: 'petrol' }); // prettier-ignore
export const TOWS = Object.freeze(['caravan', 'boat', 'pony']);
// `long`: from the front to the back. `top`: how fast it goes when he is in a hurry.
export const SIZE = Object.freeze({
  mini: { long: 3, top: 16 },
  electric: { long: 3.3, top: 17 },
  sports: { long: 3.5, top: 21 },
  jeep: { long: 3.3, top: 16 },
  bus: { long: 5.2, top: 14 },
  tipper: { long: 4.8, top: 14 },
  tractor: { long: 3.3, top: 12 },
  icecream: { long: 3.9, top: 14 },
});
export const PAINTS = Object.freeze(['#ef3b45', '#2f86ff', '#22b573', '#ffb51e', '#8b5cf6', '#ff5fa8', '#2b3350', '#f7b92e']);
export const GOLDEN = PAINTS[PAINTS.length - 1]; // for the one who has a gold stamp from every stop
export const FRIENDS = Object.freeze([
  'bunny',
  'bear',
  'cat',
  'panda',
  'fox',
  'duck',
  'dog',
  'frog',
  'pig',
  'mouse',
  'cow',
  'sheep',
  'hen',
  'chick',
  'blacksheep',
]);
