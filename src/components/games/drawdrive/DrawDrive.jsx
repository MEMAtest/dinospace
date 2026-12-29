import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, RotateCcw, Trash2, Volume2, VolumeX } from 'lucide-react';
import { GameBackButton } from '../../shared/Navigation.jsx';
import { useSteadyTaps } from '../../shared/useSteadyTaps.js';
import HandHint from '../../little/HandHint.jsx';
import { soundClip } from '../../little/games/letters/letterData.js';
import { keepVoices } from '../../../data/keepVoices.js';
import { useTalk } from '../dinos/useTalk.js';
import { createHum } from '../racer/raceSound.js';
import DrawBook from './DrawBook.jsx';
import { CARS, shownWord } from './drawPlan.js';
import { DRAW_LINES, SAY } from './drawWords.js';
import { createDrawWorld } from './drawWorld.js';
import { useDraw } from './useDraw.js';

function Game(props) {
  const { playerId, bigKid, soundOn, onToggleSound, playSfx, cancelNarration, onBack, onCelebrate, onGameEvent, onPhaseChange } =
    props;
  const little = !bigKid,
    reduced = useMemo(() => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches), []);
  const host = useRef(null),
    world = useRef(null),
    hum = useRef(null),
    mark = useRef(null),
    goal = useRef(null),
    act = useRef({}),
    finger = useRef(null);
  const [ready, setReady] = useState(false),
    [broken, setBroken] = useState(false),
    [book, setBook] = useState(false),
    [pictures, setPictures] = useState({}),
    [hint, setHint] = useState(0),
    [touches, setTouches] = useState(0),
    [dot, setDot] = useState(false);
  const talk = useTalk(soundOn);

  useEffect(() => {
    onPhaseChange?.('play');
  }, [onPhaseChange]);
  useEffect(() => keepVoices(DRAW_LINES, 'satpin'.split('').map(soundClip)), []);
  useEffect(() => {
    const canvas = document.createElement('canvas');
    canvas.className = 'dd-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    host.current.prepend(canvas);
    let made = null;
    try {
      made = createDrawWorld(canvas, {
        reduced,
        who: playerId === 'askia' ? 'askia' : 'amari',
        on: (event, detail) => act.current.on?.(event, detail),
        onLost: () => setBroken(true),
      });
      canvas.draw = made;
      world.current = made;
      queueMicrotask(() => setReady(true));
    } catch (error) {
      console.warn('Draw and Drive needs 3D pictures', error);
      canvas.remove();
      queueMicrotask(() => setBroken(true));
      return undefined;
    }
    return () => {
      world.current = null;
      made.dispose();
      delete canvas.draw;
      canvas.remove();
    };
  }, [playerId, reduced]);

  const game = useDraw({ playerId, little, world, ready, talk, playSfx, onCelebrate, onGameEvent }),
    { save, item, view, stars, own, scene } = game;
  useEffect(() => {
    act.current.on = game.on;
  });
  useEffect(() => {
    hum.current = createHum();
    return () => hum.current.dispose();
  }, []);
  useEffect(() => hum.current?.setOn(soundOn), [soundOn]);

  // ---- if he stops, the question again, and then a hand. Nothing ever plays for him. ------------
  const active = ready && !broken && !book && view !== 'end' && !(view === 'free' && own);
  useEffect(() => {
    if (!active || hint > 2) return undefined;
    const timer = setTimeout(
      () => {
        if (finger.current !== null || document.querySelector('[role="dialog"][aria-modal="true"]')) {
          setTouches((n) => n + 1);
          return;
        }
        if (hint === 1) game.ask();
        setHint((n) => n + 1);
      },
      view === 'drive' ? 2600 : hint ? 6000 : 3600,
    );
    return () => clearTimeout(timer);
  }, [active, hint, scene, touches]); // eslint-disable-line react-hooks/exhaustive-deps
  const [was, setWas] = useState('');
  if (was !== scene) {
    setWas(scene);
    setHint(0);
  }
  useEffect(() => {
    if (!ready) return undefined;
    const timer = setInterval(() => {
      const w = world.current;
      if (!w) return;
      const at = w.mark();
      if (mark.current) Object.assign(mark.current.style, { left: `${at.x}px`, top: `${at.y}px` });
      const to = w.ahead();
      if (goal.current) Object.assign(goal.current.style, { left: `${to.x}px`, top: `${to.y}px` });
      setDot(w.dot());
      const { mode, v } = w.state();
      hum.current?.set(mode === 'drive' ? v : 0);
    }, 60);
    return () => clearInterval(timer);
  }, [ready]);
  // The picture keeps clear of the buttons.
  useEffect(() => {
    if (!ready) return undefined;
    const box = host.current,
      fit = () => {
        const { width, height } = box.getBoundingClientRect(),
          button = box.querySelector('.dd-ask')?.getBoundingClientRect(),
          side = (button?.width ?? 60) + 14,
          low = height < 470 || width > height;
        world.current?.under(
          low
            ? { bottom: 0.03, top: 0.03, left: side / width, right: side / width }
            : { bottom: view === 'end' ? 0.2 : (side + 6) / height, top: side / height, left: 0.02, right: 0.02 },
        );
      },
      eye = new ResizeObserver(fit);
    fit();
    eye.observe(box);
    return () => eye.disconnect();
  }, [ready, scene, view]);

  // ---- fingers ------------------------------------------------------------------------------------------
  const spotOf = (event) => {
    const box = host.current.getBoundingClientRect();
    return [event.clientX - box.left, event.clientY - box.top];
  };
  const down = (event) => {
    if (event.target.closest('button') || book || view === 'end') return;
    if (finger.current !== null) {
      // A hand that only rests on the picture gives way to the finger that draws.
      if (view === 'drive' || world.current?.busy()) return;
      world.current?.release();
    }
    finger.current = event.pointerId;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      /* an older tablet */
    }
    hum.current?.wake();
    setHint(0);
    if (view === 'drive') world.current?.hold(true);
    else {
      world.current?.press(...spotOf(event));
      // Too far from the start: the hand shows where it is.
      if (view === 'draw' && !world.current?.busy()) setHint(world.current?.dot() === dot ? 1 : 0);
    }
  };
  const move = (event) => {
    if (event.pointerId !== finger.current || view === 'drive') return;
    world.current?.slide(...spotOf(event));
    if (hint && world.current?.busy()) setHint(0);
  };
  const rest = useCallback(() => {
    finger.current = null;
    world.current?.hold(false);
    world.current?.release();
  }, []);
  const up = (event) => {
    if (event.pointerId !== finger.current) return;
    rest();
    setTouches((n) => n + 1);
  };
  useEffect(() => {
    window.addEventListener('blur', rest);
    return () => window.removeEventListener('blur', rest);
  }, [rest]);
  const steady = useSteadyTaps(`${scene}-${book}`);
  const keys = (event) => {
    if (view !== 'drive' || event.target.closest('button') || ![' ', 'Enter', 'ArrowUp'].includes(event.key)) return;
    event.preventDefault();
    world.current?.hold(true);
    setHint(0);
  };
  useEffect(() => {
    if (view === 'drive' && !document.activeElement?.closest('[role="dialog"]')) host.current?.focus({ preventScroll: true });
  }, [view]);

  const openBook = () => {
    playSfx?.('tap');
    rest();
    talk.say(SAY.pick);
    setBook(true);
  };
  const page = (id) => {
    playSfx?.('tap');
    if (id !== 'car') return;
    talk.say(SAY.car);
    if (!pictures.racer) setPictures(Object.fromEntries(CARS.map((car) => [car, world.current.picture(car)])));
  };
  const face = item.kind === 'word' ? shownWord(item) : item.kind === 'letter' || item.kind === 'number' ? item.id : null;

  return (
    <div className="dd-game" data-board-focus="" data-view={view} data-id={item.id} data-little={little || undefined}>
      <header className="little-focus-header game-back-bar">
        <GameBackButton onClick={onBack} label="Back" />
        <h1 className="sr-only">Draw and Drive</h1>
        <p className="dd-stars" role="img" aria-label={`${stars} stars`}>
          ⭐<b>{stars}</b>
        </p>
        <button
          type="button"
          className="dd-round"
          onClick={() => {
            cancelNarration?.();
            onToggleSound?.();
          }}
          aria-label={soundOn ? 'Turn sound off' : 'Turn sound on'}
        >
          {soundOn ? <Volume2 /> : <VolumeX />}
        </button>
      </header>
      {!soundOn && <p className="dd-words">{talk.words}</p>}
      <main
        ref={host}
        className="dd-stage"
        tabIndex={0}
        aria-label={view === 'drive' ? 'Hold to drive' : 'Draw the road'}
        onKeyDown={keys}
        onKeyUp={() => world.current?.hold(false)}
        {...steady}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onContextMenu={(event) => event.preventDefault()}
      >
        {broken && (
          <p className="dd-broken" role="alert">
            The road cannot be drawn just now. Go back and try again.
          </p>
        )}
        <i ref={mark} className="dd-mark" aria-hidden="true" />
        <i ref={goal} className="dd-mark" aria-hidden="true" />
        <button
          type="button"
          className="dd-ask"
          disabled={!ready}
          onClick={game.ask}
          aria-label="Hear it again"
          data-word={face?.length > 1 || undefined}
        >
          {face ? <b>{face}</b> : <span aria-hidden="true">{item.kind === 'own' ? '✏️' : '👂'}</span>}
          <Volume2 aria-hidden="true" />
        </button>
        <button type="button" className="dd-open" disabled={!ready} onClick={openBook} aria-label="Pick something else to draw">
          <i aria-hidden="true">
            <u />
            <u />
            <u />
            <u />
          </i>
        </button>
        {view === 'free' && own > 0 && (
          <>
            <button type="button" className="dd-side" onClick={game.rub} aria-label="Rub out the road">
              <Trash2 aria-hidden="true" />
            </button>
            <button type="button" className="dd-go" data-keep-going="" onClick={game.go} aria-label="Drive on your road">
              <ArrowRight aria-hidden="true" />
            </button>
          </>
        )}
        {view === 'end' && (
          <>
            <button type="button" className="dd-side" onClick={game.again} aria-label="Drive it again">
              <RotateCcw aria-hidden="true" />
            </button>
            <button type="button" className="dd-go" data-keep-going="round" onClick={game.next} aria-label="Draw the next one">
              <ArrowRight aria-hidden="true" />
            </button>
          </>
        )}
        <HandHint
          key={`${view}-${dot}`}
          show={active && hint > 0}
          mode={view === 'drive' ? 'hold' : dot ? 'tap' : 'drag'}
          from={() => (mark.current?.style.left ? mark.current : null)}
          to={() => goal.current}
        />
        {book && (
          <DrawBook
            playerId={playerId}
            little={little}
            save={save}
            item={item}
            pictures={pictures}
            onPage={page}
            onCar={game.wear}
            onPick={(id) => {
              playSfx?.('success');
              setBook(false);
              game.open(id);
            }}
            onClose={() => {
              playSfx?.('tap');
              talk.stop();
              setBook(false);
            }}
          />
        )}
      </main>
    </div>
  );
}
export default function DrawDrive(props) {
  return <Game key={props.playerId} {...props} />;
}
