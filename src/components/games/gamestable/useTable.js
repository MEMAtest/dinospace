import { useCallback, useEffect, useRef, useState } from 'react';
import { rewardClaimToken } from '../../../data/playerRewards.js';
import { chessGame } from './chessGame.js';
import { gridGame } from './gridGame.js';
import { rowGame } from './rowGame.js';
import { starGame } from './starGame.js';
import { readTable, writeTable } from './tablePlan.js';

const MAKE = { row: rowGame, grid: gridGame, stars: starGame, chess: chessGame },
  CLEAR = { end: false, turn: 0, tray: null, shelf: null, left: [], known: {}, piece: null, back: false, how: null };

// Which board he plays on, and what the buttons around it show. Each game keeps its own rules.
// `kind` is the picture on the shelf that he touched: chess, sudoku or tictactoe.
export function useTable({ kind, playerId, little, world, ready, talk, playSfx, onCelebrate, onGameEvent }) {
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
        out.current.onGameEvent?.(kind, 'answer_correct', { firstAttempt: good, correct: true });
        out.current.onGameEvent?.(kind, 'round_completed', { level: n });
        if (n % 2 === 0)
          out.current.onCelebrate?.('Good game!', 1, 0, kind, {
            quiet: true,
            rewardToken: rewardClaimToken(kind, `table-${n}`),
          });
      },
    };
    world.current.ids.forEach((id) => (made[id] = MAKE[id](ctx)));
    games.current = made;
    const shown = pictures.current;
    return () => {
      Object.values(made).forEach((one) => one.dispose?.());
      games.current = {};
      shown.clear();
    };
  }, [kind, little, playerId, ready, say, soon, world]);

  const open = useCallback(
    (id) => {
      stop();
      playing.current?.leave?.();
      playing.current = games.current[id];
      const { rival, chess } = save.current;
      world.current.open(id, id === 'chess' ? chess.rival : rival);
      setUi((was) => ({ ...was, ...CLEAR, open: id, round: was.round + 1 }));
      playing.current.enter();
    },
    [stop, world],
  );
  const act = useCallback((name, ...rest) => playing.current?.[name]?.(...rest), []);
  const next = useCallback(() => {
    stop();
    out.current.playSfx?.('success');
    setUi((was) => ({ ...was, end: false, how: null, round: was.round + 1 }));
    act('next');
  }, [act, stop]);
  const ask = useCallback(() => act('ask'), [act]);
  return { ui, open, act, next, ask };
}
