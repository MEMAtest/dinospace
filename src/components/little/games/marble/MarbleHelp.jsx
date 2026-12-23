import { useCallback, useEffect, useRef, useState } from 'react';
import { TELL, tellTime } from './marbleWords.js';

const shown = (root) => [...root.querySelectorAll('[data-tell]')].filter((el) => el.offsetParent && el.getBoundingClientRect().width);

// The question mark. It points at each button in turn and says what it is for.
// Tapping any picture explains that one instead of pressing it.
export default function MarbleHelp({ root, say, onClose }) {
  const [at, setAt] = useState(null);
  const box = useRef(null), closing = useRef(onClose);
  useEffect(() => { closing.current = onClose; });

  const point = useCallback((el, tour) => {
    const r = el.getBoundingClientRect(), id = el.dataset.tell;
    setAt({ id, tour, x: r.left, y: r.top, w: r.width, h: r.height });
    say(TELL[id].line);
  }, [say]);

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
    }, tellTime(TELL[at.id].line) + (at.tour ? 0 : 1800));
    return () => clearTimeout(timer);
  }, [at, point, root]);

  const press = (event) => {
    const { clientX: x, clientY: y } = event;
    const hit = shown(root()).find((el) => { const r = el.getBoundingClientRect(); return x >= r.left - 4 && x <= r.right + 4 && y >= r.top - 4 && y <= r.bottom + 4; });
    if (hit && hit.dataset.tell !== 'help') point(hit, false); else onClose();
  };
  const step = (move) => {
    const list = shown(root()), i = list.findIndex((el) => el.dataset.tell === at?.id);
    point(list[(i + move + list.length) % list.length], false);
  };
  const low = at && at.y + at.h / 2 > window.innerHeight / 2;
  return <div ref={box} className="mr-help" role="dialog" aria-label="What each button does" tabIndex={-1} onClick={press}
    onKeyDown={(event) => { if (event.key === 'Escape' || event.key === 'Enter') onClose(); if (event.key === 'ArrowRight') step(1); if (event.key === 'ArrowLeft') step(-1); }}>
    {at && <>
      <i className="mr-ring" style={{ left: at.x - 7, top: at.y - 7, width: at.w + 14, height: at.h + 14 }} />
      <p key={at.id} className="mr-bubble" aria-live="polite" style={{ '--x': `${at.x + at.w / 2}px`, ...(low ? { bottom: window.innerHeight - at.y + 22 } : { top: at.y + at.h + 22 }) }}>
        <b>{TELL[at.id].word}</b><span>{TELL[at.id].line}</span>
      </p>
    </>}
  </div>;
}
