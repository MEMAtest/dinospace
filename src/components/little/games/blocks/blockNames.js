// What he has made has a name and belongs somewhere: vehicles, buildings, creatures or whole worlds.
// The boys cannot type yet, so every name is made up for them, and a tap on the dice gives another.
import { PIECE } from './blockCatalog.js';
import { groups } from './blockLogic.js';

export const KINDS = Object.freeze(['vehicle', 'building', 'creature', 'world']);
const GOES = new Set(['drive', 'fly', 'hover', 'sail']);
const BEASTS = new Set(['face', 'trex', 'longneck', 'horns', 'flyer', 'dhead', 'rhead']);
const A_LOT = 60; // from here on it is a whole place

export function kindOf(blocks) {
  const built = blocks.filter((b) => !PIECE[b.k].flat),
    lines = blocks.length - built.length;
  const rides = built.filter((b) => PIECE[b.k].rides).length;
  if (blocks.length >= A_LOT || (lines >= 6 && built.length - rides >= 3)) return 'world';
  if (!built.length) return lines ? 'world' : 'building';
  const made = built.filter((b) => !PIECE[b.k].friend && !PIECE[b.k].loose).length;
  if (
    built.some((b) => BEASTS.has(b.k)) &&
    !built.some((b) => (PIECE[b.k].rolls && !PIECE[b.k].limb) || b.k === 'jet' || b.k === 'prop')
  )
    return 'creature';
  if (rides && rides * 3 >= made) return 'vehicle';
  // The biggest thing on the board says what it is.
  const biggest = groups(blocks).sort((a, z) => z.list.length - a.list.length)[0];
  if (biggest && GOES.has(biggest.act)) return 'vehicle';
  if (!made && built.some((b) => PIECE[b.k].friend)) return 'creature';
  return 'building';
}

const mix = (firsts, seconds) => firsts.flatMap((one) => seconds.map((two) => `${one} ${two}`));
const NAMES = {
  drive: mix(['Rescue', 'Super', 'Turbo', 'Rocky', 'Mighty'], ['Rover', 'Racer', 'Truck']),
  dig: mix(['Mighty', 'Muddy', 'Busy', 'Giant', 'Super'], ['Digger', 'Scooper', 'Bulldozer']),
  help: mix(['Rescue', 'Brave', 'Speedy', 'Mighty', 'Super'], ['Rover', 'Helper', 'Truck']),
  fly: mix(['Sky', 'Star', 'Cloud', 'Comet', 'Moon'], ['Glider', 'Hopper', 'Flyer']),
  sail: mix(['Wave', 'Ocean', 'Splash', 'Coral'], ['Rider', 'Boat', 'Explorer']),
  building: mix(['Little', 'Sunny', 'Secret', 'Giant', 'Cosy'], ['House', 'Home', 'Hideout']),
  machine: mix(['Whizzy', 'Clever', 'Busy', 'Giant', 'Super'], ['Machine', 'Mover', 'Spinner']),
  tower: mix(['Sky', 'Giant', 'Rainbow', 'Cloud', 'Star'], ['Tower', 'Lookout', 'Tall House']),
  castle: mix(['Royal', 'Secret', 'Dragon', 'Golden', 'Brave'], ['Castle', 'Palace', 'Fort']),
  bridge: mix(['River', 'Rainbow', 'Giant', 'Sunny', 'Long'], ['Bridge', 'Crossing', 'Gate']),
  base: mix(['Moon', 'Star', 'Rocket', 'Crater'], ['Base', 'Station', 'House']),
  creature: mix(['Dino', 'Happy', 'Stompy', 'Giant', 'Funny'], ['Buddy', 'Friend', 'Roar']),
  robot: mix(['Mighty', 'Zippy', 'Clever', 'Giant', 'Happy'], ['Robot', 'Helper', 'Bot']),
  world: mix(['Dino', 'Happy', 'Busy', 'Magic', 'Rainbow'], ['Town', 'Land', 'Island']),
};
const ALL = new Set(Object.values(NAMES).flat());
export const isName = (name) => ALL.has(name);

// The names that suit it.
export function namesFor({ blocks, world }) {
  const kind = kindOf(blocks),
    has = (...kinds) => blocks.filter((b) => kinds.includes(b.k)).length;
  if (kind === 'vehicle') {
    const acts = new Set(groups(blocks).map((g) => g.act));
    if (acts.has('fly') || acts.has('hover')) return NAMES.fly;
    return acts.has('sail') || blocks.some((b) => b.k === 'boat')
      ? NAMES.sail
      : has('scoop')
        ? NAMES.dig
        : has('siren', 'aid', 'ladder')
          ? NAMES.help
          : NAMES.drive;
  }
  if (kind !== 'creature' && has('hinge', 'motor', 'gear', 'pulley', 'belt', 'battery', 'wire'))
    return has('water') ? NAMES.bridge : NAMES.machine;
  if (kind === 'creature' && has('rhead')) return NAMES.robot;
  if (kind !== 'building') return NAMES[kind];
  const wide = (way) => Math.max(...blocks.map((b) => b[way])) - Math.min(...blocks.map((b) => b[way])) + 1;
  if (has('turret', 'battle', 'gate', 'throne')) return NAMES.castle;
  if (has('arch') >= 2 && !has('door')) return NAMES.bridge;
  if (wide('y') > Math.max(wide('x'), wide('z'))) return NAMES.tower;
  return world === 'moon' ? NAMES.base : NAMES.building;
}
// The same build gets the same first try every time.
const seed = (text) => [...text].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) % 9973, 7);
const pickName = (list, from, taken, step = 4) => {
  for (let n = 0; n < list.length; n += 1) {
    const name = list[(from + n * step) % list.length];
    if (!taken.has(name)) return name;
  }
  return list[from % list.length];
};
const taken = (items, but) =>
  new Set(
    Object.entries(items)
      .filter(([id]) => id !== but)
      .map(([, item]) => item.name),
  );

// Everything on his shelf with a name; the same list when nothing was missing.
export function named(items) {
  let next = items;
  for (const [id, item] of Object.entries(items))
    if (!item.name) next = { ...next, [id]: { ...item, name: pickName(namesFor(item), seed(id), taken(next, id)) } };
  return next;
}
export function renamed(items, id) {
  const item = items[id],
    list = namesFor(item),
    others = new Set([...taken(items, id), item.name]);
  return { ...items, [id]: { ...item, name: pickName(list, list.indexOf(item.name) + 1, others, 1) } };
}

// How it grew: a third of it, two thirds, and all of it. Blocks stand in the order he put them down. A bigger piece
// is never cut in two.
export function stages(blocks) {
  if (blocks.length < 6) return [blocks];
  const upTo = (n) => {
    let end = Math.round(n);
    while (end < blocks.length && blocks[end].g !== undefined && blocks[end].g === blocks[end - 1].g) end += 1;
    return blocks.slice(0, end);
  };
  return [upTo(blocks.length / 3), upTo((blocks.length * 2) / 3), blocks].filter(
    (list, i, all) => list.length !== all[i - 1]?.length,
  );
}
