import { dice, takeTurns } from '../../../../data/dice.js';
import { playerStorageKey } from '../../../../data/players.js';
// A trick with words, after every few words that he has spelled. Pure: which trick, and what happens in it.
// swap: change one letter and the cat is a hat. hop: over the water on the letters of a word.
// feed: the monster eats what rhymes, or what starts the same. card: who is on the card?
export const TRICKS = Object.freeze(['swap', 'hop', 'feed', 'card']);
export const EVERY = 3; // so many words before the next trick
export const ROUNDS = 3;
export const TOP = 2;
export const trickOf = (n, luck = 0) => takeTurns(TRICKS, n + luck, 1)[0];

// ---- swap ------------------------------------------------------------------------------------------------------------
// All of these can be seen: cat, bat, van, jug. Two of them are neighbours when just one letter is different.
export const SHORT = Object.freeze(
  'cat hat bat can car van pan pen hen bag bug bus rug mug jug log dog box fox jet net pig wig'.split(' '),
);
export const changed = (a, b) => {
  if (a.length !== b.length) return -1;
  const at = [...a].flatMap((letter, i) => (letter === b[i] ? [] : [i]));
  return at.length === 1 ? at[0] : -1;
};
export const neighbours = (word, list = SHORT) => list.filter((one) => changed(word, one) >= 0);
const LETTERS = 'abcdefghijklmnoprstuvw'.split('');
const VOWELS = 'aeiou'.split('');
// Which other letters lie there? None that would make a word he knows, and no twins like b and d.
const TWINS = { b: 'd', d: 'b', p: 'q', m: 'n', n: 'm', i: 'l', l: 'i' };
function others(right, many, roll, no = () => false) {
  const from = VOWELS.includes(right) ? VOWELS : LETTERS.filter((one) => !VOWELS.includes(one));
  return roll.mix(from.filter((one) => one !== right && TWINS[right] !== one && !no(one))).slice(0, many);
}
function swap({ little, level, roll }) {
  const steps = [];
  if (little) {
    // Only the first letter changes, and each time it is another pair.
    const used = [];
    while (steps.length < ROUNDS) {
      const from = roll.one(SHORT),
        to = roll.one(
          neighbours(from)
            .filter((one) => changed(from, one) === 0)
            .concat(null),
        );
      if (!to || used.includes(from) || used.includes(to)) continue;
      used.push(from, to);
      steps.push([from, to]);
    }
  } else {
    // One word turns into the next: cat, can, pan, pen.
    let chain = [];
    while (chain.length <= ROUNDS) {
      const next = chain.length ? neighbours(chain.at(-1)).filter((one) => !chain.includes(one)) : ['cat', 'bug', 'pen', 'van', 'bag', 'mug', 'hat', 'can']; // prettier-ignore
      if (!next.length) chain = [];
      else chain.push(roll.one(next));
    }
    chain.slice(1).forEach((to, i) => steps.push([chain[i], to]));
  }
  return steps.map(([from, to]) => {
    const at = changed(from, to),
      real = (letter) => SHORT.includes(from.slice(0, at) + letter + from.slice(at + 1));
    return {
      from,
      to,
      at,
      // From the second level on he finds out for himself which letter has to go.
      find: !little && level > 0,
      choices: roll.mix([to[at], ...others(to[at], little ? 1 + Math.min(1, level) : 2 + Math.min(1, level), roll, real)]),
    };
  });
}

// ---- hop -------------------------------------------------------------------------------------------------------------
const WATER = {
  little: ['cat dog pig cow sun bus hat cup', 'hen fox car van bed box bee egg jet', 'frog duck star moon fish tree'],
  big: [
    'cat dog hen fox bus van bed box jet egg cup',
    'frog duck star moon tree boat fish crab lion drum ball cake bear bell',
    'apple robot sheep mouse bunny house whale zebra camel piano',
  ],
};
export const HOPPERS = Object.freeze(['frog', 'bunny', 'cat', 'duck', 'mouse', 'fox']);
function hop({ little, level, roll }) {
  const words = roll.mix(WATER[little ? 'little' : 'big'][level].split(' ')).slice(0, ROUNDS),
    who = roll.mix(HOPPERS.filter((id) => !words.includes(id)));
  return words.map((word, i) => ({
    word,
    who: who[i],
    show: little, // the little one sees the word and finds its letters
    steps: [...word].map((letter) =>
      roll.mix([letter, ...others(letter, little ? 1 : 2, roll, (one) => !little && level === 0 && word.includes(one))]),
    ),
  }));
}

