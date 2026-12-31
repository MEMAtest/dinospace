// Star Racers: the questions, the levels, the road and the save. Pure.
const NUMBERS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
const TENS = { 30: 'thirty', 40: 'forty', 50: 'fifty', 60: 'sixty', 70: 'seventy', 80: 'eighty', 90: 'ninety', 100: 'one hundred' };
export const say = (n) => NUMBERS[n] ?? TENS[n];

export const COLOURS = Object.freeze({ red: '#ef3b45', blue: '#2f86ff', yellow: '#ffd21f', green: '#2fb457', orange: '#ff8a1f', purple: '#9b4dff', pink: '#ff7ab8' });
export const SHAPES = Object.freeze(['circle', 'square', 'triangle', 'star', 'heart']);
const run = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

// Every question that can be asked, by kind. An id is `kind:what`.
export const BANK = Object.freeze({
  col: Object.keys(COLOURS), shape: SHAPES,
  dots3: run(1, 3), dots6: run(1, 6), num5: run(1, 5), num10: run(1, 10), num20: run(11, 20), tens: [30, 40, 50, 60, 70, 80, 90, 100],
  add5: ['1+1', '2+1', '1+3', '2+2', '3+2', '4+1'], add10: ['3+3', '5+2', '4+4', '6+2', '5+4', '7+3', '6+4', '3+4'], add20: ['5+5', '6+6', '10+4', '8+3', '9+5', '7+7', '10+8', '9+9'],
  sub10: ['3-1', '4-2', '5-2', '6-3', '7-2', '8-4', '9-3', '10-5'], sub20: ['12-2', '11-1', '14-4', '15-5', '12-6', '13-3', '20-10', '18-8'],
  word1: ['cat', 'dog', 'sun', 'pig', 'bed', 'hat', 'bus', 'red', 'cup', 'big'], word2: ['fish', 'ship', 'frog', 'moon', 'star', 'jump', 'duck', 'tree', 'rain', 'king'],
  next: ['2,4,6', '4,6,8', '6,8,10', '5,10,15', '10,20,30', '20,30,40', '7,8,9', '10,9,8', '6,5,4', '10,8,6'],
});
const NEAR = { cat: ['cot', 'cap'], dog: ['dig', 'dot'], sun: ['sit', 'run'], pig: ['peg', 'pin'], bed: ['bad', 'beg'], hat: ['hit', 'ham'], bus: ['bug', 'bat'], red: ['rod', 'rat'], cup: ['cap', 'cut'], big: ['bag', 'bin'],
  fish: ['dish', 'fast'], ship: ['shop', 'chip'], frog: ['flag', 'from'], moon: ['moth', 'soon'], star: ['stop', 'scar'], jump: ['just', 'lamp'], duck: ['dish', 'sock'], tree: ['trip', 'free'], rain: ['ring', 'sail'], king: ['kick', 'ring'] };

// Easiest first. Each race uses the kinds of one level, so nothing jumps about.
export const LITTLE = Object.freeze([['col'], ['shape', 'col'], ['dots3', 'shape'], ['num5', 'dots3'], ['num5', 'dots6'], ['num10', 'dots6'], ['num10', 'add5']]);
export const BIG = Object.freeze([['num10', 'add5'], ['add5', 'word1'], ['num20', 'word1'], ['add10', 'word1'], ['sub10', 'word2'], ['add10', 'next'], ['tens', 'add20'], ['sub20', 'next'], ['add20', 'word2']]);
export const levelsFor = (big) => (big ? BIG : LITTLE);

export const worth = (sum) => { const [, a, op, b] = sum.match(/^(\d+)([+-])(\d+)$/); return op === '+' ? +a + +b : a - b; };
const follow = (row) => { const list = row.split(',').map(Number); return list[2] + (list[2] - list[1]); };
const isNumber = (kind) => /^(num|tens|add|sub|next)/.test(kind);
export const lineFor = (id) => {
  const [kind, what] = id.split(':');
  if (kind === 'col') return `Drive through ${what}!`;
  if (kind === 'shape') return `Find the ${what}!`;
  if (kind.startsWith('dots')) return `Find ${say(+what)} ${what === '1' ? 'star' : 'stars'}!`;
  if (kind.startsWith('num') || kind === 'tens') return `Find number ${say(+what)}!`;
  if (kind.startsWith('add')) return `What is ${what.split('+').map((n) => say(+n)).join(' add ')}?`;
  if (kind.startsWith('sub')) return `What is ${say(+what.split('-')[0])} take away ${say(+what.split('-')[1])}?`;
  if (kind === 'next') return 'What comes next?';
  return `Find the word ${what}!`;
};
export const ALL_QUESTIONS = Object.freeze(Object.entries(BANK).flatMap(([kind, list]) => list.map((what) => `${kind}:${what}`)));

