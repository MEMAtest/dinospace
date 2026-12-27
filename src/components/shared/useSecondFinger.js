import { useEffect } from 'react';

// A small child often rests a thumb on the screen and presses with the other hand. Browsers send no
// click for that second finger, so every button would seem broken. This sends the click they leave out.
// A palm or a pinch is several fingers landing together, and presses nothing.
export function useSecondFinger() {
  useEffect(() => {
    const fingers = new Map();
    let sent = null;
    const down = (event) => {
      if (event.pointerType !== 'touch') return;
      if (event.isPrimary) fingers.clear(); // the first finger down, so no other can be
      const one = { x: event.clientX, y: event.clientY, t: event.timeStamp, spoiled: fingers.size > 1 };
      fingers.forEach((two) => {
        if (one.t - two.t < 250 || fingers.size > 1) one.spoiled = two.spoiled = true;
      });
      one.button = !event.isPrimary && event.target.closest?.('button, a, [role="button"]');
      fingers.set(event.pointerId, one);
    };
    const up = (event) => {
      const from = fingers.get(event.pointerId);
      fingers.delete(event.pointerId);
      if (!from?.button || from.spoiled || !from.button.isConnected || from.button.disabled) return;
      if (event.timeStamp - from.t > 1300 || Math.hypot(event.clientX - from.x, event.clientY - from.y) > 24) return;
      const { clientX, clientY } = event;
      from.button.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1, clientX, clientY }));
      sent = { button: from.button, t: performance.now() };
    };
    // Should a browser send its own click after all, it must not count twice.
    const click = (event) => {
      if (!event.isTrusted || !sent || performance.now() - sent.t > 350 || !sent.button.contains(event.target)) return;
      event.preventDefault();
      event.stopPropagation();
    };
    const forget = (event) => fingers.delete(event.pointerId);
    const on = [
      ['pointerdown', down],
      ['pointerup', up],
      ['pointercancel', forget],
      ['click', click],
    ];
    on.forEach(([name, run]) => window.addEventListener(name, run, true));
    return () => on.forEach(([name, run]) => window.removeEventListener(name, run, true));
  }, []);
}
