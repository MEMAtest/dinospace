import { dice } from '../../../../data/dice.js';

// The nine things to do along the Big Railway: what happens in each. Pure.
// steam: water, coal, fire and off it goes. fuel: fill the tank, then the engine beats. power: turn the wires until the current runs.
// magnets: the same colours push, different ones pull. bridge: planks that fit the gap. cogs: wheels that fit between wheels.
// signals: red, yellow or green? cargo: the right boxes for the wagons. town: the right way out of the roundabout.
export const JOBS = Object.freeze(['steam', 'fuel', 'power', 'magnets', 'bridge', 'cogs', 'signals', 'cargo', 'town']);
export const ROUNDS = 3;
export const TOP = 2;
const times = (n, make) => Array.from({ length: n }, (_, i) => make(i));

// ---- steam -----------------------------------------------------------------------------------------------------------
export const STEAM_ORDER = Object.freeze(['water', 'coal', 'match', 'lever']);
const steam = ({ little, level, roll }) =>
  times(ROUNDS, (r) => {
    const top = little ? 3 + level : 5 + level * 2,
      water = little ? 2 + ((r + level) % 2) : 3 + roll.below(2),
      coal = little ? 1 + r + Math.min(1, level) : Math.min(top, 3 + r + roll.below(3)),
      // The big one finds some coal in the fire already.
      had = little || !level ? 0 : 1 + roll.below(coal - 1);
    return { water, coal, had, tools: r ? roll.mix([...STEAM_ORDER]) : [...STEAM_ORDER] };
  });

// ---- fuel ------------------------------------------------------------------------------------------------------------
const fuel = ({ little, level, roll }) =>
  times(ROUNDS, (r) => {
    const mark = little ? 3 + r + level : 5 + r + level + roll.below(2),
      had = little ? 0 : 1 + roll.below(3),
      long = little ? 2 + Math.min(2, (level > 0) + (r > 1)) : 3 + level + (r > 0),
      many = little ? 3 : 4,
      beat = [];
    // Never the same one twice in a row, so that he can see every beat.
    while (beat.length < long) beat.push(roll.one(times(many, (i) => i).filter((i) => i !== beat.at(-1))));
    return { mark, had, many, beat };
  });

// ---- power -----------------------------------------------------------------------------------------------------------
// A tile has ends to the right (0), down (1), left (2) and up (3). `turn`: so many quarters to the right.
export const ENDS = Object.freeze({ line: [0, 2], bend: [0, 1], tee: [0, 1, 2] });
export const DIRS = Object.freeze([[1, 0], [0, 1], [-1, 0], [0, -1]]); // prettier-ignore
export const endsOf = ({ kind, turn }) => ENDS[kind].map((d) => (d + turn) % 4);
// Which tiles have current? It comes in from the left at `from` and goes out to the right at `to`.
export function current({ wide, high, from, to, tiles }) {
  const live = new Set(),
    open = [];
  if (endsOf(tiles[from * wide]).includes(2)) open.push([0, from]);
  while (open.length) {
    const [x, y] = open.pop(),
      i = y * wide + x;
    if (live.has(i)) continue;
    live.add(i);
    for (const d of endsOf(tiles[i])) {
      const nx = x + DIRS[d][0],
        ny = y + DIRS[d][1];
      if (nx < 0 || ny < 0 || nx >= wide || ny >= high) continue;
      if (endsOf(tiles[ny * wide + nx]).includes((d + 2) % 4)) open.push([nx, ny]);
    }
  }
  const last = to * wide + wide - 1;
  return { live, done: live.has(last) && endsOf(tiles[last]).includes(0) };
}
const SIZE = { little: [[3, 1], [3, 2], [3, 2]], big: [[3, 2], [4, 3], [4, 3]] }; // prettier-ignore
function power({ little, level, roll }) {
  return times(ROUNDS, (r) => {
    const [wide, high] = SIZE[little ? 'little' : 'big'][Math.min(2, Math.max(level, little ? level : r ? 1 : level))],
      from = roll.below(high),
      ways = [];
    // A way from the left to the right that never goes back.
    let [x, y] = [0, from],
      came = 2;
    const tiles = Array(wide * high).fill(null);
    while (x < wide) {
      const up = y > 0 && came !== 3 && !tiles[(y - 1) * wide + x],
        down = y < high - 1 && came !== 1 && !tiles[(y + 1) * wide + x],
        out = came === 2 && (up || down) && roll.next() < 0.55 ? roll.one([...(up ? [3] : []), ...(down ? [1] : [])]) : 0,
        kind = (came + 2) % 4 === out ? 'line' : 'bend',
        turn = [0, 1, 2, 3].find((q) => {
          const ends = endsOf({ kind, turn: q });
          return ends.includes(came) && ends.includes(out);
        });
      tiles[y * wide + x] = { kind, turn };
      ways.push([x, y]);
      x += DIRS[out][0];
      y += DIRS[out][1];
      came = (out + 2) % 4;
    }
    const plan = {
        wide,
        high,
        from,
        to: y,
        tiles: tiles.map((one) => one ?? { kind: roll.one(['line', 'bend', 'tee']), turn: 0 }),
      },
      right = plan.tiles.map(({ turn }) => turn);
    // Turned about, but at least two of the tiles on the way are wrong.
    do
      plan.tiles = plan.tiles.map((one, i) => ({
        ...one,
        turn: ways.some(([a, b]) => b * wide + a === i) ? roll.below(one.kind === 'line' ? 2 : 4) : roll.below(4),
      }));
    while (
      current(plan).done ||
      ways.filter(([a, b]) => off(plan.tiles[b * wide + a], right[b * wide + a])).length < Math.min(2, ways.length)
    );
    return { ...plan, right };
  });
}
// How many more quarters until this tile is right.
export const off = ({ kind, turn }, right) => (kind === 'line' ? (right - turn + 4) % 2 : (right - turn + 4) % 4);

