import { Check, X } from 'lucide-react';
import { GOLDEN, KINDS, PAINTS, TOWS } from './cars.js';
import { hasAll } from './carPlan.js';
import { KIND_NAME, TOW_NAME } from './carWords.js';

// He chooses his car here, and sees it at once in the street above.
export default function CarTray({ save, pictures, onKind, onTow, onColour, onClose }) {
  const { car } = save;
  return (
    <div
      className="br-tray"
      role="group"
      aria-label="Choose your car"
      onKeyDown={(event) => event.key === 'Escape' && onClose()}
    >
      <div className="br-row" role="group" aria-label="Car">
        {KINDS.map((id) => (
          <button
            key={id}
            type="button"
            className="br-pick"
            data-kind={id}
            aria-pressed={car.kind === id}
            aria-label={KIND_NAME[id]}
            onClick={() => onKind(id)}
          >
            {pictures[id] && <img src={pictures[id]} alt="" draggable={false} />}
          </button>
        ))}
      </div>
      <div className="br-row ct-tow" role="group" aria-label="What it pulls">
        {TOWS.map((id) => (
          <button
            key={id}
            type="button"
            className="br-pick"
            data-tow={id}
            aria-pressed={car.tow === id}
            aria-label={TOW_NAME[id]}
            onClick={() => onTow(car.tow === id ? null : id)}
          >
            {pictures[id] && <img src={pictures[id]} alt="" draggable={false} />}
          </button>
        ))}
        <button
          type="button"
          className="br-pick br-minus"
          disabled={!car.tow}
          aria-label="Pull nothing"
          onClick={() => onTow(null)}
        >
          <X aria-hidden="true" />
        </button>
      </div>
      <div className="br-row br-paints" role="group" aria-label="Colour">
        {PAINTS.map((colour, i) => {
          const locked = colour === GOLDEN && !hasAll(save);
          return (
            <button
              key={colour}
              type="button"
              className="br-paint"
              style={{ '--c': colour }}
              data-colour={colour}
              disabled={locked}
              aria-pressed={car.colour === colour}
              aria-label={colour === GOLDEN ? 'Gold paint' : `Colour ${i + 1}`}
              onClick={() => onColour(colour)}
            >
              {colour === GOLDEN && <i aria-hidden="true">{locked ? '🔒' : '⭐'}</i>}
            </button>
          );
        })}
        <button type="button" className="br-ready" onClick={onClose} aria-label="My car is ready">
          <Check aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
