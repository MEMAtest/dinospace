import { useCallback, useEffect, useRef, useState } from 'react';
import { rewardClaimToken } from '../../../data/playerRewards.js';
import { gridGame } from './gridGame.js';
import { rowGame } from './rowGame.js';
import { justOpened, keepNow, readLands, writeLands } from './landPlan.js';
import { LANDS, STARS } from './tableLands.js';
import { readTable, writeTable } from './tablePlan.js';
import { SAY } from './tableWords.js';

const MAKE = { row: rowGame, grid: gridGame },
  CLEAR = { owl: null, end: false, turn: 0, tray: null, left: [], how: null, opened: null };

// Which board he plays on, and what the buttons around it show. Each game keeps its own rules.
// `kind` is the picture on the shelf that he touched: sudoku or tictactoe.
export function useTable({ kind, mode, playerId, little, land, world, ready, talk, playSfx, onCelebrate, onGameEvent }) {
  const [ui, setUi] = useState({ open: null, round: 0, rival: 'dino', faces: [], stars: LANDS.map(() => 0), ...CLEAR }),
    save = useRef(null),
    lands = useRef(null),
    ended = useRef(false),
    games = useRef({}),
    playing = useRef(null),
    before = useRef(0),
    pictures = useRef(new Map()),
    out = useRef({});
  const { say, soon, stop } = talk;
  useEffect(() => {
    out.current = { playSfx, onCelebrate, onGameEvent, mode };
  });
  useEffect(() => {
    if (!ready) return undefined;
    save.current = readTable(playerId, little);
    lands.current = readLands(playerId);
    const made = {},
      side = kind === 'sudoku' ? 'grid' : 'row',
      show = () => setUi((was) => ({ ...was, stars: lands.current[side].stars }));
    queueMicrotask(show);
    const ctx = {
      playerId,
      little,
      land: LANDS[land],
      world: () => world.current,
      mode: () => out.current.mode,
      over: () => ended.current,
      save: () => save.current,
      store(next) {
        save.current = next;
        writeTable(playerId, next);
      },
      lands: () => lands.current,
      keep(next) {
        lands.current = next;
        writeLands(playerId, next);
      },
      say,
      soon,
      sfx: (name) => out.current.playSfx?.(name),
      ui(patch) {
        if ('end' in patch) ended.current = patch.end;
        setUi((was) => ({ ...was, ...patch }));
      },
      picture(kind) {
        if (!pictures.current.has(kind)) pictures.current.set(kind, world.current.picture(kind));
        return pictures.current.get(kind);
      },
      done(good) {
        const { games: n } = save.current,
          mine = lands.current[side],
          star = mine.stars[land] > before.current;
        before.current = mine.stars[land];
        show();
        if (star && mine.stars[land] === STARS) {
          const all = mine.stars.every((one) => one >= STARS);
          setUi((was) => ({ ...was, opened: justOpened(mine) }));
          if (all || justOpened(mine) !== null) soon(2600, () => say(all ? SAY.all : SAY.open));
        }
        out.current.onGameEvent?.(kind, 'answer_correct', { firstAttempt: good, correct: true });
        out.current.onGameEvent?.(kind, 'round_completed', { level: n });
        if (n % 2 === 0)
          out.current.onCelebrate?.('Good game!', 1, 0, kind, {
            quiet: true,
            rewardToken: rewardClaimToken(kind, `table-${n}`),
          });
      },
    };
    before.current = lands.current[side].stars[land];
    world.current.ids.forEach((id) => (made[id] = MAKE[id](ctx)));
    games.current = made;
    const shown = pictures.current;
    return () => {
      Object.values(made).forEach((one) => one.dispose?.());
      games.current = {};
      shown.clear();
    };
  }, [kind, land, little, playerId, ready, say, soon, world]);

  const open = useCallback(
    (id) => {
      stop();
      playing.current?.leave?.();
      playing.current = games.current[id];
      world.current.open(id, save.current.rival);
      setUi((was) => ({ ...was, ...CLEAR, open: id, round: was.round + 1 }));
      playing.current.enter();
    },
    [stop, world],
  );
  // The first page: the board stands behind it, and nobody plays.
  const peek = useCallback(
    (id) => {
      stop();
      const game = games.current[id];
      playing.current = null;
      world.current.open(id, save.current.rival);
      game.peek();
      setUi((was) => ({ ...was, ...CLEAR, open: null, waits: game.waits(), round: was.round + 1 }));
    },
    [stop, world],
  );
  // `rival` sits opposite. `fresh`: what he left half way goes away.
  const prepare = useCallback(
    ({ rival, fresh }) => {
      const side = kind === 'sudoku' ? 'grid' : 'row';
      if (rival) {
        save.current = { ...save.current, rival };
        writeTable(playerId, save.current);
        world.current.against(rival);
      }
      if (fresh) {
        lands.current = keepNow(lands.current, side, null);
        writeLands(playerId, lands.current);
      }
    },
    [kind, playerId, world],
  );
  const act = useCallback((name, ...rest) => playing.current?.[name]?.(...rest), []);
  const next = useCallback(() => {
    stop();
    out.current.playSfx?.('success');
    setUi((was) => ({ ...was, end: false, how: null, round: was.round + 1 }));
    act('next');
  }, [act, stop]);
  const ask = useCallback(() => act('ask'), [act]);
  return { ui, open, peek, prepare, act, next, ask };
}
