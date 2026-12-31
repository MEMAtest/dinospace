import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import test from 'node:test';
import { copyGame, snackGame } from '../src/components/games/faces/faceGames.js';
import { MARKS, faceCorners, facePoints } from '../src/components/games/faces/faceMap.js';
import { REST, matches, newReader, sameOrder } from '../src/components/games/faces/faceMood.js';
import {
  ANIMALS,
  COLOURS,
  LOOKS,
  MINE,
  PARTS,
  emptyFaces,
  foodOf,
  isMix,
  keepMix,
  mendFaces,
  mixOf,
  nextDrop,
  planCopy,
  planSnack,
  readFaces,
  surprise,
  writeFaces,
} from '../src/components/games/faces/facesPlan.js';
import { ASK, COUNT, EAT, NAMES, YOU } from '../src/components/games/faces/faceWords.js';

const root = new URL('../', import.meta.url);
const box = () => {
  const kept = new Map();
  return { getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => kept.set(key, String(value)) };
};
const face = (mood = {}, more = {}) => ({ there: true, mood: { ...REST, ...mood }, mouth: [500, 300], wide: 200, ...more });

test('every animal is made of parts that exist, and has a name and words of its own', () => {
  assert.equal(ANIMALS.length, 12);
  for (const { id } of ANIMALS) {
    assert.ok(isMix(mixOf(id)), id);
    assert.ok(NAMES[id] && YOU[id], id);
    assert.ok(EAT[foodOf(mixOf(id))], id);
  }
  for (const nose of PARTS.nose) assert.ok(EAT[foodOf({ nose })], nose);
  assert.ok(
    Object.values(COLOURS)
      .flat()
      .every((colour) => /^#[0-9a-f]{6}$/.test(colour)),
  );
});

test('there is a small picture of every part, animal and face', async () => {
  const names = [
    ...ANIMALS.map(({ id }) => `who-${id}`),
    ...LOOKS.map((look) => `do-${look}`),
    ...['top', 'nose', 'paint'].flatMap((part) => PARTS[part].map((id) => `${part}-${id}`)),
    ...PARTS.extra.filter((id) => id !== 'none').map((id) => `extra-${id}`),
    ...Object.keys(EAT).map((id) => `food-${id}`),
  ];
  await Promise.all(
    names.map(async (name) => assert.ok((await stat(new URL(`src/assets/faces/${name}.webp`, root))).size > 300, name)),
  );
});

test('a surprise is a new creature every time', () => {
  let was = mixOf('lion');
  for (let i = 0; i < 200; i += 1) {
    const now = surprise(was);
    assert.ok(isMix(now));
    assert.notEqual(now.top, was.top);
    assert.notEqual(now.colour, was.colour);
    was = now;
  }
});

test('a creature is kept, and a full shelf lets go of the oldest without changing who wears what', () => {
  let save = emptyFaces(),
    name = '';
  const made = Array.from({ length: MINE + 1 }, (_, i) => ({ ...mixOf('lion'), top: PARTS.top[i] }));
  for (const mix of made.slice(0, MINE)) [save, name] = keepMix(save, mix);
  assert.equal(name, `mine-${MINE - 1}`);
  save = { ...save, who: ['mine-3', 'mine-0'] };
  const wore = mixOf('mine-3', save.mine);
  [save, name] = keepMix(save, made[MINE]);
  assert.equal(save.mine.length, MINE);
  assert.deepEqual(mixOf(name, save.mine), made[MINE]);
  assert.deepEqual(mixOf(save.who[0], save.mine), wore);
  assert.equal(save.who[1], 'lion');
});

test('what is kept comes back, each boy has his own, and rubbish does no harm', () => {
  const storage = box(),
    [save] = keepMix({ ...emptyFaces(), copy: 3 }, mixOf('owl'));
  writeFaces('amari', { ...save, who: ['mine-0', 'frog'] }, storage);
  assert.deepEqual(readFaces('amari', storage), { ...save, who: ['mine-0', 'frog'] });
  assert.deepEqual(readFaces('askia', storage), emptyFaces());
  for (const bad of [
    null,
    7,
    'x',
    [],
    { who: 3 },
    { who: ['mine-4', 'cow'] },
    { mine: [{ top: 'cow' }, null] },
    { copy: -1, snack: 1.5 },
  ])
    assert.deepEqual(mendFaces(bad), emptyFaces());
  for (const who of ['__proto__', 'constructor', 'toString']) {
    assert.deepEqual(mendFaces({ who: [who, who] }), emptyFaces());
    assert.deepEqual(mixOf(who), mixOf('lion'));
  }
  storage.setItem('amari_faces_v1', '{broken');
  assert.deepEqual(readFaces('amari', storage), emptyFaces());
  assert.doesNotThrow(() => writeFaces('amari', save, null));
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
      const plan = planSnack({ mix: mixOf(ANIMALS[n % 12].id), big, n, luck: 11 });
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
    const plan = planSnack({ mix: mixOf('lion'), big, n, luck: 4 }),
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
    plan = planSnack({ mix: mixOf('bunny') }),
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
