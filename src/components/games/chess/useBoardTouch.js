import { useEffect, useRef } from 'react';

// Fingers on the chess board. A tap points at a square; a finger that goes down on a piece and moves carries it along.
// Only one finger at a time, nothing in the first moments of a new screen, and a finger that is lost lets go.
const SETTLE = 450,
  SLIDE = 14, // so far a finger may slip and it is still a tap
  LONGEST = 1300;
export function useBoardTouch(scene, { onTap, onLift, onCarry, onDrop }) {
  const finger = useRef(null),
    since = useRef(-Infinity),
    first = useRef(true),
    act = useRef({});
  useEffect(() => {
    act.current = { onTap, onLift, onCarry, onDrop };
  });
  useEffect(() => {
    if (finger.current?.held != null) act.current.onDrop?.(finger.current.held, null);
    finger.current = null;
    if (first.current) first.current = false;
    else since.current = performance.now();
  }, [scene]);
  const lost = (event) => {
    const one = finger.current;
    if (one?.id !== event.pointerId) return;
    finger.current = null;
    if (one.held != null) act.current.onDrop(one.held, null);
  };
  return {
    onPointerDown(event) {
      if (finger.current || event.target.closest('button') || event.button > 0) return;
      if (performance.now() - since.current < SETTLE) return;
      finger.current = { id: event.pointerId, x: event.clientX, y: event.clientY, t: event.timeStamp, held: null, moved: false };
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // The finger is gone already.
      }
    },
    onPointerMove(event) {
      const one = finger.current;
      if (one?.id !== event.pointerId) return;
      if (!one.moved && Math.hypot(event.clientX - one.x, event.clientY - one.y) > SLIDE) {
        one.moved = true;
        one.held = act.current.onLift(one.x, one.y) ?? null;
      }
      if (one.held != null) act.current.onCarry(one.held, event.clientX, event.clientY);
    },
    onPointerUp(event) {
      const one = finger.current;
      if (one?.id !== event.pointerId) return;
      finger.current = null;
      if (one.held != null) act.current.onDrop(one.held, { x: event.clientX, y: event.clientY });
      // A slide that carried nothing is still a tap when it was a short one: small hands slip.
      else if (event.timeStamp - one.t < LONGEST && Math.hypot(event.clientX - one.x, event.clientY - one.y) < 44)
        act.current.onTap(one.x, one.y);
    },
    onPointerCancel: lost,
    onLostPointerCapture: lost,
  };
}
