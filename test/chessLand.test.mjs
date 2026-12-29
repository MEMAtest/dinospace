import assert from 'node:assert/strict';
import test from 'node:test';
import { Chess } from 'chess.js';
import { BOARDS, PIECES, makeBoard, movesFor, reachesAll, solve } from '../src/components/games/chess/starChess.js';
import { begin, makeQuest, solveQuest, step, watchers, ways, won } from '../src/components/games/chess/questBoard.js';
import { allMoves, warAnswer, warHint, warMoves, warResult, warStep } from '../src/components/games/chess/miniWar.js';
import {
  MISSIONS,
  armyFor,
  crowned,
  doneOn,
  emptyLand,
  endBattle,
  endChess,
  endMission,
  islandsFor,
  mendLand,
  missionFor,
  missionsOf,
  nextIsland,
  puzzleFor,
  readLand,
  tourOf,
  writeLand,
} from '../src/components/games/chess/chessPlan.js';
import { PUZZLES } from '../src/components/games/chess/matePuzzles.js';
import { answers, nameOf, placeOf } from '../src/components/games/chess/puzzle.js';
import { bestOf } from '../src/components/games/chess/chessGame.js';
import { listLegalMoves } from '../src/data/chessGameRules.js';
import { chosen } from '../src/components/games/chess/touching.js';
import { mapPlaces } from '../src/components/games/chess/kingdom.js';
import { CHESS_LINES } from '../src/components/games/chess/chessWords.js';

const dice = (seed) => () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 2 ** 32;
};
const shelf = (start = {}) => {
  const all = new Map(Object.entries(start));
  return { all, getItem: (key) => all.get(key) ?? null, setItem: (key, value) => all.set(key, String(value)) };
};

test('every star board can be finished, with real chess moves', () => {
  for (const little of [true, false])
    for (const piece of PIECES)
      for (let n = 0; n < BOARDS; n += 1)
        for (let seed = 1; seed < 60; seed += 1) {
          const board = makeBoard(piece, n, little, dice(seed * 13 + n));
          assert.ok(piece === 'pawn' ? solve(board) : reachesAll(board), `${piece} ${n} ${seed}`);
        }
  assert.deepEqual(
    movesFor({ size: 5, piece: 'knight' }, 12).sort((a, b) => a - b),
    [1, 3, 5, 9, 15, 19, 21, 23],
  );
  assert.deepEqual(movesFor({ size: 4, piece: 'pawn', stars: [8, 9] }, 12), [9], 'a pawn takes slanting and is stopped in front');
  assert.deepEqual(movesFor({ size: 4, piece: 'rook', rocks: [4], stars: [2] }, 0), [1, 2]);
});

test('every small mission can be won by following the hand, and the hand never leads him into danger', () => {
  for (const little of [true, false])
    for (const piece of PIECES)
      for (const { kind, hard } of missionsOf(piece)) {
        if (kind === 'battle') continue;
        for (let seed = 1; seed < 30; seed += 1) {
          const board = makeQuest(kind, piece, hard, little, dice(seed * 71 + hard));
          let now = begin(board),
            steps = 0;
          assert.equal(board.kind, kind);
          assert.ok(!won(board, now));
          while (!won(board, now)) {
            const { to } = solveQuest(board, now);
            assert.ok(ways(board, now).includes(to));
            assert.equal(watchers(board, now, to).length, 0);
            now = step(board, now, to);
            steps += 1;
            assert.ok(steps < 40, `${piece} ${kind}`);
          }
        }
      }
});

test('the blue pieces guard what they really attack', () => {
  const board = {
      kind: 'sneak',
      size: 5,
      piece: 'king',
      start: 24,
      gate: 0,
      stars: [],
      rocks: [],
      guards: true,
      foes: [
        [7, 'p'],
        [10, 'r'],
      ],
    },
    now = begin(board);
  assert.deepEqual(watchers(board, now, 11), [7, 10], 'a pawn looks slanting downwards, a rook along its row');
  assert.deepEqual(watchers(board, now, 12), [10]);
  assert.deepEqual(watchers(board, now, 1), []);
  assert.deepEqual(watchers(board, now, 7), [], 'nobody guards himself');
  const blocked = { ...board, rocks: [11] };
  assert.deepEqual(watchers(blocked, now, 12), [], 'a rock is in the way');
});

