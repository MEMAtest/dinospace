// What there is to draw, what comes next, and what is remembered. No pictures here.
import { dice } from '../../../data/dice.js';
import { LETTERS, NUMBERS, ROADS, SHAPES } from './drawShapes.js';
import { COUNTED, ENDS, SHAPE, WORD } from './drawWords.js';

export const LANDS = Object.freeze(['meadow', 'dino', 'snow', 'candy', 'space']);
export const CARS = Object.freeze(['racer', 'dino', 'rocket', 'shark', 'fire', 'candy', 'monster', 'saucer']);

const GAP = 26;
// The letters of a word side by side, each with only the room it needs.
export function wordStrokes(word) {
  let x = 0;
  const strokes = [],
    starts = [];
  for (const letter of word) {
    const own = LETTERS[letter],
      xs = own.flat().map(([a]) => a),
      left = Math.min(...xs);
    starts.push(strokes.length);
    for (const stroke of own) strokes.push(stroke.map(([a, b]) => [a - left + x, b]));
    x += Math.max(...xs) - left + GAP;
  }
  return { strokes, starts };
}

const item = (kind, id, strokes, end, line, more = {}) => Object.freeze({ kind, id, strokes, end, line, starts: [0], ...more });
const letter = (c) =>
  item('letter', c, LETTERS[c], ENDS[c.toLowerCase()][0], ENDS[c.toLowerCase()][1], { letter: c.toLowerCase() });
// Only names begin with a capital.
export const shownWord = ({ word: w }) => (w === 'amari' || w === 'askia' ? w[0].toUpperCase() + w.slice(1) : w);
const word = (w) => {
  const { strokes, starts } = wordStrokes(shownWord({ word: w }));
  return item('word', `word-${w}`, strokes, w, WORD[w], { starts, word: w });
};
// Letters that are made the same way come together, as at school.
const SMALL = 'catdogisnpmurehlbfjkvwyqxz'.split(''),
  BIG = 'ASKIMTLEHFONUCDPRBGJQVWXYZ'.split('');
export const ITEMS = Object.freeze([
  ...Object.keys(ROADS).map((id) => item('road', id, ROADS[id], 'flag', SHAPE[id])),
  ...Object.keys(SHAPES).map((id) => item('shape', id, SHAPES[id], id, SHAPE[id])),
  ...BIG.map(letter),
  ...SMALL.map(letter),
  ...Object.keys(NUMBERS).map((n) => item('number', n, NUMBERS[n], 'count', COUNTED[n], { count: Number(n) })),
  ...Object.keys(WORD).map(word),
]);
const BY_ID = new Map(ITEMS.map((one) => [one.id, one]));
export const getItem = (id) => BY_ID.get(id) ?? null;

// The pages of the picture book. Each boy sees his own name.
export const PAGES = Object.freeze([
  { id: 'road', pic: '🛣️', name: 'Roads' },
  { id: 'shape', pic: '🔺', name: 'Shapes' },
  { id: 'big', pic: 'A', name: 'Big letters' },
  { id: 'small', pic: 'a', name: 'Small letters' },
  { id: 'number', pic: '1', name: 'Numbers' },
  { id: 'word', pic: 'cat', name: 'Words' },
]);
export const pageOf = (one) => (one.kind !== 'letter' ? one.kind : one.id === one.letter ? 'small' : 'big');
const other = (who) => (who === 'askia' ? 'word-amari' : 'word-askia');
export const pageItems = (page, who, little) =>
  ITEMS.filter((one) => pageOf(one) === page && one.id !== other(who)).filter(
    // Askia writes his own name; the other words come later.
    (one) => page !== 'word' || !little || one.id === `word-${who}`,
  );

