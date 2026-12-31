// German Garage: the words, the cars, the race questions and the save. Pure.

// Every word has a clip recorded by a German speaker (src/data/germanAudio.js).
// Within each kind the easiest words come first.
export const KINDS = Object.freeze({
  colour: {
    Rot: { en: 'red', hex: '#ef3b45' },
    Blau: { en: 'blue', hex: '#2f86ff' },
    Gelb: { en: 'yellow', hex: '#ffd21f' },
    Grün: { en: 'green', hex: '#2fb457' },
    Orange: { en: 'orange', hex: '#ff8a1f' },
    Rosa: { en: 'pink', hex: '#ff7ab8' },
    Lila: { en: 'purple', hex: '#9b4dff' },
    Schwarz: { en: 'black', hex: '#2b3145' },
  },
  number: {
    Eins: { en: 'one', n: 1 },
    Zwei: { en: 'two', n: 2 },
    Drei: { en: 'three', n: 3 },
    Vier: { en: 'four', n: 4 },
    Fünf: { en: 'five', n: 5 },
    Sechs: { en: 'six', n: 6 },
    Sieben: { en: 'seven', n: 7 },
    Acht: { en: 'eight', n: 8 },
    Neun: { en: 'nine', n: 9 },
    Zehn: { en: 'ten', n: 10 },
  },
  shape: {
    Stern: { en: 'a star', shape: 'star' },
    Herz: { en: 'a heart', shape: 'heart' },
    Kreis: { en: 'a circle', shape: 'circle' },
    Dreieck: { en: 'a triangle', shape: 'triangle' },
    Quadrat: { en: 'a square', shape: 'square' },
  },
  friend: {
    Hund: { en: 'a dog' },
    Katze: { en: 'a cat' },
    Fisch: { en: 'a fish' },
    Löwe: { en: 'a lion' },
    Vogel: { en: 'a bird' },
    Hase: { en: 'a rabbit' },
    Kuh: { en: 'a cow' },
    Pferd: { en: 'a horse' },
  },
  // Met in the word hunt. Once he knows them they turn up in his races too.
  ride: {
    Auto: { en: 'a car', pic: '🚗' },
    Bus: { en: 'a bus', pic: '🚌' },
    Rakete: { en: 'a rocket', pic: '🚀' },
    Zug: { en: 'a train', pic: '🚂' },
    Flugzeug: { en: 'a plane', pic: '✈️' },
    Fahrrad: { en: 'a bicycle', pic: '🚲' },
  },
  food: {
    Banane: { en: 'a banana', pic: '🍌' },
    Pizza: { en: 'a pizza', pic: '🍕' },
    Apfel: { en: 'an apple', pic: '🍎' },
    Eis: { en: 'an ice cream', pic: '🍦' },
    Brot: { en: 'bread', pic: '🍞' },
    Käse: { en: 'cheese', pic: '🧀' },
  },
  place: {
    Haus: { en: 'a house', pic: '🏠' },
    Park: { en: 'a park', pic: '⛲' },
    Zoo: { en: 'a zoo', pic: '🦒' },
    Schule: { en: 'a school', pic: '🏫' },
    Strand: { en: 'the beach', pic: '🏖️' },
    Wald: { en: 'a forest', pic: '🌲' },
    Bahnhof: { en: 'a train station', pic: '🚉' },
    Feuerwehr: { en: 'the fire brigade', pic: '🚒' },
  },
  // Only in the race: the left lane, the middle and the right lane.
  way: { Links: { en: 'left' }, Geradeaus: { en: 'straight on' }, Rechts: { en: 'right' } },
});
export const ASKED = Object.freeze(['colour', 'number', 'shape', 'friend']);
export const COUNTING = Object.freeze(Object.keys(KINDS.number).slice(0, 4));
export const ALL_WORDS = Object.freeze(Object.values(KINDS).flatMap((words) => Object.keys(words)));
const KIND_OF = Object.freeze(
  Object.fromEntries(Object.entries(KINDS).flatMap(([kind, words]) => Object.keys(words).map((w) => [w, kind]))),
);
export const kindOf = (word) => KIND_OF[word];
export const factsOf = (word) => KINDS[KIND_OF[word]][word];
export const SHAPES = Object.freeze(['beetle', 'pickup', 'racer', 'jeep']);
export const TRACKS = Object.freeze(['meadow', 'dino', 'snow', 'candy', 'space']);

const take = (list, random) => list.splice(Math.min(list.length - 1, Math.floor(random() * list.length)), 1)[0];
export const mix = (list, random = Math.random) => {
  const left = [...list],
    out = [];
  while (left.length) out.push(take(left, random));
  return out;
};

