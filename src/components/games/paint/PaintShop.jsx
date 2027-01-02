import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Volume2, VolumeX } from 'lucide-react';
import { GameBackButton } from '../../shared/Navigation.jsx';
import { createOneFinger } from '../../shared/oneFinger.js';
import { useSteadyTaps } from '../../shared/useSteadyTaps.js';
import HandHint from '../../little/HandHint.jsx';
import { useTalk } from '../dinos/useTalk.js';
import { ROUND, needed } from './paintPlan.js';
import { createPaintWorld } from './paintWorld.js';
import { usePaint } from './usePaint.js';
import './paintShop.css';

const RAINBOW = ['#e45152', '#ed833c', '#f2c94c', '#3b9e64', '#4386cf', '#8658b8'];
// A splash of the colour that the toy would like to have.
const Splash = ({ hex }) => (
  <svg viewBox="0 0 120 120" aria-hidden="true">
    <defs>
      <linearGradient id="ps-rain" x1="0" y1="0" x2="1" y2="1">
        {RAINBOW.map((colour, i) => (
          <stop key={colour} offset={i / 5} stopColor={colour} />
        ))}
      </linearGradient>
      <radialGradient id="ps-gloss" cx=".36" cy=".26" r=".8">
        <stop offset="0" stopColor="#fff" stopOpacity=".62" />
        <stop offset=".3" stopColor="#fff" stopOpacity=".1" />
        <stop offset="1" stopColor="#000" stopOpacity=".14" />
      </radialGradient>
    </defs>
    {[hex ?? 'url(#ps-rain)', 'url(#ps-gloss)'].map((fill) => (
      <g key={fill} fill={fill}>
        <path d="M60 12c12 0 13 12 24 13s20-4 25 6-7 17-6 28 11 17 5 28-19 5-27 12-9 16-21 16-14-11-23-15-20 2-26-8 5-17 4-28S4 46 11 35s18-4 26-9S48 12 60 12z" />
        <circle cx="106" cy="105" r="8" />
        <circle cx="13" cy="103" r="6" />
      </g>
    ))}
    <ellipse cx="44" cy="36" rx="13" ry="7" fill="#fff" opacity=".65" transform="rotate(-28 44 36)" />
  </svg>
);

