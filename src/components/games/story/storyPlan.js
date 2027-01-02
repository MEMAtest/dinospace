// Story Movies. He makes a story word by word, and every word happens on the
// film set. No drawing and no sound in this file.
import { meaning } from '../magicwords/magicPlan.js';
import { dice, takeTurns } from '../../../data/dice.js';

const words = (text) => Object.freeze(text.split(' '));
export const HEROES = words('dragon dinosaur cat dog lion robot alien bunny bear frog pig fox mouse elephant amari askia');
export const SIZES = words('big tiny');
export const COLOURS = words('red blue green pink gold');
export const PLACES = words('castle sea moon jungle snow city farm volcano');
export const VERBS = words('fly jump dance spin run swim sing hide');
export const FEELINGS = words('happy sad cross hungry sleepy scared');
export const TROUBLES = words('monster storm ghost snowball bee giant');
export const ENDINGS = words('cake danced friends home ran slept');
export const TINTS = Object.freeze({ red: '#f03a3a', blue: '#2f7dff', pink: '#ff62ab', green: '#2fb84f', gold: '#ffc21f' });
const NAMES = Object.freeze({ amari: 'Amari', askia: 'Askia' });
export const isName = (id) => Boolean(NAMES[id]);
export const wordOf = (id) => NAMES[id] ?? id;
// "the dragon", but just "Amari".
export const named = (id) => NAMES[id] ?? `the ${id}`;
export const capital = (text) => text[0].toUpperCase() + text.slice(1);
const END = Object.freeze({
  cake: 'they all had cake',
  danced: 'they danced all night',
  friends: 'they made friends',
  home: 'they flew back home',
  ran: 'they ran away',
  slept: 'they all fell asleep',
});
export const endingOf = (id) => END[id];

// Each page is one sentence. A slot is a word he chooses; `spell` is the one he writes himself.
const page = (id, slots, spell) => Object.freeze({ id, slots: Object.freeze(slots), spell });
export const PAGES = Object.freeze([
  page('who', ['hero', 'colour', 'size'], 'hero'),
  page('where', ['place'], 'place'),
  page('can', ['verb'], 'verb'),
  page('met', ['friend', 'feel'], 'friend'),
  page('oh', ['trouble'], 'trouble'),
  page('end', ['ending'], null),
]);
export const pageOf = (id) => PAGES.find((one) => one.id === id) ?? null;
export const CHOICES = Object.freeze({
  hero: HEROES,
  colour: COLOURS,
  size: SIZES,
  place: PLACES,
  verb: VERBS,
  friend: HEROES,
  feel: FEELINGS,
  trouble: TROUBLES,
  ending: ENDINGS,
});
// The little brother has fewer pictures to choose from, so each one is big. Other ones come by in every film.
const LITTLE = Object.freeze({ hero: 8, friend: 8, place: 6, verb: 6 }),
  BOYS = Object.keys(NAMES);
// `film`: how many films he has made. In each film the pictures lie in another order.
export const choicesFor = (slot, big, story = {}, film = 0) => {
  // Nobody meets themselves.
  const all = CHOICES[slot].filter((id) => slot !== 'friend' || id !== story.hero);
  if (slot === 'size') return all;
  const roll = dice(film * 89 + Object.keys(CHOICES).indexOf(slot) * 7 + 3),
    line = roll.mix(all);
  if (big || !LITTLE[slot]) return line;
  // The two brothers are always there, and so is the one he has chosen. Choosing never moves the pictures about.
  const boys = line.filter((id) => BOYS.includes(id)),
    shown = roll.mix([...boys, ...line.filter((id) => !boys.includes(id))].slice(0, LITTLE[slot])),
    mine = story[slot];
  if (mine && all.includes(mine) && !shown.includes(mine)) shown[shown.indexOf(shown.filter((id) => !boys.includes(id)).pop())] = mine;
  return shown;
};

// ---- the sentence, in pieces: each piece is read aloud, and lights up as it is ----------------
const say = (text) => ({ text });
const hole = (slot, id, text = id && wordOf(id)) => ({ slot, id: id ?? null, text: text ?? '' });
export function sentence(pageId, story) {
  const s = story;
  switch (pageId) {
    case 'who':
      return [say('Once there was a'), hole('size', s.size), hole('colour', s.colour), hole('hero', s.hero)];
    case 'where':
      return [say(capital(named(s.hero))), say('went to the'), hole('place', s.place)];
    case 'can':
      return [say(capital(named(s.hero))), say('could'), hole('verb', s.verb)];
    case 'met':
      return [
        say('Then'),
        say(named(s.hero)),
        say(isName(s.friend) ? 'met' : 'met a'),
        hole('feel', s.feel),
        hole('friend', s.friend),
      ];
    case 'oh':
      return [say('Oh no! Here came a'), hole('trouble', s.trouble)];
    case 'end':
      return [say('In the end'), hole('ending', s.ending, s.ending && END[s.ending])];
    case 'own':
      return ownWords(s.own ?? '').map(({ text, hit }) => ({ text, slot: hit ? 'own' : undefined, id: hit?.id ?? null }));
    default:
      return [];
  }
}
export const textOf = (pageId, story) => {
  const text = sentence(pageId, story)
    .map((one) => one.text)
    .filter(Boolean)
    .join(' ');
  return text ? `${capital(text)}${/[!?]$/.test(text) ? '' : '.'}` : '';
};
export const titleOf = (story) =>
  `The ${[story.size, story.colour, story.hero && wordOf(story.hero)].filter(Boolean).map(capital).join(' ')}`;
