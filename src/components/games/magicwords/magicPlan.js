// Magic Words. No drawing in this file.
// He types a word and it comes alive. Some words are things, and some words
// do something to the last thing he made, or to the weather.
export const THINGS = Object.freeze('cat dog pig cow hen fox sun bus car van hat cup bed box bee jet egg frog duck star moon tree boat fish crab lion drum ball cake bear bell apple robot rocket piano sheep mouse bunny house whale zebra alien planet camel turtle heart guitar giraffe elephant dinosaur volcano doughnut melon squid leaf amari askia pip'.split(' '));
export const SPELLS = Object.freeze({
  fly: 'act', jump: 'act', spin: 'act', dance: 'act', big: 'size', tiny: 'size',
  red: 'tint', blue: 'tint', pink: 'tint', green: 'tint', gold: 'tint', rain: 'sky', snow: 'sky', night: 'sky', day: 'sky',
});
export const TINTS = Object.freeze({ red: '#f03a3a', blue: '#2f7dff', pink: '#ff62ab', green: '#2fb84f', gold: '#ffc21f' });
const SAME = Object.freeze({ rabbit: 'bunny', chicken: 'hen', chick: 'duck', plane: 'jet', ship: 'boat', lorry: 'van', truck: 'van', puppy: 'dog', kitten: 'cat', dino: 'dinosaur', teddy: 'bear', lamb: 'sheep', donut: 'doughnut', small: 'tiny', little: 'tiny', hop: 'jump', twirl: 'spin', present: 'box', taxi: 'car', love: 'heart' });
export const meaning = (typed) => { const word = String(typed).toLowerCase(); const id = Object.hasOwn(SAME, word) ? SAME[word] : word; return THINGS.includes(id) ? { id, kind: 'thing' } : Object.hasOwn(SPELLS, id) ? { id, kind: SPELLS[id] } : null; };
// Pictures live in /art/things; a few have a different name there.
export const artOf = (id) => ({ fish: 'clownfish' })[id] ?? id;

// What each boy is asked to spell. Every level is [things, spells].
export const LITTLE = Object.freeze([
  ['cat dog pig cow sun bus hat cup', ''], ['hen fox car van bed box bee egg jet', ''], ['frog duck star moon fish tree', 'red fly big'],
].map(([a, b]) => Object.freeze([a.split(' '), b ? b.split(' ') : []])));
export const BIG = Object.freeze([
  ['cat dog pig cow hen fox sun bus car van hat cup bed box bee jet egg', 'fly red big'], ['frog duck star moon tree boat fish crab lion drum ball cake bear bell', 'jump spin blue pink rain snow'],
  ['apple robot sheep mouse bunny house whale zebra alien camel heart piano', 'dance green night tiny gold'], ['rocket planet turtle guitar giraffe elephant dinosaur volcano', 'dance night snow gold'],
].map(([a, b]) => Object.freeze([a.split(' '), b.split(' ')])));
export const levelsFor = (big) => (big ? BIG : LITTLE);
export const TARGETS = Object.freeze([...new Set([...LITTLE, ...BIG].flat(2))]);

