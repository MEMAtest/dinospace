import { useRef } from 'react';

export function useTileDrop() {
  const drag = useRef(null);
  const targetRef = useRef(null);
  const startDrag = e => {
    if (!e.isPrimary || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
  };
  const moveDrag = e => {
    const d = drag.current;
    if (d?.id !== e.pointerId) return;
    const x = e.clientX - d.x, y = e.clientY - d.y;
    if (Math.hypot(x, y) < 8 && !d.moving) return;
    d.moving = true;
    e.currentTarget.dataset.moving = '';
    e.currentTarget.style.transform = 'translate('+x+'px,'+y+'px) scale(.75)';
  };
  const endDrag = (e, action) => {
    const d = drag.current;
    if (d?.id !== e.pointerId) return;
    drag.current = null;
    const tile = e.currentTarget;
    delete tile.dataset.moving;
    tile.style.transform = '';
    if (!d.moving || !action) return;
    const suppress = event => { if (event.detail) event.stopPropagation(); };
    tile.addEventListener('click', suppress, {once:true});
    setTimeout(() => tile.removeEventListener('click', suppress), 250);
    const box = targetRef.current.getBoundingClientRect();
    if (e.clientX >= box.left && e.clientX <= box.right && e.clientY >= box.top && e.clientY <= box.bottom) action();
  };

  return { targetRef, endDrag, handlers: {
    onPointerDown: startDrag, onPointerMove: moveDrag, onPointerCancel: e => endDrag(e),
  } };
}
