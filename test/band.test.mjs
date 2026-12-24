import test from 'node:test';
import assert from 'node:assert/strict';
import { BIG_LEVELS, GAP, IDS, LITTLE_LEVELS, PITCHED, answer, freqOf, learn, levelsFor, makeRound, newLearn, patternTimes, rhythmFits, stageLayout } from '../src/components/little/games/band/bandPlan.js';
import { AHEAD, beatsFor, createTransport, due, emptySong, gridLayout, isEmpty, listSource, songSource, soundsAt, tapCell, topOf } from '../src/components/little/games/band/song.js';
import { newBand, readBand, validBand, writeBand } from '../src/components/little/games/band/bandStore.js';
import { BAND_LINES, TELL } from '../src/components/little/games/band/bandWords.js';
import { CEILING, pluck, softCap } from '../src/components/little/games/band/synth.js';
import { SPOKEN_LINES } from '../src/data/spokenLines.js';
import { commitPlayerReward, rewardClaimToken } from '../src/data/playerRewards.js';

const memory = () => { const map = new Map(); return { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, String(v)) }; };
const dice = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const play = (round, time = (i) => i) => patternTimes(round).reduce((result, { who, note }, i) => answer(result.round, { who, note, time: time(i) }), { round });

test('the tune grows from two to four for Askia and three to eight for Amari', () => {
  assert.deepEqual([LITTLE_LEVELS[0].len, LITTLE_LEVELS.at(-1).len], [2, 4]);
  assert.deepEqual([BIG_LEVELS[0].len, BIG_LEVELS.at(-1).len], [3, 8]);
  assert.ok(LITTLE_LEVELS.every(({ kind }) => kind === 'animals'));
  assert.ok(['notes', 'rhythm'].every((kind) => BIG_LEVELS.some((level) => level.kind === kind)));
  const random = dice(3);
  for (const big of [false, true]) levelsFor(big).forEach(({ kind, len }, level) => {
    for (let rounds = 0; rounds < 60; rounds += 1) {
      const round = makeRound({ level, big, rounds }, random), who = round.pattern.map((s) => s.who);
      assert.equal(round.pattern.length, len);
      assert.equal(round.gaps.length, len - 1);
      if (kind === 'animals') assert.ok(who.every((id, i) => id !== who[i - 1]));
      if (!big) assert.equal(new Set(who).size, len);
      if (kind === 'notes') { assert.equal(new Set(who).size, 1); assert.ok(PITCHED.includes(who[0])); assert.ok(round.pattern.every((s) => s.note >= 0 && s.note < 5)); }
      if (kind === 'rhythm') assert.ok(round.gaps.includes(GAP.short) && round.gaps.includes(GAP.long));
      const times = patternTimes(round).map((e) => e.time);
      assert.ok(times.every((t, i) => !i || t > times[i - 1]));
    }
  });
});

test('copying: right answers finish it, a miss only starts it again', () => {
  const random = dice(9);
  for (const big of [false, true]) levelsFor(big).forEach((_, level) => {
    const round = makeRound({ level, big }, random), times = patternTimes(round);
    const done = play(round, (i) => times[i].time * 1.7);
    assert.ok(done.done && done.round.wrong === 0, `${big} ${level}`);
  });
  const round = makeRound({ level: 0, big: false }, random);
  const other = IDS.find((id) => id !== round.pattern[0].who);
  const miss = answer(round, { who: other });
  assert.ok(miss.miss && !miss.done);
  assert.deepEqual([miss.round.at, miss.round.wrong], [0, 1]);
  assert.equal(miss.round.pattern, round.pattern);
  // Nothing ever ends a round but getting it right.
  let again = miss.round;
  for (let i = 0; i < 30; i += 1) again = answer(again, { who: other }).round;
  assert.ok(play(again).done);
});

