import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { CARS, PAGES, pageItems, pageOf, shownWord } from './drawPlan.js';

const Line = ({ strokes }) => {
  const all = strokes.flat(),
    xs = all.map(([x]) => x),
    ys = all.map(([, y]) => y),
    left = Math.min(...xs),
    top = Math.min(...ys),
    w = Math.max(...xs) - left,
    h = Math.max(...ys) - top,
    side = Math.max(w, h),
    pad = side * 0.12;
  return (
    <svg
      viewBox={`${left - (side - w) / 2 - pad} ${top - (side - h) / 2 - pad} ${side + 2 * pad} ${side + 2 * pad}`}
      aria-hidden="true"
    >
      {strokes.map((stroke, i) => (
        <polyline key={i} points={stroke.join(' ')} strokeWidth={side * 0.12} />
      ))}
    </svg>
  );
};

// Everything there is to draw, on a few pages, and the cars.
export default function DrawBook({ playerId, little, save, item, pictures, onPick, onCar, onPage, onClose }) {
  const [page, setPage] = useState(item.kind === 'own' ? 'road' : pageOf(item));
  const list = page === 'car' ? [] : pageItems(page, playerId, little);
  const first = useRef(null);
  useEffect(() => first.current?.focus({ preventScroll: true }), []);
  const turn = (next) => {
    setPage(next);
    onPage(next);
  };
  return (
    <div
      className="dd-book"
      role="dialog"
      aria-label="What shall we draw?"
      onKeyDown={(event) => event.key === 'Escape' && onClose()}
    >
      <div ref={first} className="dd-tabs" tabIndex={-1}>
        {PAGES.map(({ id, pic, name }) => (
          <button
            key={id}
            type="button"
            aria-pressed={page === id}
            aria-label={name}
            onClick={() => turn(id)}
            data-word={id === 'word' || undefined}
          >
            {pic}
          </button>
        ))}
        <button type="button" aria-pressed={page === 'car'} aria-label="Cars" onClick={() => turn('car')}>
          🏎️
        </button>
        <button type="button" className="dd-close" onClick={onClose} aria-label="Close">
          <X aria-hidden="true" />
        </button>
      </div>
      <div className="dd-page" data-page={page}>
        {page === 'road' && (
          <button type="button" className="dd-own" onClick={() => onPick('own')} aria-label="Draw your own road">
            <span aria-hidden="true">✏️</span>
          </button>
        )}
        {list.map((one) => (
          <button
            key={one.id}
            type="button"
            aria-pressed={one.id === item.id}
            aria-label={
              one.kind === 'word'
                ? shownWord(one)
                : one.kind === 'letter' || one.kind === 'number'
                  ? one.id
                  : one.line.replace('!', '')
            }
            data-kind={one.kind}
            onClick={() => onPick(one.id)}
          >
            {one.kind === 'road' || one.kind === 'shape' ? (
              <Line strokes={one.strokes} />
            ) : (
              <b>{one.kind === 'word' ? shownWord(one) : one.id}</b>
            )}
            {save.done[one.id] && <i aria-hidden="true">⭐</i>}
          </button>
        ))}
        {page === 'car' &&
          CARS.map((id) => (
            <button key={id} type="button" aria-pressed={save.car === id} aria-label={`${id} car`} onClick={() => onCar(id)}>
              {pictures[id] && <img src={pictures[id]} alt="" draggable={false} />}
            </button>
          ))}
      </div>
    </div>
  );
}
