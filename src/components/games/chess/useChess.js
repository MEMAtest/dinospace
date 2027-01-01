import { useCallback, useEffect, useRef, useState } from 'react';
import { luckOf } from '../../../data/luck.js';
import { rewardClaimToken } from '../../../data/playerRewards.js';
import { readModes, writeMode } from '../gamestable/playModes.js';
import { battleGame } from './battle.js';
import { chessGame, layGame } from './chessGame.js';
import { crowned, doneOn, islandsFor, missionFor, nextIsland, readLand, writeLand } from './chessPlan.js';
import { MENU, SAY } from './chessWords.js';
import { puzzleGame } from './puzzle.js';
import { questGame } from './quest.js';

const CLEAR = { end: false, how: null, turn: 0, back: false, goal: null, owl: null, thinking: false, lost: null, said: null };
const view = (save, little) => ({
  done: Object.fromEntries(islandsFor(little).map((id) => [id, doneOn(save, id)])),
  next: nextIsland(save, little),
});

// Where he is: on the first page ('menu'), on the map (null), on the board of an island, or in a whole game ('real').
// Each kind of mission keeps its own rules.
export function useChess({ playerId, little, world, ready, talk, playSfx, onCelebrate, onGameEvent }) {
  const [ui, setUi] = useState({ open: 'menu', round: 0, done: {}, next: null, n: 0, ...CLEAR }),
    [mode, setMode] = useState(() => readModes(playerId, little).chess),
    [resume, setResume] = useState(false),
    save = useRef(null),
    playing = useRef(null),
    out = useRef({});
  const { say, soon, stop } = talk;
  useEffect(() => {
    out.current = { playSfx, onCelebrate, onGameEvent };
  });
  const crowns = useCallback(() => islandsFor(little).filter((id) => id !== 'castle' && crowned(save.current, id)), [little]);
  const leave = useCallback(() => {
    playing.current?.leave?.();
    playing.current?.dispose?.();
    playing.current = null;
  }, []);
  // A game that he began with somebody waits for him.
  const waiting = useCallback(({ who }) => {
    const { chess } = save.current;
    return chess.moves.length > 0 && chess.rival === who;
  }, []);
  const menu = useCallback(
    (now, hello = true) => {
      stop();
      leave();
      world.current.play('menu', 'dino', now.look);
      layGame(world.current, waiting(now) ? save.current.chess.moves : []);
      setResume(waiting(now));
      setUi((was) => ({ ...was, ...CLEAR, open: 'menu', round: was.round + 1 }));
      if (hello) say(MENU.chess);
    },
    [leave, say, stop, waiting, world],
  );
  const choose = useCallback(
    (change) => {
      out.current.playSfx?.('tap');
      const now = writeMode(playerId, little, 'chess', change);
      setMode(now);
      setResume(waiting(now));
      if (change.look) world.current.play('menu', 'dino', now.look);
      if (change.who || change.look) layGame(world.current, waiting(now) ? save.current.chess.moves : []);
      if (change.who) say(MENU[change.who]);
      else if (change.level !== undefined) say(MENU.levels[change.level]);
    },
    [little, playerId, say, waiting, world],
  );
  const map = useCallback(
    (first = false) => {
      stop();
      leave();
      const now = view(save.current, little);
      world.current.map(now.next, crowns());
      setUi((was) => ({ ...was, ...CLEAR, ...now, open: null, round: was.round + 1 }));
      if (first) say(SAY.map);
      else say(now.next === 'castle' && save.current.games % 3 === 0 ? SAY.castle : SAY.mapNext);
    },
    [crowns, leave, little, say, stop, world],
  );
  useEffect(() => {
    if (!ready) return undefined;
    save.current = readLand(playerId);
    queueMicrotask(() => menu(readModes(playerId, little).chess));
    return leave;
  }, [leave, little, menu, playerId, ready]);

  const open = useCallback(
    (id) => {
      // The castle of the big one is the place for whole games.
      if (id === 'castle' && !little) {
        const change = writeMode(playerId, little, 'chess', { who: 'dino' });
        setMode(change);
        menu(change);
        return;
      }
      const now = readModes(playerId, little).chess;
      stop();
      leave();
      const mission =
        id === 'real'
          ? { kind: 'chess', n: 0 }
          : id === 'castle'
            ? { kind: 'battle', n: 0 }
            : missionFor(save.current, id, luckOf(playerId, 'chess'));
      const ctx = {
        playerId,
        little,
        mode: now,
        world: () => world.current,
        save: () => save.current,
        store(next) {
          save.current = next;
          writeLand(playerId, next);
        },
        say,
        soon,
        sfx: (name) => out.current.playSfx?.(name),
        ui: (patch) => setUi((was) => ({ ...was, ...patch })),
        done(good) {
          const { games: n } = save.current;
          setUi((was) => ({ ...was, ...view(save.current, little) }));
          out.current.onGameEvent?.('chess', 'answer_correct', { firstAttempt: good, correct: true });
          out.current.onGameEvent?.('chess', 'round_completed', { level: n });
          if (n % 2 === 0)
            out.current.onCelebrate?.('Good game!', 1, 0, 'chess', {
              quiet: true,
              rewardToken: rewardClaimToken('chess', `land-${n}`),
            });
        },
      };
      if (id === 'real') world.current.play('real', now.who, now.look);
      else world.current.play(mission.kind === 'battle' ? 'battle' : 'board');
      setUi((was) => ({ ...was, ...CLEAR, open: id, kind: mission.kind, n: mission.n, round: was.round + 1 }));
      const make = { battle: battleGame, chess: chessGame, check: puzzleGame, save: puzzleGame, mate: puzzleGame }[mission.kind];
      playing.current = (make ?? questGame)(ctx, id, mission);
      playing.current.enter();
    },
    [leave, little, menu, playerId, say, soon, stop, world],
  );
  // The big green button of the first page.
  const begin = useCallback(
    (fresh = false) => {
      const now = readModes(playerId, little).chess;
      out.current.playSfx?.('pop');
      if (now.who === 'learn') {
        map(true);
        return;
      }
      if (fresh || !waiting(now)) {
        save.current = { ...save.current, chess: { rival: now.who, moves: [] } };
        writeLand(playerId, save.current);
      }
      open('real');
    },
    [little, map, open, playerId, waiting],
  );
  const act = useCallback((name, ...rest) => playing.current?.[name]?.(...rest), []);
  // The green arrow: the next mission here, or back to the map when the island has its crown.
  const next = useCallback(
    (id, how) => {
      out.current.playSfx?.('pop');
      if (how === 'crown') map();
      else open(id);
    },
    [map, open],
  );
  const home = useCallback(() => menu(readModes(playerId, little).chess), [little, menu, playerId]);
  return { ui, mode, resume, choose, begin, home, map, open, act, next };
}
