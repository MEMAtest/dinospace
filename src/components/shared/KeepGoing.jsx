import { useEffect } from 'react';
import './keepGoing.css';

// The way on is easy to see without reading: the button marked data-keep-going
// glows. It never presses itself. Only a child's finger starts, answers or
// moves on.
export default function KeepGoing() {
  useEffect(() => {
    let button = null, frame = null;
    const look = () => {
      frame = null;
      const found = document.querySelector('[data-keep-going]:not(:disabled)'), next = found?.offsetParent ? found : null;
      if (next === button) return;
      button?.removeAttribute('data-going');
      button = next;
      button?.setAttribute('data-going', '');
    };
    const watch = new MutationObserver(() => { frame ??= requestAnimationFrame(look); });
    watch.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled', 'data-keep-going', 'hidden'] });
    look();
    return () => { watch.disconnect(); cancelAnimationFrame(frame); button?.removeAttribute('data-going'); };
  }, []);
  return null;
}
