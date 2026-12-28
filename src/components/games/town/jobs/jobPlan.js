// The jobs that take turns between the floors and the roof. Pure: what is asked, and what is right.
// change: take floors off, or ride the lift. lights: light the windows. pipes: turn the pipes until the water runs.
// homes: every animal to its own floor. wash: rub the mud off. mirror: make both sides the same.
export const JOBS = Object.freeze(['change', 'lights', 'pipes', 'homes', 'wash', 'mirror']);
export const isScene = (kind) => ['pipes', 'homes', 'wash', 'mirror'].includes(kind);
export const FRIENDS = Object.freeze(['cat', 'panda', 'pig', 'frog', 'bunny', 'chick', 'dog', 'mouse', 'fox']);
export const DECOR = Object.freeze(['rose', 'sun', 'lamp']);
export const MOST_HOMES = 6; // the highest floor with a home, so that everything stays big enough

const between = (r, low, high) => low + Math.floor(r() * (high - low + 1));

// Which two jobs this building has. In three buildings all six come by, and none comes twice running.
export function jobsFor(n, mix) {
  let last = [],
    list = [];
  for (let round = 0; round <= Math.floor(n / 3); round += 1) {
    list = round ? mix(JOBS, round * 7 + 2) : ['change', 'lights', 'pipes', 'wash', 'homes', 'mirror'];
    // The first two may not be the last two of the round before.
    const fresh = list.filter((kind) => !last.includes(kind));
    list = [...fresh.slice(0, 2), ...list.filter((kind) => !fresh.slice(0, 2).includes(kind))];
    last = list.slice(4);
  }
  const at = (n % 3) * 2;
  // Floors come off first, and the night comes last.
  return list.slice(at, at + 2).sort((a, b) => order(a) - order(b));
}
const order = (kind) => (kind === 'change' ? 0 : kind === 'lights' ? 2 : 1);

// ---- pipes ---------------------------------------------------------------------------------------------------------
// Ways out of a tile: 0 up, 1 right, 2 down, 3 left. A tile is `bent` or straight, and `turn` quarter turns clockwise.
export const ways = ({ bent, turn }) => (bent ? [turn % 4, (turn + 1) % 4] : [turn % 2, (turn % 2) + 2]);
const same = (a, b) => a.length === b.length && a.every((one) => b.includes(one));
const STEP = [
  [0, 1],
  [1, 0],
  [0, -1],
  [-1, 0],
];
const PIPES = {
  big: [
    [3, 2],
    [4, 3],
    [5, 3],
    [5, 4],
  ],
  little: [3, 2],
};
function planPipes({ r, little, level }) {
  const [cols, rows] = little ? PIPES.little : PIPES.big[level],
    path = [];
  let y = between(r, 0, rows - 1),
    from = 3;
  const start = y;
  for (let x = 0; x < cols; x += 1) {
    // Up or down first, then on to the right. The first and the last column always bend, so it is never one long tube.
    let to = between(r, 0, rows - 1);
    if (to === y && (x === 0 || !little || r() < 0.5)) to = y ? y - 1 : y + 1;
    while (y !== to) {
      const way = to > y ? 0 : 2;
      path.push({ x, y, out: [from, way] });
      y += to > y ? 1 : -1;
      from = (way + 2) % 4;
    }
    path.push({ x, y, out: [from, 1] });
    from = 3;
  }
  const tiles = path.map(({ x, y: b, out }, i) => {
    const bent = Math.abs(out[0] - out[1]) !== 2,
      good = [0, 1, 2, 3].find((turn) => same(ways({ bent, turn }), out)),
      stays = little && i % 2 === 0;
    return { x, y: b, bent, turn: stays ? good : (good + between(r, 1, bent ? 3 : 1)) % 4, good };
  });
  if (!little && level)
    for (let x = 0; x < cols; x += 1)
      for (let b = 0; b < rows; b += 1)
        if (!tiles.some((one) => one.x === x && one.y === b)) tiles.push({ x, y: b, bent: r() < 0.6, turn: between(r, 0, 3) });
  return { cols, rows, start, end: y, tiles };
}
// Which tiles the water reaches, and whether it comes out at the house.
export function flow({ cols, tiles, start, end }) {
  const at = (x, y) => tiles.findIndex((one) => one.x === x && one.y === y),
    wet = new Set(),
    todo = [];
  const enter = (x, y, from) => {
    const i = at(x, y);
    if (i >= 0 && !wet.has(i) && ways(tiles[i]).includes(from)) {
      wet.add(i);
      todo.push(i);
    }
  };
  enter(0, start, 3);
  while (todo.length) {
    const one = tiles[todo.pop()];
    ways(one).forEach((way) => enter(one.x + STEP[way][0], one.y + STEP[way][1], (way + 2) % 4));
  }
  const last = at(cols - 1, end);
  return { wet, runs: wet.has(last) && ways(tiles[last]).includes(1) };
}

// ---- homes ---------------------------------------------------------------------------------------------------------
export const ADDS = [1, 2, 3, 4],
  TAKES = [1, 2, 3];
// How a floor is told: the number itself, or a small sum.
function clue(floor, { r, level }) {
  const adds = ADDS.filter((b) => floor - b >= 1).map((b) => [floor - b, '+', b]),
    takes = TAKES.filter((b) => floor + b <= 10).map((b) => [floor + b, '−', b]),
    list = level === 1 ? (adds.length ? adds : takes) : level === 2 ? takes : [...adds, ...takes];
  return level ? list[Math.floor(r() * list.length)] : null;
}
function planHomes({ r, mix, little, level, floors }) {
  const high = Math.min(floors, MOST_HOMES),
    n = Math.min(high, little ? 2 : level > 1 ? 4 : 3),
    who = mix(FRIENDS).slice(0, n);
  return {
    list: mix(Array.from({ length: high }, (_, i) => i + 1))
      .slice(0, n)
      .map((floor, i) => ({ who: who[i], floor, sum: little ? null : clue(floor, { r, level }) })),
  };
}

// ---- wash and mirror -------------------------------------------------------------------------------------------------
function planWash({ mix, little, floors }) {
  const rows = Math.min(floors, little ? 3 : 4),
    spots = mix(Array.from({ length: rows * 3 }, (_, i) => ({ f: Math.floor(i / 3), x: i % 3 }))).slice(0, little ? 6 : 9);
  return { rows, spots, peek: mix(FRIENDS).slice(0, 3) };
}
function planMirror({ r, mix, little, level, floors }) {
  const rows = Math.min(floors, little ? 2 : [2, 3, 3, 4][level]),
    kinds = DECOR.slice(0, little ? 2 : 3),
    spots = mix(Array.from({ length: rows * 2 }, (_, i) => ({ f: Math.floor(i / 2), c: i % 2 }))).slice(
      0,
      little ? 3 : [4, 5, 6, 8][level],
    );
  // Every kind is needed at least once.
  return { rows, kinds, spots: spots.map((spot, i) => ({ ...spot, kind: kinds[i] ?? kinds[Math.floor(r() * kinds.length)] })) };
}
const PLANS = { pipes: planPipes, homes: planHomes, wash: planWash, mirror: planMirror };
export const planScene = (kind, what) => PLANS[kind](what);
