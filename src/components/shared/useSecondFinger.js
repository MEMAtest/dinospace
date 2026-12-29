import { useRef } from 'react';

// A small hand often rests on the screen while a finger of the other one taps a button. Browsers
// send no click for a second finger, so it is made here: down and up on the same button.
export function useSecondFinger() {
  const down = useRef(new Map());
  return {
    onPointerDown: (event) => {
      if (!event.isPrimary) down.current.set(event.pointerId, event.target.closest('button'));
    },
    onPointerUp: (event) => {
      const button = down.current.get(event.pointerId);
      down.current.delete(event.pointerId);
      if (button && !button.disabled && button.contains(document.elementFromPoint(event.clientX, event.clientY))) button.click();
    },
    onPointerCancel: (event) => down.current.delete(event.pointerId),
  };
}
