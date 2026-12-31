import { useCallback, useEffect, useRef, useState } from 'react';
import { canFinish, finishStep, isWon } from './cardRules.js';
import {
  finishGame,
  followWay,
  hintFrom,
  keepGame,
  newGame,
  putCard,
  readCards,
  takeBack,
  tapCard,
  turnCards,
  waiting,
  writeCards,
} from './solitairePlan.js';
import { useSolver } from './useSolver.js';

// One game of Solitaire. `help`: when he stops for a while, a card that can move begins to shine.
export function useSolitaire({ playerId, kind, day, help, playSfx, onWon }) {
  const [game, setGame] = useState(() => {
      const kept = waiting(readCards(playerId), kind, day);
      return kept && (!day || kept.day === day) ? kept : newGame(kind, { day });
    }),
    [hint, setHint] = useState(null), // { card, to } or { turn } or { back }, and `loud` when he asked for it
    [busy, setBusy] = useState(false),
    [end, setEnd] = useState(null),
    [running, setRunning] = useState(false),
    [secs, setSecs] = useState(game.secs),
    solve = useSolver(),
    way = useRef(null),
    asks = useRef(0),
    { table } = game;
  const act = useCallback(
    (next, sound = 'tap') => {
      if (next === game || end) return false;
      asks.current += 1;
      setBusy(false);
      setHint(null);
      way.current = followWay(way.current, game.table, next.table);
      setGame(next);
      if (isWon(kind, next.table)) {
        const { save, record } = finishGame(readCards(playerId), { kind, secs, day: next.day });
        writeCards(playerId, save);
        setRunning(false);
        setEnd({ secs, moves: next.moves, record, best: save.best[kind], done: save.done[kind] });
        playSfx?.('levelup-big');
        onWon?.(next);
      } else playSfx?.(sound);
      return true;
    },
    [end, game, kind, onWon, playSfx, playerId, secs],
  );
  // Kept after every move, now and then for the clock, and at the very last when he goes away.
  const kept = Math.floor(secs / 10) * 10,
    latest = useRef(null);
  useEffect(() => {
    if (!end) writeCards(playerId, keepGame(readCards(playerId), kind, { ...game, secs: kept }));
  }, [end, game, kept, kind, playerId]);
  useEffect(() => {
    latest.current = end ? null : { ...game, secs };
  });
  useEffect(() => {
    const keep = () => {
      if (latest.current) writeCards(playerId, keepGame(readCards(playerId), kind, latest.current));
    };
    window.addEventListener('pagehide', keep);
    document.addEventListener('visibilitychange', keep);
    return () => {
      window.removeEventListener('pagehide', keep);
      document.removeEventListener('visibilitychange', keep);
      keep();
    };
  }, [kind, playerId]);
  useEffect(() => {
    if (end) return undefined;
    const timer = setInterval(() => {
      if (!document.hidden && !document.querySelector('[role="dialog"][aria-modal="true"]')) setSecs((was) => was + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [end]);

  const look = useCallback(
    async (loud) => {
      const mine = (asks.current += 1);
      if (!way.current?.length) {
        if (loud) setBusy(true);
        const steps = await solve(kind, table);
        if (asks.current !== mine) return;
        way.current = steps;
        setBusy(false);
      }
      setHint({ ...hintFrom(game, way.current), loud });
      if (loud) setGame((was) => (was === game ? { ...was, tips: was.tips + 1 } : was));
    },
    [game, kind, solve, table],
  );
  useEffect(() => {
    if (!help || end || running || hint) return undefined;
    const timer = setTimeout(() => look(false), 9000);
    return () => clearTimeout(timer);
  }, [end, help, hint, look, running]);

  // The rest is only laying down. He pressed the button for it.
  useEffect(() => {
    if (!running || end) return undefined;
    const timer = setTimeout(() => {
      const next = finishStep(kind, table);
      if (next) act({ ...game, table: next, moves: game.moves + 1, past: [...game.past, table].slice(-120) }, 'tap');
      else setRunning(false);
    }, 95);
    return () => clearTimeout(timer);
  }, [act, end, game, kind, running, table]);

  return {
    game,
    secs,
    hint,
    busy,
    end,
    running,
    ready: !end && !running && canFinish(kind, table),
    put: (card, to) => !running && act(putCard(game, card, to), to === 'home' ? 'pop' : 'tap'),
    // A tap on the card that shines does what the light shows.
    tap(card) {
      if (running) return false;
      if (hint?.card === card) return act(putCard(game, card, hint.to), hint.to === 'home' ? 'pop' : 'tap');
      return act(tapCard(game, card), 'pop');
    },
    turn: () => !running && act(turnCards(game), table.stock.length ? 'tap' : 'whoosh'),
    undo: () => !running && act(takeBack(game), 'whoosh'),
    ask() {
      if (end || running || busy) return;
      playSfx?.('pop');
      look(true);
    },
    shut: () => setHint(null),
    finish: () => setRunning(true),
    again() {
      // After the cards of the day he goes on with the game that is waiting.
      const next = (game.day && waiting(readCards(playerId), kind)) || newGame(kind);
      way.current = null;
      setGame(next);
      setSecs(next.secs);
      setHint(null);
      setEnd(null);
    },
  };
}
