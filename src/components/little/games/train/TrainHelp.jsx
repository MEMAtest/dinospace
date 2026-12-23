import { useCallback, useEffect, useRef, useState } from 'react';
import { TELL, tellTime } from './trainWords.js';

const shown = (root) => [...root.querySelectorAll('[data-tell]')].filter((el) => el.offsetParent && el.getBoundingClientRect().width);

// The question mark. It points at each button on this screen in turn and says
// what it is for. Tapping any picture explains that one instead of pressing it.
export default function TrainHelp({ root, first, say, onClose }) {
  const [at, setAt] = useState(null);
  const box = useRef(null), closing = useRef(onClose);
  useEffect(() => { closing.current = onClose; });

  const point = useCallback((el, tour) => {
    const r = el.getBoundingClientRect(), id = el.dataset.tell;
    setAt({ id, tour, x: r.left, y: r.top, w: r.width, h: r.height });
    say(TELL[id].line);
  }, [say]);
  // The tour covers this screen's own buttons; the steps at the top wait for a tap.
  const queue = useCallback(() => shown(root()).filter((el) => !el.closest('.tb-steps') || el.dataset.tell === first), [first, root]);

  useEffect(() => {
    const start = setTimeout(() => { const [el] = queue(); if (el) point(el, true); }, 60);
    box.current?.focus();
    const leave = () => closing.current();
    window.addEventListener('resize', leave);
    return () => { clearTimeout(start); window.removeEventListener('resize', leave); };
  }, [point, queue]);

  useEffect(() => {
    if (!at) return undefined;
    const timer = setTimeout(() => {
      const list = queue(), next = at.tour ? list[list.findIndex((el) => el.dataset.tell === at.id) + 1] : null;
      if (next) point(next, true); else closing.current();
    }, tellTime(TELL[at.id].line) + (at.tour ? 0 : 1800));
    return () => clearTimeout(timer);
  }, [at, point, queue]);

  const press = (event) => {
    const { clientX: x, clientY: y } = event;
    const hit = shown(root()).find((el) => { const r = el.getBoundingClientRect(); return x >= r.left - 6 && x <= r.right + 6 && y >= r.top - 6 && y <= r.bottom + 6; });
    if (hit && hit.dataset.tell !== 'help') point(hit, false); else onClose();
  };
  const step = (move) => {
    const list = shown(root()), i = list.findIndex((el) => el.dataset.tell === at?.id);
    point(list[(i + move + list.length) % list.length], false);
  };
  const low = at && at.y > window.innerHeight / 2;
  return <div ref={box} className="tb-help" role="dialog" aria-label="What each button does" tabIndex={-1} onClick={press}
    onKeyDown={(event) => { if (event.key === 'Escape' || event.key === 'Enter') onClose(); if (event.key === 'ArrowRight') step(1); if (event.key === 'ArrowLeft') step(-1); }}>
    {at && <>
      <i className="tb-ring" style={{ left: at.x - 8, top: at.y - 8, width: at.w + 16, height: at.h + 16 }} />
      <p key={at.id} className="tb-bubble" data-low={low || undefined} aria-live="polite" style={{ '--x': `${at.x + at.w / 2}px`, ...(low ? { bottom: window.innerHeight - at.y + 26 } : { top: at.y + at.h + 26 }) }}>
        <b>{TELL[at.id].word}</b><span>{TELL[at.id].line}</span>
      </p>
    </>}
  </div>;
}
