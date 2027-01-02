// Dino Rescue: what happens on each rescue, and the save. No drawing in this file.
import {
  COUNTED,
  ENTRY,
  FIRST,
  HEARD,
  LETTERS,
  LIKE,
  PAINT,
  PAINTED,
  PHRASES,
  SEATS,
  SENTENCES,
  SITTERS,
  SPELL,
  phraseOf,
} from './rescueList.js';
import { PARK, PRINT_IDS } from '../dinopark/parkList.js';
import { takeTurns } from '../../../data/dice.js';

// In the order they are found. The biggest, loudest one comes last.
export const DINOS = Object.freeze([
  'trike',
  'babyrex',
  'stego',
  'para',
  'ankylo',
  'raptor',
  'brachio',
  'pachy',
  'spino',
  'ptero',
  'trex',
]);
export const STOPS = 4,
  TOP = 3;

export const mix = (list, random = Math.random) => {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};
const pick = (list, random) => list[Math.floor(random() * list.length)];

export const newRescue = () => ({
  version: 1,
  saved: [],
  eggs: [],
  done: 0,
  level: 0,
  streak: 0,
  wrong: 0,
  at: 0,
  words: {},
  recent: [],
  job: null,
});
// Who needs help now: a new dinosaur, then the eggs, then somebody who is lost again.
export function nextDino({ saved, eggs }, random = Math.random) {
  const lost = DINOS.filter((id) => !saved.includes(id)),
    laid = DINOS.filter((id) => !eggs.includes(id));
  if (lost.length) return { dino: pick(lost, random), egg: false };
  return laid.length ? { dino: pick(laid, random), egg: true } : { dino: pick(DINOS, random), egg: false };
}

// A word he found hard comes back; one he has just had does not.
function choose(save, pool, random) {
  const fresh = pool.filter((word) => !save.recent.includes(word)),
    from = fresh.length ? fresh : pool,
    hard = from.filter((word) => (save.words[word] ?? 0) < 0);
  return hard.length && random() < 0.6 ? pick(hard, random) : pick(from, random);
}
const wordsAt = (level) => SPELL.filter((one) => one.level === level).map(({ word }) => word);
// Letters that look alike are left out for the little one, and nothing is ever offered that could also be right.
const EXTRA = ['s', 'a', 't', 'p', 'i', 'n', 'm', 'd', 'g', 'o', 'c', 'e', 'u', 'r', 'h', 'b', 'f', 'l'];
const TEAMS = ['sh', 'ch', 'ck', 'ee', 'oo', 'ar', 'll', 'oa'];
const SAME = [
  ['c', 'ck', 'k'],
  ['l', 'll'],
  ['g', 'gg'],
  ['b', 'bb'],
  ['m', 'mm'],
  ['f', 'ff'],
  ['ee', 'ea'],
];
const alike = (a, b) => a === b || SAME.some((group) => group.includes(a) && group.includes(b));

