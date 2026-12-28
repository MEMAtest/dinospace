import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Volume2, VolumeX } from 'lucide-react';
import { GameBackButton } from '../../shared/Navigation.jsx';
import { useSteadyTaps } from '../../shared/useSteadyTaps.js';
import HandHint from '../../little/HandHint.jsx';
import { keepVoices } from '../../../data/keepVoices.js';
import { useTalk } from '../dinos/useTalk.js';
import { STOPS } from './carnivalPlan.js';
import { CARNIVAL_LINES } from './carnivalWords.js';
import { createCarnivalWorld } from './carnivalWorld.js';
import { useCarnival } from './useCarnival.js';
import './carnival.css';

const ICON = { line: '🐾', drums: '🥁', paint: '🖌️', tower: '🔔', dance: '💃', lights: '💡', stones: '🐸', own: '⭐' };
const BEAT = 430; // how fast the drum goes on while a finger rests on it

function Game(props) {
  const { playerId, bigKid, soundOn, onToggleSound, playSfx, cancelNarration, onBack, onCelebrate, onGameEvent, onPhaseChange } =
      props,
    reduced = useMemo(() => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches), []);
  const host = useRef(null),
    world = useRef(null),
    ears = useRef(null),
    finger = useRef(null),
    rolling = useRef(null),
    from = useRef(null),
    to = useRef(null);
  const [ready, setReady] = useState(false),
    [broken, setBroken] = useState(false),
    [hint, setHint] = useState(null),
    [touches, setTouches] = useState(0);
  const talk = useTalk(soundOn);

  useEffect(() => {
    onPhaseChange?.('play');
  }, [onPhaseChange]);
  useEffect(() => keepVoices(CARNIVAL_LINES), []);
  useEffect(() => {
    const canvas = document.createElement('canvas');
    canvas.className = 'cv-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    host.current.prepend(canvas);
    let made = null;
    try {
      made = createCarnivalWorld(canvas, { reduced, onLost: () => setBroken(true), on: (...what) => ears.current?.(...what) });
      canvas.carnival = made;
      world.current = made;
      queueMicrotask(() => setReady(true));
    } catch (error) {
      console.warn('The carnival needs 3D pictures', error);
      canvas.remove();
      queueMicrotask(() => setBroken(true));
      return undefined;
    }
    return () => {
      world.current = null;
      made.dispose();
      delete canvas.carnival;
      canvas.remove();
    };
  }, [reduced]);

  const { ui, act, heard } = useCarnival({
      playerId,
      big: Boolean(bigKid),
      world,
      ready,
      talk,
      soundOn,
      playSfx,
      onCelebrate,
      onGameEvent,
    }),
    { phase, kind, stop } = ui,
    drumming = ready && (phase === 'march' || phase === 'fair'),
    scene = `${ui.show}-${stop}-${phase}`;
  useEffect(() => {
    ears.current = heard;
  }, [heard]);
  // The picture keeps clear of the drum and the card.
  useEffect(() => {
    if (!ready) return undefined;
    const fit = () => {
      const { width, height } = host.current.getBoundingClientRect(),
        low = Math.min(width, height);
      world.current?.under({
        top: phase === 'act' ? (low * 0.13 + 14) / height : 0.05,
        bottom: phase === 'act' || phase === 'busy' ? 26 / height : (low * 0.26 + 26) / height,
      });
    };
    const eye = new ResizeObserver(fit);
    fit();
    eye.observe(host.current);
    return () => eye.disconnect();
  }, [ready, phase]);

  // ---- after a long wait he hears it again, and then a hand points. It never does it for him. -----------------
  const active = ready && !broken && (phase === 'act' || phase === 'march'),
    stuck = ui.slips >= 2;
  useEffect(() => {
    if (!active) return undefined;
    const timer = setTimeout(
      () => {
        if (document.querySelector('[role="dialog"][aria-modal="true"]')) return;
        setHint(act('help') ?? null);
        setTouches((n) => n + 1);
      },
      phase === 'march' ? 5000 : stuck ? 5000 : bigKid ? 14000 : 9000,
    );
    return () => clearTimeout(timer);
  }, [act, active, touches, scene, stuck, bigKid, phase]);
  const [was, setWas] = useState('');
  if (was !== scene) {
    setWas(scene);
    setHint(null);
  }
  const touched = () => {
    setHint(null);
    setTouches((n) => n + 1);
    act('touched');
  };
  const press = (name, ...rest) => {
    touched();
    return act(name, ...rest);
  };

  // ---- the drum: one tap is one step, and a finger that stays keeps the beat ----------------------------------
  const rest = () => {
    clearInterval(rolling.current);
    rolling.current = null;
  };
  useEffect(() => rest, [drumming]);
  const roll = (event) => {
    if (event.button > 0 || rolling.current) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    press('drum');
    rolling.current = setInterval(() => act('drum'), BEAT);
  };

  const steady = useSteadyTaps(scene);
  const spot = (event) => {
    const box = host.current.getBoundingClientRect();
    return [event.clientX - box.left, event.clientY - box.top];
  };
  const down = (event) => {
    if (event.target.closest('button') || event.button > 0 || finger.current !== null) return;
    if (phase === 'fair') {
      press('sky', ...spot(event));
      return;
    }
    if (phase !== 'act') return;
    finger.current = event.pointerId;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    touched();
    world.current?.down(...spot(event));
  };
  const move = (event) => {
    if (finger.current === event.pointerId) world.current?.move(...spot(event));
  };
  const lift = (event) => {
    if (finger.current !== event.pointerId) return;
    finger.current = null;
    world.current?.up();
  };

  return (
    <div
      className="cv-game"
      data-board-focus=""
      data-phase={phase}
      data-kind={(phase === 'act' && kind) || undefined}
      data-ready-game={ready || undefined}
      onPointerDownCapture={steady.onPointerDownCapture}
      onClickCapture={steady.onClickCapture}
    >
      <header className="little-focus-header game-back-bar">
        <GameBackButton onClick={onBack} label="Back" />
        <h1 className="sr-only">Pattern Parade</h1>
        <button
          type="button"
          className="cv-round"
          onClick={() => {
            cancelNarration?.();
            onToggleSound?.();
          }}
          aria-label={soundOn ? 'Turn sound off' : 'Turn sound on'}
        >
          {soundOn ? <Volume2 /> : <VolumeX />}
        </button>
      </header>
      {!soundOn && talk.words && <p className="cv-words">{talk.words}</p>}
      <main
        ref={host}
        className="cv-stage"
        aria-label="Pattern Parade"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={lift}
        onPointerCancel={lift}
        onContextMenu={(event) => event.preventDefault()}
      >
        {broken && (
          <p className="cv-broken" role="alert">
            The parade cannot start just now. Go back and try again.
          </p>
        )}
        {ready && phase === 'act' && (
          <button type="button" className="cv-card" onClick={() => press('again')} aria-label="Hear it again">
            <span aria-hidden="true">{ICON[kind]}</span>
            <Volume2 className="cv-ear" aria-hidden="true" />
          </button>
        )}
        {/* For a keyboard or a switch: one press does the next thing. */}
        {ready && phase === 'act' && (
          <button type="button" className="cv-do" onClick={() => world.current?.next()}>
            Do the next one
          </button>
        )}
        {drumming && (
          <button
            type="button"
            className="cv-drum"
            onPointerDown={roll}
            onPointerUp={rest}
            onPointerCancel={rest}
            onLostPointerCapture={rest}
            onClick={(event) => event.detail === 0 && press('drum')}
            aria-label="Beat the drum and march"
          >
            <DrumArt key={ui.n} />
          </button>
        )}
        {ready && phase === 'fair' && (
          <button type="button" className="cv-go" data-keep-going="round" onClick={() => press('next')} aria-label="Go on">
            <ArrowRight aria-hidden="true" />
          </button>
        )}
        {ready && phase !== 'fair' && (
          <p className="cv-steps" aria-label={`${Math.min(stop + 1, STOPS)} of ${STOPS}`}>
            {Array.from({ length: STOPS }, (_, i) => (
              <i key={i} data-on={i < stop || undefined} data-now={i === stop || undefined} />
            ))}
            <b aria-hidden="true">🎪</b>
          </p>
        )}
        {hint?.x !== undefined && (
          <>
            <i ref={from} className="cv-spot" style={{ left: hint.x, top: hint.y }} />
            {hint.to && <i ref={to} className="cv-spot" style={{ left: hint.to.x, top: hint.to.y }} />}
          </>
        )}
        <HandHint
          show={Boolean(active && hint?.x !== undefined)}
          mode={hint?.to ? 'drag' : 'tap'}
          from={() => from.current}
          to={() => to.current}
        />
        <HandHint show={Boolean(active && hint?.drum)} mode="tap" from={() => host.current?.querySelector('.cv-drum')} />
      </main>
    </div>
  );
}
const DrumArt = () => (
  <svg viewBox="0 0 120 104" aria-hidden="true">
    <path d="M12 38v34c0 14 22 24 48 24s48-10 48-24V38z" fill="#ff4b5c" />
    <path d="M12 44l19 42 14-34 15 43 15-43 14 34 19-42" fill="none" stroke="#fff" strokeWidth="5" strokeLinejoin="round" />
    <ellipse cx="60" cy="38" rx="50" ry="22" fill="#ffc91f" />
    <ellipse cx="60" cy="36" rx="42" ry="17" fill="#fffaf0" />
    <g className="cv-sticks" stroke="#c98a4b" strokeWidth="6" strokeLinecap="round" fill="#fff3d9">
      <path d="M96 4L66 34" />
      <path d="M24 4l26 30" />
      <circle cx="65" cy="35" r="6" />
      <circle cx="51" cy="35" r="6" />
    </g>
  </svg>
);
export default function Carnival(props) {
  return <Game key={props.playerId} {...props} />;
}
