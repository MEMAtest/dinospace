import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ROUTES, move, hintDirection } from '../src/rehearsal/pipAdventure.js';

// Model rows and columns independently of the game's numeric cell arithmetic.
function walk(map, state, direction) {
  const row = Math.floor(state.pos / 5) + [-1,0,1,0][direction];
  const col = state.pos % 5 + [0,1,0,-1][direction];
  const pos = row * 5 + col;
  if (row < 0 || col < 0 || row >= 5 || col >= 5 || map.walls.includes(pos) ||
      (map.gate === pos && !state.got)) return null;
  return { pos, got: state.got || pos === map.item, facing: direction };
}

for (const [i, map] of ROUTES.entries()) {
  test('Pip mission ' + (i + 1) + ' recovers from every reachable detour', t => {
    const queue = [{ pos: map.start, got: map.item == null, facing: 1 }];
    const seen = new Set();
    for (const state of queue) {
      const key = JSON.stringify(state);
      if (seen.has(key)) continue;
      seen.add(key);
      queue.push({ ...state, facing: (state.facing + 1) % 4 });
      for (let direction = 0; direction < 4; direction++) {
        const next = walk(map, state, direction);
        assert.deepEqual(move(state,direction,map), next);
        const turns = (4 + direction - state.facing) % 4;
        let rotated = state;
        for (let k=0; k<turns; k++) rotated = move(rotated,'right',map);
        assert.deepEqual(move(rotated,'go',map),next);
        if (next) queue.push(next);
      }
      let current = state;
      let steps = 0;
      while (current.pos !== map.goal || !current.got) {
        const hint = hintDirection(map,current);
        assert.ok(Number.isInteger(hint) && hint >= 0 && hint < 4);
        current = walk(map,current,hint);
        assert.ok(current,'hint must lead to a reachable square');
        assert.ok(++steps <= 50,'hints must not cycle');
      }
    }
    t.diagnostic(seen.size + ' position, facing and pickup combinations verified');
  });
}
