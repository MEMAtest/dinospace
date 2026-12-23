import Cue from '../shared/Cue.jsx';
import { useEffect, useRef, useState } from 'react';
import './missionFlow.css';

export default function MissionFlow({ locked, last = false, next, speechDone, delay = 2000 }) {
  const [held, setHeld] = useState(false);
  const advance = useRef(next);
  useEffect(() => {
    advance.current = next;
  }, [next]);
  useEffect(() => {
    if (!locked || last || held) return;
    let timer;
    function schedule() {
      clearTimeout(timer);
      if (!document.hidden) timer = setTimeout(() => advance.current(), speechDone ? delay : 12000);
    }
    schedule();
    document.addEventListener('visibilitychange', schedule);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', schedule);
    };
  }, [locked, last, held, speechDone, delay]);

  if (!locked || last) return null;
  return (
    <button type="button" data-flow-hold aria-pressed={held} className="focus-game-button"
      onClick={() => setHeld(!held)}>
      <Cue kind={held ? 'go' : 'pause'}>{held ? 'Resume' : 'Pause'}</Cue>
    </button>
  );
}
