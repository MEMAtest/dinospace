// Eagle Eyes without any pictures: the places, the kinds of looking, and what is kept.
export const PLACES = Object.freeze({
  savanna: ['zebra', 'elephant', 'lion', 'giraffe', 'ostrich', 'cub'],
  farm: ['cow', 'pig', 'hen', 'duck', 'sheep', 'cat', 'dog', 'bunny'],
  sea: ['turtle', 'crab', 'clownfish', 'bluefish', 'jelly', 'squid'],
  dinos: ['trex', 'trike', 'stego', 'brachio', 'raptor', 'para'],
  jungle: ['jaguar', 'tapir', 'macaw', 'treefrog', 'sloth'],
  woods: ['hedgehog', 'squirrel', 'redfox', 'bear', 'frog', 'mouse'],
  snow: ['emperor', 'chick', 'seal', 'petrel'],
  japan: ['monkey', 'crane', 'deer', 'shiba', 'duck', 'frog'],
});
export const PLACE_IDS = Object.freeze(Object.keys(PLACES));
export const ANIMALS = Object.freeze([...new Set(Object.values(PLACES).flat())]);
export const KINDS = Object.freeze(['hide', 'clue', 'odd', 'shuffle', 'peek', 'changed', 'gone']);
export const STOPS = 5; // things to look for on one trip
export const SHOTS = 3; // photos that a quick one needs
export const TOP = 4;
export const BALLOONS = Object.freeze({ red: '#ff3b46', blue: '#2f7df0', yellow: '#ffd21f', pink: '#ff6fc4', white: '#ffffff' });
export const PAINTS = Object.freeze(['#ff5fae', '#4b8dff', '#ff9326', '#a35bff']);
const COLOURS = Object.keys(BALLOONS);

export function dice(seed) {
  let a = (seed >>> 0) + 0x6d2b79f5;
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const below = (n) => Math.floor(next() * n);
  return {
    next,
    below,
    one: (list) => list[below(list.length)],
    mix(list) {
      const out = [...list];
      for (let i = out.length - 1; i > 0; i -= 1) {
        const j = below(i + 1);
        [out[i], out[j]] = [out[j], out[i]];
      }
      return out;
    },
  };
}