export const isPageDone = (pageId, story) => (pageId === 'own' ? true : pageOf(pageId).slots.every((slot) => story[slot]));

// ---- his own sentence: he may type anything, and the words the stage knows come alive ------------
export const OWN_MOST = 70;
const PLURAL = (word) => (word.length > 3 && word.endsWith('s') ? word.slice(0, -1) : word);
const DOES = Object.freeze({
  flew: 'fly',
  flying: 'fly',
  flies: 'fly',
  jumped: 'jump',
  jumps: 'jump',
  danced: 'dance',
  dances: 'dance',
  dancing: 'dance',
  ran: 'run',
  runs: 'run',
  running: 'run',
  swam: 'swim',
  swims: 'swim',
  sang: 'sing',
  sings: 'sing',
  hid: 'hide',
  hides: 'hide',
  spun: 'spin',
  spins: 'spin',
});
export function knows(typed) {
  const word = String(typed)
    .toLowerCase()
    .replace(/[^a-z]/g, '');
  if (!word) return null;
  for (const id of [word, PLURAL(word)]) {
    if (HEROES.includes(id)) return { kind: 'who', id };
    if (PLACES.includes(id) && id !== 'moon' && id !== 'snow') return { kind: 'place', id };
    if (VERBS.includes(DOES[id] ?? id)) return { kind: 'verb', id: DOES[id] ?? id };
    if (FEELINGS.includes(id)) return { kind: 'feel', id };
    if (TROUBLES.includes(id) && id !== 'bee') return { kind: 'trouble', id };
    const found = meaning(id);
    if (found) {
      if (found.kind === 'thing')
        return HEROES.includes(found.id) ? { kind: 'who', id: found.id } : { kind: 'thing', id: found.id };
      if (found.kind === 'act') return { kind: 'verb', id: found.id };
      return { kind: found.kind, id: found.id };
    }
  }
  return null;
}
export const ownWords = (text) =>
  text
    .split(/\s+/)
    .filter(Boolean)
    .map((one) => ({ text: one, hit: knows(one) }));
