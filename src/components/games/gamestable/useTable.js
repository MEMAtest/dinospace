import { useCallback, useEffect, useRef, useState } from 'react';
import { rewardClaimToken } from '../../../data/playerRewards.js';
import { chessGame } from './chessGame.js';
import { gridGame } from './gridGame.js';
import { rowGame } from './rowGame.js';
import { starGame } from './starGame.js';
import { readTable, writeTable } from './tablePlan.js';
import { SAY } from './tableWords.js';

const GAME = 'gamestable',
  MAKE = { row: rowGame, grid: gridGame, stars: starGame, chess: chessGame },
  CLEAR = { end: false, turn: 0, tray: null, shelf: null, left: [], known: {}, piece: null, back: false, how: null };

// Which board he plays on, and what the buttons around it show. Each game keeps its own rules.
export function useTable({ playerId, little, world, ready, talk, playSfx, onCelebrate, onGameEvent }) {
  const [ui, setUi] = useState({ open: null, round: 0, rival: 'dino', ...CLEAR }),
    save = useRef(null),
    games = useRef({}),
    playing = useRef(null),
    pictures = useRef(new Map()),
    out = useRef({});
  const { say, soon, stop } = talk;
  useEffect(() => {
    out.current = { playSfx, onCelebrate, onGameEvent };
  });
  useEffect(() => {
    if (!ready) return undefined;
    save.current = readTable(playerId, little);
    const made = {};
    const ctx = {
      little,
      world: () => world.current,
      save: () => save.current,
      store(next) {
        save.current = next;
        writeTable(playerId, next);
      },
      say,
      soon,
      sfx: (name) => out.current.playSfx?.(name),
      ui: (patch) => setUi((was) => ({ ...was, ...patch })),
      picture(kind) {
        if (!pictures.current.has(kind)) pictures.current.set(kind, world.current.picture(kind));
        return pictures.current.get(kind);
      },
      done(good) {
        const { games: n } = save.current;
        out.current.onGameEvent?.(GAME, 'answer_correct', { firstAttempt: good, correct: true });
        out.current.onGameEvent?.(GAME, 'round_completed', { level: n });
        if (n % 2 === 0)
          out.current.onCelebrate?.('Good game!', 1, 0, GAME, {
            quiet: true,
            rewardToken: rewardClaimToken(GAME, `game-${n}`),
          });
      },
    };
    Object.entries(MAKE).forEach(([id, make]) => (made[id] = make(ctx)));
    games.current = made;
    const shown = pictures.current;
    say(SAY.hello);
    // The boards on the table show what is on them, so that he sees what each game is.
    world.current.ids.forEach((id) => preview(world.current, id));
    return () => {
      Object.values(made).forEach((one) => one.dispose?.());
      games.current = {};
      shown.clear();
    };
  }, [little, playerId, ready, say, soon, world]);

  const open = useCallback(
    (id) => {
      stop();
      playing.current?.leave?.();
      playing.current = games.current[id];
      out.current.playSfx?.('pop');
      const { rival, chess } = save.current;
      world.current.open(id, id === 'chess' ? chess.rival : rival);
      setUi((was) => ({ ...was, ...CLEAR, open: id, round: was.round + 1 }));
      playing.current.enter();
    },
    [stop, world],
  );
  const close = useCallback(() => {
    stop();
    playing.current?.leave?.();
    playing.current = null;
    out.current.playSfx?.('tap');
    world.current.open(null);
    world.current.ids.forEach((id) => preview(world.current, id));
    setUi((was) => ({ ...was, ...CLEAR, open: null, round: was.round + 1 }));
    say(SAY.hello);
  }, [say, stop, world]);
  const act = useCallback((name, ...rest) => playing.current?.[name]?.(...rest), []);
  const next = useCallback(() => {
    stop();
    out.current.playSfx?.('success');
    setUi((was) => ({ ...was, end: false, how: null, round: was.round + 1 }));
    act('next');
  }, [act, stop]);
  const ask = useCallback(() => (playing.current ? act('ask') : say(SAY.hello)), [act, say]);
  return { ui, open, close, act, next, ask };
}

// What stands on a board while nobody plays on it.
const CHESS_START = [...'rnbqkbnr']
  .map((one) => `b${one}`)
  .concat(
    Array(8).fill('bp'),
    Array(32).fill(null),
    Array(8).fill('wp'),
    [...'rnbqkbnr'].map((one) => `w${one}`),
  );
function preview(world, id) {
  const board = world.board(id),
    a = 'dino',
    b = 'rocket',
    o = null,
    s = 'star';
  board.light([]);
  if (id === 'row') {
    board.lay(3);
    board.show([a, o, b, o, a, b, o, o, a], { quick: true });
  }
  if (id === 'grid') {
    board.lay(4, { wide: 2, tall: 2 });
    const [d, r, f, h] = ['toy-duck', 'toy-rocket', 'toy-frog', 'toy-heart'];
    board.show([d, r, f, h, f, h, d, r, r, d, h, f, h, f, r, d], { quick: true });
  }
  if (id === 'stars') {
    board.lay(4);
    board.show([o, s, o, s, o, o, o, o, o, 'wn', o, o, o, o, o, s], { quick: true });
  }
  if (id === 'chess') {
    board.lay(8);
    board.show(CHESS_START, { quick: true });
  }
}