// ---- which words he meets ------------------------------------------------------------
// He starts with a few of each kind, and one more joins with every new car, kinds taking turns.
const START = { little: { colour: 3, number: 3, shape: 2, friend: 3 }, big: { colour: 4, number: 5, shape: 3, friend: 4 } };
export function poolOf(kind, cars, little) {
  const words = Object.keys(KINDS[kind]),
    turn = ASKED.indexOf(kind),
    more = Math.floor((cars + ASKED.length - 1 - turn) / ASKED.length) * (little ? 1 : 2);
  return words.slice(0, START[little ? 'little' : 'big'][kind] + more);
}
export const isNew = (save, word) => !save.words[word];

// The word this car asks for: one he has not met if there is one, or one he finds hard, and never the last one again.
export function pickWord(save, kind, little, random = Math.random) {
  const last = save.cars.at(-1)?.[kind],
    pool = poolOf(kind, save.made, little).filter((word) => word !== last),
    low = Math.min(...pool.map((word) => save.words[word] ?? 0));
  return take(
    pool.filter((word) => (save.words[word] ?? 0) <= low),
    random,
  );
}
export function planCar(save, little, random = Math.random) {
  return {
    // Any shape but the one he made last.
    body: take(
      SHAPES.filter((id) => id !== save.cars.at(-1)?.body),
      random,
    ),
    ...Object.fromEntries(ASKED.map((kind) => [kind, pickWord(save, kind, little, random)])),
  };
}

// Colours that are easy to mix up never stand side by side.
const ALIKE = {
  Rot: ['Rosa', 'Orange'],
  Rosa: ['Rot', 'Lila'],
  Orange: ['Rot', 'Gelb'],
  Gelb: ['Orange'],
  Lila: ['Rosa', 'Blau', 'Schwarz'],
  Blau: ['Lila', 'Schwarz'],
  Schwarz: ['Blau', 'Lila'],
  Hase: ['Hund'],
  Hund: ['Hase'],
};
export function choices(word, count, random = Math.random) {
  if (kindOf(word) === 'way') return Object.keys(KINDS.way);
  const others = Object.keys(KINDS[kindOf(word)]).filter((other) => other !== word && !ALIKE[word]?.includes(other)),
    picked = [];
  while (picked.length < count - 1) {
    const next = take(others, random);
    if (!picked.some((one) => ALIKE[next]?.includes(one))) picked.push(next);
  }
  return mix([word, ...picked], random);
}
// Three things to choose from, or two while a little one is just starting.
export const cardsFor = (save, little) => (little && save.made < 2 ? 2 : 3);

// ---- the word hunt -----------------------------------------------------------------------
export const HUNTS = Object.freeze(['friend', 'ride', 'food', 'place']);
export const huntSize = (little) => (little ? { finds: 4, cards: 3 } : { finds: 6, cards: 6 });
// The words he knows least come first, but at most two new ones at a time.
export function huntDeck(save, kind, little, random = Math.random) {
  const { finds } = huntSize(little),
    words = Object.keys(KINDS[kind]),
    fresh = words.filter((word) => isNew(save, word)).slice(0, little ? 2 : 3),
    met = mix(
      words.filter((word) => !isNew(save, word)),
      random,
    ).sort((a, b) => save.words[a] - save.words[b]);
  const chosen = [...fresh, ...met].slice(0, finds),
    deck = [...chosen];
  // With few words so far, they come round again.
  for (let i = 0; deck.length < finds; i += 1) deck.push(chosen[i % chosen.length]);
  return deck;
}
export function huntCards(word, little, random = Math.random) {
  const others = mix(
    Object.keys(KINDS[kindOf(word)]).filter((other) => other !== word),
    random,
  );
  return mix([word, ...others.slice(0, huntSize(little).cards - 1)], random);
}
export const nextHunt = (save) => HUNTS[(save.hunts ?? 0) % HUNTS.length];
export const finishHunt = (save, answers) => ({
  ...save,
  words: answers.reduce((words, [word, ok]) => learn(words, word, ok), save.words),
  hunts: (save.hunts ?? 0) + 1,
});