// ---- magnets ---------------------------------------------------------------------------------------------------------
// `goal` push: the train floats when every magnet under it has the same colour as the one above. pull: the coach holds on when they are different.
const magnets = ({ little, level, roll }) =>
  times(ROUNDS, (r) => {
    const goal = r === 2 || (!little && level && r === 1) ? 'pull' : 'push',
      many = little ? 2 + Math.min(1, level) + (r === 1) : 4 + (level > 0),
      train = times(many, () => roll.one(['red', 'blue'])),
      want = train.map((c) => (goal === 'push' ? c : c === 'red' ? 'blue' : 'red'));
    let track;
    do track = want.map((c) => (roll.next() < 0.6 ? (c === 'red' ? 'blue' : 'red') : c));
    while (track.every((c, i) => c === want[i]));
    return { goal, train, track };
  });

// ---- bridge ----------------------------------------------------------------------------------------------------------
export const BRIDGE_KINDS = Object.freeze(['beam', 'arch', 'hanging']);
export const PLANKS = {
  little: [[1, 2], [1, 2, 3], [1, 2, 3]], // prettier-ignore
  big: [[1, 2, 5], [2, 3, 5], [2, 3, 4]], // prettier-ignore
};
// Can the rest of the gap still be filled?
export const fills = (rest, planks) => rest === 0 || planks.some((p) => p <= rest && fills(rest - p, planks));
const bridge = ({ little, level, roll }) =>
  times(ROUNDS, (r) => {
    const planks = PLANKS[little ? 'little' : 'big'][level],
      low = little ? 3 : 6,
      gap = Math.min(10, low + r + level + roll.below(2));
    return { gap, planks: [...planks], kind: BRIDGE_KINDS[r] };
  });

// ---- cogs ------------------------------------------------------------------------------------------------------------
export const COGS = Object.freeze([{ r: 0.62, teeth: 8 }, { r: 0.93, teeth: 12 }, { r: 1.24, teeth: 16 }]); // prettier-ignore
// `chain`: sizes of the wheels, from the motor to the bell. `gaps`: which of them are missing. `ways`: does he say which way the last one turns?
const cogs = ({ little, level, roll }) =>
  times(ROUNDS, (r) => {
    const many = little ? 3 : 4,
      chain = times(many, (i) => (i && i < many - 1 ? roll.below(3) : 1)),
      inner = times(many - 2, (i) => i + 1),
      gaps = little ? [1] : level || r ? inner : [roll.one(inner)];
    return { chain, gaps, first: roll.one([1, -1]), ways: little ? level > 0 && r === 2 : level > 0 || r === 2 };
  });
// Every wheel turns the other way than the one before.
export const wayOf = (first, i) => (i % 2 ? -first : first);

