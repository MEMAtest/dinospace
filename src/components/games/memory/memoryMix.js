import { memorySession } from '../../../data/matchingSession.js';
import { buildSeededMemoryDeck } from '../../../data/memoryMatchProgress.js';
import { playerStorageKey } from '../../../data/players.js';
import { dice } from '../../../data/dice.js';
import { defaultSize, playLevel, sizesFor } from './memoryTable.js';

// No two boards alike: other pictures, another number of cards, and another kind of board every time. Pure.
// plain: pairs. shadow: a picture and its shadow. look: all cards lie open until he touches them.
// swap: whenever he finds a pair, two of the others change places.
export const TWISTS = Object.freeze({ little: ['plain', 'shadow', 'look'], big: ['plain', 'shadow', 'look', 'swap'] });
export const BACKS = 6;

// What else belongs to a theme, so that its board is not always the same few pictures.
const MORE = {
  forest: '🦋 🐝 🐌 🦆 🐞 🐛 🐢 🍄 🌳 🌷',
  ocean: '🐸 🦆 🚤 🪷',
  space: '👨‍🚀 🌍 🔭 🌠 ☀️ 🌕',
  party: '🥤 🍪 🍎 🍌 🍇 🧀',
  dinos: '🐢 🦋 🐌 🍄 🐛',
  vehicles: '🛰️',
  food: '🍬 🥚 🎂 🍄',
  astronaut: '🌕',
  garden: '🌳 🍎 🍓 🥕 🌽',
  'askia-friends': '🐶 🐱 🦖 🚂 🐸 🎈 🚁 🐵',
  'askia-stars': '🪐 🛸 👨‍🚀 🌙 🌍 🌠',
  'askia-nature': '🐸 🐝 🦋 🐢 🌳 🍄 🦆 🐌',
  'askia-rescue': '🚁 🚜 🚌 🦊 🐵 🚤',
  'askia-dino': '🌋 🦴 🪺 🐢 🌳',
};
// Their shadows look the same, so only one of each group lies on a shadow board.
const ALIKE = ['🌙 🌑 🌕 🌍', '☀️ 🌞', '🌟 ⭐️', '🪨 🪺 🍪', '🍕 🍉 ⛰️ 🌋', '🕷️ 🐜', '🍭 🎈', '🚌 🚆 🚒', '🥚 🌽'].map((line) =>
  line.split(' '),
);

const apart = (list) =>
  list.filter((one, i) => {
    const group = ALIKE.find((all) => all.includes(one));
    return !group || !list.slice(0, i).some((other) => group.includes(other));
  });
export function mixLevel(theme, size, seed, twist = 'plain') {
  const roll = dice(seed),
    more = (MORE[theme.id] ?? '').split(' ').filter((one) => one && !theme.emojis.includes(one)),
    // What the theme is about comes first: at least half of the board.
    own = roll.mix(theme.emojis),
    core = own.slice(0, Math.ceil(size / 2)),
    rest = roll.mix([...own.slice(core.length), ...more]),
    spare = playLevel({ ...theme, emojis: [] }, 14, seed).emojis.filter((one) => !own.includes(one) && !more.includes(one)),
    line = [...core, ...rest, ...spare];
  return { ...theme, emojis: (twist === 'shadow' ? apart(line) : line).slice(0, size) };
}

// ---- cards that change places ----------------------------------------------------------------------------------------
export function swapCards(deck, seed) {
  const found = deck.filter((card) => card.matched).length,
    left = deck.flatMap((card, i) => (card.matched ? [] : [i]));
  if (left.length < 4) return deck;
  const [a, b] = dice(seed + found * 977).mix(left);
  return deck.map((card, i) => (i === a ? deck[b] : i === b ? deck[a] : card));
}

// ---- a board he left half done ---------------------------------------------------------------------------------------
export const dealBoard = (theme, size, seed, twist) => buildSeededMemoryDeck(mixLevel(theme, size, seed, twist), seed);
export function resumeBoard(levels, saved) {
  const theme = levels.find(({ id }) => id === saved?.id);
  if (!theme) return null;
  const size = saved.size ?? theme.emojis.length,
    { twist } = saved;
  if (!Number.isInteger(size) || size < 2 || size > 18) return null;
  // From before there were kinds of boards: it is dealt as it was then.
  if (twist === undefined) {
    const old = memorySession(playLevel(theme, size, saved.seed), saved);
    return old && { ...old, size, twist: 'plain', index: levels.indexOf(theme) };
  }
  if (!TWISTS.big.includes(twist)) return null;
  const session = memorySession(mixLevel(theme, size, saved.seed, twist), { ...saved, open: null });
  if (!session) return null;
  // The pairs are kept in the order in which he found them, and so the others change places just as they did.
  let deck = session.deck.map((card) => ({ ...card, matched: false }));
  for (const emoji of saved.pairs) {
    deck = deck.map((card) => (card.emoji === emoji ? { ...card, matched: true } : card));
    if (twist === 'swap') deck = swapCards(deck, saved.seed);
  }
  const { open } = saved;
  if (open !== null && (!Number.isInteger(open) || !deck[open] || deck[open].matched)) return null;
  return {
    ...session,
    size,
    twist,
    open,
    index: levels.indexOf(theme),
    deck: deck.map((card, i) => ({ ...card, flipped: i === open })),
  };
}

// ---- what comes next --------------------------------------------------------------------------------------------------
const key = (player) => playerStorageKey(player, 'memory_mix_v1');
const store = () => {
  try {
    return globalThis.localStorage || null;
  } catch {
    return null;
  }
};
// `last`: the themes he had, the newest first. `twist`: the kind of board he had.
export function readMix(player, storage = store()) {
  try {
    const { last, twist } = JSON.parse(storage.getItem(key(player)));
    return {
      last: Array.isArray(last) ? last.filter((id) => typeof id === 'string').slice(0, 4) : [],
      twist: TWISTS.big.includes(twist) ? twist : null,
    };
  } catch {
    return { last: [], twist: null };
  }
}
export function keepMix(player, mix, { id, twist }, storage = store()) {
  const next = { last: [id, ...mix.last.filter((one) => one !== id)].slice(0, 4), twist };
  try {
    storage.setItem(key(player), JSON.stringify(next));
  } catch {
    // Then it may come round a little sooner.
  }
  return next;
}
const one = (list, random) => list[Math.min(list.length - 1, Math.floor(random() * list.length))];
// Any theme that is open, but none of the last few.
export function anyTheme(levels, unlocked, mix, random = Math.random) {
  const open = levels.slice(0, unlocked + 1),
    away = mix.last.slice(0, Math.max(1, Math.min(3, open.length - 2))),
    fresh = open.filter(({ id }) => !away.includes(id));
  return levels.indexOf(one(fresh.length ? fresh : open, random));
}
// The very first board of all is a plain one. After that it is never the same kind twice running.
export const nextTwist = (mix, little, random = Math.random) =>
  mix.last.length
    ? one(
        TWISTS[little ? 'little' : 'big'].filter((kind) => kind !== mix.twist),
        random,
      )
    : 'plain';
// How many pairs, when he has not chosen it himself: never more than the theme has, and never just a handful for the big one.
export function anySize(theme, little, random = Math.random) {
  const most = defaultSize(theme),
    least = Math.min(most, little ? 3 : 6);
  return one([...new Set([...sizesFor(little).filter((n) => n >= least && n <= most), most])], random);
}
