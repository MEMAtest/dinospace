// The band and the copy-the-tune game. Pure: no sound, no screen.

export const PLAYERS = Object.freeze([
  Object.freeze({ id: 'uke', pet: 'kitten', name: 'Kitten with a ukulele', pitched: true }),
  Object.freeze({ id: 'xylo', pet: 'bunny', name: 'Bunny with a xylophone', pitched: true }),
  Object.freeze({ id: 'drum', pet: 'puppy', name: 'Puppy with a drum', pitched: false }),
  Object.freeze({ id: 'trumpet', pet: 'panda', name: 'Panda with a trumpet', pitched: true }),
  Object.freeze({ id: 'shaker', pet: 'chick', name: 'Chick with shakers', pitched: false }),
]);
export const IDS = Object.freeze(PLAYERS.map(({ id }) => id));
export const PITCHED = Object.freeze(PLAYERS.filter(({ pitched }) => pitched).map(({ id }) => id));
export const petArt = (pet) => `/art/rescue-animals-v2/animal-${pet}.webp`;
export const playerOf = (id) => PLAYERS[IDS.indexOf(id)];

// One pentatonic scale (C D E G A), so anything played together sounds nice.
export const SCALE = Object.freeze([261.63, 293.66, 329.63, 392, 440]);
export const NOTE_COLOURS = Object.freeze(['#ef4444', '#fb8c00', '#facc15', '#22c55e', '#3b82f6']);
export const NOTE_NAMES = Object.freeze(['Red', 'Orange', 'Yellow', 'Green', 'Blue']);
const OCTAVE = Object.freeze({ xylo: 2, trumpet: 1, uke: 1 });
export const freqOf = (who, note = 0) => SCALE[note] * (OCTAVE[who] ?? 1);

export const LITTLE_LEVELS = Object.freeze([
  { kind: 'animals', len: 2 }, { kind: 'animals', len: 2 }, { kind: 'animals', len: 3 },
  { kind: 'animals', len: 3 }, { kind: 'animals', len: 4 },
].map(Object.freeze));
export const BIG_LEVELS = Object.freeze([
  { kind: 'animals', len: 3 }, { kind: 'animals', len: 4 }, { kind: 'notes', len: 3 },
  { kind: 'animals', len: 5 }, { kind: 'notes', len: 4 }, { kind: 'rhythm', len: 4 },
  { kind: 'animals', len: 6 }, { kind: 'notes', len: 5 }, { kind: 'rhythm', len: 5 },
  { kind: 'animals', len: 7 }, { kind: 'notes', len: 6 }, { kind: 'animals', len: 8 },
].map(Object.freeze));
export const levelsFor = (big) => (big ? BIG_LEVELS : LITTLE_LEVELS);
export const ROUNDS_PER_STAR = 3;

// Seconds from one sound to the next.
export const GAP = Object.freeze({ little: 0.85, big: 0.62, short: 0.34, long: 0.8 });

const pick = (list, random) => list[Math.min(list.length - 1, Math.floor(random() * list.length))];

export function makeRound({ level, big, rounds = 0 }, random = Math.random) {
  const levels = levelsFor(big), { kind, len } = levels[Math.max(0, Math.min(level, levels.length - 1))];
  const pattern = [];
  if (kind === 'animals') {
    for (let i = 0; i < len; i += 1) {
      // A little child hears a different animal every time.
      const free = IDS.filter((id) => (big ? id !== pattern[i - 1]?.who : !pattern.some((step) => step.who === id)));
      const who = pick(free, random);
      pattern.push({ who, note: PLAYERS[IDS.indexOf(who)].pitched ? Math.floor(random() * 3) * 2 : 0 });
    }
  } else if (kind === 'notes') {
    const who = PITCHED[rounds % PITCHED.length];
    for (let i = 0; i < len; i += 1) {
      const last = pattern[i - 1]?.note;
      // Small steps are easier to hear and to sing.
      pattern.push({ who, note: pick([0, 1, 2, 3, 4].filter((n) => (last === undefined ? true : n !== last && Math.abs(n - last) <= 2)), random) });
    }
  } else {
    for (let i = 0; i < len; i += 1) pattern.push({ who: 'drum', note: 0 });
  }
  const gaps = pattern.slice(1).map(() => (big ? GAP.big : GAP.little));
  if (kind === 'rhythm') {
    gaps.forEach((_, i) => { gaps[i] = random() < 0.5 ? GAP.short : GAP.long; });
    if (!gaps.includes(GAP.short)) gaps[Math.floor(random() * gaps.length)] = GAP.short;
    if (!gaps.includes(GAP.long)) gaps[(gaps.indexOf(GAP.short) + 1) % gaps.length] = GAP.long;
  }
  return { kind, pattern, gaps, at: 0, wrong: 0, taps: [], done: false };
}

