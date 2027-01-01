// The new Art Studio: wishes, the mixing bowl, stickers, and the pictures that come alive.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { COLOURING_PICTURES } from '../src/data/colouringPictures.js';
import { newSheet, packCanvas, readCanvas } from '../src/data/creativeCanvasState.js';
import { STICKERS, isSticker } from '../src/data/artStickers.js';
import { PLAYERS } from '../src/data/players.js';
import {
  GROUNDED,
  LANDS,
  MOVES,
  PLACED,
  friendsIn,
  landOfDrawing,
  lifeOf,
  moveIn,
} from '../src/components/games/art/artLands.js';
import { WISHES, nextWish, wishState, wishesFor } from '../src/components/games/art/artWishes.js';
import { MIXED, MOST_OWN, PAINTS, keepPaint, mix, nameOf, recipeFor } from '../src/components/games/art/paintMixer.js';
import { artKey, newArt, readArt, writeArt } from '../src/components/games/art/artStore.js';
import { boxOf, puffHeights } from '../src/components/games/art/puffShape.js';
import { faceOf } from '../src/components/games/art/wishFace.js';
import { nameLine, STUDIO_LINES } from '../src/components/games/studioWords.js';

const memory = (seed = {}) => {
  const data = new Map(Object.entries(seed));
  return { data, getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, String(value)) };
};
const file = (path) => new URL(`../${path}`, import.meta.url);

test('every picture has a world, a way to move, and something left when its ground stays on the paper', () => {
  assert.deepEqual([...PLACED].sort(), Object.keys(COLOURING_PICTURES).sort());
  for (const id of PLACED) {
    const { land, move, looks, size, leave } = lifeOf(id),
      parts = COLOURING_PICTURES[id].regions.map((one) => one.id);
    assert.ok(LANDS.includes(land) && MOVES.includes(move) && [-1, 0, 1].includes(looks) && size > 0.5 && size < 1.5, id);
    leave.forEach((part) => assert.ok(parts.includes(part), `${id} has no ${part}`));
    assert.ok(parts.length - leave.length >= 2, id);
    assert.ok(STUDIO_LINES.includes(nameLine(id)), id);
  }
  // Each world is somebody's home, and nobody walks in the sea or swims on the grass.
  LANDS.forEach((land) =>
    assert.ok(
      PLACED.some((id) => lifeOf(id).land === land),
      land,
    ),
  );
  for (const move of MOVES) {
    LANDS.forEach((land) => assert.ok(MOVES.includes(moveIn(land, move))));
    assert.ok(!['walk', 'hop', 'drive'].includes(moveIn('sea', move)));
    assert.ok(!GROUNDED.includes(moveIn('sky', move)));
    assert.notEqual(moveIn('meadow', move), 'swim');
  }
});

test('every sticker is a real picture, stays on the paper after a reload, and chooses its world', () => {
  assert.equal(new Set(STICKERS.map(({ id }) => id)).size, STICKERS.length);
  STICKERS.forEach(({ name, move, looks }) => {
    assert.ok(
      existsSync(file(`src/assets/memory-match/${name}-v1.webp`)) ||
        existsSync(file(`src/assets/memory-match/${name}-v1-card.webp`)),
      name,
    );
    assert.ok(MOVES.includes(move) && [-1, 0, 1].includes(looks), name);
  });
  assert.ok(!isSticker('pic-nobody') && !isSticker('star'));
  const stamps = [
    { kind: 'pic-dolphin', colour: '#4386cf', point: [500, 100] },
    { kind: 'pic-nobody', colour: '#4386cf', point: [500, 100] },
  ];
  const storage = memory({ k: JSON.stringify(packCanvas({ template: 'blank', sheets: { blank: { ...newSheet(), stamps } } })) });
  assert.deepEqual(
    readCanvas('k', storage).sheets.blank.stamps.map(({ kind }) => kind),
    ['pic-dolphin'],
  );
  assert.equal(landOfDrawing([]), 'meadow');
  assert.equal(landOfDrawing([{ kind: 'pic-dolphin' }, { kind: 'pic-shark' }, { kind: 'pic-bus' }]), 'sea');
  assert.equal(landOfDrawing([{ kind: 'pic-astronaut-amari' }]), 'space');
  assert.equal(landOfDrawing([{ kind: 'pic-bus' }]), 'town');
});