const mix = (list, random) => { const out = [...list]; for (let i = out.length - 1; i > 0; i -= 1) { const j = Math.floor(random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; } return out; };
// The next word: mostly things, and after every second thing a spell to try on
// it. A word he found hard comes back sooner; one he has just done does not.
export function nextWord(save, big, random = Math.random) {
  const near = levelsFor(big).slice(Math.max(0, save.level - 1), save.level + 1), things = near.flatMap(([list]) => list), spells = [...new Set(near.flatMap(([, list]) => list))], recent = save.recent, lately = recent.map((id) => SPELLS[id] && true), wantSpell = spells.length > 0 && recent.length >= 2 && !lately[0] && !lately[1];
  const pool = wantSpell ? spells : things, fresh = pool.filter((id) => !recent.includes(id)), hard = save.missed.filter((id) => fresh.includes(id));
  if (hard.length && random() < 0.5) return hard[0];
  return mix(fresh.length ? fresh : pool.filter((id) => id !== recent[0]), random)[0];
}
// The little brother gets a few big keys: his word's letters, and a spare or two.
export function littleKeys(word, level, random = Math.random) {
  const own = [...new Set(word)], spare = mix('abcdefghikmnoprstu'.split('').filter((c) => !own.includes(c) && !(own.includes('b') && c === 'd') && !(own.includes('d') && c === 'b') && !(own.includes('p') && c === 'q')), random).slice(0, level);
  return mix([...own, ...spare], random);
}
export const ROWS = Object.freeze(['qwertyuiop', 'asdfghjkl', 'zxcvbnm'].map((row) => Object.freeze(row.split(''))));
// After one slip the keys that are not needed fade, and after two the right one glows.
export const newTry = () => ({ typed: 0, slips: 0, missed: 0 });
export function pressLetter(state, letter, word) { const ok = word[state.typed] === letter; return ok ? { typed: state.typed + 1, slips: 0, missed: state.missed, ok, done: state.typed + 1 === word.length } : { typed: state.typed, slips: state.slips + 1, missed: state.missed + 1, ok, done: false }; }

export const SPOTS = 9;
const key = (id) => `${id || 'amari'}_words_v1`;
export const newMagic = () => ({ version: 1, level: 0, streak: 0, made: 0, recent: [], missed: [], scene: [], sky: 'day' });
const words = (list, most) => Array.isArray(list) && list.length <= most && list.every((id) => TARGETS.includes(id));
export const validMagic = (v, big) => Boolean(v) && typeof v === 'object' && v.version === 1 && Number.isInteger(v.level) && v.level >= 0 && v.level < levelsFor(big).length && Number.isInteger(v.streak) && Math.abs(v.streak) <= 5 && Number.isInteger(v.made) && v.made >= 0 && words(v.recent, 5) && words(v.missed, 8)
  && ['day', 'night', 'rain', 'snow'].includes(v.sky) && Array.isArray(v.scene) && v.scene.length <= SPOTS && v.scene.every((one) => one && THINGS.includes(one.id) && Number.isInteger(one.spot) && one.spot >= 0 && one.spot < SPOTS && (one.tint === null || Object.hasOwn(TINTS, one.tint)) && ['big', 'tiny', null].includes(one.size)) && new Set(v.scene.map(({ spot }) => spot)).size === v.scene.length;
export function readMagic(id, big, storage) { try { const v = JSON.parse((storage ?? globalThis.localStorage).getItem(key(id))); return validMagic(v, big) ? v : newMagic(); } catch { return newMagic(); } }
export function writeMagic(id, value, storage) { try { (storage ?? globalThis.localStorage).setItem(key(id), JSON.stringify(value)); return true; } catch { return false; } }

// What the word does to his world. The newest thing is last in the list, and
// when the meadow is full the oldest one makes room.
export function cast(save, { id, kind }) {
  let { scene, sky } = save;
  if (kind === 'thing') { const full = scene.length >= SPOTS, left = full ? scene.slice(1) : scene, used = left.map(({ spot }) => spot), spot = [0, 1, 2, 3, 4, 5, 6, 7, 8].find((n) => !used.includes(n)); scene = [...left, { id, spot, tint: null, size: null }]; if (id === 'sun') sky = 'day'; if (id === 'moon' || id === 'star') sky = 'night'; }
  else if (kind === 'sky') sky = id;
  else if (scene.length && kind !== 'act') scene = scene.map((one, i) => (i === scene.length - 1 ? { ...one, [kind]: id } : one));
  return { ...save, scene, sky, made: save.made + 1 };
}
// `missed` is how many wrong keys he pressed on this word.
export function learn(save, word, missed, big) {
  const good = missed === 0, hard = missed >= 3; let { level } = save, streak = good ? Math.max(0, save.streak) + 1 : hard ? Math.min(0, save.streak) - 1 : 0;
  if (streak >= 5) { streak = 0; level = Math.min(levelsFor(big).length - 1, level + 1); } if (streak <= -2) { streak = 0; level = Math.max(0, level - 1); }
  return { ...save, level, streak, recent: [word, ...save.recent.filter((id) => id !== word)].slice(0, 5), missed: missed ? [word, ...save.missed.filter((id) => id !== word)].slice(0, 8) : save.missed.filter((id) => id !== word) };
}
