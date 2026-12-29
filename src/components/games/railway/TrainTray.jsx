import { Check, Minus } from 'lucide-react';
import { CARS, GOLDEN, KINDS, MOST, PAINTS, hasAll, ownCars } from './railPlan.js';
import { CAR_NAME, KIND_NAME } from './railWords.js';

// He builds his train here, and sees it at once on the rails above.
export default function TrainTray({ save, pictures, onKind, onColour, onAdd, onDrop, onClose }) {
  const { train } = save,
    own = ownCars(train.kind),
    full = train.cars.length >= MOST;
  return (
    <div
      className="br-tray"
      role="group"
      aria-label="Choose your train"
      onKeyDown={(event) => event.key === 'Escape' && onClose()}
    >
      <div className="br-row" role="group" aria-label="Engine">
        {KINDS.map((id) => (
          <button
            key={id}
            type="button"
            className="br-pick"
            data-kind={id}
            aria-pressed={train.kind === id}
            aria-label={KIND_NAME[id]}
            onClick={() => onKind(id)}
          >
            {pictures[id] && <img src={pictures[id]} alt="" draggable={false} />}
          </button>
        ))}
      </div>
      <div className="br-row" role="group" aria-label="Carriages" data-off={own || undefined}>
        {CARS.map((id) => (
          <button
            key={id}
            type="button"
            className="br-pick"
            data-car={id}
            disabled={own}
            data-full={full || undefined}
            aria-label={`Add: ${CAR_NAME[id]}`}
            onClick={() => onAdd(id)}
          >
            {pictures[id] && <img src={pictures[id]} alt="" draggable={false} />}
          </button>
        ))}
        <button
          type="button"
          className="br-pick br-minus"
          disabled={own || !train.cars.length}
          aria-label="Take the last carriage off"
          onClick={onDrop}
        >
          <Minus aria-hidden="true" />
        </button>
      </div>
      <div className="br-row br-paints" role="group" aria-label="Colour">
        {PAINTS.map((colour) => {
          const locked = colour === GOLDEN && !hasAll(save);
          return (
            <button
              key={colour}
              type="button"
              className="br-paint"
              style={{ '--c': colour }}
              data-colour={colour}
              disabled={locked}
              aria-pressed={train.colour === colour}
              aria-label={colour === GOLDEN ? 'Gold paint' : `Colour ${PAINTS.indexOf(colour) + 1}`}
              onClick={() => onColour(colour)}
            >
              {colour === GOLDEN && <i aria-hidden="true">{locked ? '🔒' : '⭐'}</i>}
            </button>
          );
        })}
        <button type="button" className="br-ready" onClick={onClose} aria-label="My train is ready">
          <Check aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
