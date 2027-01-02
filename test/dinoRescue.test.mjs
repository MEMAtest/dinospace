import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { DINO_IDS } from '../src/components/games/dinos/dinos.js';
import {
  COUNTED,
  ENTRY,
  FIRST,
  HEARD,
  LETTERS,
  LIKE,
  PAINT,
  PAINTED,
  PHRASES,
  SEATS,
  SENTENCES,
  SITTERS,
  SPELL,
  phraseOf,
} from '../src/components/games/dinorescue/rescueList.js';
import {
  DINOS,
  STOPS,
  finishRescue,
  finishStop,
  mendRescue,
  planRescue,
  readRescue,
  writeRescue,
} from '../src/components/games/dinorescue/rescuePlan.js';
import { DINO_NAME, RESCUE_LINES } from '../src/components/games/dinorescue/rescueWords.js';
import { soundClip } from '../src/components/little/games/letters/letterData.js';
import { tileFor } from '../src/data/journeys.js';
import { getOfflineVoiceClip } from '../src/data/offlineVoice.js';
import { commitPlayerReward, rewardClaimToken } from '../src/data/playerRewards.js';

const memory = () => {
  const all = new Map();
  return { getItem: (key) => all.get(key) ?? null, setItem: (key, value) => all.set(key, String(value)) };
};
const dice = (seed) => {
  let a = seed;
  return () => {
    a = (a * 16807 + 11) % 2147483647;
    return a / 2147483647;
  };
};
const starts = (word) => LETTERS.find((letter) => FIRST[letter].includes(word));

test('every word is made of its sounds, and rhymes go both ways', () => {
  for (const { word, sounds, rhyme } of SPELL) {
    assert.equal(sounds.join(''), word);
    assert.equal(new Set(sounds.map((one) => one)).size > 1, true, word);
    if (rhyme) assert.ok(ENTRY[rhyme], `${word} rhymes with ${rhyme}, which is not in the list`);
  }
  assert.equal(new Set(SPELL.map(({ word }) => word)).size, SPELL.length);
  for (const letter of HEARD) assert.ok(soundClip(letter), `${letter} has a recorded sound`);
});

test('a whole year of rescues: one right answer each time, and always something he can do', () => {
  for (const little of [true, false]) {
    for (let child = 1; child <= 12; child += 1) {
      const random = dice(child * 7919);
      let save = mendRescue(null);
      for (let day = 0; day < 60; day += 1) {
        const job = planRescue(save, little, random);
        assert.equal(job.stops.length, STOPS);
        assert.ok(DINO_IDS.includes(job.dino));
        job.stops.forEach((stop, i) => {
          if (stop.do === 'spell') {
            assert.equal(i, 1);
            const left = [...stop.keys];
            for (const sound of ENTRY[stop.word].sounds) {
              assert.ok(left.includes(sound), `${stop.word} needs ${sound}`);
              left.splice(left.indexOf(sound), 1);
            }
            if (little) assert.equal(left.length, 0, 'he only gets the letters that he needs');
            return;
          }
          assert.equal(stop.cards.filter((card) => card === stop.right).length, 1);
          assert.equal(new Set(stop.cards).size, stop.cards.length);
          assert.ok(stop.cards.length >= 2 && stop.cards.length <= 3);
          if (stop.do === 'start') {
            assert.ok(FIRST[stop.letter].includes(stop.right));
            assert.ok(HEARD.includes(stop.letter) || LIKE[stop.letter]);
            stop.cards
              .filter((card) => card !== stop.right)
              .forEach((card) => assert.notEqual(starts(card) ?? ENTRY[card]?.sounds[0], stop.letter));
          }
          if (stop.do === 'rhyme') {
            assert.equal(ENTRY[stop.word].rhyme, stop.right);
            assert.ok(!stop.cards.includes(stop.word));
          }
          if (little) assert.ok(['start', 'letter', 'track', 'shade'].includes(stop.do), `${stop.do} is not for him yet`);
        });
        save = { ...save, at: 0, wrong: 0, job };
        for (let i = 0; i < STOPS; i += 1) save = finishStop(save, random() < 0.2 ? 1 : 0);
        assert.equal(save.at, STOPS);
        save = finishRescue(save);
        assert.equal(save.job, null);
        assert.deepEqual(mendRescue(JSON.parse(JSON.stringify(save))), save, 'what is saved can be read again');
      }
      assert.equal(save.saved.length, DINOS.length, 'he finds every dinosaur');
      assert.ok(save.eggs.length > 0, 'and then eggs');
    }
  }
});