// Letters, spaces and a few marks. Never two spaces together, and never too long:
// a leaned-on key stops at the length of the longest word he could want.
export const WORD_MOST = 14;
export function typeInto(text, mark) {
  if (mark === 'back') return text.slice(0, -1);
  if (text.length >= OWN_MOST || !/^[a-z' !?,]$/i.test(mark)) return text;
  if (mark === ' ' && (!text || text.endsWith(' '))) return text;
  if (mark !== ' ' && text.split(' ').at(-1).length >= WORD_MOST) return text;
  return text + (text ? mark : mark.toUpperCase());
}

// ---- spelling -----------------------------------------------------------------------------------------
// The word waits in pale letters until he has written it twice; then he tries it by himself.
export const showsLetters = (save, id) => (save.known[id] ?? 0) < 2;
export const newTry = () => ({ typed: 0, slips: 0, missed: 0 });
export function pressLetter(state, letter, id) {
  const word = wordOf(id).toLowerCase(),
    ok = word[state.typed] === String(letter).toLowerCase();
  return ok
    ? { typed: state.typed + 1, slips: 0, missed: state.missed, ok, done: state.typed + 1 === word.length }
    : { ...state, slips: state.slips + 1, missed: state.missed + 1, ok, done: false };
}
// The keys for one word: its own letters and a few more, always in the order of the alphabet.
export function keysFor(id, random = Math.random) {
  const own = [...new Set(wordOf(id).toLowerCase())],
    more = 'abcdefghijklmnoprstuwy'.split('').filter((one) => !own.includes(one));
  while (own.length < 10 && more.length) own.push(...more.splice(Math.floor(random() * more.length), 1));
  return own.sort();
}

// ---- the save ----------------------------------------------------------------------------------------
export const MOST_STORIES = 30;
const record = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
const count = (v) => Number.isInteger(v) && v >= 0 && v < 1e9;
// A film is told in one of these orders. `own` is a page that only the big brother has, to type on.
export const SHAPES = Object.freeze([
  words('who where can met oh own end'),
  words('who can where met oh own end'),
  words('who where oh met can own end'),
  words('who met where can oh own end'),
  words('who where met oh can own end'),
]);
// The light it is filmed in.
export const LIGHTS = words('day gold dusk');
const turns = (list, film) => takeTurns(list, film, 1)[0];
export const newStory = (film = 0) => ({
  page: 'who',
  shape: turns([0, 1, 2, 3, 4], film),
  light: turns(LIGHTS, film),
});
export const orderOf = (story) => SHAPES[story?.shape] ?? SHAPES[0];
export const stepsFor = (big, story) => orderOf(story).filter((id) => big || id !== 'own');
// Has this page been, when he is at that one?
export const isPast = (page, at, story) => orderOf(story).indexOf(page) < orderOf(story).indexOf(at);
export const newSave = () => ({ version: 1, stories: {}, draft: newStory(), known: {}, made: 0 });
export function mendStory(v) {
  if (!record(v)) return null;
  const story = {};
  for (const slot of Object.keys(CHOICES)) if (CHOICES[slot].includes(v[slot])) story[slot] = v[slot];
  if (story.friend === story.hero) delete story.friend;
  if (typeof v.own === 'string' && v.own.trim()) story.own = v.own.replace(/[^a-z' !?,]/gi, '').slice(0, OWN_MOST);
  if (count(v.at)) story.at = v.at;
  if (SHAPES[v.shape]) story.shape = v.shape;
  if (LIGHTS.includes(v.light)) story.light = v.light;
  return story;
}
export const isWhole = (story) => PAGES.every(({ id }) => isPageDone(id, story));
export function mendSave(v) {
  if (!record(v)) return newSave();
  const stories = Object.fromEntries(
    Object.entries(record(v.stories) ? v.stories : {})
      .map(([id, one]) => [id, mendStory(one)])
      .filter(([, one]) => one && isWhole(one)),
  );
  const made = count(v.made) ? v.made : 0,
    begun = mendStory(v.draft) ?? {},
    // An empty page is a new film, with an order and a light of its own.
    { page: _, ...fresh } = newStory(made),
    draft = begun.hero ? begun : { ...fresh, ...begun },
    // Go back to the first page that is not finished, so nothing is ever skipped.
    steps = orderOf(draft),
    first = steps.findIndex((id) => !isPageDone(id, draft)),
    page = Math.min(Math.max(0, steps.indexOf(v.draft?.page)), first < 0 ? steps.length - 1 : first);
  return {
    version: 1,
    stories,
    draft: { ...draft, page: steps[page] },
    known: Object.fromEntries(
      Object.entries(record(v.known) ? v.known : {}).filter(([id, n]) => /^[a-z]{2,12}$/.test(id) && count(n)),
    ),
    made,
  };
}
const keyFor = (id) => `${id || 'amari'}_story_movies_v1`;
export function readStories(id, storage) {
  try {
    return mendSave(JSON.parse((storage ?? globalThis.localStorage).getItem(keyFor(id))));
  } catch {
    return newSave();
  }
}
export function writeStories(id, value, storage) {
  try {
    (storage ?? globalThis.localStorage).setItem(keyFor(id), JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
export const shelfOf = (save) =>
  Object.entries(save.stories)
    .map(([id, story]) => ({ id, ...story }))
    .sort((a, b) => b.at - a.at);
export const hasRoom = (save) => Object.keys(save.stories).length < MOST_STORIES;
// The film is finished: it goes on the shelf, and a new page is ready.
export function finish(save) {
  if (!isWhole(save.draft)) return { save, id: null };
  const made = save.made + 1,
    id = `story-${made}`,
    { page: _, ...story } = save.draft;
  return { id, save: { ...save, made, stories: { ...save.stories, [id]: { ...story, at: made } }, draft: newStory(made) } };
}
export function throwAway(save, id) {
  const stories = { ...save.stories };
  delete stories[id];
  return { ...save, stories };
}
// Where a page happens. If his own sentence took them somewhere, the ending happens there.
export function placeOf(pageId, story) {
  if (!story.place || isPast(pageId, 'where', story)) return 'meadow';
  const went = pageId === 'end' && ownWords(story.own ?? '').filter(({ hit }) => hit?.kind === 'place');
  return went?.length ? went.at(-1).hit.id : story.place;
}
// Every page that belongs in the film. His own sentence only if he wrote one.
export const reel = (story) => orderOf(story).filter((id) => id !== 'own' || story.own?.trim());

// A picture for every word he can choose.
// The star of the story also has one in each colour.
export const pictureOf = (slot, id, colour) =>
  `/art/story/${slot === 'friend' ? 'hero' : slot}-${id}${slot === 'hero' && colour ? `-${colour}` : ''}.webp`;
