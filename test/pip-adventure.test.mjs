import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ROUTES, adjacent, hintDirection, trace, groupCode } from '../src/rehearsal/pipAdventure.js';

test('all twelve missions are solvable by tapping, arrows or turns, including locked gates', () => {
  assert.equal(ROUTES.length, 12);
  for (const map of ROUTES) {
    for (const master of [false, true]) {
      const code = [];
      let state = trace(map, code);
      while (!state.won && code.length <= 72) {
        const direction = hintDirection(map, state);
        assert.ok(Number.isInteger(direction), map.prompt);
        if (!master) code.push(direction);
        else {
          const delta = (direction - state.facing + 4) % 4;
          if (delta === 3) code.push('left');
          else for (let i = 0; i < delta; i++) code.push('right');
          code.push('go');
        }
        state = trace(map, code);
      }
      assert.equal(state.won, true);
      assert.equal(state.got, true);
      assert.ok(code.length <= 72);
      if (map.repeat) assert.ok(groupCode(code).some((run) => run.count >= 3));
    }
  }
});

test('an edge never wraps, an invalid repeat cannot partially move and undo restores the pickup', () => {
  assert.equal(adjacent(4, 1), -1);
  assert.equal(adjacent(5, 3), -1);
  assert.equal(trace(ROUTES[1], [1, 1, 1]), null);
  const route = ROUTES[9];
  assert.equal(trace(route, [1, 1]).got, false);
  assert.equal(trace(route, [1, 1, 1]).got, true);
  assert.equal(trace(route, [1, 1, 1, 0, 0, 0]).won, true);
  assert.equal(trace(route, [1, 1, 1, 1, 1]), null);
});

test('reaching the star early cannot skip collecting a required item', () => {
  const route = { start: 0, goal: 1, item: 2, gate: 3, walls: [] };
  assert.equal(trace(route, [1]).won, false);
  assert.equal(trace(route, [1, 1, 3]).won, true);
  assert.equal(trace({ ...route, gate: 1 }, [1]), null);
});

test('only a solved, unlocked route saves, and replays, other modes and other players do not earn it again', async () => {
  const { readStars, saveMission } = await import('../src/rehearsal/pipAdventure.js');
  const slots = new Map();
  const storage = { getItem: (key) => slots.get(key), setItem: (key, value) => slots.set(key, value) };
  assert.equal(saveMission('a', 0, 1, [0, 1, 1, 1, 1, 2], storage), 'failed');
  assert.equal(saveMission('a', 0, 0, [1, 1], storage), 'failed');
  assert.equal(saveMission('a', 0, 0, [1, 1, 1], storage), 'earned');
  assert.equal(saveMission('a', 0, 0, [1, 1, 1], storage), 'replay');
  assert.equal(readStars('a', 0, storage), 1);
  assert.equal(readStars('b', 0, storage), 0);
  assert.equal(readStars('a', 1, storage), 0);
  storage.setItem = () => {
    throw new Error('full');
  };
  assert.equal(saveMission('a', 0, 1, [0, 1, 1, 1, 1, 2], storage), 'failed');
  assert.equal(readStars('a', 0, storage), 1);
  let touched = false;
  assert.equal(
    saveMission('a', 0, 0, [1, 1, 1], {
      getItem: () => '{',
      setItem: () => {
        touched = true;
      },
    }),
    'failed',
  );
  assert.equal(touched, false);
});
