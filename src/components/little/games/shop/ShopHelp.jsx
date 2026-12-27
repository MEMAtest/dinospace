import { useCallback, useEffect, useRef, useState } from 'react';
import { TELL, sayTime } from './shopWords.js';

const shown = (root) => [...root.querySelectorAll('[data-tell]')].filter((el) => el.offsetParent && el.getBoundingClientRect().width);

// The question mark. It points at each part of the shop in turn and says what
// it is for. Tapping any picture explains that one instead of pressing it.
export default function ShopHelp({ root, say, onClose, tell = TELL }) {
  const [at, setAt] = useState(null), box = useRef(null), closing = useRef(onClose);
  useEffect(() => { closing.current = onClose; });

  const point = useCallback((el, tour) => {
    const r = el.getBoundingClientRect(), id = el.dataset.tell;
    setAt({ id, tour, x: r.left, y: r.top, w: r.width, h: r.height });
    say(tell[id].line);
  }, [say, tell]);
  useEffect(() => {
    const start = setTimeout(() => { const [el] = shown(root()); if (el) point(el, true); }, 60);
    box.current?.focus();
    const leave = () => closing.current();
    window.addEventListener('resize', leave);
    return () => { clearTimeout(start); window.removeEventListener('resize', leave); };
  }, [point, root]);
  useEffect(() => {
    if (!at) return undefined;
    const timer = setTimeout(() => {
      const list = shown(root()), next = at.tour ? list[list.findIndex((el) => el.dataset.tell === at.id) + 1] : null;
      if (next) point(next, true); else closing.current();
    }, sayTime(tell[at.id].line) + (at.tour ? 0 : 1800));
    return () => clearTimeout(timer);
  }, [at, point, root, tell]);

  const press = ({ clientX: x, clientY: y }) => {
    const hit = shown(root()).filter((el) => { const r = el.getBoundingClientRect(); return x >= r.left - 6 && x <= r.right + 6 && y >= r.top - 6 && y <= r.bottom + 6; });
    // The smallest part under the finger, so a coin wins over the whole tray.
    hit.sort((a, b) => a.offsetWidth * a.offsetHeight - b.offsetWidth * b.offsetHeight);
    if (hit[0] && hit[0].dataset.tell !== 'help') point(hit[0], false); else onClose();
  };
  const step = (move) => { const list = shown(root()), i = list.findIndex((el) => el.dataset.tell === at?.id); point(list[(i + move + list.length) % list.length], false); };
  const tall = window.innerHeight, middle = at && at.y + at.h / 2, low = at && middle > tall / 2;
  // Beside a big part there may be no room above or below: then sit on its edge.
  const gap = at && Math.max(12, Math.min(low ? tall - at.y + 24 : at.y + at.h + 24, tall - 190));
  return <div ref={box} className="sh-help" role="dialog" aria-label="What each thing does" tabIndex={-1} onClick={press}
    onKeyDown={(event) => { if (event.key === 'Tab') event.preventDefault(); if (event.key === 'Escape' || event.key === 'Enter') onClose(); if (event.key === 'ArrowRight') step(1); if (event.key === 'ArrowLeft') step(-1); }}>
    {at && <>
      <i className="sh-ring" style={{ left: at.x - 8, top: at.y - 8, width: at.w + 16, height: at.h + 16 }} />
      <p key={at.id} className="sh-tell" data-low={low || undefined} aria-live="polite" style={{ '--x': `${at.x + at.w / 2}px`, ...(low ? { bottom: gap } : { top: gap }) }}>
        <b>{tell[at.id].word}</b><span>{tell[at.id].line}</span>
      </p>
    </>}
  </div>;
}
