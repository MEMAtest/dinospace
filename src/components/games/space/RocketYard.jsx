import { useCallback, useEffect, useRef, useState } from 'react';
import { KINDS, NEEDED, PARTS, choicesOf, mayOpen } from './rocketParts.js';
import { useLift } from '../dinos/useLift.js';

const CALL = { body: 'Body', nose: 'Nose', wings: 'Wings', engine: 'Engine', paint: 'Colour', badge: 'Picture' };

// The tray in the rocket yard: one row for the kinds of part, and big pictures of the parts themselves.
export default function RocketYard({ yard, kind, onKind, onPut, pictureOf, locked, ready, onGo, glow }) {
  const list = choicesOf(kind, yard),
    [pictures] = useState(() => new Map()),
    { design } = yard,
    lift = useLift((id) => !locked && onPut(kind, id));
  const picture = useCallback(
    (which, id) => {
      const tag = `${which}-${id}-${which === 'paint' || which === 'badge' ? '' : design.paint}`;
      if (!pictures.has(tag)) pictures.set(tag, pictureOf(which, id, design));
      return pictures.get(tag);
    },
    [design, pictureOf, pictures],
  );
  // Somebody using the keys goes on in the next row of parts.
  const tray = useRef(null),
    keyed = useRef(false);
  useEffect(() => {
    if (keyed.current) tray.current?.querySelector('.ry-part')?.focus();
  }, [kind]);
  return (
    <div
      ref={tray}
      className="ry-tray"
      data-tray=""
      data-kind={kind}
      onKeyDown={(event) => {
        keyed.current = event.key === 'Enter' || event.key === ' ';
      }}
      onPointerDown={() => {
        keyed.current = false;
      }}
    >
      <div className="ry-kinds" role="group" aria-label="Parts of the rocket">
        {KINDS.map((one) => (
          <button
            key={one}
            type="button"
            disabled={!mayOpen(design, one)}
            aria-pressed={one === kind}
            data-done={design[one] ? '' : undefined}
            onClick={() => onKind(one)}
            aria-label={CALL[one]}
          >
            {one === 'paint' ? (
              <span aria-hidden="true">🎨</span>
            ) : (
              <img src={picture(one, PARTS[one][0].id)} alt="" draggable={false} />
            )}
          </button>
        ))}
      </div>
      <div className="ry-parts" data-many={list.length} role="group" aria-label={CALL[kind]}>
        {list.map(({ id, say }) => (
          <button
            key={`${kind}-${id}`}
            type="button"
            className="ry-part"
            data-id={id}
            data-glow={glow === id || undefined}
            aria-pressed={design[kind] === id}
            aria-label={say.replace(/!$/, '')}
            {...lift(id)}
          >
            <img src={picture(kind, id)} alt="" draggable={false} />
          </button>
        ))}
      </div>
      {ready && (
        <button type="button" className="ry-go" data-keep-going="" onClick={onGo} disabled={locked} aria-label="Fly this rocket">
          <span aria-hidden="true">🚀</span>
        </button>
      )}
      <p className="sr-only" aria-live="polite">
        {NEEDED.filter((one) => design[one]).length} of {NEEDED.length} parts are on.
      </p>
    </div>
  );
}
