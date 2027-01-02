import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Volume2, VolumeX } from 'lucide-react';
import { GameBackButton } from '../../shared/Navigation.jsx';
import HandHint from '../../little/HandHint.jsx';
import { useSteadyTaps } from '../../shared/useSteadyTaps.js';
import { useWholeTaps } from '../../shared/useWholeTaps.js';
import { keepVoices } from '../../../data/keepVoices.js';
import { rewardClaimToken } from '../../../data/playerRewards.js';
import { useCrew } from '../worldquest/useCrew.js';
import { CAMP_SAY } from './camp/campWords.js';
import { nextKind } from './rocketParts.js';
import RocketYard from './RocketYard.jsx';
import { FINDS, MAP, finishTrip, nextPlace, noteFind, planTrip, readLog, riddleNow, writeLog } from './spacePlan.js';
import { CLUE, COUNTDOWN, DONE, FACT, JOB, LANDED, NAME, NUMBER, SAY, SPACE_LINES, YARD, flyTo, thatIs } from './spaceWords.js';
import { GEMS, LONG, createSpaceWorld } from './spaceWorld.js';
import { useYard } from './useYard.js';
import { luckOf } from '../../../data/luck.js';

const JOB_PIC = { gather: '✋', fix: '🔧', place: '💡', drill: '💧', camp: '👽' };
const taskOf = (trip) => (trip.job === 'camp' ? CAMP_SAY.see : JOB[trip.id]);