// The order in which things are offered: never the same kind of thing for long.
// The first time round the letters come in the order of school; after that, every round is mixed.
export function orderFor(who, little, round = 0) {
  const of = (page) => {
      const all = pageItems(page, who, little).map(({ id }) => id);
      return round ? dice(round * 61 + 7).mix(all) : all;
    },
    lists = Object.fromEntries(PAGES.map(({ id }) => [id, of(id).filter((one) => one !== 'road')])),
    turns = little
      ? ['road', 'shape', 'big', 'big', 'road', 'shape', 'number', 'big', 'big', 'small', 'word']
      : ['small', 'small', 'word', 'small', 'number', 'big', 'small', 'shape', 'big', 'number', 'small', 'word'],
    // Both begin with a plain road, so that the game explains itself.
    out = ['road'];
  while (turns.some((page) => lists[page].length))
    for (const page of turns) if (lists[page].length) out.push(lists[page].shift());
  return [...out, ...Object.values(lists).flat()];
}
// What he has drawn least often comes next, in that order.
export function nextUp(save, who, little) {
  const least = Math.min(...orderFor(who, little).map((id) => save.done[id] ?? 0)),
    order = orderFor(who, little, least),
    from = save.trips || save.done[save.at] ? order.indexOf(save.at) : -1;
  const fresh = order.filter((id) => (save.done[id] ?? 0) === least);
  return fresh.find((id) => order.indexOf(id) > from) ?? fresh[0];
}

export const LIMIT = 30; // lines in a road of his own
const VERSION = 1;
const keyOf = (who) => `${who}_draw_drive_v1`;
const store = () => {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
};
export const emptyDraw = () => ({ v: VERSION, at: 'road', done: {}, car: 'racer', trips: 0, own: [], now: null });
const cleanOwn = (own) =>
  Array.isArray(own)
    ? own
        .filter((line) => Array.isArray(line) && line.length > 1 && line.length < 1200)
        .filter((line) =>
          line.every((p) => Array.isArray(p) && p.length === 2 && p.every((v) => Number.isFinite(v) && Math.abs(v) < 500)),
        )
        .slice(0, LIMIT)
    : [];
const count = (n) => Number.isInteger(n) && n > 0;
// What he has begun: which one, and how many of its lines are there.
const cleanNow = (now) => {
  if (now?.id === 'own') return { id: 'own', lines: 0 };
  const one = BY_ID.get(now?.id);
  return one ? { id: one.id, lines: count(now.lines) ? Math.min(now.lines, one.strokes.length) : 0 } : null;
};
export function mendDraw(saved) {
  if (!saved || typeof saved !== 'object' || saved.v !== VERSION) return null;
  const done = saved.done && typeof saved.done === 'object' ? saved.done : {};
  return {
    v: VERSION,
    at: BY_ID.has(saved.at) ? saved.at : 'road',
    done: Object.fromEntries(ITEMS.filter(({ id }) => count(done[id])).map(({ id }) => [id, done[id]])),
    car: CARS.includes(saved.car) ? saved.car : 'racer',
    trips: count(saved.trips) ? saved.trips : 0,
    own: cleanOwn(saved.own),
    now: cleanNow(saved.now),
  };
}
const parse = (text) => {
  try {
    return JSON.parse(text ?? 'null');
  } catch {
    return null;
  }
};
// The first time, what he had already traced in Big Tracing comes with him. The old save is only read.
export function readDraw(who, storage = store()) {
  let mine = null,
    old = null;
  try {
    mine = mendDraw(parse(storage?.getItem(keyOf(who))));
    if (!mine) old = parse(storage?.getItem(`${who}_bigtrace_v1`));
  } catch {
    mine = null;
  }
  if (mine) return mine;
  const save = emptyDraw();
  if (old?.v !== 1 || !old.done || typeof old.done !== 'object') return save;
  for (const { id } of ITEMS) if (count(old.done[id])) save.done[id] = old.done[id];
  return save;
}
export function writeDraw(who, save, storage = store()) {
  try {
    storage.setItem(keyOf(who), JSON.stringify(save));
    return true;
  } catch {
    return false;
  }
}
export const finishDraw = (save, id) => ({
  ...save,
  at: id === 'own' ? save.at : id,
  trips: save.trips + 1,
  now: null,
  done: id === 'own' ? save.done : { ...save.done, [id]: (save.done[id] ?? 0) + 1 },
});
