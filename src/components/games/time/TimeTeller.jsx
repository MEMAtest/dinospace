import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Play, Square, Volume2, VolumeX } from 'lucide-react';
import { GameBackButton } from '../../shared/Navigation.jsx';
import { useSteadyTaps } from '../../shared/useSteadyTaps.js';
import { useWholeTaps } from '../../shared/useWholeTaps.js';
import HandHint from '../../little/HandHint.jsx';
import { keepVoices } from '../../../data/keepVoices.js';
import { timeLabel } from '../../../data/timeLineAdventure.js';
import { useTalk } from '../dinos/useTalk.js';
import DayClock from './DayClock.jsx';
import { AskCard, Choices, Digits } from './DayAsk.jsx';
import DayPicker from './DayPicker.jsx';
import { EVENTS, STOPS, clockOf } from './dayPlan.js';
import { DAY_LINES, EVENT_NAME } from './dayWords.js';
import { createDayWorld } from './dayWorld.js';
import { useDay } from './useDay.js';
import './time.css';

function Game(props) {
  const { playerId, bigKid, soundOn, onToggleSound, playSfx, cancelNarration, onBack, onCelebrate, onGameEvent, onPhaseChange } =
      props,
    little = !bigKid,
    reduced = useMemo(() => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches), []);
  const host = useRef(null),
    world = useRef(null),
    side = useRef(null),
    spotsRef = useRef({});
  const [ready, setReady] = useState(false),
    [broken, setBroken] = useState(false),
    [spots, setSpots] = useState([]),
    [hint, setHint] = useState(null),
    [touches, setTouches] = useState(0);
  const talk = useTalk(soundOn);

  useEffect(() => {
    onPhaseChange?.('play');
  }, [onPhaseChange]);
  useEffect(() => keepVoices(DAY_LINES), []);
  useEffect(() => {
    const canvas = document.createElement('canvas');
    canvas.className = 'tt-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    host.current.prepend(canvas);
    let made = null;
    try {
      made = createDayWorld(canvas, { reduced, onLost: () => setBroken(true) });
      canvas.day = made;
      world.current = made;
      queueMicrotask(() => setReady(true));
    } catch (error) {
      console.warn('Time Teller needs 3D pictures', error);
      canvas.remove();
      queueMicrotask(() => setBroken(true));
      return undefined;
    }
    return () => {
      world.current = null;
      made.dispose();
      delete canvas.day;
      canvas.remove();
    };
  }, [reduced]);

  const { ui, act } = useDay({ playerId, little, world, ready, talk, playSfx, onCelebrate, onGameEvent }),
    { phase, kind, save } = ui,
    onMap = phase === 'map',
    party = phase === 'party',
    asking = ready && (phase === 'ask' || phase === 'run'),
    turning = phase === 'ask' && (kind === 'set' || kind === 'later'),
    // The big clock is there while he works with it, and at the end of the day.
    clocks = asking || party,
    time = clockOf(ui.day);

  // The picture keeps clear of the clock.
  useEffect(() => {
    if (!ready) return undefined;
    const box = host.current,
      fit = () => {
        const { width, height, left, top } = box.getBoundingClientRect(),
          panel = clocks ? side.current?.getBoundingClientRect() : null,
          wide = width > height,
          photos = party ? 0.17 : 0.03;
        world.current?.under({
          left: 0.015,
          right: panel && wide ? (width - (panel.left - left)) / width + 0.01 : 0.015,
          top: wide ? photos : party ? 0.12 : 0.03,
          bottom: panel && !wide ? (height - (panel.top - top)) / height + 0.01 : wide ? 0.04 : 0.16,
        });
      },
      eye = new ResizeObserver(fit);
    fit();
    eye.observe(box);
    if (side.current) eye.observe(side.current);
    return () => eye.disconnect();
  }, [ready, clocks, party]);
  // Everything that waits for a finger is a button for the keyboard too.
  const doing = ready && phase === 'do';
  useEffect(() => {
    if (!doing) return undefined;
    let was = '';
    const timer = setInterval(() => {
      const w = world.current;
      if (!w?.settled()) return;
      const list = w.waiting().map((n) => ({ n, ...w.find(n) })),
        now = list.map(({ n, x, y }) => `${n}:${Math.round(x / 3)},${Math.round(y / 3)}`).join();
      if (now !== was) setSpots(list);
      was = now;
    }, 150);
    return () => {
      clearInterval(timer);
      setSpots([]);
    };
  }, [doing]);

  // ---- after a long wait he hears it again, and then a hand points. It never does it for him. ---------------------
  const active = ready && !broken && (phase === 'ask' || phase === 'do'),
    scene = `${ui.round}-${phase === 'do' || phase === 'end'}`,
    stuck = ui.slips >= 2 && phase === 'ask';
  useEffect(() => {
    if (!active) return undefined;
    const timer = setTimeout(
      () => {
        if (document.querySelector('[role="dialog"][aria-modal="true"]')) return;
        setHint(act('help') ?? null);
        setTouches((n) => n + 1);
      },
      stuck ? 4000 : phase === 'do' ? 5000 : little ? 9000 : 14000,
    );
    return () => clearTimeout(timer);
  }, [act, active, touches, scene, stuck, little, phase]);
  const [was, setWas] = useState('');
  if (was !== `${scene}-${phase}`) {
    setWas(`${scene}-${phase}`);
    setHint(null);
  }
  const press = (name, ...rest) => {
    setHint(null);
    setTouches((n) => n + 1);
    return act(name, ...rest);
  };

  const steady = useSteadyTaps(scene);
  const taps = useWholeTaps(scene, (x, y) => {
    if (phase !== 'do') return;
    const box = host.current.getBoundingClientRect(),
      n = world.current?.touch(x - box.left, y - box.top);
    if (n !== null && n !== undefined) press('touch', n);
  });
  const back = onMap || !ready ? onBack : () => act('close');
  const from = (name) => () => host.current?.querySelector(name);

  return (
    <div
      className="tt-game"
      data-board-focus=""
      data-phase={phase}
      data-kind={kind ?? undefined}
      data-ready-game={ready || undefined}
      onPointerDownCapture={steady.onPointerDownCapture}
      onClickCapture={steady.onClickCapture}
    >
      <header className="little-focus-header game-back-bar">
        <GameBackButton onClick={back} label="Back" />
        <h1 className="sr-only">Time Teller</h1>
        <button
          type="button"
          className="tt-round"
          onClick={() => {
            cancelNarration?.();
            onToggleSound?.();
          }}
          aria-label={soundOn ? 'Turn sound off' : 'Turn sound on'}
        >
          {soundOn ? <Volume2 /> : <VolumeX />}
        </button>
      </header>
      {!soundOn && <p className="tt-words">{talk.words}</p>}
      <main ref={host} className="tt-stage" aria-label="Time Teller" {...taps} onContextMenu={(event) => event.preventDefault()}>
        {broken && (
          <p className="tt-broken" role="alert">
            The clock has stopped. Go back and try again.
          </p>
        )}
        {ready && onMap && <DayPicker save={save} onOpen={(day) => press('open', day)} />}

        {ready && clocks && (
          <section ref={side} className="tt-side" aria-label="The clock">
            {party ? (
              <button
                type="button"
                className="tt-go is-here"
                data-keep-going="round"
                onClick={() => press('next')}
                aria-label="Go on"
              >
                <ArrowRight aria-hidden="true" />
              </button>
            ) : (
              <AskCard ui={ui} little={little} time={time} onAgain={() => press('again')} />
            )}
            {kind === 'pick' ? (
              <Choices ui={ui} little={little} onPick={(one) => press('pick', one)} />
            ) : (
              <div className="tt-face" onClick={kind === 'catch' ? () => press('run') : undefined}>
                <DayClock
                  time={time}
                  hoursOnly={little}
                  locked={!turning && !party}
                  glow={ui.glow}
                  onTurn={(next) => press('turn', next)}
                  onLet={(...rest) => press('letGo', ...rest)}
                />
              </div>
            )}
            {kind === 'read' && <Choices ui={ui} little={little} onPick={(one) => press('pick', one)} />}
            {kind === 'catch' && (
              <button
                type="button"
                className="tt-run"
                data-on={phase === 'run' || undefined}
                onClick={() => press('run')}
                aria-label={phase === 'run' ? 'Stop' : 'Start the clock'}
              >
                {phase === 'run' ? <Square aria-hidden="true" /> : <Play aria-hidden="true" />}
              </button>
            )}
          </section>
        )}
        {ready && !clocks && !onMap && ui.time !== null && (
          <button
            type="button"
            className="tt-now"
            onClick={() => press('again')}
            aria-label={`${timeLabel(clockOf(ui.time))}. Hear it again`}
          >
            <DayClock time={clockOf(ui.time)} hoursOnly={little} locked small />
          </button>
        )}
        {ready && !onMap && (
          <ol className="tt-photos" data-party={party || undefined} aria-label={`${ui.photos.length} photos`}>
            {ui.photos.map(({ key, src, id, time: when }) => (
              <li key={key}>
                <button
                  type="button"
                  disabled={!party}
                  onClick={() => press('look', when)}
                  aria-label={`${EVENT_NAME[id]}, ${timeLabel(clockOf(when))}`}
                >
                  {src ? (
                    <img src={src} alt="" draggable={false} />
                  ) : (
                    <span className="tt-icon" aria-hidden="true">
                      {EVENTS[id].icon}
                    </span>
                  )}
                  <Digits time={clockOf(when)} little={little} plain />
                </button>
              </li>
            ))}
          </ol>
        )}
        {ui.flash && !onMap && phase !== 'ask' && <i key={ui.flash} className="tt-flash" aria-hidden="true" />}
        {doing &&
          spots.map(({ n, x, y }) => (
            <button
              key={n}
              ref={(node) => {
                spotsRef.current[n] = node;
              }}
              type="button"
              className="tt-spot"
              data-n={n}
              style={{ left: x, top: y }}
              onClick={() => press('touch', n)}
              aria-label={`Tap here, ${n + 1}`}
            />
          ))}
        {ready && phase === 'end' && (
          <button type="button" className="tt-go" data-keep-going="round" onClick={() => press('next')} aria-label="Go on">
            <ArrowRight aria-hidden="true" />
          </button>
        )}
        {ready && !onMap && !party && (
          <p className="tt-steps" aria-label={`${ui.at + 1} of ${STOPS}`}>
            {Array.from({ length: STOPS }, (_, i) => (
              <i key={i} data-on={i < ui.at + (phase === 'end' ? 1 : 0) || undefined} data-now={i === ui.at || undefined} />
            ))}
          </p>
        )}
        <HandHint
          show={Boolean(active && hint?.hand)}
          from={from(`.tt-face [data-hand="${hint?.hand}"]`)}
          to={from(`.tt-face [data-hour="${hint?.to}"]`)}
        />
        <HandHint show={Boolean(active && hint?.run)} mode="tap" from={from('.tt-run')} />
        <HandHint show={Boolean(active && hint?.option >= 0)} mode="tap" from={from(`.tt-choices [data-i="${hint?.option}"]`)} />
        <HandHint show={Boolean(active && hint?.bit !== undefined)} mode="tap" from={() => spotsRef.current[hint?.bit]} />
      </main>
    </div>
  );
}
export default function TimeTeller(props) {
  return <Game key={props.playerId} {...props} />;
}