// ---- signals ---------------------------------------------------------------------------------------------------------
export const LIGHTS = Object.freeze(['red', 'yellow', 'green']);
export const LIGHT_FOR = Object.freeze({ cow: 'red', tree: 'red', works: 'yellow', bend: 'yellow', free: 'green' });
const signals = ({ little, level, roll }) =>
  times(ROUNDS, (r) => {
    const many = little ? 2 + (level > 0 && r > 0) : 3 + (level > 0),
      slow = !little || level > 0 || r > 1,
      all = roll.mix([
        'free',
        'free',
        roll.one(['cow', 'tree']),
        ...(slow ? ['works'] : ['cow']),
        roll.one(['free', 'cow', 'tree']),
      ]);
    // At least one may go, and at least one may not.
    let tracks;
    do tracks = roll.mix(all).slice(0, many);
    while (!tracks.includes('free') || tracks.every((one) => one === 'free') || (slow && r > 1 && !tracks.includes('works')));
    return { tracks };
  });

// ---- cargo -----------------------------------------------------------------------------------------------------------
export const PAINTS = Object.freeze(['red', 'blue', 'yellow', 'green', 'purple']);
const cargo = ({ little, level, roll }) =>
  times(ROUNDS, (r) => {
    const paint = roll.mix([...PAINTS]);
    if (little && r < 2) {
      // Every wagon has a flag: the box of that colour belongs on it.
      const wagons = paint.slice(0, 2 + Math.min(1, level + r));
      return { kind: 'colour', wagons: wagons.map((colour) => ({ colour })), boxes: roll.mix(paint.slice(0, wagons.length + 1)).map((colour) => ({ colour })) }; // prettier-ignore
    }
    if (little) {
      const wants = roll.mix([1, 2, 3, ...(level ? [4, 5] : [])]).slice(0, 2);
      return { kind: 'number', wagons: wants.map((n) => ({ n })), boxes: roll.mix([...new Set([...wants, ...roll.mix([1, 2, 3, 4, 5])])].slice(0, 4)).map((n, i) => ({ n, colour: paint[i] })) }; // prettier-ignore
    }
    // Two boxes that weigh as much as the wagon can carry.
    const sum = [6, 10, 10, 12, 15, 20][Math.min(5, r + level * 2)],
      a = 1 + roll.below(Math.floor((sum - 1) / 2)),
      pair = [a, sum - a],
      // The other two fit with nobody.
      rest = roll.mix(times(sum - 1, (i) => i + 1).filter((n) => !pair.includes(n))),
      others = [rest[0], rest.find((n) => n !== rest[0] && n + rest[0] !== sum)];
    return { kind: 'sum', wagons: [{ n: sum }], boxes: roll.mix([...pair, ...others]).map((n, i) => ({ n, colour: paint[i] })) };
  });

// ---- town ------------------------------------------------------------------------------------------------------------
export const SHOPS = Object.freeze(['bakery', 'toys', 'music', 'school', 'clinic', 'library']);
// `shops[i]` is at the i-th way out, as he goes round. `see`: he hears the shop too.
const town = ({ little, level, roll }) =>
  times(ROUNDS, (r) => {
    const many = little ? 2 + Math.min(1, level + (r > 0)) : 3 + (level > 0);
    return { shops: roll.mix([...SHOPS]).slice(0, many), exit: roll.below(many), see: little || (!level && !r) };
  }).map((one, i, all) => {
    // Not the same way out all the time.
    const same = i && all[i - 1].exit === one.exit;
    return same ? { ...one, exit: (one.exit + 1) % one.shops.length } : one;
  });

const MAKE = { steam, fuel, power, magnets, bridge, cogs, signals, cargo, town };
export function planJob(kind, { little, level, seed }) {
  return { kind, little, level, rounds: MAKE[kind]({ little, level, roll: dice(seed) }) };
}

// ---- the save, inside the save of the railway: { kind: { n, skill, run } } -----------------------------------------------
export const jobSave = (jobs, kind) => jobs?.[kind] ?? { n: 0, skill: 0, run: 0 };
export function finishJob(jobs, kind, misses) {
  const { n, skill, run: was } = jobSave(jobs, kind),
    run = misses < 2 ? Math.max(0, was) + 1 : misses > 4 ? Math.min(0, was) - 1 : 0,
    // The first time is to find out how it goes. After that it grows with him.
    up = run >= 1 && n > 0 ? 1 : run >= 2 ? 1 : run <= -2 ? -1 : 0;
  return { ...jobs, [kind]: { n: n + 1, skill: Math.max(0, Math.min(TOP, skill + up)), run: up ? 0 : run } };
}