// ---- feed ------------------------------------------------------------------------------------------------------------
export const RHYMES = Object.freeze(
  ['cat hat bat', 'can van pan', 'pen hen', 'bug rug mug jug', 'dog log frog', 'box fox', 'jet net', 'pig wig', 'car star', 'bee tree', 'house mouse', 'boat coat', 'bear pear'].map((one) => Object.freeze(one.split(' '))), // prettier-ignore
);
// They start with the same sound, not only with the same letter.
export const STARTS = Object.freeze(
  ['cat car cup can cow cake', 'bus bat bag bug bed bee ball bell bear boat', 'hat hen house heart', 'pig pen pear', 'dog duck', 'moon mouse', 'fox fish', 'robot rocket', 'log lion leaf'].map((one) => Object.freeze(one.split(' '))), // prettier-ignore
);
const FOOD = Object.freeze({
  rhyme: [...new Set([...RHYMES, ...STARTS].flat())],
  // The little one gets only what he can name at once.
  start: [...new Set(STARTS.flat())],
});
// What else he might call it: these would be right by that name. Only the first letter of each counts.
const ALSO = { cup: 'm', can: 't', hen: 'c', bear: 't', boat: 's', heart: 'l', log: 'wt', leaf: 't', cow: 'b', rocket: 's', bag: 'h', mouse: 'r', bug: 'l', pear: 'a' }; // prettier-ignore
const ALIKE = Object.freeze([['mug', 'cup']]);
function feed({ little, level, roll }) {
  const families = roll.mix(
      (little ? STARTS : RHYMES).filter((one) => little || level < 1 || one.length > 2 || roll.next() < 0.4),
    ),
    seen = new Set();
  return families.slice(0, ROUNDS).map((family) => {
    const [like, ...same] = roll.mix(family),
      good = same.slice(0, little ? 1 : 1 + Math.min(1, same.length - 1)),
      many = little ? 2 + Math.min(1, level) : 4,
      close = (one) => STARTS.some((list) => list.includes(one) && list.includes(like)),
      sound = (one) =>
        little
          ? one[0] === like[0] || Boolean(ALSO[one]?.includes(like[0])) || close(one)
          : RHYMES.some((list) => list.includes(one) && list.includes(like));
    // A mug and a cup look the same, so never both.
    const twin = (one, them) => ALIKE.some((two) => two.includes(one) && them.some((other) => two.includes(other)));
    const rest = roll
      .mix(
        FOOD[little ? 'start' : 'rhyme'].filter(
          (one) => one !== like && !family.includes(one) && !sound(one) && !seen.has(one) && !twin(one, [like, ...good]),
        ),
      )
      .filter((one, i, all) => !twin(one, all.slice(0, i)));
    // At the top level something starts with the same letter, so that he has to listen to the end.
    const trap = !little && level === 2 ? rest.filter((one) => one[0] === like[0]).slice(0, 1) : [],
      bad = [...new Set([...trap, ...rest])].slice(0, many - good.length);
    [...good, ...bad].forEach((one) => seen.add(one));
    return { like, by: little ? 'start' : 'rhyme', good, all: roll.mix([...good, ...bad]) };
  });
}

// ---- card ------------------------------------------------------------------------------------------------------------
export const PAINTS = Object.freeze(['red', 'blue', 'green']);
export const SIZES = Object.freeze(['big', 'tiny']);
export const CARD = Object.freeze('cat dog bus car hat box pig fox van frog'.split(' '));
export const phrase = ({ size, tint, id }) => [size, tint, id].filter(Boolean).join(' ');
function card({ little, level, roll }) {
  const sized = little ? level === 2 : level > 0,
    ids = little ? CARD.slice(0, 6) : CARD,
    from = roll.mix(ids);
  return Array.from({ length: ROUNDS }, (_, r) => {
    const id = from[r * 2],
      other = from[r * 2 + 1],
      // Red and green never stand side by side: not everybody can tell them apart.
      [tint, tint2] = roll.mix(['blue', roll.one(['red', 'green'])]),
      [size, size2] = sized ? roll.mix([...SIZES]) : [null, null],
      right = { size, tint, id },
      wrong = sized
        ? [{ size: size2, tint, id }, { size, tint: tint2, id }, { size, tint, id: other }] // prettier-ignore
        : [{ size, tint: tint2, id }, { size, tint, id: other }, { size, tint: tint2, id: other }]; // prettier-ignore
    const all = roll.mix([right, ...wrong.slice(0, little && !level ? 1 : little ? 2 : 3)]);
    return { all, right: all.indexOf(right), read: !little };
  });
}
const MAKE = { swap, hop, feed, card };
export const planTrick = (kind, { little, level, seed }) => ({
  kind,
  little,
  level,
  rounds: MAKE[kind]({ little, level, roll: dice(seed) }),
});

// ---- the save --------------------------------------------------------------------------------------------------------
// `n`: tricks done. `words`: words since the last one. `streak`: easy ones, or hard ones, in a row.
export const newTricks = () => ({ n: 0, level: 0, streak: 0, words: 0 });
const key = (id) => playerStorageKey(id, 'words_tricks_v1'),
  box = () => {
    try {
      return globalThis.localStorage ?? null;
    } catch {
      return null;
    }
  },
  whole = (v, low, high) => Number.isInteger(v) && v >= low && v <= high;
export function readTricks(id, storage = box()) {
  const clean = newTricks();
  try {
    const v = JSON.parse(storage.getItem(key(id)));
    if (whole(v?.n, 0, 999999)) clean.n = v.n;
    if (whole(v?.level, 0, TOP)) clean.level = v.level;
    if (whole(v?.streak, -1, 1)) clean.streak = v.streak;
    if (whole(v?.words, 0, EVERY)) clean.words = v.words;
  } catch {
    /* nothing kept yet */
  }
  return clean;
}
export function saveTricks(id, tricks, storage = box()) {
  try {
    storage.setItem(key(id), JSON.stringify(tricks));
    return true;
  } catch {
    return false;
  }
}
export const isDue = (tricks) => tricks.words >= EVERY;
export const wordDone = (tricks) => ({ ...tricks, words: Math.min(EVERY, tricks.words + 1) });
// A trick is done. Two easy ones in a row make the next ones harder, two hard ones easier.
export function trickDone(tricks, misses) {
  const easy = misses <= 1,
    hard = misses >= 5,
    streak = easy ? Math.max(0, tricks.streak) + 1 : hard ? Math.min(0, tricks.streak) - 1 : 0,
    step = streak >= 2 ? 1 : streak <= -2 ? -1 : 0;
  return {
    n: tricks.n + 1,
    level: Math.min(TOP, Math.max(0, tricks.level + step)),
    streak: step ? 0 : streak,
    words: 0,
  };
}
