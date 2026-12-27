import { useEffect } from 'react';

// A small child often rests a thumb on the screen and presses with the other hand. Browsers send no
// click for that second finger, so every button would seem broken. This sends the click they leave out.
export function useSecondFinger() {
  useEffect(() => {
    const fingers = new Map();
    const down = (event) => {
      const button = event.pointerType === 'touch' && !event.isPrimary && event.target.closest?.('button, a, [role="button"]');
      if (button) fingers.set(event.pointerId, { button, x: event.clientX, y: event.clientY, t: event.timeStamp });
    };
    const up = (event) => {
      const from = fingers.get(event.pointerId);
      fingers.delete(event.pointerId);
      if (!from || !from.button.isConnected || from.button.disabled || event.timeStamp - from.t > 900) return;
      if (Math.hypot(event.clientX - from.x, event.clientY - from.y) > 24) return;
      const { clientX, clientY } = event;
      from.button.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1, clientX, clientY }));
    };
    const forget = (event) => fingers.delete(event.pointerId);
    window.addEventListener('pointerdown', down, true);
    window.addEventListener('pointerup', up, true);
    window.addEventListener('pointercancel', forget, true);
    return () => {
      window.removeEventListener('pointerdown', down, true);
      window.removeEventListener('pointerup', up, true);
      window.removeEventListener('pointercancel', forget, true);
    };
  }, []);
}
