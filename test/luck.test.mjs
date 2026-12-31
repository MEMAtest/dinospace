import test from 'node:test';
import assert from 'node:assert/strict';
import { MEMORY_LEVELS } from '../src/data/index.js';
import { memoryCardIllustration } from '../src/data/memoryMatchContent.js';
import { FAR, luckOf, newSeed } from '../src/data/luck.js';
import { defaultSize, sizesFor } from '../src/components/games/memory/memoryTable.js';
import {
  TWISTS,
  anySize,
  anyTheme,
  dealBoard,
  keepMix,
  mixLevel,
  nextTwist,
  readMix,
  resumeBoard,
  swapCards,
} from '../src/components/games/memory/memoryMix.js';
import { actsOf, planShow } from '../src/components/games/carnival/carnivalPlan.js';
import { planStreet } from '../src/components/little/games/rescueStreetPlan.js';
import { newPark, planDay, finishDay } from '../src/components/games/wildpark/parkPlan.js';
import { JOBS, jobKind } from '../src/components/little/games/shop/jobs/jobPlan.js';
import { trickOf, TRICKS } from '../src/components/games/memory/show/showPlan.js';
import { KINDS, kindsOf } from '../src/components/games/eagle/eaglePlan.js';
import { TRACK_IDS, otherTrack } from '../src/components/games/racer/racePlan.js';
import { DAY_IDS, emptyDays, makeMoment, mendDays, startDay } from '../src/components/games/time/dayPlan.js';
import { newTown, planBuilding } from '../src/components/games/town/townPlan.js';

const store = () => {
  const values = new Map();
  return { getItem: (k) => values.get(k) ?? null, setItem: (k, v) => values.set(k, String(v)) };
};

test('every player gets his own place in each game, and keeps it', () => {
  const box = store(),
    all = ['amari', 'askia'].flatMap((who) => ['town', 'shop', 'street'].map((game) => luckOf(who, game, false, box)));
  assert.ok(all.every((n) => Number.isInteger(n) && n > 0 && n <= FAR));
  assert.deepEqual(
    all,
    ['amari', 'askia'].flatMap((who) => ['town', 'shop', 'street'].map((game) => luckOf(who, game, false, box))),
  );
  assert.ok(new Set(all).size > 1);
});

test('a round he had begun before there was luck stays as it was, and the next one is new', () => {
  const box = store();
  assert.equal(luckOf('amari', 'town', true, box), 0);
  const luck = luckOf('amari', 'town', false, box);
  assert.ok(luck > 0);
  assert.equal(luckOf('amari', 'town', true, box), luck, 'and then his place never moves again');
});

test('a broken or a full store does not stop a game', () => {
  const full = {
    getItem: () => '[1',
    setItem: () => {
      throw new Error('full');
    },
  };
  const luck = luckOf('amari', 'full', false, full);
  assert.ok(luck > 0 && luck <= FAR);
  assert.equal(luckOf('amari', 'full', false, full), luck);
  assert.ok(luckOf('amari', 'none', false, null) > 0);
  assert.ok(Array.from({ length: 99 }, () => newSeed()).every((n) => Number.isInteger(n) && n > 0));
});

test('two players see different rounds, and nothing comes twice running', () => {
  const differ = (make) => assert.notDeepEqual(make(12), make(431));
  differ((luck) => [1, 2, 3].map((n) => actsOf(n, luck)));
  differ((luck) => planStreet(1, true, luck));
  differ((luck) => planDay(newPark(), {}, false, luck));
  differ((luck) => [1, 2, 3].map((built) => planBuilding({ ...newTown(), built }, false, luck)));
  differ((luck) => Array.from({ length: 6 }, (_, n) => trickOf(n, luck)));
  for (const luck of [0, 7, 88, FAR]) {
    const tricks = Array.from({ length: 40 }, (_, n) => trickOf(n, luck));
    assert.equal(new Set(tricks).size, TRICKS.length);
    assert.ok(tricks.every((kind, i) => kind !== tricks[i - 1]));
    const jobs = [2, 3, 4, 5, 6].flatMap((day) => [1, 3].map((today) => jobKind({ day, today }, luck)));
    assert.equal(new Set(jobs).size, JOBS.length);
    const trip = kindsOf(3, luck);
    assert.equal(new Set(trip).size, Math.min(trip.length, KINDS.length));
    for (const big of [true, false]) assert.equal(planShow(9, big, luck).length, 5);
  }
});

test('the wildlife park still gets all its animals, whoever plays', () => {
  for (const luck of [0, 3, 512]) {
    let save = newPark();
    for (let day = 0; day < 30; day += 1) save = finishDay({ ...save, at: 2 }, planDay(save, {}, false, luck));
    assert.equal(new Set(save.homes).size, 12);
  }
});

test('the next road is never the one he has just driven', () => {
  for (const id of TRACK_IDS)
    for (const n of [0, 0.3, 0.6, 0.999])
      assert.notEqual(
        otherTrack(id, () => n),
        id,
      );
  assert.equal(new Set(Array.from({ length: 200 }, () => otherTrack('meadow'))).size, TRACK_IDS.length - 1);
});

