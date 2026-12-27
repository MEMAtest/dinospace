import { useRef, useState } from 'react';

const LIFT = 36; // how far up a thing must be dragged to count

// Things in a tray that can be tapped, or dragged up into the picture.
export function useLift(press) {
  const [drag, setDrag] = useState(null),
    from = useRef(null),
    dragged = useRef(false);
  const end = (event, i) => {
    const start = from.current;
    if (!start || start.id !== event.pointerId) return;
    from.current = null;
    setDrag(null);
    dragged.current = Math.hypot(event.clientX - start.x, event.clientY - start.y) > LIFT;
    // A drag up into the picture. A tap is left to the button itself.
    if (event.type === 'pointerup' && start.y - event.clientY > LIFT) press(i);
  };
  return (i) => ({
    style: drag?.i === i ? { translate: `${drag.x}px ${drag.y}px`, zIndex: 5 } : undefined,
    onPointerDown: (event) => {
      if (from.current) return;
      dragged.current = false;
      from.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
      event.currentTarget.setPointerCapture?.(event.pointerId);
    },
    onPointerMove: (event) => {
      const start = from.current;
      if (start?.id === event.pointerId) setDrag({ i, x: event.clientX - start.x, y: Math.min(12, event.clientY - start.y) });
    },
    onPointerUp: (event) => end(event, i),
    onPointerCancel: (event) => end(event, i),
    onLostPointerCapture: (event) => end(event, i),
    onClick: (event) => {
      // After a drag the browser sends a click too; that one is not another press.
      if (event.detail > 0 && dragged.current) dragged.current = false;
      else press(i);
    },
  });
}