const makers = {
  // Which picture begins with this sound?
  start(save, random, { little }) {
    const easy = little && save.done < 6 ? HEARD : LETTERS.filter((l) => HEARD.includes(l) || LIKE[l]),
      letters = easy.filter((l) => !save.recent.includes(`#${l}`)),
      letter = pick(letters.length ? letters : easy, random),
      right = pick(
        FIRST[letter].filter((word) => word !== LIKE[letter]),
        random,
      ),
      others = mix(
        LETTERS.filter((l) => l !== letter),
        random,
      )
        .slice(0, little && save.done < 4 ? 1 : 2)
        .map((l) => pick(FIRST[l], random));
    return { do: 'start', letter, right, cards: mix([right, ...others], random) };
  },
  rhyme(save, random) {
    const word = choose(
        save,
        SPELL.filter((one) => one.rhyme && one.level <= save.level + 1).map((one) => one.word),
        random,
      ),
      right = ENTRY[word].rhyme,
      tail = (id) => (ENTRY[id].rhyme ? [id, ENTRY[id].rhyme] : [id]),
      others = mix(
        SPELL.filter((one) => one.level < 3 && ![word, right].includes(one.word) && !tail(one.word).includes(word)),
        random,
      );
    return {
      do: 'rhyme',
      word,
      right,
      cards: mix(
        [right, others[0].word, others.find((one) => one.word !== others[0].word && one.rhyme !== others[0].word).word],
        random,
      ),
    };
  },
  // The signs have words on them. Close ones, so he reads all the way through.
  read(save, random) {
    const right = choose(save, wordsAt(Math.min(TOP, save.level)).concat(wordsAt(Math.max(0, save.level - 1))), random),
      near = (word) => [...word].filter((c, i) => right[i] === c).length + (Math.abs(word.length - right.length) < 2 ? 0.5 : 0),
      others = mix(
        SPELL.map((one) => one.word).filter((word) => word !== right),
        random,
      )
        .sort((a, b) => near(b) - near(a))
        .slice(0, 4);
    return { do: 'read', right, cards: mix([right, ...mix(others, random).slice(0, 2)], random) };
  },
  spell(save, random, { little }) {
    const pool = little ? wordsAt(0) : wordsAt(save.level),
      word = choose(save, pool, random),
      own = ENTRY[word].sounds,
      n = little ? 0 : [1, 2, 3, 3][save.level],
      spare = mix(save.level > 0 && !little ? [...EXTRA, ...TEAMS] : EXTRA, random)
        .filter((s) => !own.some((o) => alike(o, s)))
        .slice(0, n);
    return { do: 'spell', word, right: word, keys: mix([...own, ...spare], random) };
  },
  // The footprints of the one who is stuck: which way did they go?
  track(save, random, { little, dino }) {
    const right = PARK[dino].print,
      others = mix(
        PRINT_IDS.filter((id) => id !== right),
        random,
      ).slice(0, little && save.done < 3 ? 1 : 2);
    return { do: 'track', right, cards: mix([right, ...others], random) };
  },
  // Whose shadow is it? For Amari the others have the same kind of feet, so that he must look well.
  shade(save, random, { little, dino }) {
    const young = (id) => ['trex', 'babyrex'].includes(id),
      others = mix(
        DINOS.filter((id) => id !== dino && !(young(id) && young(dino))),
        random,
      ),
      like = (id) => Number((PARK[id].print === PARK[dino].print) !== little);
    others.sort((a, b) => like(b) - like(a));
    // The two Tyrannosaurs look the same, so never both.
    const two = others
      .filter((id, i) => !(young(id) && others.slice(0, i).some(young)))
      .slice(0, little && save.done < 3 ? 1 : 2);
    return { do: 'shade', right: dino, cards: mix([dino, ...two], random) };
  },
  // The lock on the cage.
  lock(save, random, { little }) {
    if (little) {
      const letter = pick(
        HEARD.filter((l) => !save.recent.includes(`#${l}`)),
        random,
      );
      return {
        do: 'letter',
        right: letter,
        cards: mix(
          [
            letter,
            ...mix(
              HEARD.filter((l) => l !== letter),
              random,
            ).slice(0, save.done < 3 ? 1 : 2),
          ],
          random,
        ),
      };
    }
    if (save.level < 2) {
      const right = choose(save, wordsAt(save.level), random),
        others = mix(
          wordsAt(save.level).filter((word) => word !== right),
          random,
        ).sort((a, b) => Number(b[0] === right[0]) - Number(a[0] === right[0]));
      return { do: 'word', right, cards: mix([right, ...others.slice(0, 2)], random) };
    }
    const right = pick(save.level === 2 ? PHRASES : SENTENCES, random);
    return { do: 'words', right, cards: mix([right, ...closeTo(right, random)], random) };
  },
};
// Two pictures that differ from the right one in one word each.
export function closeTo(id, random) {
  const one = phraseOf(id),
    other = (list, not) =>
      pick(
        list.filter((v) => v !== not),
        random,
      );
  if (one.kind === 'on') return [`${other(SITTERS, one.who)}-on-${one.seat}`, `${one.who}-on-${other(SEATS, one.seat)}`];
  if (one.kind === 'in')
    return [`${other(SITTERS, one.who)}-in-${one.colour}`, `${one.who}-in-${other(['red', 'blue', 'green'], one.colour)}`];
  if (one.kind === 'count')
    return [`${one.n === 2 ? 'two' : 'three'}-${other(COUNTED, one.who)}`, `${one.n === 2 ? 'three' : 'two'}-${one.who}`];
  return [`${other(Object.keys(PAINT), one.colour)}-${one.who}`, `${one.colour}-${other(PAINTED, one.who)}`];
}
// The road parts twice. One of the two is always about sounds or words; the other one is something else each time.
const WORDS = Object.freeze({
    little: ['start'],
    0: ['start', 'rhyme'],
    1: ['rhyme', 'read'],
    2: ['read', 'rhyme'],
    3: ['read'],
  }),
  OTHER = Object.freeze({
    little: ['track', 'shade', 'start'],
    0: ['track', 'shade', 'rhyme'],
    1: ['shade', 'read', 'track'],
    2: ['track', 'rhyme', 'shade'],
    3: ['shade', 'read', 'track'],
  });
