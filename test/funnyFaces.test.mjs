import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { copyGame, snackGame } from '../src/components/games/faces/faceGames.js';
import { MARKS, faceCorners, facePoints } from '../src/components/games/faces/faceMap.js';
import { REST, matches, newReader, sameOrder } from '../src/components/games/faces/faceMood.js';
import {
  EVERYONE,
  LOOKS,
  WHO,
  emptyFaces,
  foodOf,
  mendFaces,
  nextDrop,
  planCopy,
  planSnack,
  readFaces,
  rowOf,
  surprise,
  writeFaces,
} from '../src/components/games/faces/facesPlan.js';
import { ASK, COUNT, EAT, NAMES } from '../src/components/games/faces/faceWords.js';
import { readHead } from '../src/components/games/faces/headFile.js';
import { lampOf, lift, readRoom, tooDark } from '../src/components/games/faces/roomLight.js';

const root = new URL('../', import.meta.url);
const box = () => {
  const kept = new Map();
  return { getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => kept.set(key, String(value)) };
};
const face = (mood = {}, more = {}) => ({ there: true, mood: { ...REST, ...mood }, mouth: [500, 300], wide: 200, ...more });

test('everybody he can be has a name, a food and a call, and the first ones are a bit of everything', () => {
  assert.equal(EVERYONE.length, 25);
  assert.equal(new Set(EVERYONE.map(({ id }) => id)).size, EVERYONE.length);
  for (const { id, call } of EVERYONE) {
    assert.ok(NAMES[id] && call, id);
    assert.ok(EAT[foodOf(id)], id);
  }
  assert.equal(new Set(EVERYONE.slice(0, 5).map(({ kind }) => kind)).size, 3);
  assert.ok(
    rowOf(true).every(({ kind }) => kind !== 'silly'),
    'without a camera there is no face to pull',
  );
});

test('there is a small picture of everybody, every food and every face', async () => {
  const names = [
    ...EVERYONE.map(({ id }) => `who-${id}`),
    ...LOOKS.map((look) => `do-${look}`),
    ...Object.keys(EAT).map((id) => `food-${id}`),
  ];
  await Promise.all(
    names.map(async (name) => assert.ok((await stat(new URL(`src/assets/faces/${name}.webp`, root))).size > 300, name)),
  );
});

test('every head is there, is not too heavy, and is whole', async () => {
  const ids = [...EVERYONE.filter(({ kind }) => kind !== 'silly').map(({ id }) => id), 'doll'];
  await Promise.all(
    ids.map(async (id) => {
      const packed = await readFile(new URL(`public/face/heads1/${id}.bin`, root));
      assert.ok(packed.length < 900_000, `${id} is ${packed.length} bytes`);
      const bytes = gunzipSync(packed),
        { parts } = readHead(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length));
      assert.ok(parts.length, id);
      for (const { name, shape } of parts) {
        const { count } = shape.attributes.position,
          last = shape.index.array.reduce((most, v) => Math.max(most, v), 0);
        assert.ok(count > 50 && last < count && shape.index.count % 3 === 0, `${id} ${name}`);
      }
    }),
  );
});

test('a surprise is never who he or his brother is already', () => {
  let was = 'lion';
  for (let i = 0; i < 300; i += 1) {
    const now = surprise([was, 'hero'], { toy: i % 2 === 0 });
    assert.ok(WHO[now] && now !== was && now !== 'hero');
    if (i % 2 === 0) assert.notEqual(WHO[now].kind, 'silly');
    was = now;
  }
});

test('what is kept comes back, each boy has his own, and rubbish does no harm', () => {
  const storage = box(),
    save = { ...emptyFaces(), copy: 3, who: ['robot', 'frog'] };
  writeFaces('amari', save, storage);
  assert.deepEqual(readFaces('amari', storage), save);
  assert.deepEqual(readFaces('askia', storage), emptyFaces());
  for (const bad of [null, 7, 'x', [], { who: 3 }, { who: ['mine-4', 'cow'] }, { mine: [] }, { copy: -1, snack: 1.5 }])
    assert.deepEqual(mendFaces(bad), emptyFaces());
  for (const who of ['__proto__', 'constructor', 'toString']) assert.deepEqual(mendFaces({ who: [who, who] }), emptyFaces());
  storage.setItem('amari_faces_v1', '{broken');
  assert.deepEqual(readFaces('amari', storage), emptyFaces());
  assert.doesNotThrow(() => writeFaces('amari', save, null));
});

