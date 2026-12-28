import assert from 'node:assert/strict';
import test from 'node:test';
import { THINGS } from '../src/components/games/magicwords/magicPlan.js';
import { spellLine } from '../src/components/games/magicwords/spellWords.js';
import {
  EVERY,
  RHYMES,
  ROUNDS,
  SHORT,
  STARTS,
  TOP,
  TRICKS,
  changed,
  isDue,
  neighbours,
  newTricks,
  phrase,
  planTrick,
  readTricks,
  saveTricks,
  trickDone,
  trickOf,
  wordDone,
} from '../src/components/games/magicwords/tricks/trickPlan.js';
import {
  TRICK_LINES,
  called,
  nowItIs,
  rhymeWith,
  startLike,
  turnInto,
  yuck,
  yum,
} from '../src/components/games/magicwords/tricks/trickWords.js';
import { WORD_MODELS } from '../src/components/games/magicwords/tricks/wordThings.js';
import { SPOKEN_LINES } from '../src/data/spokenLines.js';

const every = (kind, look) => {
  for (const little of [true, false])
    for (let level = 0; level <= TOP; level += 1)
      for (let seed = 1; seed <= 400; seed += 1) {
        const { rounds } = planTrick(kind, { little, level, seed });
        assert.equal(rounds.length, ROUNDS);
        look(rounds, { little, level, seed });
      }
};
const different = (list) => assert.equal(new Set(list).size, list.length, JSON.stringify(list));
const spoken = (line) => assert.ok(SPOKEN_LINES.includes(line), line);
const seen = (id) => assert.ok(WORD_MODELS.includes(id) || THINGS.includes(id), id);

test('every word of the tricks can be seen', () => [...SHORT, ...RHYMES.flat(), ...STARTS.flat()].forEach(seen));

test('swap: one letter makes the other word, and only one of the letters is right', () => {
  SHORT.forEach((word) => assert.ok(neighbours(word).length, word));
  assert.equal(changed('cat', 'can'), 2);
  assert.equal(changed('cat', 'dog'), -1);
  every('swap', (rounds, { little }) => {
    rounds.forEach(({ from, to, at, choices }, i) => {
      assert.equal(changed(from, to), at);
      different(choices);
      const right = choices.filter((letter) => SHORT.includes(from.slice(0, at) + letter + from.slice(at + 1)));
      assert.deepEqual(right, [to[at]]);
      if (little) assert.equal(at, 0);
      else if (i) assert.equal(from, rounds[i - 1].to);
      spoken(turnInto(from, to));
      spoken(nowItIs(to));
    });
    different(rounds.map(({ to }) => to));
  });
});

test('hop: in every step just one stone carries the next letter', () => {
  every('hop', (rounds, { little }) => {
    different(rounds.map(({ word }) => word));
    rounds.forEach(({ word, who, steps, show }) => {
      assert.equal(steps.length, word.length);
      assert.equal(show, little);
      assert.notEqual(who, word);
      steps.forEach((letters, i) => {
        different(letters);
        assert.equal(letters.length, little ? 2 : 3);
        assert.ok(letters.includes(word[i]));
      });
      seen(word);
      spoken(spellLine(word));
    });
  });
});

test('feed: what is good is good, and nothing else on the plates is', () => {
  every('feed', (rounds, { little, level }) => {
    different(rounds.map(({ like }) => like));
    rounds.forEach(({ like, by, good, all }) => {
      assert.ok(good.length >= 1 && good.length < all.length);
      assert.equal(all.length, little ? 2 + Math.min(1, level) : 4);
      different(all);
      assert.ok(!all.includes(like));
      // They look the same, so one of them would be a riddle.
      assert.ok(![like, ...all].includes('mug') || ![like, ...all].includes('cup'), all.join());
      const lists = by === 'rhyme' ? RHYMES : STARTS;
      all.forEach((one) => {
        assert.equal(
          lists.some((list) => list.includes(one) && list.includes(like)),
          good.includes(one),
          `${like} ${one}`,
        );
        spoken(yum(one));
        spoken(yuck(one));
      });
      spoken((by === 'rhyme' ? rhymeWith : startLike)(like));
    });
  });
});

test('card: just one of them is what the card says, and red never stands with green', () => {
  every('card', (rounds) => {
    rounds.forEach(({ all, right }) => {
      different(all.map(phrase));
      const tints = all.map(({ tint }) => tint);
      assert.ok(!(tints.includes('red') && tints.includes('green')));
      spoken(called(all[right]));
    });
  });
});

test('a trick comes after every three words, and never the same one twice in a row', () => {
  let now = newTricks();
  for (let i = 0; i < EVERY; i += 1) {
    assert.ok(!isDue(now));
    now = wordDone(now);
  }
  assert.ok(isDue(now));
  now = trickDone(now, 0);
  assert.ok(!isDue(now));
  assert.equal(now.n, 1);
  assert.equal(trickDone(now, 0).level, 1);
  assert.equal(trickDone({ ...now, level: 1, streak: -1 }, 9).level, 0);
  const kinds = Array.from({ length: 200 }, (_, n) => trickOf(n));
  kinds.forEach((kind, i) => assert.notEqual(kind, kinds[i - 1]));
  assert.deepEqual([...new Set(kinds)].sort(), [...TRICKS].sort());
});

test('a damaged save starts again, a good one comes back', () => {
  const kept = new Map(),
    box = { getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => kept.set(key, value) };
  const good = { n: 7, level: 2, streak: 1, words: 2 };
  saveTricks('amari', good, box);
  assert.deepEqual(readTricks('amari', box), good);
  assert.deepEqual(readTricks('askia', box), newTricks());
  for (const bad of ['{', 'null', '[]', '{"n":-1,"level":9,"streak":"x","words":77}']) {
    box.setItem([...kept.keys()][0], bad);
    assert.deepEqual(readTricks('amari', box), newTricks());
  }
});
test('no line is broken', () => TRICK_LINES.forEach((line) => assert.ok(!/undefined|null|NaN/.test(line), line)));
