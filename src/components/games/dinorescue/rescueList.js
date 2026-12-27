// Every word in Dino Rescue: how it is split into sounds, and the model that shows it.
// A row is: word, its sounds, its model, the word it rhymes with.
const rows = (level, text) =>
  text
    .trim()
    .split('\n')
    .map((line) => {
      const [word, sounds, model = word, rhyme = null] = line.split('|').map((part) => part.trim() || undefined);
      return Object.freeze({ word, sounds: Object.freeze(sounds.split(' ')), model, rhyme, level });
    });

export const SPELL = Object.freeze([
  ...rows(
    0,
    `cat|c a t||hat
    hat|h a t||cat
    dog|d o g||frog
    pig|p i g
    sun|s u n
    bus|b u s
    cup|c u p
    bed|b e d
    box|b o x||fox
    fox|f o x||box
    hen|h e n
    van|v a n
    jet|j e t||net
    net|n e t||jet`,
  ),
  ...rows(
    1,
    `fish|f i sh|clownfish
    duck|d u ck
    shell|sh e ll||bell
    bell|b e ll|bell|shell
    moon|m oo n
    boat|b oa t
    sheep|sh ee p
    car|c ar||star
    bee|b ee||tree
    cow|c ow
    leaf|l ea f
    book|b oo k`,
  ),
  ...rows(
    2,
    `frog|f r o g||dog
    drum|d r u m
    tent|t e n t
    nest|n e s t
    star|s t ar||car
    tree|t r ee||bee
    clock|c l o ck|grandclock
    brush|b r u sh
    train|t r ai n|steamtrain`,
  ),
  ...rows(
    3,
    `robot|r o b o t
    rocket|r o ck e t
    panda|p a n d a
    hammer|h a mm er
    digger|d i gg er
    starfish|s t ar f i sh
    rabbit|r a bb i t|bunny`,
  ),
]);
export const ENTRY = Object.freeze(Object.fromEntries(SPELL.map((one) => [one.word, one])));
export const modelOf = (word) => ENTRY[word]?.model ?? MORE[word] ?? word;

// More pictures for listening to first sounds: these are never spelled.
export const MORE = Object.freeze({
  seal: 'seal',
  apple: 'apple',
  turtle: 'turtle',
  penguin: 'emperor',
  nuts: 'nuts',
  mouse: 'mouse',
  guitar: 'guitar',
  lion: 'lion',
  house: 'house',
  heart: 'heart',
  ball: 'ball',
  bear: 'bear',
  key: 'key',
  monkey: 'monkey',
  zebra: 'zebra',
  whale: 'whale',
  egg: 'egg',
  elephant: 'elephant',
  volcano: 'volcano',
});

// Which pictures begin with each letter. The first six have a recorded sound of their own.
export const FIRST = Object.freeze({
  s: ['sun', 'seal'],
  a: ['apple'],
  t: ['tent', 'turtle'],
  p: ['pig', 'panda', 'penguin'],
  n: ['net', 'nest', 'nuts'],
  m: ['moon', 'mouse', 'monkey'],
  d: ['dog', 'duck', 'digger'],
  g: ['guitar'],
  c: ['cat', 'cup', 'car', 'cow'],
  h: ['hat', 'hen', 'house', 'heart', 'hammer'],
  b: ['bus', 'bed', 'box', 'ball', 'bear', 'bell', 'boat'],
  f: ['fish', 'fox'],
  l: ['lion', 'leaf'],
  r: ['rocket', 'robot', 'rabbit'],
  e: ['egg', 'elephant'],
  v: ['van', 'volcano'],
  z: ['zebra'],
  w: ['whale'],
});
export const LETTERS = Object.freeze(Object.keys(FIRST));
// The word that shows a sound we have no recording of. It is never one of the answers.
export const LIKE = Object.freeze({ m: 'moon', d: 'dog', c: 'cat', h: 'hat', b: 'ball', f: 'fish', l: 'lion', r: 'robot' });
// k and c are one sound; keys and queens must not stand beside cats.
export const HEARD = Object.freeze(['s', 't', 'p', 'n', 'a']);

// ---- things to read at the cage: two or three words, then a whole sentence ---------------------
export const PAINT = Object.freeze({ red: '#ef3340', blue: '#2f7dff', green: '#2fb84f', pink: '#ff62ab' });
export const PAINTED = Object.freeze(['hat', 'bus', 'car', 'van', 'star', 'jet']);
export const COUNTED = Object.freeze(['pig', 'hen', 'duck', 'cat', 'fox', 'frog']);
export const SITTERS = Object.freeze(['cat', 'dog', 'hen', 'frog', 'duck', 'fox']);
export const SEATS = Object.freeze(['bed', 'box', 'bus']);
const plural = (word) => (word === 'fox' ? 'foxes' : `${word}s`);
// `red-hat`, `two-pig`, `cat-on-bed`, `pig-in-red`: one short name for each picture.
export function phraseOf(id) {
  const [a, b, c] = id.split('-');
  if (b === 'on') return { kind: 'on', who: a, seat: c, text: `The ${a} is on the ${c}.` };
  if (b === 'in') return { kind: 'in', who: a, colour: c, text: `The ${a} has a ${c} hat.` };
  if (a === 'two' || a === 'three') return { kind: 'count', n: a === 'two' ? 2 : 3, who: b, text: `${a} ${plural(b)}` };
  return { kind: 'paint', colour: a, who: b, text: `a ${a} ${b}` };
}
const cross = (first, join, last) => first.flatMap((a) => last.map((b) => `${a}${join}${b}`));
export const PHRASES = Object.freeze([...cross(Object.keys(PAINT), '-', PAINTED), ...cross(['two', 'three'], '-', COUNTED)]);
export const SENTENCES = Object.freeze([...cross(SITTERS, '-on-', SEATS), ...cross(SITTERS, '-in-', ['red', 'blue', 'green'])]);
