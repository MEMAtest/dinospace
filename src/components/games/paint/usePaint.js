import { useCallback, useEffect, useRef, useState } from 'react';
import { paintGame, paintStart } from './paintGame.js';

// Joins the game to the screen: `ui` is what there is to see, `act` does something, `heard` takes what the shop tells.
export function usePaint({ playerId, big, world, ready, talk, playSfx, onCelebrate, onGameEvent }) {
  const [ui, setUi] = useState(paintStart),
    game = useRef(null),
    out = useRef({});
  useEffect(() => {
    out.current = { playSfx, onCelebrate, onGameEvent };
  });
  const { say, soon, stop } = talk;
  useEffect(() => {
    if (!ready) return undefined;
    game.current = paintGame({ playerId, big, world: world.current, talk: { say, soon, stop }, out, show: setUi });
    return () => {
      game.current = null;
    };
  }, [big, playerId, ready, say, soon, stop, world]);
  const act = useCallback((name, ...rest) => game.current?.[name](...rest), []);
  const heard = useCallback((...what) => game.current?.heard(...what), []);
  return { ui, act, heard };
}