// How hard each kind is, from the first level to the last.
const HARD = {
  little: {
    hide: { n: [2, 3, 3, 4, 5], in: [1, 1, 2, 2, 3], out: [0.75, 0.65, 0.6, 0.55, 0.5] },
    clue: { n: [3, 4, 5, 6, 6] },
    odd: { n: [3, 4, 5, 5, 6] },
    shuffle: { n: [2, 3, 3, 3, 4], swaps: [2, 2, 3, 4, 5], pace: [1.2, 1.15, 1.05, 0.95, 0.9] },
    peek: { n: [3, 3, 4, 4, 5], pace: [3, 2.7, 2.4, 2.2, 2], other: [0, 0, 0.2, 0.3, 0.35] },
    changed: { n: [2, 3, 3, 4, 5] },
    gone: { n: [2, 3, 3, 4, 5], options: [2, 3, 3, 3, 3] },
  },
  big: {
    hide: { n: [4, 5, 6, 7, 8], in: [2, 3, 3, 4, 5], out: [0.5, 0.45, 0.4, 0.36, 0.32] },
    clue: { n: [5, 6, 7, 8, 9] },
    odd: { n: [5, 6, 7, 8, 9] },
    shuffle: { n: [3, 3, 4, 4, 5], swaps: [3, 5, 6, 8, 9], pace: [0.95, 0.8, 0.72, 0.62, 0.55] },
    peek: { n: [4, 5, 6, 7, 7], pace: [2.1, 1.9, 1.7, 1.5, 1.35], other: [0.25, 0.35, 0.4, 0.45, 0.5] },
    changed: { n: [4, 5, 6, 7, 8] },
    gone: { n: [4, 5, 5, 6, 6], options: [3, 3, 4, 4, 4] },
  },
};
// Ways to be different. The first ones are easy to see, the last ones need eagle eyes.
const WAYS = {
  little: ['animal', 'paint', 'balloon', 'huge', 'animal', 'tiny'],
  big: ['paint', 'balloon', 'tiny', 'away', 'colour', 'huge', 'animal'],
};
// Which paint can really be seen on whom (measured), and who looks the same from behind.
const [PINK, BLUE, ORANGE, PURPLE] = PAINTS;
const SEEN = {
  ...Object.fromEntries(['zebra', 'ostrich', 'cow', 'hen', 'crane', 'emperor'].map((id) => [id, []])),
  ...Object.fromEntries(
    ['giraffe', 'cat', 'jaguar', 'redfox', 'shiba', 'clownfish', 'dog', 'crab', 'trike'].map((id) => [id, [PINK, BLUE, PURPLE]]),
  ),
  pig: [BLUE, ORANGE, PURPLE],
  sheep: [BLUE],
  jelly: [ORANGE],
  squid: [BLUE, PURPLE],
  bluefish: [PINK, ORANGE],
  brachio: [PINK, ORANGE],
  stego: [PINK, BLUE],
  chick: [BLUE, ORANGE],
};
const ROUND = new Set(['jelly', 'seal', 'elephant', 'sloth', 'hen']);
export const paintsFor = (id) => SEEN[id] ?? PAINTS;
export const canDiffer = (id, way) => (way === 'paint' ? paintsFor(id).length > 0 : way === 'away' ? !ROUND.has(id) : true);
const plain = (slot, id) => ({ slot, id, balloon: null, paint: null, size: 1, away: false });
function differ(d, way, one, list) {
  if (way === 'animal') return { ...one, id: d.one(list.filter((id) => id !== one.id)) };
  if (way === 'paint') return { ...one, paint: d.one(paintsFor(one.id)) };
  if (way === 'huge') return { ...one, size: 1.45 };
  if (way === 'tiny') return { ...one, size: 0.6 };
  if (way === 'away') return { ...one, away: true };
  return { ...one, balloon: d.one(COLOURS.filter((c) => c !== one.balloon)) };
}

