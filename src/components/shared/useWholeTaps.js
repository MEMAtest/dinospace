import { useEffect, useRef } from 'react';

// Taps on a 3D picture. The finger must go down and come up on the same screen, so nothing that has
// just appeared is ever chosen. A small slide is still a tap, and so is a tap made while another
// finger is resting on the screen: browsers send no click for either of those.
// A hand that rests, two palms or a pinch are not taps.
export function useWholeTaps(scene, onTap, { settle = 450, slide = 44, longest = 1300 } = {}) {
  const fingers = useRef(new Map()),
    since = useRef(-Infinity),
    first = useRef(true);
  useEffect(() => {
    fingers.current.clear();
    if (first.current) first.current = false;
    else since.current = performance.now();
  }, [scene]);
  return {
    onPointerDown: (event) => {
      if (event.target.closest('button') || event.button > 0 || performance.now() - since.current < settle) return;
      const one = { x: event.clientX, y: event.clientY, t: event.timeStamp, both: false };
      // Two fingers landing together are a pinch or a pair of palms.
      fingers.current.forEach((two) => {
        if (one.t - two.t < 250) one.both = two.both = true;
      });
      fingers.current.set(event.pointerId, one);
    },
    onPointerUp: (event) => {
      const from = fingers.current.get(event.pointerId);
      fingers.current.delete(event.pointerId);
      if (!from || from.both || event.timeStamp - from.t > longest) return;
      if (Math.hypot(event.clientX - from.x, event.clientY - from.y) < slide) onTap(from.x, from.y);
    },
    onPointerCancel: (event) => fingers.current.delete(event.pointerId),
  };
}