test('a rhythm is judged by long and short waits at any speed, and forgiven after two goes', () => {
  const gaps = [GAP.short, GAP.long, GAP.short];
  assert.ok(rhythmFits(gaps, [0, 0.5, 2, 2.6]));
  assert.ok(!rhythmFits(gaps, [0, 1, 2, 3]));
  assert.ok(!rhythmFits(gaps, [0, 1, 2]));
  let round = { kind: 'rhythm', gaps, pattern: Array(4).fill({ who: 'drum', note: 0 }), at: 0, wrong: 0, taps: [], done: false };
  for (let go = 0; go < 2; go += 1) { const result = play(round); assert.ok(result.miss); round = result.round; }
  assert.ok(play(round).done);
});

test('gentler or harder by how it goes', () => {
  let state = newLearn();
  for (let i = 0; i < 3; i += 1) state = learn(state, 0, false);
  assert.equal(state.level, 1);
  state = learn(learn(state, 4, false), 4, false);
  assert.equal(state.level, 0);
  assert.deepEqual(learn(learn(newLearn(), 0, true), 0, true), { level: 1, streak: 0 });
  assert.equal(learn({ level: 0, streak: -1 }, 9, true).level, 0);
  assert.equal(learn({ level: BIG_LEVELS.length - 1, streak: 1 }, 0, true).level, BIG_LEVELS.length - 1);
});

test('one pentatonic scale', () => {
  const steps = new Set();
  for (const who of PITCHED) for (let n = 0; n < 5; n += 1) steps.add(((Math.round(12 * Math.log2(freqOf(who, n) / 261.63)) % 12) + 12) % 12);
  assert.deepEqual([...steps].sort((a, b) => a - b), [0, 2, 4, 7, 9]);
});

test('the song grid: eight or sixteen beats, colours on pitched rows', () => {
  assert.deepEqual([beatsFor(false), beatsFor(true)], [8, 16]);
  for (const big of [false, true]) {
    const song = emptySong(big);
    assert.equal(song.length, 5);
    assert.ok(isEmpty(song));
    IDS.forEach((who, row) => {
      let next = song;
      const seen = [];
      for (let i = 0; i <= topOf(who); i += 1) { next = tapCell(next, row, 2); seen.push(next[row][2]); }
      assert.deepEqual(seen, who === 'drum' || who === 'shaker' ? [1, 0] : [1, 2, 3, 4, 5, 0]);
    });
    assert.ok(isEmpty(song), 'taps do not change the old grid');
    assert.deepEqual(soundsAt(tapCell(tapCell(song, 1, 0), 2, 0), 0), [{ who: 'xylo', note: 0 }, { who: 'drum', note: 0 }]);
  }
});

test('boxes stay big enough on every screen', () => {
  for (const [w, h] of [[1012, 300], [1268, 420], [588, 600], [788, 800], [378, 500]]) for (const beats of [8, 16]) {
    const g = gridLayout(w, h, beats);
    assert.equal(beats % g.perPage, 0);
    assert.ok(g.cellW >= 54 && g.cellH >= 46, `${w}x${h} ${beats} ${JSON.stringify(g)}`);
    assert.ok((g.turned ? g.cellW * 5 : 60 + g.cellW * g.perPage) <= w);
  }
  for (const [w, h] of [[1024, 400], [600, 700], [390, 500], [390, 90]]) {
    const { size, spots } = stageLayout(w, h);
    assert.ok(size >= 56);
    for (const { x, y } of spots) assert.ok(x >= -1 && y >= -1 && x + size <= w + 1 && y + size <= h + 1, `${w}x${h}`);
  }
});