test('any two paints make a paint, whichever goes in first', () => {
  const names = PAINTS.map(([, name]) => name);
  for (const a of names)
    for (const b of names) {
      const made = mix(a, b);
      assert.ok(made?.name && /^#[0-9a-f]{6}$/.test(made.hex), `${a} and ${b}`);
      assert.deepEqual(made, mix(b, a));
      if (a === b) assert.equal(made.name, a);
    }
  assert.equal(new Set([...MIXED.values(), ...PAINTS.map(([hex]) => hex)]).size, MIXED.size + PAINTS.length);
  for (const name of MIXED.keys()) assert.equal(mix(...recipeFor(name)).name, name);
  let own = [];
  for (const hex of MIXED.values()) own = keepPaint(own, hex);
  assert.equal(own.length, MOST_OWN);
  assert.equal(new Set(own).size, MOST_OWN);
  assert.equal(nameOf(own[0]), [...MIXED.keys()].at(-1));
  assert.equal(keepPaint(own, '#123456'), own);
});

test('every wish can come true, and each friend has a face and a voice', () => {
  for (const list of [WISHES.little, WISHES.big]) {
    assert.equal(list.length, 12);
    for (const wish of list) {
      const parts = COLOURING_PICTURES[wish.picture].regions.map(({ id }) => id);
      Object.entries(wish.want).forEach(([part, hex]) => assert.ok(parts.includes(part) && nameOf(hex), `${wish.id} ${part}`));
      assert.ok(existsSync(file(`public${faceOf(wish.who)}`)), wish.who);
      assert.ok(STUDIO_LINES.includes(wish.say));
      const empty = wishState(wish, newSheet());
      assert.equal(empty.done, false);
      assert.equal(empty.left.length, empty.all);
      const [first] = empty.left;
      assert.deepEqual(wishState(wish, { ...newSheet(), colours: { [first]: wish.want[first] } }).right, [first]);
      assert.equal(wishState(wish, { ...newSheet(), colours: { ...wish.want } }).done, true);
      wish.mixes.forEach((name) => assert.ok(recipeFor(name)));
    }
  }
  // The little brother never has to mix. The big one often does.
  assert.ok(wishesFor(true).every(({ mixes }) => !mixes.length));
  assert.ok(wishesFor(false).filter(({ mixes }) => mixes.length).length >= 6);
  assert.equal(nextWish(WISHES.big, []).id, 'big-1', 'the first time it starts with the easiest');
  // After that it is one of the next four, always the same one until he has done it, and all of them come.
  for (const list of [WISHES.big, WISHES.little]) {
    const done = [];
    while (done.length < list.length) {
      const next = nextWish(list, done).id,
        left = list.filter(({ id }) => !done.includes(id)).map(({ id }) => id);
      assert.ok(left.slice(0, 4).includes(next));
      assert.equal(nextWish(list, done).id, next);
      done.push(next);
    }
    assert.notDeepEqual(done, list.map(({ id }) => id)); // prettier-ignore
  }
  assert.equal(
    nextWish(
      WISHES.big,
      WISHES.big.map(({ id }) => id),
    ),
    null,
  );
});

test('only painted friends from the same world come along', () => {
  const painted = { ...newSheet(), colours: { body: '#e45152' } },
    sheets = { fish: painted, whale: painted, octopus: newSheet(), car: painted, turtle: painted };
  assert.deepEqual(friendsIn('sea', { sheets }, 'whale', 4).sort(), ['fish', 'turtle']);
  assert.equal(friendsIn('sea', { sheets }, 'whale', 1).length, 1);
  assert.deepEqual(friendsIn('sky', { sheets }, 'kite', 4), []);
});

test('paints, wishes and woken friends are kept for each child, and damaged saves do no harm', () => {
  const storage = memory(),
    [one, two] = PLAYERS.map(({ id }) => id);
  assert.notEqual(artKey(one), artKey(two));
  const mine = {
    version: 1,
    own: [MIXED.get('Pink')],
    wishes: ['big-1'],
    woke: ['trex', 'blank'],
    begun: { 'small-1': { upper: '#ff0000' } },
  };
  assert.ok(writeArt(one, mine, storage));
  assert.deepEqual(readArt(one, storage), mine);
  assert.deepEqual(readArt(two, storage), newArt());
  for (const bad of [
    '{',
    'null',
    '[]',
    '{"own":["#000000",4],"wishes":["big-99"],"woke":{"a":1},"begun":{"big-99":{"a":"#ff0000"},"small-1":{"nose":"#ff0000","upper":"red"},"small-2":4}}',
  ]) {
    storage.setItem(artKey(one), bad);
    assert.deepEqual(readArt(one, storage), newArt());
  }
  assert.equal(
    writeArt(one, mine, {
      setItem: () => {
        throw new Error('full');
      },
    }),
    false,
  );
});

test('a flat picture is puffed up: high in the middle, flat at the edge, nothing outside', () => {
  const w = 40,
    h = 30,
    inside = new Uint8Array(w * h);
  for (let y = 5; y < 25; y += 1) for (let x = 5; x < 35; x += 1) inside[y * w + x] = 1;
  const { front, back } = puffHeights(inside, [], w, h, { deep: 0.44, wide: 11, partWide: 5 }),
    at = (x, y) => front[y * w + x];
  assert.equal(at(1, 1), 0);
  assert.ok(at(20, 15) > at(6, 15) && at(6, 15) > 0);
  assert.ok(at(20, 15) <= 1);
  assert.ok([...front, ...back].every((v) => Number.isFinite(v) && v >= 0));
  assert.deepEqual(boxOf(inside, w, h), { x0: 5, y0: 5, x1: 34, y1: 24 });
  assert.equal(boxOf(new Uint8Array(9), 3, 3), null);
});
