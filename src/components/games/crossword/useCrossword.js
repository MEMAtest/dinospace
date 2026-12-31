import { useEffect, useMemo, useRef, useState } from 'react';
import {
  finishGame,
  gridOf,
  inOrder,
  isDone,
  isFull,
  keepGame,
  newGame,
  nextIn,
  nextSlot,
  putLetter,
  readWords,
  tellLetter,
  waiting,
  writeWords,
} from './crosswordPlan.js';
import { sideOf } from './gridRules.js';

// A grid and its words, worked out once.
const boards = new Map();
function boardOf(who, level, n) {
  const key = `${who}-${level}-${n}`;
  if (!boards.has(key)) {
    const grid = gridOf({ who, level, n });
    boards.set(key, { grid, slots: inOrder(grid) });
  }
  return boards.get(key);
}

// One crossword. `help`: wrong letters show at once; the little ones cannot put them down at all.
export function useCrossword({ playerId, who, level, day, help, playSfx, onWord, onWon }) {
  const [game, setGame] = useState(() => {
      const save = readWords(playerId),
        kept = waiting(save, who, level, day);
      return kept && (!day || kept.day === day) ? kept : newGame(save, who, level, { day });
    }),
    { grid, slots } = boardOf(who, level, game.n),
    [spot, setSpot] = useState(() => {
      const k = nextSlot(slots, -1, game.cells),
        { cells, way } = slots[k];
      return { at: cells.find((i) => !game.cells[i]) ?? cells[0], way };
    }),
    [checked, setChecked] = useState(false),
    [end, setEnd] = useState(null),
    [secs, setSecs] = useState(game.secs),
    { at, way } = spot;
  const now = Math.max(
      0,
      slots.findIndex((s) => s.way === way && s.cells.includes(at)),
    ),
    slot = slots[now];
  const go = (k, cells) => {
    const next = slots[k];
    setSpot({ at: next.cells.find((i) => !cells[i]) ?? next.cells[0], way: next.way });
  };

  const kept = Math.floor(secs / 10) * 10,
    latest = useRef(null);
  useEffect(() => {
    if (!end) writeWords(playerId, keepGame(readWords(playerId), who, level, { ...game, secs: kept }));
  }, [end, game, kept, level, playerId, who]);
  useEffect(() => {
    latest.current = end ? null : { ...game, secs };
  });
  useEffect(() => {
    const keep = () => {
      if (latest.current) writeWords(playerId, keepGame(readWords(playerId), who, level, latest.current));
    };
    window.addEventListener('pagehide', keep);
    document.addEventListener('visibilitychange', keep);
    return () => {
      window.removeEventListener('pagehide', keep);
      document.removeEventListener('visibilitychange', keep);
      keep();
    };
  }, [level, playerId, who]);
  useEffect(() => {
    if (end) return undefined;
    const timer = setInterval(() => {
      if (!document.hidden && !document.querySelector('[role="dialog"][aria-modal="true"]')) setSecs((was) => was + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [end]);

  // After a letter: the next square, or the next word, or the end.
  const after = (next, sound) => {
    if (next === game) return;
    setChecked(false);
    setGame(next);
    if (isDone(next, grid)) {
      const { save, record, best, done } = finishGame(readWords(playerId), { ...next, secs });
      writeWords(playerId, save);
      setEnd({ secs, record, best, done });
      playSfx?.('levelup-big');
      onWon?.(next, done);
      return;
    }
    const whole = slot.cells.every((i) => next.cells[i]),
      right = slot.cells.every((i) => next.cells[i] === grid[i]);
    if (whole && right) onWord?.(slot.word);
    playSfx?.(whole && right && (help || who === 'junior') ? 'success' : sound);
    if (whole && (who === 'junior' || !isFull(next)) && (right || !help)) go(nextSlot(slots, now, next.cells), next.cells);
    else setSpot({ at: nextIn(slot, next.cells, at), way: slot.way });
  };
  return {
    game,
    grid,
    side: sideOf(grid),
    slots,
    slot,
    now,
    at,
    secs,
    end,
    // Which letters are shown as wrong.
    wrong: useMemo(
      () => new Set(help || checked ? game.cells.flatMap((v, i) => (v && v !== grid[i] ? [i] : [])) : []),
      [checked, game.cells, grid, help],
    ),
    full: isFull(game),
    pick(i) {
      if (end || grid[i] === '.') return;
      const here = slots.filter((s) => s.cells.includes(i)),
        other = here.find((s) => s.way !== way);
      playSfx?.('tap');
      // A second tap turns to the word that crosses here.
      setSpot({ at: i, way: (i === at && other) || !here.some((s) => s.way === way) ? other.way : way });
    },
    choose(k) {
      if (end) return;
      playSfx?.('tap');
      go((k + slots.length) % slots.length, game.cells);
    },
    // Gives false when the little ones take a letter that does not belong here.
    press(ch) {
      if (end) return true;
      if (who === 'junior' && help && ch !== grid[at]) {
        playSfx?.('oops');
        setGame((was) => ({ ...was, slips: was.slips + 1 }));
        return false;
      }
      const next = putLetter(game, grid, at, ch);
      if (next === game) setSpot({ at: nextIn(slot, game.cells, at), way: slot.way });
      else after(next, help && ch !== grid[at] ? 'oops' : 'tap');
      return true;
    },
    erase() {
      if (end) return;
      const line = slot.cells,
        back = line[Math.max(0, line.indexOf(at) - 1)],
        here = game.cells[at] && !game.told.includes(at) ? at : back;
      playSfx?.('tap');
      setChecked(false);
      setGame(putLetter(game, grid, here, ''));
      setSpot({ at: here, way: slot.way });
    },
    hint() {
      if (end) return;
      const line = [at, ...slot.cells],
        i = line.find((j) => game.cells[j] !== grid[j]) ?? grid.split('').findIndex((v, j) => v !== game.cells[j]);
      if (i >= 0) after(tellLetter(game, grid, i), 'pop');
    },
    check() {
      if (end) return;
      playSfx?.('pop');
      setChecked(true);
    },
    checked,
    step(dx, dy) {
      const N = sideOf(grid),
        [x, y] = [(at % N) + dx, Math.floor(at / N) + dy],
        turn = dx ? 'across' : 'down';
      if (end) return;
      const other = slots.find((s) => s.way === turn && s.cells.includes(at));
      if (turn !== slot.way && other) setSpot({ at, way: turn });
      else if (x >= 0 && y >= 0 && x < N && y < N && grid[y * N + x] !== '.') {
        const i = y * N + x,
          has = slots.some((s) => s.way === slot.way && s.cells.includes(i));
        setSpot({ at: i, way: has ? slot.way : slot.way === 'across' ? 'down' : 'across' });
      }
    },
    again() {
      // After the one of the day he goes on with the one that is waiting.
      const save = readWords(playerId),
        next = (game.day && waiting(save, who, level)) || newGame(save, who, level);
      const list = inOrder(gridOf(next));
      setGame(next);
      setSpot({ at: list[0].cells[0], way: list[0].way });
      setSecs(next.secs);
      setChecked(false);
      setEnd(null);
    },
  };
}
