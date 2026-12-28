// His own rocket: every part it can have, which ones are presents from a planet, and the save. No pictures and no sound here.
export const KINDS = Object.freeze(['body', 'nose', 'wings', 'engine', 'paint', 'badge']);
// A rocket can fly with these four. Paint and a picture are extras.
export const NEEDED = Object.freeze(['body', 'nose', 'wings', 'engine']);
// `from` is the planet that gives it, the first time he does the job there.
export const PARTS = Object.freeze({
  body: [
    { id: 'tall', say: 'A tall rocket!' },
    { id: 'round', say: 'A round rocket!' },
    { id: 'thin', say: 'A thin rocket!' },
    { id: 'wobbly', say: 'A wobbly rocket!' },
    { id: 'ring', say: 'A rocket with a ring, like Saturn!', from: 'saturn' },
  ],
  nose: [
    { id: 'point', say: 'A pointy nose!' },
    { id: 'dome', say: 'A round nose!' },
    { id: 'crown', say: 'A crown!' },
    { id: 'dino', say: 'A dinosaur nose!', from: 'moon' },
    { id: 'drill', say: 'A drill nose!', from: 'mars' },
    { id: 'windmill', say: 'A windmill nose!', from: 'neptune' },
  ],
  wings: [
    { id: 'fins', say: 'Fast fins!' },
    { id: 'plane', say: 'Big wings!' },
    { id: 'boosters', say: 'Two little rockets!' },
    { id: 'butterfly', say: 'Butterfly wings!', from: 'venus' },
    { id: 'ice', say: 'Ice wings!', from: 'uranus' },
  ],
  engine: [
    { id: 'one', say: 'One engine!' },
    { id: 'two', say: 'Two engines!' },
    { id: 'three', say: 'Three engines!' },
    { id: 'giant', say: 'A giant engine with rainbow fire!', from: 'jupiter' },
  ],
  paint: [
    { id: 'red', say: 'A red rocket!', main: '#f0433f', trim: '#ffd23c' },
    { id: 'orange', say: 'An orange rocket!', main: '#ff8a2e', trim: '#ffffff' },
    { id: 'green', say: 'A green rocket!', main: '#35b45a', trim: '#ffe27a' },
    { id: 'blue', say: 'A blue rocket!', main: '#2f7df0', trim: '#ffd23c' },
    { id: 'purple', say: 'A purple rocket!', main: '#8b4fe0', trim: '#ffa5cf' },
    { id: 'white', say: 'A white rocket!', main: '#f7f8fc', trim: '#ff7a2e' },
    { id: 'gold', say: 'Shiny gold!', main: '#ffc42e', trim: '#ffffff', from: 'mercury' },
    { id: 'rainbow', say: 'A rainbow rocket!', main: '#f0433f', trim: '#ffffff', from: 'pluto' },
  ],
  badge: [
    { id: 'star', say: 'A star!' },
    { id: 'heart', say: 'A heart!' },
    { id: 'bolt', say: 'Lightning!' },
    { id: 'print', say: 'A dinosaur footprint!' },
    { id: 'planet', say: 'A planet!' },
  ],
});
export const partOf = (kind, id) => PARTS[kind]?.find((one) => one.id === id) ?? null;
export const GIFTS = Object.freeze(
  Object.fromEntries(
    KINDS.flatMap((kind) => PARTS[kind].filter((one) => one.from).map((one) => [one.from, { kind, id: one.id }])),
  ),
);
export const EMPTY = Object.freeze({ body: null, nose: null, wings: null, engine: null, paint: null, badge: null });
export const canFly = (design) => NEEDED.every((kind) => design[kind]);
export const nextKind = (design) => KINDS.find((kind) => !design[kind]) ?? null;
// A kind can be opened once everything before it is on. An empty pad has nothing to put a nose on.
export const mayOpen = (design, kind) => KINDS.slice(0, KINDS.indexOf(kind)).every((one) => design[one] || !NEEDED.includes(one));

export const choicesOf = (kind, yard) => PARTS[kind].filter((one) => !one.from || yard.opened.includes(one.from));
// Presents he has earned and not opened yet.
export const waiting = (yard, log) => Object.keys(GIFTS).filter((id) => log.done[id] && !yard.opened.includes(id));
export const putOn = (yard, kind, id) => ({ ...yard, design: { ...yard.design, [kind]: id } });
export const openGift = (yard, planet) => {
  const { kind, id } = GIFTS[planet];
  return { ...putOn(yard, kind, id), opened: [...new Set([...yard.opened, planet])] };
};

const key = (id) => `${id || 'amari'}_space_rocket_v1`;
// The rockets from the old Rocket Builder, in its own order: body, nose, wings, engine, colour, sticker.
const OLD = [
  ['tall', 'round', 'thin', 'wobbly', 'tall', 'round', 'tall', 'thin'],
  ['point', 'point', 'dome', 'point', 'dome'],
  ['fins', 'fins', 'fins', 'plane', 'plane'],
  ['one', 'two', 'three', 'one', 'two'],
  ['red', 'purple', 'green', 'blue', 'orange', 'orange', 'red', 'green'],
  ['star', 'heart', 'planet', 'print', 'bolt'],
];
function oldRocket(id, storage) {
  try {
    const v = JSON.parse(storage.getItem('rocket_workshop_v1:' + encodeURIComponent(id || 'amari')));
    if (!Array.isArray(v) || v.length !== KINDS.length) return null;
    const design = Object.fromEntries(KINDS.map((kind, i) => [kind, Number.isInteger(v[i]) ? (OLD[i][v[i]] ?? null) : null]));
    // One that was only half built is finished here.
    return design.body ? design : null;
  } catch {
    return null;
  }
}
const plain = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
export function mendYard(v) {
  if (!plain(v) || v.version !== 1 || !plain(v.design)) return null;
  const opened = Array.isArray(v.opened) ? [...new Set(v.opened)].filter((id) => GIFTS[id]) : [],
    design = Object.fromEntries(
      KINDS.map((kind) => {
        const one = partOf(kind, v.design[kind]);
        return [kind, one && (!one.from || opened.includes(one.from)) ? one.id : null];
      }),
    );
  return { version: 1, design, opened };
}
// The first time, he gets the rocket he made in the old game, and every present from planets he has already been to.
export function readYard(id, log, storage) {
  const store = storage ?? globalThis.localStorage;
  let saved = null;
  try {
    saved = mendYard(JSON.parse(store.getItem(key(id))));
  } catch {
    saved = null;
  }
  if (saved) return { ...saved, fresh: false };
  return {
    version: 1,
    design: oldRocket(id, store) ?? { ...EMPTY },
    opened: Object.keys(GIFTS).filter((one) => log.done[one]),
    fresh: true,
  };
}
export function writeYard(id, { design, opened }, storage) {
  try {
    (storage ?? globalThis.localStorage).setItem(key(id), JSON.stringify({ version: 1, design, opened }));
    return true;
  } catch {
    return false;
  }
}