test('a memory board has other pictures every time, each with a picture of its own', () => {
  for (const theme of MEMORY_LEVELS)
    for (const size of new Set([...sizesFor(false), theme.emojis.length]))
      for (const twist of TWISTS.big) {
        const boards = new Set();
        for (let seed = 1; seed < 30; seed += 1) {
          const { emojis } = mixLevel(theme, size, seed, twist);
          assert.equal(new Set(emojis).size, size, `${theme.id} ${size} ${twist}`);
          assert.ok(
            emojis.every((one) => memoryCardIllustration(one, theme.id)),
            `${theme.id}: ${emojis}`,
          );
          assert.ok(emojis.filter((one) => theme.emojis.includes(one)).length >= Math.min(size / 2, 3) - 1);
          boards.add([...emojis].sort().join());
        }
        if (size < theme.emojis.length) assert.ok(boards.size > 5, `${theme.id} ${size}: only ${boards.size} boards`);
      }
});

test('no two shadows on one board look alike', () => {
  const round = ['🌙', '🌑', '🌕', '🌍'];
  for (const theme of MEMORY_LEVELS)
    for (let seed = 1; seed < 60; seed += 1)
      assert.ok(mixLevel(theme, 12, seed, 'shadow').emojis.filter((one) => round.includes(one)).length < 2);
});

test('a board left half done comes back just as it was, even when cards have changed places', () => {
  for (const twist of TWISTS.big)
    for (let seed = 5; seed < 40; seed += 1) {
      const theme = MEMORY_LEVELS[3],
        size = 6;
      let deck = dealBoard(theme, size, seed, twist);
      const pairs = [];
      while (pairs.length < 4) {
        const { emoji } = deck.find((card) => !card.matched);
        pairs.push(emoji);
        deck = deck.map((card) => (card.emoji === emoji ? { ...card, matched: true } : card));
        if (twist === 'swap') deck = swapCards(deck, seed);
        const open = deck.findIndex((card) => !card.matched),
          saved = { id: theme.id, seed, size, twist, pairs: [...pairs], moves: 9, seconds: 3, open, peek: false },
          back = resumeBoard(MEMORY_LEVELS, JSON.parse(JSON.stringify(saved)));
        assert.deepEqual(
          back.deck.map(({ id, matched }) => [id, matched]),
          deck.map(({ id, matched }) => [id, matched]),
        );
        assert.ok(back.deck[open].flipped && back.index === 3 && back.twist === twist);
        assert.equal(resumeBoard(MEMORY_LEVELS, { ...saved, open: deck.findIndex((card) => card.matched) }), null);
        assert.equal(resumeBoard(MEMORY_LEVELS, { ...saved, twist: 'nonsense' }), null);
      }
    }
});

test('a board from before there were kinds is dealt as it was', () => {
  const [forest] = MEMORY_LEVELS,
    back = resumeBoard(MEMORY_LEVELS, { id: 'forest', seed: 24, pairs: ['🦊'], moves: 2, seconds: 7, open: null, peek: false });
  assert.deepEqual([...new Set(back.deck.map(({ emoji }) => emoji))].sort(), [...forest.emojis].sort());
  assert.equal(back.twist, 'plain');
  assert.equal(resumeBoard(MEMORY_LEVELS, { id: 'gone' }), null);
  assert.equal(resumeBoard(MEMORY_LEVELS, null), null);
});

test('themes, sizes and kinds of board change every time', () => {
  const box = store();
  let mix = readMix('amari', box);
  assert.equal(nextTwist(mix, false), 'plain', 'the very first board is a plain one');
  const seen = { themes: new Set(), twists: new Set(), sizes: new Set() };
  for (let i = 0; i < 300; i += 1) {
    const before = mix,
      index = anyTheme(MEMORY_LEVELS, MEMORY_LEVELS.length - 1, mix),
      twist = nextTwist(mix, false),
      { id } = MEMORY_LEVELS[index];
    assert.ok(!before.last.slice(0, 3).includes(id));
    if (before.twist) assert.notEqual(twist, before.twist);
    const size = anySize(MEMORY_LEVELS[index], false);
    assert.ok(size <= defaultSize(MEMORY_LEVELS[index]));
    seen.themes.add(id);
    seen.twists.add(twist);
    seen.sizes.add(size);
    mix = keepMix('amari', mix, { id, twist }, box);
    assert.deepEqual(readMix('amari', box), mix);
  }
  assert.equal(seen.themes.size, MEMORY_LEVELS.length);
  assert.equal(seen.twists.size, 4);
  assert.ok(seen.sizes.size >= 4);
  // With one or two themes open there is still always one to play.
  for (const open of [0, 1])
    for (const last of [[], ['forest'], ['ocean', 'forest']]) assert.ok(anyTheme(MEMORY_LEVELS, open, { last }) <= open);
});

test('a day and a trip from the version before go on just as they were', () => {
  assert.deepEqual(
    kindsOf(1),
    [0, 1, 2, 3, 4, 5].slice(0, kindsOf(1).length).map((i) => KINDS[(kindsOf(1).length + i) % KINDS.length]),
  );
  const day = startDay(emptyDays(1), DAY_IDS[0], 77),
    { turn, ...old } = day.now;
  assert.deepEqual(mendDays(JSON.parse(JSON.stringify(day))).now, day.now, 'a new day keeps its turn');
  assert.deepEqual(mendDays({ ...day, now: old }).now, old, 'and an old one gets none');
  assert.ok(turn > 0);
  assert.deepEqual(makeMoment({ ...old, at: 1 }, false), makeMoment({ ...old, at: 1, turn: 0 }, false));
});
