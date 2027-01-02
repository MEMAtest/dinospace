export const RAINBOW = Object.freeze(['#ff4f6d', '#ff9f3d', '#ffd23c', '#4fc978', '#38b9ea', '#7a6bff', '#ff7ac0']);
export const FRIENDS = Object.freeze([
  'bunny',
  'duck',
  'frog',
  'pig',
  'fox',
  'cat',
  'dog',
  'mouse',
  'panda',
  'owl',
  'chick',
  'hen',
]);
export const GIFTS = Object.freeze([
  'star',
  'heart',
  'car',
  'jet',
  'guitar',
  'bee',
  'boat',
  'piano',
  'cup',
  'bell',
  'sun',
  'bus',
]);
// 0 to 1 and a little too far, then back: how a toy lands.
export const springy = (t) => (t >= 1 ? 1 : 1 - Math.cos(t * Math.PI * 2.5) * (1 - t) ** 2);
