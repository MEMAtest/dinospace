import { useLayoutEffect, useRef } from 'react';

// Nothing is ever pressed by accident. When the screen changes, a button can appear
// under a finger that is already tapping, or under the second tap of a double tap.
// A press only counts when the button was there when the finger came down, and
// not in the first moments of a new screen.
// `fresh` guards the very first moments too, for a screen that replaces another inside one game.
export function useSteadyTaps(scene, settle = 600, fresh = false) {
  const since = useRef(-Infinity), pressed = useRef(null), first = useRef(!fresh);
  useLayoutEffect(() => { if (first.current) { first.current = false; return; } since.current = performance.now(); }, [scene]);
  return {
    onPointerDownCapture: (event) => { pressed.current = event.target.closest('button'); },
    onClickCapture: (event) => {
      const early = performance.now() - since.current < settle, other = event.detail > 0 && event.target.closest('button') !== pressed.current;
      if (early || other) { event.preventDefault(); event.stopPropagation(); }
    },
  };
}