// One thing to look for. `want` is the animal that he would like to have in his album.
export function makeStop({ kind, place, level = 0, seed = 1, want = null }, little) {
  const d = dice(seed * 7 + KINDS.indexOf(kind) * 101 + PLACE_IDS.indexOf(place) * 13),
    how = HARD[little ? 'little' : 'big'][kind],
    at = Math.min(TOP, Math.max(0, level)),
    list = PLACES[place],
    n = how.n[at],
    id = list.includes(want) ? want : d.one(list),
    others = d.mix(list.filter((one) => one !== id)),
    slots = d.mix(Array.from({ length: n }, (_, i) => i)),
    stop = { kind, place, id, n, cast: [], answers: [], need: 1 };
  const fill = (count) => Array.from({ length: count }, (_, i) => others[i % others.length]);

  if (kind === 'hide') {
    const inside = how.in[at],
      // Sometimes he looks for everybody, sometimes for one of them.
      all = inside > 1 && d.next() < 0.5;
    stop.out = how.out[at];
    // Everybody only once, so that every face in the bubble is somebody else.
    stop.cast = [id, ...fill(all ? Math.min(inside - 1, others.length) : inside - 1)].map((one, i) => ({
      ...plain(slots[i], one),
      side: d.next() < 0.5 ? -1 : 1,
    }));
    stop.answers = all ? stop.cast.map(({ slot }) => slot) : [slots[0]];
    stop.need = stop.answers.length;
    stop.all = all;
  }
  if (kind === 'clue') {
    if (little || at === 0) {
      const crowd = [id, ...fill(Math.min(n - 1, others.length))];
      stop.cast = crowd.map((one, i) => plain(slots[i], one));
    } else {
      // Some of the same animal, and only one of them has the right balloon.
      const twins = Math.min(COLOURS.length, 2 + Math.floor(at / 2) + d.below(2)),
        colours = d.mix(COLOURS);
      stop.balloon = colours[0];
      stop.cast = slots.map((slot, i) =>
        i < twins
          ? { ...plain(slot, id), balloon: colours[i] }
          : { ...plain(slot, others[(i - twins) % others.length]), balloon: d.one(colours.slice(0, 3)) },
      );
    }
    stop.answers = [slots[0]];
  }
  if (kind === 'odd') {
    const ways = WAYS[little ? 'little' : 'big'],
      way = d.one(ways.slice(0, 3 + at).filter((one) => canDiffer(id, one))),
      same = { ...plain(0, id), balloon: way === 'colour' ? d.one(COLOURS) : null };
    stop.way = way;
    stop.cast = slots.map((slot, i) => (i ? { ...same, slot } : { ...differ(d, way, same, list), slot }));
    stop.answers = [slots[0]];
  }
  if (kind === 'changed') {
    const crowd = d.mix([id, ...fill(n - 1)]),
      way = d.one(WAYS[little ? 'little' : 'big'].slice(0, 3 + at).filter((one) => crowd.some((who) => canDiffer(who, one))));
    stop.way = way;
    stop.cast = crowd.map((one, i) => ({ ...plain(slots[i], one), balloon: way === 'colour' ? d.one(COLOURS) : null }));
    const was = d.one(stop.cast.filter((one) => canDiffer(one.id, way)));
    stop.id = was.id;
    stop.change = differ(d, way, was, list);
    stop.answers = [was.slot];
  }
  if (kind === 'gone') {
    const crowd = [id, ...others].slice(0, Math.min(n, list.length));
    stop.n = crowd.length;
    const places = d.mix(crowd.map((_, i) => i));
    stop.cast = crowd.map((one, i) => plain(places[i], one));
    stop.answers = [places[0]];
    // The wrong pictures are of somebody who is still there, so he can check.
    stop.options = d.mix([id, ...d.mix(crowd.slice(1)).slice(0, Math.min(how.options[at], crowd.length) - 1)]);
  }
  if (kind === 'shuffle') {
    stop.cast = [plain(slots[0], id)];
    stop.pace = how.pace[at];
    stop.swaps = [];
    let last = '';
    while (stop.swaps.length < how.swaps[at]) {
      const [a, b] = d.mix(slots),
        name = [a, b].sort().join();
      if (name === last && n > 2) continue;
      last = name;
      stop.swaps.push([a, b]);
    }
    // Where he is after all of that.
    stop.answers = [stop.swaps.reduce((slot, [a, b]) => (slot === a ? b : slot === b ? a : slot), slots[0])];
  }
  if (kind === 'peek') {
    stop.pace = how.pace[at];
    stop.need = SHOTS;
    stop.order = [];
    let slot = -1,
      wrong = 0;
    for (let i = 0; i < 40; i += 1) {
      const other = i > 0 && wrong < 2 && d.next() < how.other[at];
      wrong = other ? wrong + 1 : 0;
      slot = d.one(slots.filter((one) => one !== slot));
      stop.order.push({ slot, id: other ? others[d.below(Math.min(2, others.length))] : id, side: d.next() < 0.5 ? -1 : 1 });
    }
    stop.cast = [id, ...(how.other[at] ? others.slice(0, 2) : [])].map((one) => plain(0, one));
  }
  return stop;
}

