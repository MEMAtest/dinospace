import { useCallback, useEffect, useRef, useState } from 'react';
import { pipGame, pipStart } from './pipGame.js';

// Joins the game to the screen: `ui` is what the buttons show, `act` does something.
export function usePip({ playerId, little, world, ready, talk, playSfx, onCelebrate, onGameEvent }) {
  const [ui, setUi] = useState(pipStart),
    game = useRef(null),
    out = useRef({});
  useEffect(() => {
    out.current = { playSfx, onCelebrate, onGameEvent };
  });
  const { say, then, soon, stop } = talk;
  useEffect(() => {
    if (!ready) return undefined;
    game.current = pipGame({ playerId, little, world: world.current, talk: { say, then, soon, stop }, out, show: setUi });
    return () => {
      game.current = null;
    };
  }, [little, playerId, ready, say, then, soon, stop, world]);
  const act = useCallback((name, ...rest) => game.current?.[name](...rest), []);
  return { ui, act };
}
