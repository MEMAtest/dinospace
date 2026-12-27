import { useRef, useState } from 'react';

const LIFT = 36; // how far up a letter must be dragged to count

// The letters, as planks of wood. Tap one, or drag it up to the bridge.
export function Planks({ keys, typed, slips, glow, locked, press }) {
  const [drag, setDrag] = useState(null),
    from = useRef(null),
    dragged = useRef(false);
  const end = (event, i) => {
    const start = from.current;
    if (!start || start.id !== event.pointerId) return;
    from.current = null;
    setDrag(null);
    dragged.current = Math.hypot(event.clientX - start.x, event.clientY - start.y) > LIFT;
    // A drag up to the bridge. A tap is left to the button itself.
    if (event.type === 'pointerup' && start.y - event.clientY > LIFT) press(i);
  };
  return (
    <div
      className="dr-tray dr-planks"
      role="group"
      aria-label="Letters"
      data-tell="planks"
      data-many={keys.length > 6 || undefined}
      style={{ '--n': keys.length, '--half': Math.ceil(keys.length / 2) }}
    >
      {keys.map((text, i) => {
        const used = typed.includes(i);
        return (
          <button
            key={`${text}-${i}`}
            type="button"
            className="dr-plank"
            data-key={i}
            data-used={used || undefined}
            data-off={slips.includes(`${typed.length}-${i}`) || undefined}
            data-right={glow === i || undefined}
            disabled={locked || used}
            aria-label={text}
            style={drag?.i === i ? { translate: `${drag.x}px ${drag.y}px`, zIndex: 5 } : undefined}
            onPointerDown={(event) => {
              if (from.current) return;
              dragged.current = false;
              from.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
              event.currentTarget.setPointerCapture?.(event.pointerId);
            }}
            onPointerMove={(event) => {
              const start = from.current;
              if (start?.id === event.pointerId)
                setDrag({ i, x: event.clientX - start.x, y: Math.min(12, event.clientY - start.y) });
            }}
            onPointerUp={(event) => end(event, i)}
            onPointerCancel={(event) => end(event, i)}
            onLostPointerCapture={(event) => end(event, i)}
            onClick={(event) => {
              // After a drag the browser sends a click too; that one is not another press.
              if (event.detail > 0 && dragged.current) dragged.current = false;
              else press(i);
            }}
          >
            {text}
          </button>
        );
      })}
    </div>
  );
}

// The keys for the lock on the cage: each one has a picture or a letter on it.
export function Keys({ stop, pictures, wrong, glow, locked, choose }) {
  return (
    <div className="dr-tray dr-keys" role="group" aria-label="Keys" data-tell="cards">
      {stop.cards.map((id) => (
        <button
          key={id}
          type="button"
          className="dr-key"
          data-key={id}
          data-off={wrong.includes(id) || undefined}
          data-right={glow === id || undefined}
          disabled={locked || wrong.includes(id)}
          aria-label={id.replaceAll('-', ' ')}
          onClick={() => choose(id)}
        >
          {stop.do === 'letter' ? <b>{id}</b> : pictures[id] && <img src={pictures[id]} alt="" />}
        </button>
      ))}
    </div>
  );
}
