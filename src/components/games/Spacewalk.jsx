import Cue from '../shared/Cue.jsx';
import { useEffect, useRef, useState } from 'react';
import { BatteryCharging, Wind, Wrench, Orbit, RadioTower, Sun, Fan, Check, BookOpen } from 'lucide-react';
import { advance, jobs, nearest, sequence, targets } from './astronautWalk.js';
import { buildSpace } from './astronautScene.js';
import './spacewalk.css';

const signs = [
  [BatteryCharging, Sun],
  [Wind, Fan],
  [Wrench, RadioTower],
];
function read(key) {
  try {
    const n = Number(localStorage.getItem(key));
    if (Number.isInteger(n) && n >= 0 && n <= jobs.length) return n;
  } catch {
    return 0;
  }
  return 0;
}
export default function Spacewalk({ playerId, lessons, soundOn, playSfx }) {
  const key = playerId + '_spacewalk_v1';
  const [saved, setSaved] = useState(() => read(key));
  const [job, setJob] = useState(saved % jobs.length);
  const [error, setError] = useState(false);
  const [step, setStep] = useState(0);
  const [miss, setMiss] = useState(false);
  const [flat, setFlat] = useState(false);
  const canvas = useRef(),
    api = useRef(),
    events = useRef();
  const { supply, repair, fact, delivered } = jobs[job];
  const positions = targets(job);
  const goal = sequence[step];
  const task = ['Pick up the ' + supply, 'Take it to the ' + repair, 'Dock at the airlock', delivered][step];
  const hint = ['Tap the glowing ' + supply + '.', 'Fit it to the ' + repair + '.', delivered, ''][step];
  const success = step === 3;
  useEffect(() => {
    events.current = {
      positions,
      goal,
      arrive(id) {
        if (!goal) return;
        if (id !== goal) {
          setMiss(true);
          if (soundOn) playSfx('click');
          return;
        }
        setStep(step + 1);
        setMiss(false);
        if (soundOn) playSfx(step === 2 ? 'levelup-big' : 'success');
        if (step === 2) {
          const best = Math.max(saved, job + 1, read(key));
          setSaved(best);
          try {
            localStorage.setItem(key, String(best));
            setError(false);
          } catch {
            setError(true);
          }
        }
      },
    };
  });
  useEffect(() => {
    const el = canvas.current;
    let pos = { x: 0.5, y: 0.74 },
      to = null,
      frame,
      scene,
      last = 0,
      redraw = true;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fallback = () => {
      scene?.dispose();
      scene = null;
      el.dataset.ready = 'fallback';
      setFlat(true);
      redraw = true;
    };
    try {
      scene = buildSpace(el, () => {
        redraw = true;
      });
      scene.resize();
    } catch {
      fallback();
    }
    el.addEventListener('webglcontextlost', fallback);
    const observer = new ResizeObserver(() => {
      scene?.resize();
      redraw = true;
    });
    observer.observe(el);
    // A drag previews a flight. Only the release commits its destination.
    let drag = null;
    api.current = {
      start(id) {
        if (drag || !events.current.goal) return false;
        drag = { id, origin: pos };
        to = null;
        return true;
      },
      update(id, point, release) {
        if (drag?.id !== id) return;
        if (release) drag = null;
        to = point;
        redraw = true;
      },
      cancel(id) {
        if (drag?.id !== id) return;
        pos = drag.origin;
        drag = null;
        to = null;
        redraw = true;
      },

      go(point) {
        if (!drag && events.current.goal) {
          to = point;
          redraw = true;
        }
      },
      reset() {
        drag = null;
        to = null;
        pos = { x: 0.5, y: 0.74 };
        redraw = true;
      },
    };
    function tick(t) {
      frame = requestAnimationFrame(tick);
      if (!redraw && ((reduced && !to) || t - last < (to ? 24 : 76))) return;
      const dt = Math.max(0, Math.min(t - last, 100)) / 1000;
      last = t;
      redraw = false;
      const dx = to ? Math.sign(to.x - pos.x) : 0;
      if (to) {
        pos = reduced ? to : advance(pos, to, dt * 1.55);
        if (pos === to) {
          to = null;
          if (!drag)
            events.current.arrive(nearest(events.current.positions, pos, el.clientWidth, el.clientHeight));
        }
      }
      el.dataset.x = pos.x.toFixed(3);
      el.dataset.y = pos.y.toFixed(3);
      el.parentElement.style.setProperty('--px', pos.x * 100 + '%');
      el.parentElement.style.setProperty('--py', pos.y * 100 + '%');
      if (scene) {
        scene.draw(pos, to ? dx : 0, !!to, reduced ? 0 : t);
        el.dataset.ready = 'true';
      }
    }
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      api.current = null;
      el.removeEventListener('webglcontextlost', fallback);
      scene?.dispose();
    };
  }, []);
  function point(e) {
    const board = canvas.current.getBoundingClientRect();
    return {
      x: Math.max(0.11, Math.min(0.89, (e.clientX - board.left) / board.width)),
      y: Math.max(0.13, Math.min(0.85, (e.clientY - board.top) / board.height)),
    };
  }
  function cancel(e) {
    api.current?.cancel(e.pointerId);
  }
  function drop(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) {
      cancel(e);
      return;
    }
    api.current?.update(e.pointerId, point(e), true);
  }
  const icons = [...signs[job], Orbit];
  return (
    <main className="eva-game" data-board-focus="" data-job={job + 1} data-step={step}>
      <header>
        <b>Astronaut Academy</b>
        <span>⭐ {saved}/3</span>
        <button onClick={lessons}>
          <Cue kind="lessons">Lessons</Cue>
        </button>
      </header>
      <h1>{task}</h1>
      <section className="eva-sky" aria-label="Spacewalk">
        <canvas
          ref={canvas}
          aria-label="Tap or drag to fly. Use the marked buttons to visit a destination."
          onPointerDown={(e) => {
            if (e.isPrimary && e.button === 0 && api.current?.start(e.pointerId))
              e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) api.current?.update(e.pointerId, point(e), false);
          }}
          onPointerUp={drop}
          onPointerCancel={cancel}
          onLostPointerCapture={cancel}
        />
        {flat && (
          <>
            <span className="eva-flat-station">🛰️</span>
            <span className="eva-pilot">🧑‍🚀</span>
          </>
        )}
        {sequence.map((id, i) => {
          const Icon = i < step ? Check : icons[i];
          return (
            <button
              key={id}
              data-eva-target={id}
              disabled={success}
              data-current={goal === id}
              style={{ left: positions[id].x * 100 + '%', top: positions[id].y * 100 + '%' }}
              onClick={() => api.current.go(positions[id])}
            >
              <Icon strokeWidth={2.7} />
              <span>{[supply, repair, 'airlock'][i]}</span>
            </button>
          );
        })}
        {step === 1 && <span className="eva-carry">{job === 0 ? '🔋' : job === 1 ? '💨' : '🔧'}</span>}
      </section>
      <footer>
        <p role="status">
          {error
            ? 'Stars could not be saved on this device.'
            : success
              ? fact
              : miss
                ? hint + ' Follow the gold ring.'
                : step === 0
                  ? <span className="said">Tap or drag to fly!</span>
                  : step === 1
                    ? 'Follow the gold ring.'
                    : hint}
        </p>
        {success && (
          <button
            data-eva-next=""
            onClick={() => {
              api.current.reset();
              setJob((job + 1) % jobs.length);
              setStep(0);
              setError(false);
            }}
          >
            {job === 2 ? 'Play again' : 'Next job'}
          </button>
        )}
      </footer>
    </main>
  );
}
