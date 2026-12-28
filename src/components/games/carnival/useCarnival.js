import { useCallback, useEffect, useRef, useState } from 'react';
import { createMusicSound } from '../tunes/sound.js';
import { carnivalGame, showStart } from './carnivalGame.js';

// Joins the game to the screen: `ui` is what the buttons show, `act` does something,
// `heard` takes what the street tells.
export function useCarnival({ playerId, big, world, ready, talk, soundOn, playSfx, onCelebrate, onGameEvent }) {
  const [ui, setUi] = useState(showStart),
    game = useRef(null),
    music = useRef(null),
    out = useRef({});
  useEffect(() => {
    out.current = { playSfx, onCelebrate, onGameEvent };
  });
  useEffect(() => {
    const made = createMusicSound({ on: true });
    music.current = made;
    const wake = () => made.wake(),
      hide = () => (document.hidden ? made.sleep() : null);
    window.addEventListener('pointerdown', wake);
    window.addEventListener('keydown', wake);
    document.addEventListener('visibilitychange', hide);
    return () => {
      window.removeEventListener('pointerdown', wake);
      window.removeEventListener('keydown', wake);
      document.removeEventListener('visibilitychange', hide);
      made.dispose();
      music.current = null;
    };
  }, []);
  useEffect(() => music.current?.setOn(soundOn), [soundOn]);
  const { say, soon, stop } = talk;
  useEffect(() => {
    if (!ready) return undefined;
    game.current = carnivalGame({ playerId, big, world: world.current, talk: { say, soon, stop }, music, out, show: setUi });
    return () => {
      game.current = null;
    };
  }, [big, playerId, ready, say, soon, stop, world]);
  const act = useCallback((name, ...rest) => game.current?.[name](...rest), []);
  const heard = useCallback((...what) => game.current?.heard(...what), []);
  return { ui, act, heard };
}