test('a save of the first Funny Faces still opens, and what he has made there is not thrown away', () => {
  const mine = [{ top: 'bunny', nose: 'elephant', paint: 'tiger', extra: 'crown', colour: 'pink' }],
    save = mendFaces({ version: 1, who: ['mine-0', 'dino'], mine, copy: 2, snack: 5 });
  assert.deepEqual(save, { version: 1, who: ['lion', 'dino'], mine, copy: 2, snack: 5 });
});

const roomOf = (level, left = level, right = level) => {
  const dots = new Uint8ClampedArray(40 * 30 * 4).fill(255);
  for (let i = 0; i < 1200; i += 1) {
    const x = i % 40,
      inFace = x > 10 && x < 30 && i > 300 && i < 900;
    dots.fill((inFace ? (x < 20 ? left : right) : level) * 255, i * 4, i * 4 + 3);
  }
  return readRoom(dots, 40, 30, [
    [
      [0.4, 0.5],
      [0.6, 0.5],
    ],
  ]);
};
test('a dark room is lifted, a bright one is left alone, and only a very dark one asks for the lamp', () => {
  assert.equal(lift(roomOf(0.5)), 1);
  assert.ok(lift(roomOf(0.2)) > 1.8);
  assert.ok(lift(roomOf(0.05)) > lift(roomOf(0.2)));
  assert.ok(lift(roomOf(0)) <= 6);
  assert.ok(lift(roomOf(0.9, 0.12, 0.12)) > 1.5, 'a dark face before a bright window');
  assert.equal(tooDark(roomOf(0.3), false), false);
  assert.equal(tooDark(roomOf(0.08), false), true);
  assert.equal(tooDark(roomOf(0.2), true), true, 'its own light does not put the lamp out again');
  assert.equal(tooDark(roomOf(0.4), true), false);
  const { side, strong, colour } = lampOf(roomOf(0.4, 0.2, 0.6));
  assert.ok(side > 0.5 && strong > 0.7 && strong < 1.2 && colour.every((v) => v > 0.6 && v <= 1));
  assert.ok(lampOf(roomOf(0.4, 0.6, 0.2)).side < -0.5);
});

