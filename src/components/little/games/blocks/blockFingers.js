// One finger builds or plays, two fingers turn the board and bring it closer.
// `one(phase, x, y)` hears about the first finger: down, move, up or cancel.
export function watchFingers(canvas, { one, two }) {
  const fingers = new Map();
  let gesture = null,
    first = null,
    pinch = null;
  const pair = () => {
    const [a, b] = [...fingers.values()];
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, gap: Math.hypot(a.x - b.x, a.y - b.y) || 1 };
  };
  const down = (e) => {
    e.preventDefault();
    canvas.setPointerCapture?.(e.pointerId);
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (fingers.size === 1) {
      gesture = 'one';
      first = e.pointerId;
      one('down', e.clientX, e.clientY);
      return;
    }
    if (gesture === 'one') one('cancel', e.clientX, e.clientY);
    gesture = 'two';
    pinch = pair();
  };
  const move = (e) => {
    const finger = fingers.get(e.pointerId);
    if (!finger) return;
    finger.x = e.clientX;
    finger.y = e.clientY;
    if (gesture === 'one' && e.pointerId === first) one('move', e.clientX, e.clientY);
    else if (gesture === 'two' && fingers.size >= 2) {
      const next = pair();
      two(next, pinch);
      pinch = next;
    }
  };
  const lift = (phase) => (e) => {
    if (!fingers.delete(e.pointerId)) return;
    if (gesture === 'one' && e.pointerId === first) {
      gesture = 'done';
      one(phase, e.clientX, e.clientY);
    }
    if (!fingers.size) gesture = null;
    else if (fingers.size >= 2) pinch = pair();
  };
  const events = [
    ['pointerdown', down],
    ['pointermove', move],
    ['pointerup', lift('up')],
    ['pointercancel', lift('cancel')],
    ['lostpointercapture', lift('cancel')],
  ];
  events.forEach(([type, fn]) => canvas.addEventListener(type, fn));
  return () => events.forEach(([type, fn]) => canvas.removeEventListener(type, fn));
}
