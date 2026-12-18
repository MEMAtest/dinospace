import { useEffect, useRef, useState } from 'react';
import './missionFlow.css';

export default function MissionFlow({ locked, last, previous, next, hear, cancel, speechDone }) {
  const [held, setHeld] = useState(false);
  const dialog = useRef(null);
  const advance = useRef(next);
  useEffect(() => {
    advance.current = next;
  }, [next]);
  useEffect(() => {
    if (!locked || last || held) return;
    let timer;
    function schedule() {
      clearTimeout(timer);
      if (!document.hidden) timer = setTimeout(() => advance.current(), speechDone ? 2000 : 12000);
    }
    schedule();
    document.addEventListener('visibilitychange', schedule);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', schedule);
    };
  }, [locked, last, held, speechDone]);

  if (locked)
    return last ? null : (
      <button
        type="button"
        data-flow-hold
        aria-pressed={held}
        className="focus-game-button"
        onClick={() => setHeld(!held)}
      >
        {held ? 'Paused · Resume' : 'Pause'}
      </button>
    );
  if (!previous) return null;
  return (
    <>
      <button
        type="button"
        data-last-example
        className="focus-game-button"
        onClick={() => {
          cancel();
          dialog.current.showModal();
        }}
      >
        Last turn
      </button>
      <dialog ref={dialog} className="last-turn" aria-label="Last turn" onClose={cancel}>
        <h2>Last turn</h2>
        <p>{previous.prompt}</p>
        <strong>{previous.explanation}</strong>
        <div className="focus-game-actions">
          {hear && (
            <button type="button" className="focus-game-button" onClick={() => hear(previous)}>
              Hear explanation
            </button>
          )}
          <button
            type="button"
            className="focus-game-button is-primary"
            data-review-close
            onClick={() => dialog.current.close()}
          >
            Keep playing
          </button>
        </div>
      </dialog>
    </>
  );
}
