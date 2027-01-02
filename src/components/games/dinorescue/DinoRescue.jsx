import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, House, Volume2, VolumeX } from 'lucide-react';
import { GameBackButton } from '../../shared/Navigation.jsx';
import { useSteadyTaps } from '../../shared/useSteadyTaps.js';
import { useWholeTaps } from '../../shared/useWholeTaps.js';
import HandHint from '../../little/HandHint.jsx';
import ShopHelp from '../../little/games/shop/ShopHelp.jsx';
import { soundClip } from '../../little/games/letters/letterData.js';
import { keepVoices } from '../../../data/keepVoices.js';
import { useTalk } from '../dinos/useTalk.js';
import { HEARD } from './rescueList.js';
import { STOPS } from './rescuePlan.js';
import { RESCUE_LINES, SAY, TELL, camper } from './rescueWords.js';
import { createRescueWorld } from './rescueWorld.js';
import { Keys, Planks } from './RescueTray.jsx';
import { useRescue } from './useRescue.js';

const STEP_PIC = { track: '🐾', shade: '🦕', start: '👂', rhyme: '👂', read: '👀', spell: '🌉', letter: '🔑', word: '🔑', words: '🔑' };
const LITTLE_STEPS = ['👂', '🌉', '👂', '🔑'],
  BIG_STEPS = ['👂', '🌉', '👀', '🔑'];

