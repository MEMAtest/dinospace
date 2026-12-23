import { useEffect } from 'react';
import { keepGoingDelay } from './keepGoing.js';
import './keepGoing.css';

// Play should not stop for reading. A button marked data-keep-going presses
// itself after a short pause: "cover" opens a game, "round" follows an answer,
// and an unnamed one follows a finished chapter. Touching the screen first
// hands control back to the child.
export default function KeepGoing() {
  useEffect(() => {
    let button = null, timer = null, touched = false, frame = null;
    const stop = () => {
      clearTimeout(timer);
      timer = null;
      button?.removeAttribute('data-going');
    };
    const look = () => {
      frame = null;
      const next = document.querySelector('[data-keep-going]:not(:disabled)');
      if (next === button) return;
      stop();
      button = next;
      if (!next || !next.offsetParent) { button = null; return; }
      const kind = next.dataset.keepGoing;
      // A cover the child went back to on purpose waits for them.
      if (kind === 'cover' && touched) return;
      // This round already has its own timer and pause button.
      if (kind === 'round' && document.querySelector('[data-flow-hold]')) return;
      const wait = keepGoingDelay(kind);
      next.style.setProperty('--going', `${wait}ms`);
      next.setAttribute('data-going', '');
      timer = setTimeout(() => {
        const target = button;
        stop();
        if (target?.isConnected && !target.disabled && document.visibilityState === 'visible') target.click();
      }, wait);
    };
    const watch = new MutationObserver(() => { frame ??= requestAnimationFrame(look); });
    watch.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled', 'data-keep-going', 'hidden'] });
    const touch = (event) => {
      if (!event.isTrusted) return;
      touched = true;
      stop();
    };
    window.addEventListener('pointerdown', touch, true);
    window.addEventListener('keydown', touch, true);
    look();
    return () => {
      watch.disconnect();
      cancelAnimationFrame(frame);
      stop();
      window.removeEventListener('pointerdown', touch, true);
      window.removeEventListener('keydown', touch, true);
    };
  }, []);
  return null;
}
