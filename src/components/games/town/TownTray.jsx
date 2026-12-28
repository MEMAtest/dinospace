import { ArrowDown, ArrowUp, DoorOpen } from 'lucide-react';

// Three things to choose from: numbers or pictures.
export function Cards({ cards, touch }) {
  return (
    <div className="wp-tray" role="group" aria-label="Choose one">
      {cards.map(({ id, word, image, run, off, right }) => (
        <button
          key={id}
          type="button"
          className="wp-card"
          data-key={id}
          data-off={off || undefined}
          data-right={right || undefined}
          disabled={off}
          aria-label={word}
          onClick={() => {
            touch();
            run(id);
          }}
        >
          {typeof id === 'number' ? <b>{id}</b> : image && <img src={image} alt="" />}
        </button>
      ))}
    </div>
  );
}

// Up, down, and the door.
export function LiftButtons({ floor, top, locked, go, door, touch }) {
  const press = (run) => () => {
    touch();
    run();
  };
  return (
    <div className="wp-tray" role="group" aria-label="The lift">
      <button
        type="button"
        className="wp-card bt-arrow"
        data-key="up"
        disabled={locked || floor === top}
        aria-label="Up one floor"
        onClick={press(() => go(1))}
      >
        <ArrowUp aria-hidden="true" />
      </button>
      <button
        type="button"
        className="wp-card bt-door"
        data-key="door"
        disabled={locked}
        aria-label={`Open the door on floor ${floor}`}
        onClick={press(door)}
      >
        <DoorOpen aria-hidden="true" />
      </button>
      <button
        type="button"
        className="wp-card bt-arrow"
        data-key="down"
        disabled={locked || floor === 0}
        aria-label="Down one floor"
        onClick={press(() => go(-1))}
      >
        <ArrowDown aria-hidden="true" />
      </button>
    </div>
  );
}