// ---- the race ---------------------------------------------------------------------------
export const GATES = 6;
// The four words of his car, then two he has met before (the hardest first).
export function makeDeck(save, car, little, random = Math.random) {
  const own = ASKED.map((kind) => car[kind]),
    met = mix(
      Object.keys(save.words).filter((word) => !own.includes(word)),
      random,
    ).sort((a, b) => save.words[a] - save.words[b]),
    ways = !little || save.races >= 3 ? mix(Object.keys(KINDS.way), random).slice(0, 1) : [],
    extra = [...ways, ...met.filter((word) => !ways.includes(word))].slice(0, GATES - own.length),
    // In his very first race two of his own words come round again.
    again = mix(own, random).slice(0, GATES - own.length - extra.length);
  let deck = mix([...own, ...extra], random);
  again.forEach((word) => {
    deck = deck.at(-1) === word ? [word, ...deck.slice(0, -1), ...deck.slice(-1)] : [...deck, word];
  });
  for (let i = 1; i < deck.length; i += 1) if (deck[i] === deck[i - 1]) deck = [...deck.slice(1), deck[0]];
  return deck;
}
export function gateFor(word, random = Math.random) {
  const lanes = choices(word, 3, random);
  return { word, show: kindOf(word), lanes, right: lanes.indexOf(word) };
}
// Overtaking comes from right answers; everybody passes somebody.
export const passedBy = (hits, little) => (little ? [0, 1, 2, 2, 3, 3, 3] : [0, 1, 1, 2, 2, 3, 3])[Math.min(GATES, hits)];

// ---- what he remembers ----------------------------------------------------------------------
// 1 = met, 4 = knows it well. Only a first try counts.
export const learn = (words, word, ok) => ({ ...words, [word]: Math.max(1, Math.min(4, (words[word] ?? 0) + (ok ? 1 : -1))) });

// ---- the save ----------------------------------------------------------------------------------
export const KEEP = 8; // cars in his garage
export const STEPS = Object.freeze(['wash', 'colour', 'wheels', 'number', 'shape', 'friend']);
const key = (id) => `${id || 'amari'}_german_cars_v1`;
const whole = (v, low, high) => Number.isInteger(v) && v >= low && v <= high;
export const newGarage = () => ({
  version: 1,
  cars: [],
  words: {},
  made: 0,
  hunts: 0,
  jobs: 0,
  skill: 0,
  run: 0,
  races: 0,
  wins: 0,
  track: 'meadow',
  job: null,
});
export const isCar = (v) =>
  Boolean(v) && typeof v === 'object' && SHAPES.includes(v.body) && ASKED.every((kind) => kindOf(v[kind]) === kind);
const tidyCar = ({ body, colour, number, shape, friend }) => ({ body, colour, number, shape, friend });

// A damaged save keeps every car and word that is still good.
export function mendGarage(v) {
  if (!v || typeof v !== 'object') return newGarage();
  const cars = (Array.isArray(v.cars) ? v.cars : []).filter(isCar).map(tidyCar).slice(-KEEP),
    words = Object.fromEntries(Object.entries(v.words ?? {}).filter(([word, n]) => KIND_OF[word] && whole(n, 1, 4))),
    made = whole(v.made, cars.length, 999999) ? v.made : cars.length,
    races = whole(v.races, 0, 999999) ? v.races : 0;
  return {
    version: 1,
    cars,
    words,
    made,
    hunts: whole(v.hunts, 0, 999999) ? v.hunts : 0,
    // The jobs for the town (jobs/jobPlan.js).
    jobs: whole(v.jobs, 0, 999999) ? v.jobs : 0,
    skill: whole(v.skill, 0, 2) ? v.skill : 0,
    run: whole(v.run, -2, 2) ? v.run : 0,
    races,
    wins: whole(v.wins, 0, races) ? v.wins : 0,
    track: TRACKS.includes(v.track) ? v.track : 'meadow',
    job: v.job && isCar(v.job.car) && whole(v.job.at, 0, STEPS.length - 1) ? { car: tidyCar(v.job.car), at: v.job.at } : null,
  };
}
export function readGarage(id, storage) {
  try {
    return mendGarage(JSON.parse((storage ?? globalThis.localStorage).getItem(key(id))));
  } catch {
    return newGarage();
  }
}
export function writeGarage(id, value, storage) {
  try {
    (storage ?? globalThis.localStorage).setItem(key(id), JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
export const finishCar = (save) => ({ ...save, cars: [...save.cars, save.job.car].slice(-KEEP), made: save.made + 1, job: null });
export function finishRace(save, answers, place) {
  return {
    ...save,
    words: answers.reduce((words, [word, ok]) => learn(words, word, ok), save.words),
    races: save.races + 1,
    wins: save.wins + (place === 1 ? 1 : 0),
    track: TRACKS[(TRACKS.indexOf(save.track) + 1) % TRACKS.length],
  };
}
