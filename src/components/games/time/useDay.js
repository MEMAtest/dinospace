import { useCallback, useEffect, useRef, useState } from 'react';
import { dayGame, dayStart } from './dayGame.js';

// Joins the game to the screen: `ui` is what the clock and the buttons show, `act` does something.
export function useDay({ playerId, little, world, ready, talk, playSfx, onCelebrate, onGameEvent }) {
  const [ui, setUi] = useState(dayStart),
    game = useRef(null),
    out = useRef({});
  useEffect(() => {
    out.current = { playSfx, onCelebrate, onGameEvent };
  });
  const { say, then, soon, stop } = talk;
  useEffect(() => {
    if (!ready) return undefined;
    const made = dayGame({ playerId, little, world: world.current, talk: { say, then, soon, stop }, out, show: setUi });
    game.current = made;
    return () => {
      made.halt();
      game.current = null;
    };
  }, [little, playerId, ready, say, then, soon, stop, world]);
  const act = useCallback((name, ...rest) => game.current?.[name](...rest), []);
  return { ui, act };
}
