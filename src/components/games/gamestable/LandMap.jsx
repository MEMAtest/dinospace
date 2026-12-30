// The map: five lands on one path. A land opens when the one before it has its three stars.
import { useEffect, useRef, useState } from 'react';
import { Lock, X } from 'lucide-react';
import { isOpen } from './landPlan.js';
import { LANDS, STARS } from './tableLands.js';

export function LandStars({ n }) {
  return (
    <span className="gt-stars" aria-hidden="true">
      {Array.from({ length: STARS }, (_, i) => (
        <svg key={i} viewBox="0 0 48 48" data-on={i < n || undefined}>
          <path d="M24 3 L30 17 L45 18.5 L33.5 28.5 L37 43.5 L24 35.5 L11 43.5 L14.5 28.5 L3 18.5 L18 17 Z" />
        </svg>
      ))}
    </span>
  );
}
// `fresh`: the land that has just opened. `onShut` is a touch on a land that is still locked. `words` is what he would hear.
export default function LandMap({ stars, land, fresh = null, words = '', onPick, onShut, onClose }) {
  const box = useRef(null),
    [no, setNo] = useState(null);
  useEffect(() => {
    const before = document.activeElement;
    box.current?.querySelector(fresh === null ? '[data-here]' : '[data-fresh]')?.focus({ preventScroll: true });
    return () => before?.focus?.({ preventScroll: true });
  }, [fresh]);
  const keys = (event) => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      onClose();
    }
    if (event.key !== 'Tab') return;
    const all = [...box.current.querySelectorAll('button')],
      at = all.indexOf(document.activeElement);
    event.preventDefault();
    all[(at + (event.shiftKey ? all.length - 1 : 1)) % all.length].focus();
  };
  return (
    <div className="gt-map" role="dialog" aria-modal="true" aria-label="Where shall we play?" ref={box} onKeyDown={keys}>
      {words && <p className="gt-words">{words}</p>}
      <div className="gt-lands">
        {LANDS.map(({ id, name, icon }, i) => {
          const open = isOpen(stars, i);
          return (
            <button
              key={id}
              type="button"
              data-land={id}
              data-shut={open ? undefined : ''}
              data-here={i === land || undefined}
              data-fresh={i === fresh || undefined}
              aria-label={`${name}. ${open ? `${Math.min(STARS, stars[i])} of ${STARS} stars` : 'Locked'}`}
              data-no={no === i || undefined}
              onAnimationEnd={() => setNo(null)}
              onClick={() => {
                if (open) return onPick(i);
                setNo(i);
                return onShut();
              }}
            >
              <span className="gt-pic">
                <img src={icon} alt="" draggable={false} />
                {!open && <Lock aria-hidden="true" />}
              </span>
              <LandStars n={stars[i]} />
            </button>
          );
        })}
      </div>
      <button type="button" className="gt-shut" aria-label="Close" onClick={onClose}>
        <X aria-hidden="true" />
      </button>
    </div>
  );
}