function Game(props) {
  const { playerId, bigKid, littleMode, soundOn, onToggleSound, playSfx, cancelNarration, onBack } = props,
    { onCelebrate, onGameEvent, onPhaseChange } = props,
    reduced = useMemo(() => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches), []);
  const host = useRef(null),
    world = useRef(null),
    ears = useRef(null),
    from = useRef(null),
    to = useRef(null);
  const [ready, setReady] = useState(false),
    [broken, setBroken] = useState(false),
    [hint, setHint] = useState(null),
    [touches, setTouches] = useState(0),
    [finger] = useState(createOneFinger);
  const talk = useTalk(soundOn),
    big = bigKid ?? !littleMode;

  useEffect(() => {
    onPhaseChange?.('play');
  }, [onPhaseChange]);
  useEffect(() => {
    const canvas = document.createElement('canvas');
    canvas.className = 'ps-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    host.current.prepend(canvas);
    let made = null;
    try {
      made = createPaintWorld(canvas, { reduced, onLost: () => setBroken(true), on: (...what) => ears.current?.(...what) });
      canvas.shop = made;
      world.current = made;
      queueMicrotask(() => setReady(true));
    } catch (error) {
      console.warn('The paint shop needs 3D pictures', error);
      canvas.remove();
      queueMicrotask(() => setBroken(true));
      return undefined;
    }
    return () => {
      world.current = null;
      made.dispose();
      delete canvas.shop;
      canvas.remove();
    };
  }, [reduced]);

  const { ui, act, heard } = usePaint({ playerId, big: Boolean(big), world, ready, talk, playSfx, onCelebrate, onGameEvent }),
    { phase, job, drops, places } = ui,
    // With a wrong paint in it, the bowl can be tipped out.
    stuck = phase === 'pots' && drops.length === 1 && !needed(job, drops),
    scene = `${job?.n}-${phase}-${drops.length}`;
  useEffect(() => {
    ears.current = heard;
  }, [heard]);

  // ---- after a long wait he hears it again, and then something points. It never does it for him. ---------------
  const active = ready && !broken && ['pots', 'stir', 'paint'].includes(phase),
    wait = phase === 'pots' ? (ui.slips > 1 ? 4500 : big ? 12000 : 8000) : 3000;
  useEffect(() => {
    if (!active) return undefined;
    const timer = setTimeout(() => {
      if (document.querySelector('[role="dialog"][aria-modal="true"]')) return;
      setHint(act('help') ?? null);
      setTouches((n) => n + 1);
    }, wait);
    return () => clearTimeout(timer);
  }, [act, active, touches, scene, wait]);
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
    act(name, ...rest);
  };

  const steady = useSteadyTaps(`${job?.n}-${phase === 'party'}`);
  const spot = (event) => {
    const box = host.current.getBoundingClientRect();
    return [event.clientX - box.left, event.clientY - box.top];
  };
  const rubs = phase === 'stir' || phase === 'paint';
  const down = (event) => {
    if (event.target.closest('button') || event.button > 0 || !finger.down(event)) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    touched();
    world.current?.down(...spot(event));
  };
  const move = (event) => {
    if (finger.move(event)) world.current?.move(...spot(event));
  };
  const lift = (event) => {
    if (finger.up(event)) world.current?.up();
  };
  const done = job ? (job.n % ROUND) + (phase === 'party' ? 1 : 0) : 0;

  return (
    <div
      className="ps-game"
      data-board-focus=""
      data-phase={phase}
      data-ready-game={ready || undefined}
      onPointerDownCapture={steady.onPointerDownCapture}
      onClickCapture={steady.onClickCapture}
    >
      <header className="little-focus-header game-back-bar">
        <GameBackButton onClick={onBack} label="Back" />
        <h1 className="sr-only">Paint Shop</h1>
        <p className="ps-steps" aria-label={`${done} of ${ROUND} toys painted`}>
          {Array.from({ length: ROUND }, (_, i) => (
            <i key={i} data-on={i < done || undefined} />
          ))}
        </p>
        <button
          type="button"
          className="ps-round"
          onClick={() => {
            cancelNarration?.();
            onToggleSound?.();
          }}
          aria-label={soundOn ? 'Turn sound off' : 'Turn sound on'}
        >
          {soundOn ? <Volume2 /> : <VolumeX />}
        </button>
      </header>
      {!soundOn && talk.words && <p className="ps-words">{talk.words}</p>}
      <main
        ref={host}
        className="ps-stage"
        aria-label="Paint Shop"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={lift}
        onPointerCancel={lift}
        onContextMenu={(event) => event.preventDefault()}
      >
        {broken && (
          <p className="ps-broken" role="alert">
            The paint shop cannot open just now. Go back and try again.
          </p>
        )}
        {ready && job && phase !== 'party' && (
          <button
            type="button"
            className="ps-wish"
            onClick={() => press('again')}
            aria-label={job.free ? 'Any colour you like. Hear it again' : `${job.want}. Hear it again`}
          >
            <Splash hex={job.hex} />
            <Volume2 className="ps-ear" aria-hidden="true" />
          </button>
        )}
        {ready &&
          places.map(({ name, x, y, wide, high }) => {
            const bowl = name === 'Bowl';
            if (bowl && !stuck) return null;
            return (
              <button
                key={name}
                type="button"
                className="ps-pot"
                data-pot={name}
                style={{ left: x, top: y, width: wide, height: high }}
                disabled={phase !== 'pots'}
                onClick={() => (bowl ? press('tip') : press('pot', name))}
                aria-label={bowl ? 'Empty the bowl' : `${name} paint`}
              />
            );
          })}
        {/* For a keyboard or a switch. */}
        {ready && rubs && (
          <button type="button" className="ps-do" onClick={() => press('step')}>
            {phase === 'stir' ? 'Mix' : 'Paint'}
          </button>
        )}
        {ready && phase === 'party' && (
          <button type="button" className="ps-go" data-keep-going="round" onClick={() => press('next')} aria-label="Next toy">
            <ArrowRight aria-hidden="true" />
          </button>
        )}
        {hint?.x !== undefined && (
          <>
            <i ref={from} className="ps-spot" style={{ left: hint.x, top: hint.y }} />
            <i ref={to} className="ps-spot" style={{ left: hint.to.x, top: hint.to.y }} />
          </>
        )}
        <HandHint show={Boolean(active && hint?.x !== undefined)} from={() => from.current} to={() => to.current} />
        <HandHint
          show={Boolean(active && hint?.pot)}
          mode="tap"
          from={() => host.current?.querySelector(`[data-pot="${hint?.pot}"]`)}
        />
      </main>
    </div>
  );
}
export default function PaintShop(props) {
  return <Game key={props.playerId} {...props} />;
}