test('a small battle always ends, is fair, and Askia wins most of his', () => {
  const armies = ['pawn', 'rook', 'knight', 'bishop', 'queen', 'mixed'];
  for (const id of armies) {
    const war = armyFor(id),
      flip = (one) => one && (one[0] === 'w' ? 'b' : 'w') + one[1];
    for (let x = 0; x < 5; x += 1)
      for (const y of [0, 1]) assert.equal(war.cells[y * 5 + x], flip(war.cells[(4 - y) * 5 + x]), id);
  }
  let won = 0;
  const games = 60;
  for (let n = 0; n < games; n += 1) {
    const random = dice(n * 31 + 5);
    let war = armyFor(armies[n % 5]),
      end = null;
    while (!(end = warResult(war))) {
      const move = war.turn === 'w' ? warHint(war) : warAnswer(war, 0, random);
      assert.ok(warMoves(war, move.from).includes(move.to));
      war = warStep(war, move);
      assert.ok(war.count <= 60);
    }
    if (end.who === 'w') won += 1;
  }
  assert.ok(won > games * 0.75, `${won} of ${games}`);
  const stuck = { size: 5, cells: Array(25).fill(null), turn: 'w', count: 4 };
  stuck.cells[7] = 'bp';
  stuck.cells[12] = 'wp';
  assert.equal(allMoves(stuck).length, 0);
  assert.deepEqual(warResult(stuck), { who: 'draw', why: 'stuck' });
});

test('every puzzle is a real position with an answer', () => {
  assert.ok(PUZZLES.mate.length >= 40 && PUZZLES.check.length >= 20 && PUZZLES.save.length >= 20);
  for (const [kind, all] of Object.entries(PUZZLES)) {
    assert.equal(new Set(all).size, all.length);
    for (const place of all) {
      const game = new Chess(`${place} w - - 0 1`);
      assert.ok(!new Chess(`${place} b - - 0 1`).isCheck(), 'it could not be his turn');
      assert.equal(game.isCheck(), kind === 'save');
      const good = answers(kind, place);
      assert.ok(good.length > 0, place);
      if (kind === 'mate') assert.equal(good.length, 1, place);
      if (kind === 'check')
        for (const { from, to } of good) {
          const after = new Chess(game.fen());
          after.move({ from, to });
          assert.ok(!after.moves({ verbose: true }).some((one) => one.to === to), `${place}: it can be taken`);
        }
    }
  }
  for (let i = 0; i < 64; i += 1) assert.equal(placeOf(nameOf(i)), i);
});

test('the hand in the big game shows a sensible move', () => {
  const game = new Chess();
  assert.match(bestOf(game, listLegalMoves(game)).from, /[de]2|[bg]1/);
  const free = new Chess('4k3/8/8/3q4/4P3/8/8/4K3 w - - 0 1');
  assert.equal(bestOf(free, listLegalMoves(free)).to, 'd5');
  const danger = new Chess('4k3/8/2p5/3p4/8/8/3Q4/4K3 w - - 0 1');
  assert.notEqual(bestOf(danger, listLegalMoves(danger)).to, 'd5', 'the queen does not go where a pawn takes her');
});

test('island after island, and then the castle', () => {
  for (const little of [true, false]) {
    let save = emptyLand();
    const seen = [];
    while (nextIsland(save, little) !== 'castle') {
      const id = nextIsland(save, little),
        { kind, n } = missionFor(save, id);
      assert.equal(n, doneOn(save, id));
      seen.push(`${id}-${kind}`);
      save = kind === 'battle' ? endBattle(save, id, 1, little) : endMission(save, id);
    }
    assert.equal(seen.length, (islandsFor(little).length - 1) * MISSIONS);
    assert.equal(
      seen.some((one) => one.startsWith('check')),
      !little,
    );
    for (const id of islandsFor(little)) if (id !== 'castle') assert.ok(crowned(save, id));
    // After that there is always something more, and harder.
    for (let i = 0; i < 12; i += 1) {
      const mission = missionFor(save, 'rook');
      assert.equal(mission.hard, 2);
      save = endMission(save, 'rook');
      if (!little) assert.ok(puzzleFor(save, { kind: 'mate', n: 5 + i }));
    }
  }
  const lost = endBattle({ ...emptyLand(), done: { rook: 4 } }, 'rook', 2, true);
  assert.equal(doneOn(lost, 'rook'), 4, 'a battle that is lost can be played again');
  let castle = emptyLand();
  const tours = new Set();
  for (let i = 0; i < 6; i += 1) {
    tours.add(tourOf(castle));
    castle = endBattle(castle, 'castle', 1, true);
  }
  assert.equal(tours.size, 6);
  assert.equal(castle.battle.level, 1, 'Askia never meets the clever dinosaur');
});