test('the mirror does not talk: nothing is said when he changes who he is, or takes a photo', async () => {
  const code = await readFile(new URL('src/components/games/faces/useFaces.js', root), 'utf8');
  assert.ok((code.match(/\bsay\(/g) ?? []).length <= 12);
  for (const part of ['const wear =', 'const snap =', 'const film =', 'const toAlbum =']) {
    const from = code.indexOf(part);
    assert.ok(from > 0, part);
    assert.ok(!/\bsay\(/.test(code.slice(from, code.indexOf('\n  );', from))) || part === 'const toAlbum =', part);
  }
});

test('the funny faces come in a new order, always start with the roar, and left and right are for the older boy', () => {
  const seen = new Set();
  for (let n = 0; n < 40; n += 1)
    for (const big of [false, true]) {
      const looks = planCopy({ big, n, luck: 7 });
      assert.equal(looks[0], 'roar');
      assert.equal(looks.length, big ? 5 : 4);
      assert.equal(new Set(looks).size, looks.length);
      assert.ok(looks.every((look) => ASK[look]));
      if (!big) assert.ok(!looks.includes('left') && !looks.includes('right'));
      seen.add(looks.join());
    }
  assert.ok(seen.size > 20);
});

test('snack time: the right one is always among what falls, and nothing else is right', () => {
  const kinds = new Set();
  for (let n = 0; n < 30; n += 1)
    for (const big of [false, true]) {
      const plan = planSnack({ who: EVERYONE[n % 25].id, big, n, luck: 11 });
      kinds.add(`${big}-${plan.kind}`);
      assert.equal(plan.steps.length, plan.need);
      for (const { good, others, ask } of plan.steps) {
        assert.ok(others.length >= 2 && !others.includes(good), `${plan.kind} ${good} ${others}`);
        assert.equal(new Set(others).size, others.length);
        if (plan.kind === 'sum') assert.equal(ask[1] === '+' ? ask[0] + ask[2] : ask[0] - ask[2], good);
        if (plan.kind === 'count') {
          assert.ok(COUNT[plan.step]);
          assert.equal(ask.at(-1) + plan.step, good);
          assert.equal(ask.length, 2, 'he can see the steps without having heard them');
          assert.equal(ask[1] - ask[0], plan.step);
          assert.ok(others.every((v) => v >= 0));
        }
      }
      let since = 0;
      for (let i = 0; i < 60; i += 1) {
        const { good } = nextDrop(plan.steps[0], since, () => 0.99);
        since = good ? 0 : since + 1;
        assert.ok(since <= 2);
      }
    }
  assert.deepEqual([...kinds].sort(), ['false-food', 'true-count', 'true-food', 'true-sum']);
});

test('a face is measured against itself', () => {
  const read = newReader(),
    pose = { yaw: 0, pitch: 0, roll: 0 },
    // His eyebrows are high and his lips are a little open, even at rest.
    calm = {
      browInnerUp: 0.5,
      browOuterUpLeft: 0.3,
      browOuterUpRight: 0.3,
      jawOpen: 0.06,
      mouthSmileLeft: 0.1,
      mouthSmileRight: 0.1,
      eyeBlinkLeft: 0.2,
      eyeBlinkRight: 0.2,
    };
  let mood;
  for (let t = 0; t < 2000; t += 50) mood = read(calm, pose, t);
  for (const look of ['roar', 'smile', 'wow', 'sleep']) assert.ok(matches(look, mood) < 0.3, look);
  assert.equal(matches('wow', read({ ...calm, browInnerUp: 0.95, browOuterUpLeft: 0.8, browOuterUpRight: 0.8 }, pose, 2050)), 1);
  assert.equal(matches('roar', read({ ...calm, jawOpen: 0.6 }, pose, 2100)), 1);
  assert.equal(matches('smile', read({ ...calm, mouthSmileLeft: 0.8, mouthSmileRight: 0.8 }, pose, 2150)), 1);
  assert.equal(matches('sleep', read({ ...calm, eyeBlinkLeft: 0.75, eyeBlinkRight: 0.75 }, pose, 2200)), 1);
  // One eye is a wink, not asleep. And a long smile stays a smile.
  assert.ok(matches('sleep', read({ ...calm, eyeBlinkLeft: 0.75 }, pose, 2250)) < 0.5);
  for (let t = 2300; t < 6300; t += 50) mood = read({ ...calm, mouthSmileLeft: 0.8, mouthSmileRight: 0.8 }, pose, t);
  assert.equal(matches('smile', mood), 1);
  assert.equal(matches('left', { ...REST, yaw: -0.4 }), 1);
  assert.equal(matches('right', { ...REST, yaw: -0.4 }), 0);
});

test('two people keep their own masks when the tracker names them the other way round', () => {
  assert.deepEqual(sameOrder([null, null], []), [null, null]);
  assert.deepEqual(sameOrder([null, null], [[0.4, 0.5]]), [0, null]);
  assert.deepEqual(
    sameOrder(
      [null, null],
      [
        [0.8, 0.5],
        [0.2, 0.5],
      ],
    ),
    [1, 0],
  );
  assert.deepEqual(
    sameOrder(
      [
        [0.2, 0.5],
        [0.8, 0.5],
      ],
      [
        [0.79, 0.5],
        [0.22, 0.5],
      ],
    ),
    [1, 0],
  );
  assert.deepEqual(
    sameOrder(
      [
        [0.2, 0.5],
        [0.8, 0.5],
      ],
      [[0.78, 0.5]],
    ),
    [null, 0],
  );
  assert.deepEqual(
    sameOrder(
      [
        [0.2, 0.5],
        [0.8, 0.5],
      ],
      [[0.25, 0.5]],
    ),
    [0, null],
  );
});

test('copying: held for a moment, never from before, and with nobody there it waits', () => {
  const hits = [],
    game = copyGame({ looks: ['roar', 'smile'], tell: { held() {}, hit: (i, last) => hits.push([i, last]) } }),
    run = (seconds, people) => {
      for (let t = 0; t < seconds; t += 0.05) game.tick(0.05, people);
    };
  run(5, []);
  run(1.2, [face()]);
  run(0.3, [face({ mouth: 1 })]);
  assert.equal(hits.length, 0, 'a short look is not enough');
  run(0.8, [face({ mouth: 1 })]);
  assert.deepEqual(hits, [[0, false]]);
  run(1.7, [face({ smile: 1 })]);
  assert.equal(hits.length, 1, 'he can look at the next picture first');
  run(0.2, [face()]);
  run(1, [face(), face({ smile: 1 })]);
  assert.deepEqual(hits, [
    [0, false],
    [1, true],
  ]);
  run(3, [face({ mouth: 1 })]);
  assert.equal(hits.length, 2);
});

test('a face that is always a smile can still finish', () => {
  const hits = [],
    game = copyGame({ looks: ['smile'], tell: { held() {}, hit: (i) => hits.push(i) } });
  for (let t = 0; t < 4; t += 0.05) game.tick(0.05, [face({ smile: 1 })]);
  assert.deepEqual(hits, [0]);
});

const eater = (plan, big) => {
  const log = { yum: 0, yuck: 0, over: false, live: 0 },
    game = snackGame({
      plan,
      big,
      world: { drop: () => ((log.live += 1), { at() {}, gone: () => (log.live -= 1) }) },
      tell: { yum: (at, _, over) => Object.assign(log, { yum: at, over }), yuck: () => (log.yuck += 1) },
    });
  return { log, game };
};
test('snack time can be won, with and without numbers, and leaves nothing hanging in the air', () => {
  const size = { width: 1280, height: 640 };
  for (const [big, n] of [
    [false, 0],
    [true, 0],
    [true, 1],
    [true, 2],
  ]) {
    const plan = planSnack({ who: 'lion', big, n, luck: 4 }),
      { log, game } = eater(plan, big);
    for (let t = 0; t < 400 && !log.over; t += 0.05) {
      const step = plan.steps[log.yum],
        want = game.left().find(({ what, y }) => what === (plan.kind === 'food' ? plan.food : step.good) && y < 620);
      game.tick(0.05, [want ? face({ mouth: 1 }, { mouth: [want.x, want.y] }) : face()], size);
    }
    assert.ok(log.over, plan.kind);
    assert.equal(log.live, 0);
    assert.equal(log.yuck, 0);
  }
});
test('snack time: a shut mouth eats nothing, a wrong bite is only a yuck, and with nobody there nothing falls', () => {
  const size = { width: 1280, height: 640 },
    plan = planSnack({ who: 'bunny' }),
    { log, game } = eater(plan, false);
  for (let t = 0; t < 20; t += 0.05) game.tick(0.05, [], size);
  assert.equal(log.live, 0);
  for (let t = 0; t < 30; t += 0.05) {
    const one = game.left()[0];
    game.tick(0.05, [face({}, one ? { mouth: [one.x, one.y] } : {})], size);
  }
  assert.equal(log.yum + log.yuck, 0);
  for (let t = 0; t < 90 && !log.yuck; t += 0.05) {
    const bad = game.left().find(({ what, y }) => what !== plan.food && y < 600);
    game.tick(0.05, [bad ? face({ mouth: 1 }, { mouth: [bad.x, bad.y] }) : face()], size);
  }
  assert.equal(log.yuck, 1);
  assert.equal(log.over, false);
  game.stop();
  assert.equal(log.live, 0);
});

test('the map of a face is whole', () => {
  assert.equal(facePoints().length, MARKS * 3);
  assert.ok(faceCorners().every((corner) => corner < MARKS));
  assert.equal(faceCorners().length % 3, 0);
});

test('the tracker is our own copy, and it has no address to report to', async () => {
  for (const file of ['tracker.mjs', 'vision_wasm_internal.js', 'vision_wasm_internal.wasm']) {
    const text = await readFile(new URL(`public/face/${file}`, root), 'latin1');
    for (const word of ['odml.pa.googleapis', 'clearcut', 'google-analytics', 'x-goog-api-key', 'sendBeacon'])
      assert.ok(!text.includes(word), `${file}: ${word}`);
  }
  const code = await readFile(new URL('src/components/games/faces/faceTracker.js', root), 'utf8');
  assert.ok(!/https?:\/\//.test(code));
});

test('photos and the camera stay on the tablet', async () => {
  for (const file of ['photoStore.js', 'useMirror.js', 'useFaces.js', 'mirrorWorld.js', 'FunnyFaces.jsx']) {
    const text = await readFile(new URL(`src/components/games/faces/${file}`, root), 'utf8');
    assert.ok(!/\bfetch\(|XMLHttpRequest|WebSocket|sendBeacon/.test(text), file);
  }
  assert.match(await readFile(new URL('src/components/games/faces/useMirror.js', root), 'utf8'), /audio: false/);
});

test('a tracker file that did not come is asked for again, and is kept under one name', async () => {
  assert.match(await readFile(new URL('src/components/games/faces/faceTracker.js', root), 'utf8'), /\?again=/);
  const worker = await readFile(new URL('public/sw.js', root), 'utf8');
  assert.match(worker, /cache\.put\(url\.origin \+ url\.pathname, copy\)/);
});