const take = (list, random) => list.splice(Math.min(list.length - 1, Math.floor(random() * list.length)), 1)[0];
export const mix = (list, random) => { const left = [...list], out = []; while (left.length) out.push(take(left, random)); return out; };

// Three pictures, one for each lane, and which one is right.
export function makeQuestion(id, random = Math.random) {
  const [kind, what] = id.split(':'); let right, others;
  if (isNumber(kind)) {
    right = kind.startsWith('add') || kind.startsWith('sub') ? worth(what) : kind === 'next' ? follow(what) : +what;
    const step = kind === 'tens' || (kind === 'next' && right % 10 === 0 && right > 20) ? 10 : 1, top = { num5: 5, num10: 10, num20: 20, tens: 100, add5: 6 }[kind] ?? 99, low = step === 10 ? 10 : kind === 'num20' ? 11 : kind === 'num5' || kind === 'num10' ? 1 : 0;
    others = mix([1, 2, 3, -1, -2, -3].map((d) => right + d * step).filter((n) => n >= low && n <= top), random).slice(0, 2);
  } else if (kind.startsWith('dots')) { right = +what; others = mix(run(1, kind === 'dots3' ? 3 : 6).filter((n) => n !== right && (kind === 'dots3' || Math.abs(n - right) > 1)), random).slice(0, 2); }
  // Red and pink, or yellow and orange, are too close for a fair choice at speed.
  else if (kind === 'col') { right = what; const alike = { red: ['pink', 'orange'], pink: ['red', 'purple'], orange: ['red', 'yellow'], yellow: ['orange'], purple: ['blue', 'pink'], blue: ['purple'] }[what] ?? []; others = mix(BANK.col.filter((c) => c !== what && !alike.includes(c)), random).slice(0, 2); }
  else if (kind === 'shape') { right = what; others = mix(SHAPES.filter((c) => c !== what), random).slice(0, 2); }
  else { right = what; others = NEAR[what]; }
  const show = isNumber(kind) ? 'number' : kind.startsWith('dots') ? 'dots' : kind === 'col' ? 'colour' : kind === 'shape' ? 'shape' : 'word';
  const lanes = mix([right, ...others], random);
  const clue = kind.startsWith('add') || kind.startsWith('sub') ? what.replace('+', ' + ').replace('-', ' − ') : kind === 'next' ? `${what.split(',').join('  ')}  ?` : null;
  return { id, kind, show, lanes, right: lanes.indexOf(right), line: lineFor(id), clue };
}

export const GATES = 6;
// Six different questions; ones he missed last time come back first.
export function makeDeck({ level, big, missed = [] }, random = Math.random) {
  const levels = levelsFor(big), kinds = levels[Math.max(0, Math.min(level, levels.length - 1))], deck = [], lines = new Set();
  const add = (id) => { const same = id.split(':')[0] === 'next' ? id : lineFor(id); if (deck.length < GATES && !lines.has(same)) { lines.add(same); deck.push(id); } };
  mix(missed.filter((id) => kinds.includes(id.split(':')[0])), random).slice(0, 2).forEach(add);
  const piles = kinds.map((kind) => mix(BANK[kind].map((what) => `${kind}:${what}`), random));
  for (let i = 0; deck.length < GATES && i < 60; i += 1) { const pile = piles[i % piles.length]; if (pile.length) add(pile.pop()); }
  return mix(deck, random);
}

// ---- the road ------------------------------------------------------------------
export const LANE = 3.3;
export const LENGTH = 740;
export const FIRST_GATE = 92;
export const GATE_GAP = 106;
export const gateAt = (i) => FIRST_GATE + i * GATE_GAP;
export const TRACKS = Object.freeze([
  { id: 'meadow', word: 'Meadow', bend: [0.55, 74, 0.2], hill: [2.2, 62] },
  { id: 'dino', word: 'Dino land', bend: [0.6, 66, 1.9], hill: [3.4, 74] },
  { id: 'snow', word: 'Snow', bend: [0.62, 82, 3.4], hill: [4, 88] },
  { id: 'candy', word: 'Candy', bend: [0.66, 70, 4.6], hill: [2.6, 56] },
  { id: 'space', word: 'Space', bend: [0.7, 78, 0.9], hill: [5, 96] },
]);
export const TRACK_IDS = Object.freeze(TRACKS.map(({ id }) => id));
// The next road: any but the last one.
export const otherTrack = (id, random = Math.random) => TRACK_IDS[(TRACK_IDS.indexOf(id) + 1 + Math.floor(random() * (TRACK_IDS.length - 1))) % TRACK_IDS.length];
export const trackOf = (id) => TRACKS.find((track) => track.id === id) ?? TRACKS[0];