export function stopsOf(save, little, random) {
  const level = little ? 'little' : save.level,
    word = takeTurns(WORDS[level], save.done, 1)[0],
    other = takeTurns(OTHER[level], save.done, 1)[0],
    // Never the same question twice in one drive.
    forks = [word, other === word ? pick(['track', 'shade'], random) : other];
  if (random() < 0.5) forks.reverse();
  return [forks[0], 'spell', forks[1], 'lock'];
}
export function planRescue(save, little = false, random = Math.random) {
  const stops = [],
    who = nextDino(save, random);
  let memory = save;
  for (const kind of stopsOf(save, little, random)) {
    const stop = makers[kind](memory, random, { little, dino: who.dino });
    stops.push(stop);
    memory = { ...memory, recent: remember(memory.recent, stop) };
  }
  return { ...who, stops };
}
const nameOf = (stop) => (stop.do === 'start' ? `#${stop.letter}` : stop.do === 'letter' ? `#${stop.right}` : stop.right);
const remember = (recent, stop) =>
  ['track', 'shade'].includes(stop.do)
    ? recent
    : [
        ...recent.filter((one) => one !== nameOf(stop)),
        nameOf(stop),
        ...(stop.word && stop.word !== stop.right ? [stop.word] : []),
      ].slice(-9);

// One stop is done. `slips` is how many wrong tries it took.
export function finishStop(save, slips) {
  const stop = save.job.stops[save.at],
    known = Object.hasOwn(ENTRY, stop.right)
      ? { ...save.words, [stop.right]: Math.max(-1, Math.min(3, (save.words[stop.right] ?? 0) + (slips ? -1 : 1))) }
      : save.words;
  return { ...save, at: save.at + 1, words: known, recent: remember(save.recent, stop), wrong: Math.min(99, save.wrong + slips) };
}
// Everyone is home. Two easy rescues bring harder words, two hard ones bring easier words.
export function finishRescue(save) {
  const { dino, egg } = save.job,
    easy = save.wrong <= 1,
    hard = save.wrong >= 5;
  let { level } = save,
    streak = easy ? Math.max(0, save.streak) + 1 : hard ? Math.min(0, save.streak) - 1 : 0;
  if (streak >= 2) {
    level = Math.min(TOP, level + 1);
    streak = 0;
  }
  if (streak <= -2) {
    level = Math.max(0, level - 1);
    streak = 0;
  }
  const add = (list) => (list.includes(dino) ? list : [...list, dino]);
  return {
    ...save,
    saved: egg ? save.saved : add(save.saved),
    eggs: egg ? add(save.eggs) : save.eggs,
    done: save.done + 1,
    level,
    streak,
    wrong: 0,
    at: 0,
    job: null,
  };
}