test('he gets on: words grow longer when it goes well, and he reads sentences in the end', () => {
  const random = dice(5);
  let save = mendRescue(null);
  const seen = new Set();
  for (let day = 0; day < 40; day += 1) {
    save = { ...save, at: 0, wrong: 0, job: planRescue(save, false, random) };
    save.job.stops.forEach((stop) => {
      if (stop.do === 'words') seen.add(phraseOf(stop.right).text.split(' ').length > 4 ? 'sentence' : 'phrase');
    });
    for (let i = 0; i < STOPS; i += 1) save = finishStop(save, 0);
    save = finishRescue(save);
  }
  assert.ok(save.level > 1);
  assert.deepEqual([...seen].sort(), ['phrase', 'sentence']);
});

test('a rescue he has begun is still there tomorrow, and damage never breaks the game', () => {
  const storage = memory();
  let save = mendRescue(null);
  save = finishStop({ ...save, at: 0, wrong: 0, job: planRescue(save, false, dice(3)) }, 0);
  writeRescue('amari', save, storage);
  assert.deepEqual(readRescue('amari', storage), save);
  assert.deepEqual(readRescue('askia', storage).saved, []);
  for (const bad of [
    '',
    'no',
    '[]',
    '{"version":1,"job":{"dino":"cow"}}',
    '{"version":1,"saved":["trike","trike","cow"],"done":-4,"at":77,"level":"x"}',
  ]) {
    storage.setItem('amari_dino_rescue_v1', bad);
    const now = readRescue('amari', storage);
    assert.equal(now.job, null);
    assert.ok(now.done >= 0 && now.level >= 0);
    assert.ok(now.saved.every((id) => DINOS.includes(id)) && new Set(now.saved).size === now.saved.length);
  }
});

test('everything to read has its own picture and words', () => {
  assert.equal(new Set([...PHRASES, ...SENTENCES]).size, PHRASES.length + SENTENCES.length);
  assert.equal(PHRASES.length, Object.keys(PAINT).length * PAINTED.length + 2 * COUNTED.length);
  assert.equal(SENTENCES.length, SITTERS.length * (SEATS.length + 3));
  assert.equal(phraseOf('cat-on-bed').text, 'The cat is on the bed.');
  assert.equal(phraseOf('three-fox').text, 'three foxes');
  assert.deepEqual(Object.keys(DINO_NAME).sort(), [...DINO_IDS].sort());
  for (const line of RESCUE_LINES) assert.ok(getOfflineVoiceClip(line, 'en-US'), line);
});

test('the old reading games lead here, and a rescue is paid for once', () => {
  for (const id of ['phonics', 'letters', 'words', 'hangman', 'firstletters', 'firstsounds', 'wordrescue']) {
    for (const little of [false, true]) assert.equal(tileFor(id, little), 'dinorescue', id);
  }
  const storage = memory(),
    token = rewardClaimToken('dinorescue', 'rescue-0');
  const first = commitPlayerReward('amari', {}, 2, 'dinorescue', storage, { rewardToken: token });
  assert.equal(first.persisted, true);
  assert.equal(commitPlayerReward('amari', first, 2, 'dinorescue', storage, { rewardToken: token }).points, first.points);
});

test('the jeep only moves under his finger, and nothing is chosen for him', () => {
  const read = (file) => readFileSync(new URL(`../src/components/games/dinorescue/${file}`, import.meta.url), 'utf8');
  const game = read('DinoRescue.jsx'),
    timer = game.slice(game.indexOf('Nothing ever plays for him'), game.indexOf('where things are on the screen'));
  assert.doesNotMatch(timer, /choose|press|hold\(/);
  assert.doesNotMatch(read('useRescue.js'), /\.hold\(/);
});
