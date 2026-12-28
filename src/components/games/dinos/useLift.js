import { useRef, useState } from 'react';

const LIFT = 36; // how far up a thing must be dragged to count

// Let go over the picture: up from where it was, or anywhere outside its tray.
function overPicture(event, start) {
  if (start.y - event.clientY > LIFT) return true;
  const { clientX: x, clientY: y } = event,
    inside = (el, by = 0) => {
      const box = el?.getBoundingClientRect();
      return Boolean(box) && x > box.left - by && x < box.right + by && y > box.top - by && y < box.bottom + by;
    };
  const chip = event.currentTarget,
    tray = chip.closest('[data-tray]') ?? chip.parentElement;
  return !inside(tray, 6) && inside(chip.closest('main'));
}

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
    // `press` is told where it was let go. A drag into the picture. A tap is left to the button itself.
    if (event.type === 'pointerup' && overPicture(event, start)) press(i, { x: event.clientX, y: event.clientY });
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
      if (start?.id === event.pointerId) setDrag({ i, x: event.clientX - start.x, y: event.clientY - start.y });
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
