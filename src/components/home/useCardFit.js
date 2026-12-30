import { useLayoutEffect, useRef } from 'react';
import { bestFit } from './cardFit.js';

// Keeps the game cards a good shape on every screen: never tall thin strips, never flat ones.
export function useCardFit(shelf, count) {
  const box = useRef(null);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const fit = () => {
      const css = getComputedStyle(el);
      const px = (name) => parseFloat(css[name]) || 0;
      const room = window.innerHeight - 14 - (el.getBoundingClientRect().top + window.scrollY);
      const { columns, width, height } = bestFit({
        count,
        gap: px('columnGap'),
        width: el.clientWidth - px('paddingLeft') - px('paddingRight') - 2,
        height: room - px('paddingTop') - px('paddingBottom') - px('borderTopWidth') * 2,
      });
      el.style.setProperty('--card-w', `${width}px`);
      el.style.setProperty('--card-h', `${height}px`);
      el.dataset.columns = columns;
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(el.parentElement);
    window.addEventListener('resize', fit);
    return () => {
      watch.disconnect();
      window.removeEventListener('resize', fit);
    };
  }, [shelf, count]);
  return box;
}