function Space({
  playerId,
  bigKid,
  soundOn,
  onToggleSound,
  playSfx,
  cancelNarration,
  onBack,
  onCelebrate,
  onGameEvent,
  onPhaseChange,
}) {
  const little = !bigKid,
    reduced = useMemo(() => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches), []);
  const [log, setLog] = useState(() => readLog(playerId)),
    now = useRef(log),
    [trip, setTrip] = useState(null),
    [view, setView] = useState('map'),
    [step, setStep] = useState('pick'),
    [ready, setReady] = useState(false),
    [broken, setBroken] = useState(false);
  const [asked, setAsked] = useState([SAY.pick]),
    [found, setFound] = useState([]),
    [tally, setTally] = useState(0),
    [locked, setLocked] = useState(false),
    [hint, setHint] = useState(0),
    [touches, setTouches] = useState(0);
  const host = useRef(null),
    world = useRef(null),
    act = useRef({}),
    mark = useRef(null),
    bar = useRef(null),
    finger = useRef(null),
    misses = useRef(0),
    lost = useRef(0),
    wanted = useRef(null),
    { say, then, left, soon, stop } = useCrew(soundOn);
  const store = useCallback(
    (next) => {
      now.current = next;
      setLog(next);
      writeLog(playerId, next);
    },
    [playerId, setLog],
  );
  const tell = useCallback(
    (lines) => {
      say(lines[0]);
      lines.slice(1).forEach((line) => then(line));
    },
    [say, then],
  );
  const open = useCallback(
    (next, lines, quiet = false) => {
      setStep(next);
      setAsked(lines);
      setHint(0);
      setLocked(false);
      if (!quiet) tell(lines);
    },
    [tell],
  );

  const shed = useYard({ playerId, firstLog: log, world, open, tell, soon, playSfx }),
    { enter: enterYard } = shed;

  useEffect(() => {
    onPhaseChange?.('play');
  }, [onPhaseChange]);
  useEffect(() => keepVoices(SPACE_LINES), []);
  useEffect(() => {
    const canvas = document.createElement('canvas');
    canvas.className = 'wp-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    host.current.prepend(canvas);
    let made = null;
    try {
      made = createSpaceWorld(canvas, {
        reduced,
        who: playerId === 'askia' ? 'askia' : 'amari',
        on: (event, detail) => act.current.on?.(event, detail),
        onLost: () => setBroken(true),
      });
      canvas.space = made;
      world.current = made;
      queueMicrotask(() => setReady(true));
    } catch (error) {
      console.warn('Space Explorer needs 3D pictures', error);
      made?.dispose();
      canvas.remove();
      queueMicrotask(() => setBroken(true));
      return undefined;
    }
    return () => {
      world.current = null;
      made.dispose();
      delete canvas.space;
      canvas.remove();
    };
  }, [playerId, reduced]);

  // ---- the map: any planet he likes, and later a riddle -------------------------------------------------
  const toMap = useCallback(
    (lines = [], at = null) => {
      stop();
      misses.current = 0;
      const next = nextPlace(now.current),
        riddle = riddleNow(now.current, little);
      wanted.current = riddle ? next : null;
      world.current?.map(now.current.done, at);
      setTrip(null);
      setFound([]);
      setTally(0);
      setView('map');
      const ask = [riddle ? CLUE[next] : SAY.pick];
      open('pick', ask, true);
      tell([...lines, ...ask]);
    },
    [little, open, stop, tell],
  );
  const toYard = useCallback(
    (lines = []) => {
      stop();
      setTrip(null);
      setTally(0);
      setView('yard');
      enterYard(now.current, lines);
    },
    [enterYard, stop],
  );
  const greeted = useRef(false),
    startsInYard = useRef(null);
  useEffect(() => {
    startsInYard.current ??= shed.startsHere(now.current);
  });
  useEffect(() => {
    if (!ready || greeted.current) return;
    greeted.current = true;
    world.current.wear(shed.design());
    if (startsInYard.current) {
      soon(300, () => toYard([YARD.hello]));
      return;
    }
    const next = nextPlace(now.current),
      riddle = riddleNow(now.current, little);
    wanted.current = riddle ? next : null;
    world.current.map(now.current.done, null);
    soon(500, () => {
      const ask = riddle ? CLUE[next] : SAY.pick;
      setAsked([ask]);
      say(SAY.hello);
      then(ask);
    });
  }, [little, ready, say, shed, soon, then, toYard]);
  const pick = (touched) => {
    if (locked || !touched) return;
    if (touched === 'earth' && wanted.current) {
      playSfx?.('boing');
      tell([SAY.earth, CLUE[wanted.current]]);
      setHint(0);
      return;
    }
    const id = touched === 'earth' ? 'moon' : touched;
    if (wanted.current && id !== wanted.current) {
      misses.current += 1;
      world.current.no(id);
      playSfx?.('boing');
      onGameEvent?.('spaceexplorer', 'answer_incorrect', { correct: false, masteryEligible: false });
      tell([thatIs(id), CLUE[wanted.current]]);
      if (misses.current > 1) world.current.light(wanted.current);
      setHint(0);
      return;
    }
    stop();
    setLocked(true);
    setHint(0);
    playSfx?.('success');
    world.current.light(id);
    setTrip(planTrip(now.current, id, little, luckOf(playerId, 'space')));
    tell([flyTo(id), COUNTDOWN]);
    setView('launch');
    world.current.launch(shed.design());
    soon(left() + 200, () => {
      playSfx?.('whoosh');
      world.current.lift();
    });
  };

  // ---- on the ground -------------------------------------------------------------------------------------------
  const finish = (line = DONE[trip.id]) => {
    const done = finishTrip(now.current, trip.id, found, trip.job === 'camp' ? misses.current : null);
    store(done);
    onGameEvent?.('spaceexplorer', 'level_completed', { level: done.trips });
    onCelebrate?.('Space explorer!', 2, 0, 'spaceexplorer', {
      quiet: true,
      rewardToken: rewardClaimToken('spaceexplorer', `trip-${done.trips}`),
    });
    playSfx?.('levelup-big');
    world.current.party();
    world.current.joy(3);
    open('home', [line, SAY.home]);
    setAsked([SAY.home]);
    world.current.home();
    soon(left() + 300, () => world.current?.beside());
  };
  const reach = (thing) => {
    const w = world.current;
    if (thing.type === 'find') {
      w.found(thing.kind);
      playSfx?.('chime');
      setFound((all) => (all.includes(thing.kind) ? all : [...all, thing.kind]));
      store(noteFind(now.current, trip.id, thing.kind));
      say(FACT[trip.id][thing.kind]);
      w.gazeFor(Math.max(3.5, left() / 1000 + 0.4));
      setHint(0);
      return;
    }
    if (thing.type === 'rocket') {
      playSfx?.('doorbell');
      open('go', [SAY.ready]);
      return;
    }
    if (step !== 'job') return;
    if (trip.job === 'camp') {
      misses.current = 0;
      playSfx?.('chime');
      open('camp', w.meet(trip.camp));
      return;
    }
    const n = tally + 1;
    setHint(0);
    if (thing.type === 'machine') {
      const rest = w.fit();
      if (rest < 0) return;
      playSfx?.('clack');
      setTally(n);
      if (rest) {
        setAsked([SAY.another]);
        tell([NUMBER[n - 1], SAY.another]);
      } else {
        w.run();
        finish();
      }
      return;
    }
    if (trip.job === 'fix') {
      if (!w.carry(thing.i)) return;
      playSfx?.('pop');
      setAsked([SAY.bring]);
      say(SAY.bring);
      return;
    }
    if (trip.job === 'drill') {
      w.drill();
      playSfx?.('clank');
      open('drill', [SAY.hold]);
      return;
    }
    if (!(trip.job === 'place' ? w.turnOn(thing.i) : w.take(thing.i))) return;
    playSfx?.('pop');
    setTally(n);
    say(NUMBER[n - 1]);
    if (n >= trip.many) {
      setLocked(true);
      soon(left() + 200, finish);
    }
  };
  // What the aliens tell him while they play.
  const hear = ({ name, what }) => {
    if (name === 'sfx') playSfx?.(what);
    if (name === 'tell') tell(what);
    if (name === 'say') {
      setAsked(what);
      setHint(0);
      tell(what);
    }
    if (name === 'missed') {
      misses.current += 1;
      setHint(0);
      say(what);
      onGameEvent?.('spaceexplorer', 'answer_incorrect', { correct: false, masteryEligible: false });
    }
    if (name === 'finished') finish(what.line);
  };
  useEffect(() => {
    act.current.on = (event, detail) => {
      if (event === 'up') {
        setView('fly');
        world.current.fly(trip.id);
        open('fly', [SAY.off]);
      } else if (event === 'gem') {
        playSfx?.('chime');
        setTally(detail);
      } else if (event === 'arrive') {
        world.current.hold(false);
        setTally(0);
        setView('land');
        world.current.ground(trip);
        open('land', [SAY.land]);
        soon(1400, () => {
          if (finger.current) world.current?.hold(true);
        });
      } else if (event === 'down') {
        finger.current = null;
        world.current.hold(false);
        playSfx?.('clank');
        setLocked(true);
        say(SAY.down);
        soon(1300, () => {
          world.current.out();
          setView('walk');
          open('job', [taskOf(trip)], true);
          tell([LANDED[trip.id], taskOf(trip)]);
        });
      } else if (event === 'sound') playSfx?.(detail);
      else if (event === 'near') reach(detail);
      else if (event === 'camp') hear(detail);
      else if (event === 'drilling') {
        if (bar.current) bar.current.style.width = `${detail * 100}%`;
      } else if (event === 'water') {
        finger.current = null;
        world.current.hold(false);
        playSfx?.('splash');
        finish();
      } else if (event === 'gone') {
        const { id } = trip,
          first = now.current.done[id] === 1;
        const lines = first && MAP.every((one) => now.current.done[one]) ? [SAY.all] : [first ? SAY.badge : SAY.back];
        if (shed.waits(now.current)) toYard(lines);
        else toMap(lines, id);
      }
    };
  });
  const blast = () => {
    if (step !== 'go' || locked) return;
    stop();
    setLocked(true);
    setHint(0);
    playSfx?.('whoosh');
    setView('leave');
    say(COUNTDOWN);
    soon(left(), () => world.current.leave());
  };

  // ---- a hand that shows him, and the question again. Nothing here ever plays for him. --------------------------
  const active = ready && !broken && !locked && view !== 'leave' && view !== 'launch',
    holding = ['fly', 'land', 'drill'].includes(step);
  useEffect(() => {
    if (!active || hint > 2) return undefined;
    const timer = setTimeout(
      () => {
        if (finger.current || document.querySelector('[role="dialog"][aria-modal="true"]')) {
          setTouches((n) => n + 1);
          return;
        }
        if (hint === 0 ? !holding : hint === 1) tell(step === 'camp' ? world.current.camp.ask() : asked);
        if (hint === 1 && view === 'map') world.current.light(wanted.current ?? nextPlace(now.current));
        setHint((n) => n + 1);
      },
      left() + (holding ? 3500 : little ? 6000 : 9000),
    );
    return () => clearTimeout(timer);
  }, [active, asked, hint, holding, left, little, step, tally, tell, touches, view]);
  useEffect(() => {
    if (!ready) return undefined;
    const put = () => {
      const w = world.current;
      if (!w || !mark.current) return;
      const box = host.current,
        spot =
          view === 'map'
            ? w.spot(wanted.current ?? nextPlace(now.current))
            : view === 'yard'
              ? w.giftAt()
              : view === 'walk' && !holding
                ? w.next()
                : { x: box.clientWidth / 2, y: box.clientHeight * 0.7 };
      if (spot) {
        const at = spot.hand ?? spot;
        mark.current.style.left = `${Math.min(box.clientWidth - 20, Math.max(20, at.x))}px`;
        mark.current.style.top = `${Math.min(box.clientHeight - 20, Math.max(20, at.y))}px`;
      }
      if (view === 'fly' && bar.current) bar.current.style.width = `${(w.state().s / LONG) * 100}%`;
    };
    put();
    const timer = setInterval(put, 100);
    return () => clearInterval(timer);
  }, [holding, ready, view]);
  const pointing = active && hint > (holding ? 0 : 1);

  const pictureOf = useCallback((kind, id, design) => world.current.pictureOf(kind, id, design), []);

  // ---- touching the picture -----------------------------------------------------------------------------------------
  const spotOf = (event) => {
    const box = host.current.getBoundingClientRect();
    return [event.clientX - box.left, event.clientY - box.top];
  };
  const down = (event) => {
    if (view === 'map' || view === 'yard') wholeTap.onPointerDown(event);
    if (event.target.closest('button') || !world.current) return;
    const [x, y] = spotOf(event),
      w = world.current;
    // With the aliens a thumb that rests on the screen does not get in the way.
    if (!event.isPrimary && step !== 'camp') return;
    setTouches((n) => n + 1);
    if (view === 'map' || locked) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    finger.current = { id: event.pointerId, x, y, t: event.timeStamp };
    setHint(0);
    if (view === 'yard') return;
    if (holding) w.hold(true, x, y);
    else if (step === 'camp') {
      if (w.camp.down(x, y)) {
        lost.current = 0;
        // What he has to do now, for reading with the sound off.
        const next = w.camp.ask();
        if (next.length) setAsked(next);
      } else lost.current += 1;
      // Again and again he touches something that does nothing: the hand shows him where.
      if (lost.current > 2) {
        lost.current = 0;
        setHint(2);
      }
    } else if (view === 'walk') w.walkTo(x, y);
  };
  // The map answers a whole tap, so nothing new can appear under a finger that is still down.
  const wholeTap = useWholeTaps(view, (clientX, clientY) => {
    if (view === 'yard') {
      const at = world.current?.giftAt(),
        [x, y] = spotOf({ clientX, clientY });
      if (at && Math.hypot(at.x - x, at.y - y) < 90) shed.unwrap();
    }
    if (view === 'map' && world.current) pick(world.current.pick(...spotOf({ clientX, clientY })));
  });
  const home = view === 'map' && !locked; // once the countdown has begun, Back stops the trip
  const steady = useSteadyTaps(`${view}-${step}-${home}-${shed.kind}-${Boolean(shed.gift)}`);
  const move = (event) => {
    const f = finger.current;
    if (!f || f.id !== event.pointerId) return;
    const was = f.x;
    [f.x, f.y] = spotOf(event);
    if (view === 'yard') world.current?.spin((f.x - was) * 0.012);
    if (holding) world.current?.hold(true, f.x, f.y);
  };
  const lift = useCallback(() => {
    const f = finger.current;
    if (!f) return;
    finger.current = null;
    world.current?.hold(false);
    if (f.led) world.current?.stop();
    setTouches((n) => n + 1);
  }, []);
  const up = (event) => {
    if (event.type === 'pointerup') wholeTap.onPointerUp(event);
    else wholeTap.onPointerCancel(event);
    if (finger.current?.id === event.pointerId) lift();
  };
  // A finger that stays down leads him along, and he stops when it lifts.
  useEffect(() => {
    if (view !== 'walk' || step === 'camp' || holding) return undefined;
    const timer = setInterval(() => {
      const f = finger.current;
      if (!f || performance.now() - f.t < 900) return;
      f.led = true;
      world.current?.keep(f.x, f.y);
    }, 120);
    return () => clearInterval(timer);
  }, [holding, step, view]);
  useEffect(() => {
    const hide = () => {
      if (document.hidden) lift();
    };
    window.addEventListener('blur', lift);
    document.addEventListener('visibilitychange', hide);
    return () => {
      window.removeEventListener('blur', lift);
      document.removeEventListener('visibilitychange', hide);
    };
  }, [lift]);
  const keys = (event) => {
    if (![' ', 'Enter'].includes(event.key) || event.target.closest('button') || !world.current) return;
    event.preventDefault();
    if (event.repeat) return;
    setTouches((n) => n + 1);
    const w = world.current;
    if (view === 'map') pick(wanted.current ?? nextPlace(now.current));
    else if (locked) return;
    else if (view === 'yard') shed.unwrap();
    else if (step === 'camp') w.camp.step();
    else if (holding) {
      finger.current = { id: 'key', t: performance.now() };
      setHint(0);
      w.hold(true);
    } else if (step === 'go') blast();
    else {
      const to = w.next();
      if (to) w.walkTo(to.x, to.y);
    }
  };
  const keyUp = (event) => {
    if ([' ', 'Enter'].includes(event.key) && finger.current?.id === 'key') lift();
  };

  const inYard = view === 'yard',
    at =
      view === 'map' || inYard
        ? 0
        : view === 'fly' || view === 'launch'
          ? 1
          : view === 'land'
            ? 2
            : ['job', 'drill', 'camp'].includes(step)
              ? 3
              : 4,
    pics = ['🪐', '🚀', '🛬', trip ? JOB_PIC[trip.job] : '🔧', '🏠'],
    been = MAP.filter((id) => log.done[id]).length,
    face = trip && trip.id !== 'moon' ? `/models/solar-v1/${trip.id}.png` : null;
  return (
    <div
      className="wp-game sx-game"
      data-board-focus=""
      data-view={view}
      data-step={step}
      data-locked={locked || undefined}
      data-place={trip?.id}
      {...steady}
    >
      <header className="little-focus-header game-back-bar">
        <GameBackButton
          onClick={
            home || (inYard && !shed.ready)
              ? onBack
              : () => {
                  playSfx?.('tap');
                  toMap();
                }
          }
          label={home || (inYard && !shed.ready) ? 'Back' : 'Back to the planets'}
        />
        <h1 className="sr-only">Space Explorer</h1>
        {at === 0 ? (
          <p className="bt-count sx-badges" aria-label={`${been} of ${MAP.length} space badges`}>
            {MAP.map((id, i) => (
              <i key={id} data-on={i < been || undefined}>
                ⭐
              </i>
            ))}
          </p>
        ) : (
          <ol className="wp-jobs" aria-label={`Step ${at} of 4`}>
            {pics.slice(1).map((pic, i) => (
              <li key={pic} data-state={i + 1 < at ? 'done' : i + 1 === at ? 'now' : 'next'}>
                {i + 1 < at ? <Check aria-hidden="true" /> : <em aria-hidden="true">{pic}</em>}
              </li>
            ))}
          </ol>
        )}
        <button
          type="button"
          className="wp-sound"
          onClick={() => {
            cancelNarration?.();
            onToggleSound?.();
          }}
          aria-label={soundOn ? 'Turn sound off' : 'Turn sound on'}
        >
          {soundOn ? <Volume2 /> : <VolumeX />}
        </button>
      </header>
      {!soundOn && inYard && <p className="sx-words">{asked.join(' ')}</p>}
      <main
        ref={host}
        className="wp-stage"
        tabIndex={0}
        aria-label={inYard ? 'Your rocket' : view === 'map' ? 'The planets' : `A trip to ${trip ? NAME[trip.id] : 'space'}`}
        onKeyDown={keys}
        onKeyUp={keyUp}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onContextMenu={(event) => event.preventDefault()}
      >
        {broken && (
          <p className="wp-broken" role="alert">
            Space cannot be drawn just now. Go back and try again.
          </p>
        )}
        <i ref={mark} className="wp-mark" aria-hidden="true" />
        {active && (
          <button
            type="button"
            className="wp-ask"
            onClick={() => {
              setTouches((n) => n + 1);
              tell(step === 'camp' ? world.current.camp.ask() : asked);
            }}
            aria-label={`Hear it again: ${asked.join(' ')}`}
          >
            <span className="wp-ear">
              {inYard ? (
                <em className="bt-pic" aria-hidden="true">
                  {shed.gift ? '🎁' : '🔧'}
                </em>
              ) : view === 'map' ? (
                <em className="bt-pic" aria-hidden="true">
                  {asked[0] === SAY.pick ? '🪐' : '❓'}
                </em>
              ) : at > 2 ? (
                <em className="bt-pic" aria-hidden="true">
                  {pics[at]}
                </em>
              ) : face ? (
                <img src={face} alt="" />
              ) : (
                <i className="sx-moon" />
              )}
              <Volume2 aria-hidden="true" />
            </span>
            {!soundOn && !inYard && <em>{asked.join(' ')}</em>}
          </button>
        )}
        {inYard && !shed.gift && ready && (
          <div ref={shed.trayRef} className="ry-place">
            <RocketYard
              yard={shed.yard}
              kind={shed.kind}
              onKind={shed.look}
              onPut={shed.put}
              pictureOf={pictureOf}
              locked={locked}
              ready={shed.ready}
              onGo={() => {
                playSfx?.('success');
                toMap();
              }}
            />
          </div>
        )}
        {home && ready && (
          <button
            type="button"
            className="ry-open"
            data-gift={shed.waits(log) || undefined}
            onClick={() => {
              playSfx?.('tap');
              toYard();
            }}
            aria-label="Change my rocket"
          >
            <span aria-hidden="true">🚀</span>
            <em aria-hidden="true">{shed.waits(log) ? '🎁' : '🔧'}</em>
          </button>
        )}
        {view === 'fly' && (
          <p className="sx-way" aria-hidden="true">
            <span>
              <i ref={bar} />
            </span>
            {face ? <img src={face} alt="" /> : <i className="sx-moon" />}
          </p>
        )}
        {view === 'fly' && (
          <p className="wp-count sx-got" aria-label={`${tally} of ${GEMS} stars`}>
            <b>⭐ {tally}</b>
          </p>
        )}
        {step === 'drill' && (
          <p className="sx-way" aria-hidden="true">
            <span>
              <i ref={bar} />
            </span>
            <em>💧</em>
          </p>
        )}
        {view === 'walk' && !['drill', 'camp'].includes(step) && (
          <p className="sx-finds" aria-label={`${found.length} of ${FINDS} things found`}>
            {Array.from({ length: FINDS }, (_, i) => (
              <i key={i} data-on={i < found.length || undefined}>
                ⭐
              </i>
            ))}
          </p>
        )}
        {view === 'walk' && step === 'job' && tally > 0 && (
          <p className="wp-count sx-tally" aria-hidden="true">
            <b key={tally}>{tally}</b>
          </p>
        )}
        {step === 'go' && view === 'walk' && (
          <button type="button" className="wp-go sx-blast" data-keep-going="" onClick={blast} aria-label="Fly home">
            <span aria-hidden="true">🚀</span>
          </button>
        )}
        <HandHint
          show={pointing}
          mode={holding ? 'hold' : 'tap'}
          from={() =>
            step === 'go'
              ? host.current?.querySelector('.sx-blast')
              : inYard && !shed.gift
                ? host.current?.querySelector(nextKind(shed.yard.design) ? '.ry-part' : '.ry-go')
                : mark.current
          }
        />
      </main>
    </div>
  );
}
export default function SpaceExplorer(props) {
  return <Space key={props.playerId} {...props} />;
}
