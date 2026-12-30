import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  allNotes,
  answerOf,
  finishGame,
  followTip,
  isDone,
  keepGame,
  newGame,
  nudgeFor,
  putNote,
  putNumber,
  readBig,
  rubOut,
  takeBack,
  tipFor,
  writeBig,
} from './sudokuPlan.js';

// One game of the big Sudoku. `help`: the owl shows where to look, and says at once when a number is wrong.
export function useSudoku({ playerId, level, help, playSfx }) {
  const [game, setGame] = useState(() => readBig(playerId).games[level] ?? newGame(level)),
    [at, setAt] = useState(null),
    [noting, setNoting] = useState(false),
    [tip, setTip] = useState(null), // the step that she explains
    [end, setEnd] = useState(null);
  const [secs, setSecs] = useState(game.secs),
    { given, cells, gone } = game,
    answer = useMemo(() => answerOf({ given }), [given]);
  const act = useCallback(
    (next, sound = 'tap') => {
      if (next === game || end) return;
      playSfx?.(sound);
      setTip(null);
      if (isDone(next, answer)) {
        const { save, record } = finishGame(readBig(playerId), { level, secs });
        writeBig(playerId, save);
        setGame(next);
        setAt(null);
        setEnd({ secs, record, best: save.best[level], done: save.done[level] });
        playSfx?.('levelup-big');
        return;
      }
      setGame(next);
    },
    [answer, end, game, level, playSfx, playerId, secs],
  );
  // Kept after every move, and now and then for the clock.
  const kept = Math.floor(secs / 10) * 10;
  useEffect(() => {
    if (!end) writeBig(playerId, keepGame(readBig(playerId), level, { ...game, secs: kept }));
  }, [end, game, kept, level, playerId]);
  // And the very last second of it when he goes away.
  const latest = useRef(null);
  useEffect(() => {
    latest.current = end ? null : { ...game, secs };
  });
  useEffect(() => {
    const keep = () => {
      if (latest.current) writeBig(playerId, keepGame(readBig(playerId), level, latest.current));
    };
    window.addEventListener('pagehide', keep);
    document.addEventListener('visibilitychange', keep);
    return () => {
      window.removeEventListener('pagehide', keep);
      document.removeEventListener('visibilitychange', keep);
      keep();
    };
  }, [level, playerId]);
  useEffect(() => {
    if (end) return undefined;
    const timer = setInterval(() => {
      if (document.hidden || document.querySelector('[role="dialog"][aria-modal="true"]')) return;
      setSecs((was) => was + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [end]);
  const soft = useMemo(() => (help && !end ? tipFor({ cells, gone }, answer) : null), [answer, cells, end, gone, help]);
  return {
    game,
    secs,
    answer,
    at,
    noting,
    tip,
    end,
    nudge: nudgeFor(soft),
    soft,
    pick: setAt,
    flip: () => {
      playSfx?.('tap');
      setNoting((was) => !was);
    },
    number(n) {
      if (at === null || game.given[at]) return;
      if (noting && !game.cells[at]) act(putNote(game, at, n));
      else {
        const next = putNumber(game, at, n, answer),
          bad = help && next.cells[at] && next.cells[at] !== answer[at];
        act(next, bad ? 'oops' : 'clank');
      }
    },
    erase: () => act(rubOut(game, at)),
    undo: () => act(takeBack(game), 'whoosh'),
    fill: () => act(allNotes(game)),
    hint() {
      if (end) return;
      playSfx?.('pop');
      const next = tipFor(game, answer);
      setTip(next);
      setAt(next?.at[0] ?? null);
    },
    follow: () => tip && act(followTip(game, tip, answer), 'success'),
    shut: () => setTip(null),
    again() {
      setGame(newGame(level));
      setSecs(0);
      setAt(null);
      setTip(null);
      setNoting(false);
      setEnd(null);
    },
  };
}
