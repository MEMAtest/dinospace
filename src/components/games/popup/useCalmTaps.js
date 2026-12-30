import { useLayoutEffect, useRef } from 'react';

// He taps the same spot again and again while a page turns, and suddenly a choice stands under his finger.
// Such a row of taps never chooses anything: he first has to stop for a moment, or tap somewhere else.
export function useCalmTaps(scene, pause = 1000, near = 80) {
  const last = useRef({ t: -Infinity, x: 0, y: 0 }),
    calm = useRef(true);
  useLayoutEffect(() => {
    calm.current = false;
  }, [scene]);
  return {
    down: ({ clientX: x, clientY: y }) => {
      const t = performance.now(),
        was = last.current;
      if (t - was.t >= pause || Math.hypot(x - was.x, y - was.y) > near) calm.current = true;
      last.current = { t, x, y };
    },
    // `detail` is 0 when it was a key on the keyboard.
    ok: (event) => calm.current || event.detail === 0,
  };
}
