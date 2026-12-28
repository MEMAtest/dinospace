import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Volume2 } from 'lucide-react';
import { keepVoices } from '../../../data/keepVoices.js';
import HandHint from '../../little/HandHint.jsx';
import { useTalk } from '../dinos/useTalk.js';
import './jobShow.css';

const EARLY = 600; // a finger that is still on the cards does not ring the bell

// One trick on a stage of its own: the screen that every game with such tricks shares.
// `plan.kind`: which one. `makeWorld(canvas, options)`: its stage (see showStage.js). `phaseOf(state)`: what he is doing now;
// `isOpen(phase)`: is it his turn? `faceOf(state)`: a picture of what is asked for, if there is one. `onDone(misses)`: it is done, before the button comes. `onNext()`: he goes on.
// `recall`: with the sound off, what is asked comes back after each short answer.
export default function JobShow({
  plan,
  makeWorld,
  lines,
  picture,
  label,
  nextLabel,
  little,
  soundOn,
  phaseOf,
  isOpen,
  faceOf,
  playSfx,
  onMissed,
  onDone,
  onRound,
  onNext,
  recall = false,
}) {
  const host = useRef(null),
    world = useRef(null),
    mark = useRef(null),
    hear = useRef(null),
    finger = useRef(null),
    began = useRef(0),
    misses = useRef(0),
    lost = useRef(0);
  const [ready, setReady] = useState(false),
    [done, setDone] = useState(false),
    [hint, setHint] = useState(0),
    [touches, setTouches] = useState(0),
    [phase, setPhase] = useState(''),
    [face, setFace] = useState(null),
    [told, setTold] = useState(null);
  const talk = useTalk(soundOn),
    { say } = talk;
  useEffect(() => keepVoices(lines), [lines]);

  // What the stage has to tell.
  useEffect(() => {
    hear.current = (name, what) => {
      if (name === 'sfx') playSfx?.(what);
      if (name === 'say' || name === 'tell') say(...what);
      if (recall && (name === 'tell' || name === 'missed')) setTold({ late: name === 'missed' });
      if (name === 'missed') {
        misses.current += 1;
        say(...[what].flat());
        onMissed?.();
      }
      if (name !== 'finished') return;
      setDone(true);
      playSfx?.('levelup-big');
      world.current?.party();
      say(what.line);
      onDone(misses.current);
    };
  });
  useEffect(() => {
    const canvas = document.createElement('canvas');
    canvas.className = 'ms-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    host.current.prepend(canvas);
    let made = null;
    try {
      made = makeWorld(canvas, {
        reduced: Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches),
        on: (name, what) => hear.current?.(name, what),
        onLost: () => onNext(),
      });
    } catch (error) {
      // Without 3D pictures the game goes on without its tricks.
      console.warn('This trick needs 3D pictures', error);
      canvas.remove();
      queueMicrotask(onNext);
      return undefined;
    }
    canvas.show = made;
    world.current = made;
    began.current = performance.now();
    const first = made.begin(plan.kind, plan);
    queueMicrotask(() => {
      setReady(true);
      say(...first);
    });
    return () => {
      world.current = null;
      made.dispose();
      delete canvas.show;
      canvas.remove();
    };
    // One stage for one trick.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan]);

  // Where the hand would point, and how far he has come.
  useEffect(() => {
    if (!ready || done) return undefined;
    const timer = setInterval(() => {
      const w = world.current;
      if (!w) return;
      const [one] = w.targets(),
        now = w.state();
      if (mark.current) {
        mark.current.hidden = !one;
        if (one) Object.assign(mark.current.style, { left: `${one.x}px`, top: `${one.y}px` });
      }
      setPhase(phaseOf(now));
      setFace(faceOf?.(now) ?? null);
      onRound?.(now.round);
    }, 100);
    return () => clearInterval(timer);
  }, [done, faceOf, onRound, phaseOf, ready]);
  // First he hears it once more, and then a hand shows him where. It never does it for him.
  const [was, setWas] = useState('');
  if (was !== phase) {
    setWas(phase);
    // Once he has heard the song again, the hand is next, and not the song for ever.
    if (![phase, was].some((one) => one.startsWith('again'))) setHint(0);
  }
  const again = useCallback(() => {
    const once = world.current?.ask() ?? [];
    if (once.length) say(...once);
  }, [say]);
  const waits = ready && !done && isOpen(phase);
  // With the sound off a short word like "three" must not stay in the place of what is asked.
  useEffect(() => {
    if (soundOn || !told || !waits) return undefined;
    const timer = setTimeout(
      () => {
        const still = world.current?.ask() ?? [];
        if (still.length) say(...still);
      },
      told.late ? 4600 : 1700,
    );
    return () => clearTimeout(timer);
  }, [say, soundOn, told, waits]);
  // The sound goes off in the middle of a question: then he can read it.
  const quiet = useRef(!soundOn);
  useEffect(() => {
    if (quiet.current === !soundOn) return;
    quiet.current = !soundOn;
    if (!soundOn && waits) queueMicrotask(again);
  }, [again, soundOn, waits]);
  useEffect(() => {
    if (!waits || hint > 1) return undefined;
    const timer = setTimeout(
      () => {
        // Behind an open question like "Leave the game?" it keeps still.
        if (document.querySelector('[role="dialog"]')) {
          setTouches((n) => n + 1);
          return;
        }
        // In the middle of his song it does not start again: then only the hand helps.
        if (hint === 0 && !world.current?.state().done) again();
        setHint((n) => n + 1);
      },
      hint ? (little ? 5000 : 8000) : little ? 7000 : 10000,
    );
    return () => clearTimeout(timer);
  }, [again, hint, little, touches, waits]);

  const used = () => {
    setHint(0);
    setTouches((n) => n + 1);
  };
  const fingers = useMemo(() => {
    const lift = (event) => {
      if (finger.current === event.pointerId) finger.current = null;
    };
    return {
      onPointerDown(event) {
        if (event.button || finger.current !== null || event.target.closest('button')) return;
        if (performance.now() - began.current < EARLY) return;
        const box = event.currentTarget.getBoundingClientRect();
        if (world.current?.down(event.clientX - box.left, event.clientY - box.top)) {
          // Only a finger that did something keeps the others out: a thumb that rests on the screen does not.
          finger.current = event.pointerId;
          lost.current = 0;
          setHint(0);
          setTouches((n) => n + 1);
          return;
        }
        // He touches something that does nothing: soon the hand shows him the right place.
        if (!world.current || !isOpen(phaseOf(world.current.state()))) return;
        lost.current += 1;
        if (lost.current < 3) return;
        lost.current = 0;
        setHint(2);
      },
      onPointerUp: lift,
      onPointerCancel: lift,
      onPointerLeave: lift,
    };
  }, [isOpen, phaseOf]);

  return (
    <div
      ref={host}
      className="ms-stage"
      tabIndex={0}
      data-trick={plan.kind}
      data-phase={phase}
      aria-label={label}
      {...fingers}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget || !['Enter', ' '].includes(event.key) || event.repeat) return;
        event.preventDefault();
        used();
        world.current?.step();
      }}
      onContextMenu={(event) => event.preventDefault()}
    >
      <i ref={mark} className="ms-mark" aria-hidden="true" />
      {!done && (
        <button
          type="button"
          className="ms-hear"
          aria-label="Hear it again"
          disabled={!waits}
          onClick={() => {
            used();
            again();
          }}
        >
          <i aria-hidden="true">{face ?? picture}</i>
          <Volume2 aria-hidden="true" />
        </button>
      )}
      {!soundOn && <p className="ms-words">{talk.words}</p>}
      {done && (
        <div className="ms-end">
          <button type="button" className="ob-next ms-next" data-keep-going="" aria-label={nextLabel} onClick={onNext}>
            <ArrowRight aria-hidden="true" />
          </button>
        </div>
      )}
      <HandHint show={waits && hint > 1} mode="tap" from={() => (mark.current?.hidden ? null : mark.current)} />
    </div>
  );
}