test('what he learned before comes with him, and the old saves are only read', () => {
  const moves = [
      { from: 'd2', to: 'd4' },
      { from: 'd7', to: 'd5' },
    ],
    table = JSON.stringify({ v: 1, stars: { rook: 3, bishop: 1 }, chess: { level: 1, run: 1, moves, rival: 'friend' } }),
    old = JSON.stringify({ version: 1, match: { humanColor: 'white', history: moves, result: null } });
  const box = shelf({ amari_games_table_v1: table, amari_chess_game_v1: old }),
    land = readLand('amari', box);
  assert.deepEqual(land.done, { rook: 3, bishop: 1 });
  assert.deepEqual(land.chess, { level: 1, run: 1, moves, rival: 'friend' });
  assert.equal(box.all.size, 2);
  assert.equal(box.all.get('amari_games_table_v1'), table);
  assert.deepEqual(readLand('amari', shelf({ amari_chess_game_v1: old })).chess.moves, moves);
  assert.ok(writeLand('amari', endMission(land, 'bishop'), box));
  assert.equal(readLand('amari', box).done.bishop, 2);
  for (const bad of [
    '',
    'x',
    '{}',
    '[]',
    '{"v":1}',
    '{"v":1,"done":{"rook":-1,"cat":3},"chess":{"level":9,"moves":[{"from":"e2","to":"e9"}]}}',
  ])
    assert.deepEqual(readLand('askia', shelf({ askia_chess_land_v1: bad })), emptyLand(), bad);
  assert.equal(mendLand(null), null);
  const two = endChess({ ...land, chess: { ...land.chess, moves } }, 1);
  assert.deepEqual(two.chess, { level: 1, run: 1, moves: [], rival: 'friend' }, 'a game with his brother changes nothing');
});

test('no island stands on another one, whatever the screen', () => {
  for (const n of [7, 8])
    for (const shape of ['long', 'wide', 'square', 'tall']) {
      const places = mapPlaces(n, shape);
      assert.equal(places.length, n);
      places.forEach(([x, , z], i) =>
        places.slice(i + 1).forEach(([a, , b], j) => {
          const need = i + 1 + j === n - 1 ? 2.6 : 2.2;
          assert.ok(Math.hypot(x - a, z - b) >= need, `${shape} ${n}: ${i} and ${i + 1 + j}`);
        }),
      );
    }
});

test('the lines are short', () => {
  assert.equal(new Set(CHESS_LINES).size, CHESS_LINES.length);
  CHESS_LINES.forEach((line) => assert.ok(line.split(' ').length <= 16, line));
});

test('a finger on a head means that piece, and a finger on the dot means the dot', () => {
  const own = (i) => i === 12;
  assert.equal(chosen({ cell: 7, piece: 12, off: 0.45 }, [7, 13], own), null, 'the crown in front of square 7');
  assert.equal(chosen({ cell: 7, piece: 12, off: 0.1 }, [7, 13], own), 7, 'right on the dot');
  assert.equal(chosen({ cell: 7, piece: null, off: 0.6 }, [7, 13], own), 7);
  assert.equal(chosen({ cell: 8, piece: 13, off: 0.45 }, [8, 13], own), 13, 'the head of somebody he can take');
  assert.equal(chosen({ cell: 3, piece: 13, off: 0.1 }, [13], own), 13);
  assert.equal(chosen({ cell: 3, piece: null, off: 0 }, [13], own), null);
});