// Times (seconds from the start) at which the pattern sounds.
export function patternTimes(round) {
  let time = 0;
  return round.pattern.map((step, i) => {
    const event = { ...step, step: i, time };
    time += round.gaps[i] ?? 0;
    return event;
  });
}

// Long waits must all be clearly longer than short ones, at any speed.
export function rhythmFits(gaps, taps) {
  if (taps.length !== gaps.length + 1) return false;
  const played = taps.slice(1).map((time, i) => time - taps[i]);
  const shorts = played.filter((_, i) => gaps[i] === GAP.short), longs = played.filter((_, i) => gaps[i] !== GAP.short);
  return !shorts.length || !longs.length || Math.min(...longs) > Math.max(...shorts) * 1.2;
}

// There is no failing: a miss starts the same tune again, with a hint.
export function answer(round, { who, note = 0, time = 0 }) {
  if (round.done) return { round, ok: false, miss: false, done: true };
  const want = round.pattern[round.at];
  const ok = who === want.who && (round.kind !== 'notes' || note === want.note);
  const missed = { round: { ...round, at: 0, taps: [], wrong: round.wrong + 1 }, ok: false, miss: true, done: false };
  if (!ok) return missed;
  const at = round.at + 1, taps = [...round.taps, time], done = at === round.pattern.length;
  // After two goes at a rhythm, the right number of beats is good enough.
  if (done && round.kind === 'rhythm' && round.wrong < 2 && !rhythmFits(round.gaps, taps)) return { ...missed, ok: true };
  return { round: { ...round, at, taps, done }, ok: true, miss: false, done };
}

export const newLearn = () => ({ level: 0, streak: 0 });
// Gently harder after clean rounds, gently easier after two hard ones.
export function learn({ level, streak }, wrong, big) {
  const top = levelsFor(big).length - 1;
  if (wrong >= 3) return streak < 0 && level > 0 ? { level: level - 1, streak: 0 } : { level, streak: -1 };
  if (wrong > 0) return { level, streak: 0 };
  const run = Math.max(0, streak) + 1, need = big ? 2 : 3;
  return run >= need && level < top ? { level: level + 1, streak: 0 } : { level, streak: Math.min(need, run) };
}

// Where five animals stand in a box: one row, or three behind two.
export function stageLayout(width, height) {
  const one = Math.min(width / 5, height * 0.96), two = Math.min(width / 3.05, height / 1.92);
  if (one >= two) {
    const size = Math.max(0, one), left = (width - size * 5) / 2;
    return { size, spots: IDS.map((_, i) => ({ x: left + size * i, y: height - size })) };
  }
  const size = Math.max(0, two), top = height - size * 1.92;
  const back = [0, 2, 3], front = [1, 4];
  return {
    size,
    spots: IDS.map((_, i) => {
      const b = back.indexOf(i);
      return b >= 0 ? { x: (width - size * 3) / 2 + size * b, y: top } : { x: width / 2 - size * 1.02 + size * 1.04 * front.indexOf(i), y: top + size * 0.92 };
    }),
  };
}