function Rescue(props) {
  const { playerId, bigKid, soundOn, onToggleSound, playSfx, cancelNarration, onBack, onCelebrate, onGameEvent, onPhaseChange } =
    props;
  const little = !bigKid,
    reduced = useMemo(() => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches), []);
  const root = useRef(null),
    host = useRef(null),
    world = useRef(null),
    mark = useRef(null),
    ways = useRef(null),
    act = useRef({}),
    finger = useRef(null);
  const [ready, setReady] = useState(false),
    [broken, setBroken] = useState(false),
    [help, setHelp] = useState(false),
    [hint, setHint] = useState(0),
    [touches, setTouches] = useState(0);
  const talk = useTalk(soundOn),
    { say } = talk;

  useEffect(() => {
    onPhaseChange?.('play');
  }, [onPhaseChange]);
  useEffect(() => keepVoices(RESCUE_LINES, HEARD.map(soundClip)), []);
  useEffect(() => {
    const canvas = document.createElement('canvas');
    canvas.className = 'dr-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    host.current.prepend(canvas);
    let made = null;
    try {
      made = createRescueWorld(canvas, {
        reduced,
        who: playerId === 'askia' ? 'askia' : 'amari',
        on: (event, detail) => act.current.on?.(event, detail),
        onLost: () => setBroken(true),
      });
      canvas.rescue = made;
      world.current = made;
      queueMicrotask(() => setReady(true));
    } catch (error) {
      console.warn('Dino Rescue needs 3D pictures', error);
      canvas.remove();
      queueMicrotask(() => setBroken(true));
      return undefined;
    }
    return () => {
      world.current = null;
      made.dispose();
      delete canvas.rescue;
      canvas.remove();
    };
  }, [playerId, reduced]);

  const game = useRescue({ playerId, little, world, ready, talk, playSfx, onCelebrate, onGameEvent }),
    { save, view, at, stop, show, locked, wrong, typed, slips, stars, pictures, rightKey } = game;
  useEffect(() => {
    act.current.on = (event, detail) => {
      if (event === 'arrive') game.arrive(detail);
      if (event === 'star') {
        game.star();
        playSfx?.('chime');
      }
      if (event === 'splash') playSfx?.('splash');
      if (event === 'jump') playSfx?.('whee');
      if (event === 'bump') playSfx?.('boing');
    };
  });
  const fork = view === 'stop' && (at === 0 || at === 2),
    asking = view === 'stop' && !locked;

  // ---- if he stops, the question again, and then a hand. Nothing ever plays for him. ------------
  const active = ready && !broken && !help && (view === 'drive' || asking);
  useEffect(() => {
    if (!active || hint > 3) return undefined;
    const timer = setTimeout(
      () => {
        if (document.querySelector('[role="dialog"][aria-modal="true"]')) {
          setTouches((n) => n + 1);
          return;
        }
        if (hint === 0 && view === 'stop') game.ask();
        if (hint === 0 && view === 'drive' && save.done < 2) say(SAY.drive);
        setHint((n) => n + 1);
      },
      view === 'drive' ? 3200 : hint ? 6000 : little ? 9000 : 13000,
    );
    return () => clearTimeout(timer);
  }, [active, at, hint, touches, typed, view]); // eslint-disable-line react-hooks/exhaustive-deps
  const [scene, setScene] = useState('');
  const sceneNow = `${view}-${at}`;
  if (scene !== sceneNow) {
    setScene(sceneNow);
    setHint(0);
  }
  // Two wrong tries, or a long wait, and the right one glows.
  const glow = asking && (slips >= 2 || hint >= (little ? 2 : 3)) ? rightKey : null,
    pointing = active && (view === 'drive' ? hint > 0 : glow !== null && hint > 0);

  // ---- where things are on the screen --------------------------------------------------------------
  useEffect(() => {
    if (!ready) return undefined;
    const put = () => {
      const w = world.current;
      if (!w) return;
      const jeep = w.jeepAt();
      if (mark.current) {
        mark.current.style.left = `${jeep.x}px`;
        mark.current.style.top = `${jeep.y}px`;
      }
      if (!ways.current) return;
      const boxes = w.boxes(),
        still = w.settled();
      [...ways.current.children].forEach((el) => {
        const box = boxes.find(({ id }) => id === el.dataset.key);
        el.style.visibility = box && still ? 'visible' : 'hidden';
        if (!box) return;
        Object.assign(el.style, { left: `${box.x}px`, top: `${box.y}px`, width: `${box.w}px`, height: `${box.h}px` });
      });
    };
    put();
    const timer = setInterval(put, 60);
    return () => clearInterval(timer);
  }, [ready, sceneNow]);
  // The 3D picture keeps clear of the buttons.
  useEffect(() => {
    if (!ready) return undefined;
    const box = host.current,
      size = () => {
        const { top, height } = box.getBoundingClientRect(),
          tray = box.querySelector('.dr-tray')?.getBoundingClientRect(),
          card = box.querySelector('.dr-ask')?.getBoundingClientRect();
        // On a phone on its side the question stands at the left, and the ways keep clear of it.
        world.current?.under(
          tray ? (top + height - tray.top + 6) / height : 0.03,
          card && card.left > 40 ? (card.bottom - top + 4) / height : 0.03,
          card && card.left <= 40 && height < 420 ? (card.right + 4) / box.clientWidth : 0.015,
        );
      },
      eye = new ResizeObserver(size);
    size();
    eye.observe(box);
    box.querySelectorAll('.dr-tray, .dr-ask').forEach((el) => eye.observe(el));
    return () => eye.disconnect();
  }, [ready, sceneNow]);

  // ---- fingers ------------------------------------------------------------------------------------------
  const spotOf = (event) => {
    const box = host.current.getBoundingClientRect();
    return [event.clientX - box.left, event.clientY - box.top];
  };
  const down = (event) => {
    if (view !== 'drive' || !event.isPrimary || event.target.closest('button') || help) return;
    finger.current = event.pointerId;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    setHint(0);
    setTouches((n) => n + 1);
    world.current?.hold(true, spotOf(event)[0]);
  };
  const move = (event) => {
    if (view === 'drive' && event.pointerId === finger.current && event.buttons) world.current?.hold(true, spotOf(event)[0]);
  };
  const up = (event) => {
    if (event.pointerId !== finger.current) return;
    finger.current = null;
    world.current?.hold(false);
    setTouches((n) => n + 1);
  };
  useEffect(() => {
    const rest = () => world.current?.hold(false);
    window.addEventListener('blur', rest);
    return () => window.removeEventListener('blur', rest);
  }, []);
  const whole = useWholeTaps(sceneNow, (clientX, clientY) => {
    if (view !== 'camp' || help) return;
    const id = world.current?.touch(...spotOf({ clientX, clientY }));
    if (!id) return;
    playSfx?.('roar');
    say(camper(id));
  });
  const steady = useSteadyTaps(`${sceneNow}-${help}`);
  const keys = (event) => {
    if (view !== 'drive' || event.target.closest('button') || ![' ', 'Enter', 'ArrowUp'].includes(event.key)) return;
    event.preventDefault();
    world.current?.hold(true);
    setHint(0);
  };
  const touched = (run) => (value) => {
    setHint(0);
    setTouches((n) => n + 1);
    run(value);
  };
  // With a keyboard the arrow button is gone now, so the picture itself listens.
  useEffect(() => {
    if (view === 'drive' && document.activeElement === document.body) host.current?.focus({ preventScroll: true });
  }, [view]);
  const getRoot = useCallback(() => root.current, []);
  const steps = save.job ? save.job.stops.map((one) => STEP_PIC[one.do]) : little ? LITTLE_STEPS : BIG_STEPS;

  return (
    <div
      ref={root}
      className="dr-game"
      data-board-focus=""
      data-view={view}
      data-at={at}
      data-do={stop?.do}
      data-locked={locked || undefined}
      data-little={little || undefined}
    >
      <header className="little-focus-header game-back-bar">
        <GameBackButton onClick={view === 'camp' ? onBack : game.toCamp} label={view === 'camp' ? 'Back' : 'Back to the camp'} />
        <h1 className="sr-only">Dino Rescue</h1>
        {view === 'camp' ? (
          <p className="dr-found" role="img" aria-label={`${save.saved.length + save.eggs.length} dinosaurs saved`}>
            🦕<b>{save.saved.length + save.eggs.length}</b>
          </p>
        ) : (
          <ol className="dr-steps" aria-label={`Part ${Math.min(at + 1, STOPS + 1)} of ${STOPS + 1}`}>
            {[...steps, null].map((pic, i) => (
              <li key={i} data-state={i < save.at ? 'done' : i === at ? 'now' : 'next'}>
                {i < save.at ? (
                  <Check aria-hidden="true" />
                ) : pic ? (
                  <i aria-hidden="true">{pic}</i>
                ) : (
                  <House aria-hidden="true" />
                )}
              </li>
            ))}
          </ol>
        )}
        <button
          type="button"
          className="dr-round"
          data-tell="help"
          disabled={locked && view === 'stop'}
          onClick={() => setHelp(true)}
          aria-label="What does each thing do?"
        >
          <b aria-hidden="true">?</b>
        </button>
        <button
          type="button"
          className="dr-round"
          data-tell="sound"
          onClick={() => {
            cancelNarration?.();
            onToggleSound?.();
          }}
          aria-label={soundOn ? 'Turn sound off' : 'Turn sound on'}
        >
          {soundOn ? <Volume2 /> : <VolumeX />}
        </button>
      </header>
      {!soundOn && <p className="dr-words">{talk.words}</p>}
      <main
        ref={host}
        className="dr-stage"
        tabIndex={0}
        aria-label={view === 'drive' ? 'Hold to drive' : 'Dino Rescue'}
        onKeyDown={keys}
        onKeyUp={() => world.current?.hold(false)}
        {...steady}
        onPointerDown={(event) => {
          whole.onPointerDown(event);
          down(event);
        }}
        onPointerMove={move}
        onPointerUp={(event) => {
          whole.onPointerUp(event);
          up(event);
        }}
        onPointerCancel={(event) => {
          whole.onPointerCancel(event);
          up(event);
        }}
        onContextMenu={(event) => event.preventDefault()}
      >
        {broken && (
          <p className="dr-broken" role="alert">
            The jungle cannot be drawn just now. Go back and try again.
          </p>
        )}
        <i ref={mark} className="dr-mark" aria-hidden="true" />
        {view === 'drive' && (
          <span className="dr-stars" role="img" aria-label={`${stars} stars`}>
            ⭐<b>{stars}</b>
          </span>
        )}
        {!broken && view === 'camp' && (
          <button
            type="button"
            className="dr-go"
            data-tell="go"
            data-keep-going=""
            disabled={!ready}
            onClick={game.start}
            aria-label="Go on a rescue"
          >
            <ArrowRight aria-hidden="true" />
          </button>
        )}
        {view === 'stop' && show && (
          <button
            type="button"
            className="dr-ask"
            data-tell="ask"
            data-kind={show.text ? 'text' : undefined}
            data-long={show.text?.includes(' ') || undefined}
            disabled={locked}
            onClick={touched(game.ask)}
            aria-label={show.text ? `Read this: ${show.text}` : 'Hear it again'}
          >
            {show.letter && <b>{show.letter}</b>}
            {show.picture && pictures[show.picture] && <img src={pictures[show.picture]} alt="" />}
            {show.text && <span>{show.text}</span>}
            <Volume2 aria-hidden="true" />
          </button>
        )}
        {fork && (
          <div ref={ways} className="dr-ways" role="group" aria-label="Which way?" data-locked={locked || undefined}>
            {stop.cards.map((id, i) => (
              <button
                key={id}
                type="button"
                data-key={id}
                data-tell={i ? undefined : 'cards'}
                data-off={wrong.includes(id) || undefined}
                data-right={glow === id || undefined}
                disabled={locked || wrong.includes(id)}
                aria-label={stop.do === 'read' ? `The sign that says ${id}` : id}
                onClick={() => touched(game.choose)(id)}
              />
            ))}
          </div>
        )}
        {view === 'stop' && stop?.do === 'spell' && (
          <Planks keys={stop.keys} typed={typed} slips={wrong} glow={glow} locked={locked} press={touched(game.press)} />
        )}
        {view === 'stop' && at === 3 && (
          <Keys stop={stop} pictures={pictures} wrong={wrong} glow={glow} locked={locked} choose={touched(game.choose)} />
        )}
        <HandHint
          show={pointing}
          mode={view === 'drive' ? 'hold' : 'tap'}
          from={() => (view === 'drive' ? mark.current : (host.current?.querySelector(`[data-key="${rightKey}"]`) ?? null))}
        />
      </main>
      {help && <ShopHelp root={getRoot} say={say} tell={TELL} onClose={() => setHelp(false)} />}
    </div>
  );
}
export default function DinoRescue(props) {
  return <Rescue key={props.playerId} {...props} />;
}