// ---- what is kept -----------------------------------------------------------------------------------------------
export const emptyEagle = () => ({ v: 1, seen: {}, trips: {}, flown: 0, level: 0, run: 0, now: null, left: {} });
export const FIRST_OPEN = 3;
export const openPlaces = (save) => Math.min(PLACE_IDS.length, FIRST_OPEN + save.flown);
export const isOpen = (save, place) => PLACE_IDS.indexOf(place) < openPlaces(save);
export const pageFull = (save, place) => PLACES[place].every((id) => save.seen[id]);
// The place that would like to be next: the open one where he has been least.
export function nextPlace(save) {
  // First the trip that he has not finished.
  if (save.now) return save.now.place;
  const open = PLACE_IDS.slice(0, openPlaces(save)),
    least = Math.min(...open.map((id) => save.trips[id] ?? 0));
  return open.filter((id) => (save.trips[id] ?? 0) === least).at(-1);
}
// The kinds take turns, so that no two trips are the same.
export const kindsOf = (flown) => Array.from({ length: STOPS }, (_, i) => KINDS[(flown * STOPS + i) % KINDS.length]);
const seedNow = () => 1 + Math.floor(Math.random() * 1e6);
// A trip that he leaves for another place waits for him there.
export function startTrip(save, place, seed = seedNow()) {
  if (save.now?.place === place) return save;
  const { [place]: waiting, ...left } = save.left;
  if (save.now) left[save.now.place] = save.now;
  return { ...save, left, now: waiting ?? { place, stop: 0, seed, level: save.level, got: [] } };
}
export function stopNow(save, little) {
  const { place, stop, seed, level, got } = save.now,
    list = PLACES[place],
    fresh = list.filter((id) => !save.seen[id] && !got.includes(id)),
    rest = list.filter((id) => !got.includes(id)),
    pool = fresh.length ? fresh : rest.length ? rest : list;
  return makeStop(
    { kind: kindsOf(save.flown)[stop], place, level, seed: seed + stop * 31, want: pool[(seed + stop) % pool.length] },
    little,
  );
}
export function endStop(save, ids, slips) {
  const seen = { ...save.seen },
    { now } = save,
    got = [...now.got, ...ids.filter((id) => !now.got.includes(id))];
  ids.forEach((id) => (seen[id] = (seen[id] ?? 0) + 1));
  let { level, run } = save;
  run = slips ? Math.min(0, run) - 1 : Math.max(0, run) + 1;
  if (run >= 4) [level, run] = [Math.min(TOP, level + 1), 0];
  if (run <= -2) [level, run] = [Math.max(0, level - 1), 0];
  const last = now.stop + 1 >= STOPS;
  return {
    ...save,
    seen,
    level,
    run,
    flown: save.flown + (last ? 1 : 0),
    trips: last ? { ...save.trips, [now.place]: (save.trips[now.place] ?? 0) + 1 } : save.trips,
    now: last ? null : { ...now, stop: now.stop + 1, level, got },
  };
}
const whole = (n, from, to) => Number.isInteger(n) && n >= from && n <= to;
const counts = (v, ids) =>
  Object.fromEntries(
    Object.entries(v && typeof v === 'object' ? v : {}).filter(([id, n]) => ids.includes(id) && whole(n, 1, 1e6)),
  );
const mendTrip = (n, save) =>
  n && PLACES[n.place] && isOpen(save, n.place) && whole(n.stop, 0, STOPS - 1) && whole(n.seed, 1, 1e7) && whole(n.level, 0, TOP)
    ? {
        place: n.place,
        stop: n.stop,
        seed: n.seed,
        level: n.level,
        got: (Array.isArray(n.got) ? n.got : []).filter((id) => PLACES[n.place].includes(id)),
      }
    : null;
export function mendEagle(v) {
  const clean = emptyEagle();
  if (!v || typeof v !== 'object' || v.v !== 1) return clean;
  clean.seen = counts(v.seen, ANIMALS);
  clean.trips = counts(v.trips, PLACE_IDS);
  if (whole(v.flown, 0, 1e6)) clean.flown = v.flown;
  if (whole(v.level, 0, TOP)) clean.level = v.level;
  if (whole(v.run, -3, 5)) clean.run = v.run;
  clean.now = mendTrip(v.now, clean);
  for (const place of PLACE_IDS) {
    const trip = place === clean.now?.place ? null : mendTrip(v.left?.[place], clean);
    if (trip?.place === place) clean.left[place] = trip;
  }
  return clean;
}
const keyOf = (id) => `${id}_eagle_eyes_v1`;
export function readEagle(id, storage) {
  try {
    return mendEagle(JSON.parse((storage ?? globalThis.localStorage).getItem(keyOf(id))));
  } catch {
    return emptyEagle();
  }
}
export function writeEagle(id, save, storage) {
  try {
    (storage ?? globalThis.localStorage).setItem(keyOf(id), JSON.stringify(save));
    return true;
  } catch {
    return false;
  }
}