// Everything on the road between the gates. Never two things in the way at once,
// and nothing just before a gate, when he is choosing.
export function makeThings({ big, ramp = true }, random = Math.random) {
  const things = [], lane = () => Math.min(2, Math.floor(random() * 3));
  const stars = (s, at, n = 4) => { for (let i = 0; i < n; i += 1) things.push({ kind: 'star', s: s + i * 3.2, lane: at }); };
  stars(26, 1, 5); stars(50, lane(), 3);
  for (let i = 0; i < GATES; i += 1) {
    const s = gateAt(i), at = lane();
    if (ramp && (i === 1 || i === 3)) { things.push({ kind: 'ramp', s: s + 26, lane: 1 }); continue; }
    stars(s + 18, at);
    things.push({ kind: i % 2 ? 'puddle' : 'cone', s: s + 22, lane: (at + 1 + Math.min(1, Math.floor(random() * 2))) % 3 });
    if (big && i > 1) things.push({ kind: 'cone', s: s + 38, lane: at });
    else things.push({ kind: 'boost', s: s + 38, lane: at });
  }
  return things.sort((a, b) => a.s - b.s);
}

// How many of the three others he is in front of. A right answer is what
// overtakes, so listening is how to win; everybody passes somebody.
export const RIVALS = 3;
export const passedBy = (right, big) => (big ? [0, 1, 1, 2, 2, 3, 3] : [0, 1, 2, 2, 3, 3, 3])[Math.min(6, right)];
export const placeOf = (right, big) => RIVALS + 1 - passedBy(right, big);

// ---- karts ------------------------------------------------------------------------
export const KARTS = Object.freeze(['racer', 'dino', 'rocket', 'shark', 'fire', 'candy', 'monster', 'saucer']);
// Three to choose from at once, then a new one after every second race.
export const openKarts = (races) => KARTS.slice(0, Math.min(KARTS.length, 3 + Math.floor(races / 2)));

// ---- the save ---------------------------------------------------------------------------
const key = (id) => `${id || 'amari'}_racer_v1`;
export const newRacer = () => ({ version: 1, level: 0, streak: 0, races: 0, wins: 0, kart: 'racer', track: 'meadow', missed: [] });
const whole = (v, low, high) => Number.isInteger(v) && v >= low && v <= high;
export const validRacer = (v, big) => Boolean(v) && typeof v === 'object' && v.version === 1 && whole(v.level, 0, levelsFor(big).length - 1) && whole(v.streak, -1, 1) && whole(v.races, 0, 999999) && whole(v.wins, 0, v.races)
  && openKarts(v.races).includes(v.kart) && TRACK_IDS.includes(v.track) && Array.isArray(v.missed) && v.missed.length <= 12 && v.missed.every((id) => ALL_QUESTIONS.includes(id));
export function readRacer(id, big, storage) { try { const v = JSON.parse((storage ?? globalThis.localStorage).getItem(key(id))); return validRacer(v, big) ? v : newRacer(); } catch { return newRacer(); } }
export function writeRacer(id, value, storage) { try { (storage ?? globalThis.localStorage).setItem(key(id), JSON.stringify(value)); return true; } catch { return false; } }

// `answers` is each question once: [id, right first time]. `hits` is how many
// gates he got right, second goes too, which is what overtakes.
export function finishRace(save, answers, big, hits = answers.filter(([, ok]) => ok).length) {
  const right = answers.filter(([, ok]) => ok).length, place = placeOf(hits, big), good = right >= 5, hard = right <= 2;
  let { level } = save, streak = good ? Math.max(0, save.streak) + 1 : hard ? Math.min(0, save.streak) - 1 : 0;
  if (streak >= 2) { level = Math.min(levelsFor(big).length - 1, level + 1); streak = 0; }
  if (streak <= -2) { level = Math.max(0, level - 1); streak = 0; }
  const asked = new Set(answers.map(([id]) => id)), missed = [...answers.filter(([, ok]) => !ok).map(([id]) => id), ...save.missed.filter((id) => !asked.has(id))].slice(0, 12), races = save.races + 1;
  const fresh = openKarts(races).length > openKarts(save.races).length ? openKarts(races).at(-1) : null;
  const track = otherTrack(save.track);
  return { place, right, fresh, save: { ...save, level, streak, races, wins: save.wins + (place === 1 ? 1 : 0), missed, track } };
}