// ---- the save ----------------------------------------------------------------------------------
const key = (id) => `${id || 'amari'}_dino_rescue_v1`,
  whole = (v, low, high) => Number.isInteger(v) && v >= low && v <= high;
const names = (v, allowed) => Array.isArray(v) && new Set(v).size === v.length && v.every((id) => allowed(id));
const isPhrase = (id) => PHRASES.includes(id) || SENTENCES.includes(id);
const isPicture = (id) => Object.hasOwn(ENTRY, id) || Object.values(FIRST).some((list) => list.includes(id));
function validStop(stop) {
  if (!stop || typeof stop !== 'object') return false;
  if (stop.do === 'spell')
    return (
      Object.hasOwn(ENTRY, stop.word) &&
      stop.right === stop.word &&
      Array.isArray(stop.keys) &&
      stop.keys.length < 11 &&
      stop.keys.every((k) => /^[a-z]{1,2}$/.test(k)) &&
      ENTRY[stop.word].sounds.every((s) => stop.keys.includes(s))
    );
  const allowed = {
    start: isPicture,
    rhyme: isPicture,
    read: (id) => Object.hasOwn(ENTRY, id),
    word: (id) => Object.hasOwn(ENTRY, id),
    words: isPhrase,
    letter: (id) => HEARD.includes(id),
    track: (id) => PRINT_IDS.includes(id),
    shade: (id) => DINOS.includes(id),
  }[stop.do];
  return (
    Boolean(allowed) &&
    names(stop.cards, allowed) &&
    whole(stop.cards.length, 2, 3) &&
    stop.cards.includes(stop.right) &&
    (stop.do !== 'start' || LETTERS.includes(stop.letter)) &&
    (stop.do !== 'rhyme' || Object.hasOwn(ENTRY, stop.word))
  );
}
const validJob = (job) =>
  Boolean(job) &&
  DINOS.includes(job.dino) &&
  typeof job.egg === 'boolean' &&
  Array.isArray(job.stops) &&
  job.stops.length === STOPS &&
  job.stops.every(validStop);
// Keeps every dinosaur he has found, even when another part of the save is damaged.
export function mendRescue(v) {
  const clean = newRescue();
  if (!v || typeof v !== 'object' || v.version !== 1) return clean;
  const list = (value) => (Array.isArray(value) ? [...new Set(value)].filter((id) => DINOS.includes(id)) : []);
  clean.saved = Array.isArray(v.saved) ? [...new Set(v.saved)].filter((id) => DINOS.includes(id)) : [];
  clean.eggs = list(v.eggs);
  clean.done = whole(v.done, 0, 999999) ? v.done : clean.saved.length + clean.eggs.length;
  clean.level = whole(v.level, 0, TOP) ? v.level : 0;
  clean.streak = whole(v.streak, -1, 1) ? v.streak : 0;
  clean.wrong = whole(v.wrong, 0, 99) ? v.wrong : 0;
  clean.words =
    v.words && typeof v.words === 'object'
      ? Object.fromEntries(Object.entries(v.words).filter(([word, n]) => Object.hasOwn(ENTRY, word) && whole(n, -1, 3)))
      : {};
  clean.recent = Array.isArray(v.recent) ? v.recent.filter((one) => typeof one === 'string').slice(-9) : [];
  if (validJob(v.job)) {
    clean.job = v.job;
    clean.at = whole(v.at, 0, STOPS) ? v.at : 0;
  }
  return clean;
}
export function readRescue(id, storage) {
  try {
    return mendRescue(JSON.parse((storage ?? globalThis.localStorage).getItem(key(id))));
  } catch {
    return newRescue();
  }
}
export function writeRescue(id, value, storage) {
  try {
    (storage ?? globalThis.localStorage).setItem(key(id), JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