test('beats are booked on the audio clock, a little early and exactly spaced', () => {
  const { out, next } = due({ step: 6, time: 1 }, 2, 0.4, 8);
  assert.deepEqual(out.map((e) => e.step), [6, 7, 0]);
  assert.deepEqual(out.map((e) => +e.time.toFixed(2)), [1, 1.4, 1.8]);
  assert.equal(next.step, 1);

  let now = 0;
  const booked = [], seen = [], transport = createTransport({ now: () => now, sound: (e) => booked.push({ ...e, at: now }), look: (e) => seen.push({ ...e, at: now }) });
  transport.play(songSource({ start: 0.1, every: 0.25, beats: 4, read: (i) => [i] }));
  for (now = 0; now < 3; now += 0.03) { transport.tick(); transport.frame(); }
  assert.ok(booked.length >= 12);
  booked.forEach((e, i) => { assert.ok(Math.abs(e.time - (0.1 + i * 0.25)) < 1e-9); assert.ok(e.time >= e.at && e.time - e.at <= AHEAD + 1e-9); });
  seen.forEach((e) => assert.ok(e.at >= e.time && e.at - e.time < 0.05));
  // After a stall it carries on from now instead of rushing to catch up.
  now = 100;
  const before = booked.length;
  transport.tick();
  assert.equal(booked.length, before + 1);
  transport.stop();
  assert.ok(!transport.busy());

  let ended = 0;
  now = 0;
  transport.play(listSource([{ time: 0.1 }, { time: 0.6 }]), { onEnd: () => { ended += 1; } });
  for (now = 0; now < 1.5; now += 0.02) { transport.tick(); transport.frame(); }
  assert.equal(ended, 1);
});

test('the save is checked, and anything odd starts afresh', () => {
  for (const big of [false, true]) {
    const storage = memory(), save = newBand(big);
    save.songs[2] = tapCell(save.songs[2], 0, 3);
    save.slot = 2; save.rounds = 7; save.level = 2;
    assert.ok(writeBand('amari', save, storage));
    assert.deepEqual(readBand('amari', big, storage), save);
    for (const harm of [(v) => { v.level = 99; }, (v) => { v.songs[0][2][0] = 2; }, (v) => { v.songs.pop(); }, (v) => { v.songs[0][0].push(0); }, (v) => { v.extra = 1; }, (v) => { v.rounds = -1; }, (v) => { v.version = 2; }, (v) => { v.slot = 3; }]) {
      const bad = structuredClone(save);
      harm(bad);
      assert.equal(validBand(bad, big), false, harm.toString());
    }
    for (const text of ['', 'oops', 'null', '[]', '{}', '7']) { storage.setItem('amari_band_v1', text); assert.deepEqual(readBand('amari', big, storage), newBand(big)); }
  }
  const locked = { getItem: () => { throw Error('no'); }, setItem: () => { throw Error('no'); } };
  assert.deepEqual(readBand('askia', false, locked), newBand(false));
  assert.equal(writeBand('askia', newBand(false), locked), false);
});

test('copy stars are paid once', () => {
  const storage = memory(), token = rewardClaimToken('band', 'copy-1');
  const first = commitPlayerReward('askia', { points: 0 }, 2, 'band', storage, { rewardToken: token });
  assert.deepEqual([first.persisted, first.awardedPoints, first.gamesPlayed.band], [true, 2, 1]);
  assert.equal(commitPlayerReward('askia', first, 2, 'band', storage, { rewardToken: token }).awardedPoints, 0);
});

test('a small set of short lines, one for every button', () => {
  assert.ok(Object.isFrozen(BAND_LINES));
  assert.ok(BAND_LINES.length <= 16, `${BAND_LINES.length}`);
  assert.ok(BAND_LINES.every((line) => line.length <= 50), BAND_LINES.filter((l) => l.length > 50).join(' | '));
  assert.ok(BAND_LINES.every((line) => SPOKEN_LINES.includes(line)));
  assert.ok(Object.values(TELL).every(({ word }) => !word.includes(' ')));
});

test('the string and the safety cap stay inside their limits', () => {
  const string = pluck(261.63, 44100);
  assert.ok(string.some((v) => Math.abs(v) > 0.3));
  assert.ok(string.every((v) => Math.abs(v) <= 1.0001));
  assert.ok(softCap().every((v) => Math.abs(v) <= CEILING));
});
