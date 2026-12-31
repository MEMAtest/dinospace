// What is drawn on the cards, on a sheet of 250 by 355. No React here: the photographs of the games room use it too.
export const SUIT_PATHS = Object.freeze([
  'M50 4C56 20 94 40 94 62C94 75 84 82 74 82C66 82 59 78 55 72C56 84 60 92 68 96L32 96C40 92 44 84 45 72C41 78 34 82 26 82C16 82 6 75 6 62C6 40 44 20 50 4Z',
  'M50 92C20 68 5 49 5 31C5 16 16 7 28 7C38 7 46 12 50 21C54 12 62 7 72 7C84 7 95 16 95 31C95 49 80 68 50 92Z',
  'M50 4A21 21 0 0 1 67 37.5A21 21 0 1 1 55 67C56 80 60 90 68 96L32 96C40 90 44 80 45 67A21 21 0 1 1 33 37.500A21 21 0 0 1 50 4Z',
  'M50 2C58 20 72 38 89 50C72 62 58 80 50 98C42 80 28 62 11 50C28 38 42 20 50 2Z',
]);
export const INK = Object.freeze(['#2b211a', '#a52a1e']);
export const RANKS = Object.freeze(['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']);
const [L, M, R] = [68, 125, 182],
  rows = (...list) => list.flat();
const pair = (y) => [
  [L, y],
  [R, y],
];
const [T, B] = [128, 312],
  mid = (T + B) / 2;
// Where the little signs are, from the ace to the ten. Those below the middle hang upside down.
export const PIPS = Object.freeze([
  [[M, 214]],
  [
    [M, T],
    [M, B],
  ],
  [
    [M, T],
    [M, mid],
    [M, B],
  ],
  rows(pair(T), pair(B)),
  rows(pair(T), [[M, mid]], pair(B)),
  rows(pair(T), pair(mid), pair(B)),
  rows(pair(T), pair(mid), pair(B), [[M, (T + mid) / 2]]),
  rows(pair(T), pair(mid), pair(B), [
    [M, (T + mid) / 2],
    [M, (B + mid) / 2],
  ]),
  rows(pair(T), pair(T + 61), pair(T + 123), pair(B), [[M, mid]]),
  rows(pair(T), pair(T + 61), pair(T + 123), pair(B), [
    [M, T + 31],
    [M, B - 31],
  ]),
]);
export const pipSize = (rank) => (rank === 0 ? 138 : rank < 6 ? 52 : 47);
export const isUpsideDown = (rank, y) => rank > 0 && y > mid + 1;
// The back: fine rays inside two lines of brass.
export const BACK = (() => {
  const rays = Array.from({ length: 72 }, (_, i) => {
    const a = (i / 72) * Math.PI * 2,
      [c, s] = [Math.cos(a), Math.sin(a)];
    return `M${(125 + c * 26).toFixed(1)} ${(177.5 + s * 26).toFixed(1)}L${(125 + c * (i % 2 ? 150 : 205)).toFixed(1)} ${(177.5 + s * (i % 2 ? 150 : 205)).toFixed(1)}`;
  }).join('');
  return `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 250 355'><defs><linearGradient id='a' x2='1' y2='1'><stop stop-color='#8a6129'/><stop offset='.3' stop-color='#d9b878'/><stop offset='.55' stop-color='#a07536'/><stop offset='.8' stop-color='#e0c288'/><stop offset='1' stop-color='#8f6a32'/></linearGradient><radialGradient id='b'><stop stop-color='#f3ebdf'/><stop offset='1' stop-color='#ddcfbd'/></radialGradient><clipPath id='c'><path d='M42 28H208L222 42V313L208 327H42L28 313V42Z'/></clipPath></defs><rect width='250' height='355' rx='20' fill='#f1e8db'/><path d='M42 28H208L222 42V313L208 327H42L28 313V42Z' fill='url(#b)'/><g clip-path='url(#c)'><path d='${rays}' stroke='#c7b193' stroke-width='1.7'/></g><path d='M42 28H208L222 42V313L208 327H42L28 313V42Z' fill='none' stroke='url(#a)' stroke-width='3.4'/><path d='M38 17H212L233 38V317L212 338H38L17 317V38Z' fill='none' stroke='url(#a)' stroke-width='1.6'/><circle cx='125' cy='177.5' r='26' fill='#f1e8db' stroke='url(#a)' stroke-width='3'/><path d='M125 160L130 172.5L142.500 177.5L130 182.5L125 195L120 182.5L107.500 177.5L120 172.5Z' fill='url(#a)'/></svg>`;
})();
