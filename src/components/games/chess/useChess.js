import { useCallback, useEffect, useRef, useState } from 'react';
import { rewardClaimToken } from '../../../data/playerRewards.js';
import { battleGame } from './battle.js';
import { chessGame } from './chessGame.js';
import { crowned, doneOn, islandsFor, missionFor, nextIsland, readLand, writeLand } from './chessPlan.js';
import { SAY } from './chessWords.js';
import { puzzleGame } from './puzzle.js';
import { questGame } from './quest.js';

const CLEAR = { end: false, how: null, turn: 0, back: false, goal: null };
const view = (save, little) => ({
  done: Object.fromEntries(islandsFor(little).map((id) => [id, doneOn(save, id)])),
  next: nextIsland(save, little),
});

// Where he is: on the map, or on the board of an island. Each kind of mission keeps its own rules.
export function useChess({ playerId, little, world, ready, talk, playSfx, onCelebrate, onGameEvent }) {
  const [ui, setUi] = useState({ open: null, round: 0, rival: 'dino', done: {}, next: null, n: 0, ...CLEAR }),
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
    queueMicrotask(() => map(true));
    return leave;
  }, [leave, map, playerId, ready]);

  const open = useCallback(
    (id) => {
      stop();
      leave();
      const mission = id === 'castle' ? { kind: little ? 'battle' : 'chess', n: 0 } : missionFor(save.current, id),
        fight = mission.kind === 'battle' || mission.kind === 'chess',
        rival = mission.kind === 'chess' ? save.current.chess.rival : 'dino';
      const ctx = {
        little,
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
      world.current.play(fight, rival);
      setUi((was) => ({ ...was, ...CLEAR, open: id, kind: mission.kind, n: mission.n, rival, round: was.round + 1 }));
      const make = { battle: battleGame, chess: chessGame, check: puzzleGame, save: puzzleGame, mate: puzzleGame }[mission.kind];
      playing.current = (make ?? questGame)(ctx, id, mission);
      playing.current.enter();
    },
    [leave, little, playerId, say, soon, stop, world],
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
  return { ui, map, open, act, next };
}
