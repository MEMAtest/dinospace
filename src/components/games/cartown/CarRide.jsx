import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUp, Eye, Hand, Map as MapIcon, Play, Square, Volume2, VolumeX } from 'lucide-react';
import { keepVoices } from '../../../data/keepVoices.js';
import { rewardClaimToken } from '../../../data/playerRewards.js';
import HandHint from '../../little/HandHint.jsx';
import { GameBackButton } from '../../shared/Navigation.jsx';
import { useSecondFinger } from '../../shared/useSecondFinger.js';
import { useSteadyTaps } from '../../shared/useSteadyTaps.js';
import { useTalk } from '../dinos/useTalk.js';
import CarTray from './CarTray.jsx';
import { KINDS, PAINTS, TOWS } from './cars.js';
import { arrive, board, wishOf } from './carPlan.js';
import { KIND_SAY, SAY, STOP_NAME, STOP_SAY, TOWN_LINES, TOW_SAY } from './carWords.js';
import StopPic from './StopPic.jsx';
import { STOPS, lookAhead, routeTo, startAt, stopOf } from './streets.js';
import TownMap from './TownMap.jsx';
import { VIEWS, createTownWorld } from './townWorld.js';
import { newSeed } from '../../../data/luck.js';

const farFrom = (id) => (to) => routeTo(startAt(stopOf(id)), to)?.far ?? 999;
const LEAN = { '-1': -80, 0: 0, 1: 80 };

// He drives. The car only ever moves after he has pressed Go. It waits at every stop, at a red light and at the stripes.
export default function CarRide({ game, save, store, news, onJob }) {
  const { bigKid, playerId, soundOn, onToggleSound, playSfx, cancelNarration, onBack, onCelebrate, onGameEvent, onPhaseChange } =
      game,
    little = !bigKid,
    reduced = useMemo(() => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches), []);
  const host = useRef(null),
    world = useRef(null),
    hear = useRef(null),
    now = useRef(save),
    told = useRef({});
  const [ready, setReady] = useState(false),
    [broken, setBroken] = useState(false),
    [at, setAt] = useState(save.at),
    [going, setGoing] = useState(false),
    [held, setHeld] = useState(null), // { why, free }: a red light, or somebody at the stripes
    [fast, setFast] = useState(false),
    [view, setView] = useState(0),
    [fork, setFork] = useState(null),
    [goal, setGoal] = useState(null),
    [panel, setPanel] = useState(null), // map or car
    [guest, setGuest] = useState(null), // { who, to }: who waits here
    [pictures, setPictures] = useState({}),
    [hint, setHint] = useState(0),
    [touches, setTouches] = useState(0);
  const talk = useTalk(soundOn),
    { say } = talk;
  const keep = (next) => {
    now.current = next;
    store(next);
  };
  const once = (name) => {
    if (told.current[name]) return null;
    told.current[name] = true;
    return SAY[name];
  };

  useEffect(() => onPhaseChange?.('play'), [onPhaseChange]);
  useEffect(() => keepVoices(TOWN_LINES), []);

  // Small pictures of cars and friends, one after another, so that nothing stands still.
  const want = useCallback((ids) => {
    let left = [...ids];
    const next = () => {
      const w = world.current,
        id = left.shift();
      if (!w || !id) return;
      setPictures((all) => (all[id] ? all : { ...all, [id]: w.snap(id, PAINTS[Math.max(0, KINDS.indexOf(id)) % 6]) }));
      setTimeout(next, 24);
    };
    next();
  }, []);
  const lookAround = (id) => {
    const who = now.current.rider ? null : world.current?.waiting(id),
      next = who ? { who, to: wishOf(now.current, id, farFrom(id), little, newSeed()) } : null;
    setGuest(next);
    if (next) want([next.who]);
    return next;
  };

  useEffect(() => {
    const events = {
      stop(id) {
        const { save: next, fresh, home, stamp, all } = arrive(now.current, id);
        keep(next);
        setGoing(false);
        setAt(id);
        setFork(null);
        setGoal(null);
        playSfx?.(all ? 'levelup-big' : stamp ? 'levelup' : 'doorbell');
        const waits = lookAround(id),
          { job } = stopOf(id);
        if (home) world.current?.alight(id, () => playSfx?.('success'));
        if (home || stamp) world.current?.party();
        if (home)
          onCelebrate?.('Thank you for the ride!', 1, 0, 'racer', {
            quiet: true,
            rewardToken: rewardClaimToken('racer', `town-ride-${next.rides}`),
          });
        say(
          home && SAY.thanks,
          fresh && STOP_SAY[id],
          all ? SAY.all : stamp && SAY.stamp,
          job && !next.gold.includes(id) && (fresh || !home) && SAY.job,
          !home && !fresh && waits && once('wish'),
        );
        if (fresh) onGameEvent?.('racer', 'level_completed', { level: next.seen.length });
      },
      leave() {
        setAt(null);
        setGuest(null);
        world.current?.tidy();
      },
      wait(info) {
        setHeld(info);
        if (!info) return;
        setGoing(false);
        setHint(0);
        setTouches((n) => n + 1);
        playSfx?.(info.free ? 'chime' : 'tock');
        say(info.why === 'red' ? (info.free ? SAY.green : SAY.red) : info.free ? SAY.walked : SAY.walk);
      },
      ring() {
        say(once('ring'));
      },
      fork(info) {
        const { rider } = now.current;
        // The arrow that takes his friend there shows the friend.
        setFork(info && { ...info, friend: rider ? world.current?.route(rider.to)[0] : null });
        if (info && !info.sure && world.current?.state().going) say(once('way'));
      },
    };
    hear.current = (name, what) => events[name]?.(what);
  });

  useEffect(() => {
    const canvas = document.createElement('canvas');
    canvas.className = 'br-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    host.current.prepend(canvas);
    let made = null;
    try {
      made = createTownWorld(canvas, {
        reduced,
        driver: playerId === 'askia' ? 'askia' : 'amari',
        on: (name, what) => hear.current?.(name, what),
        onLost: () => setBroken(true),
      });
    } catch (error) {
      console.warn('Car Town needs 3D pictures', error);
      canvas.remove();
      queueMicrotask(() => setBroken(true));
      return undefined;
    }
    canvas.town = made;
    world.current = made;
    const { car, rider, at: place } = now.current;
    made.setCar(car);
    made.place(place);
    if (rider) made.seat(rider.from);
    queueMicrotask(() => {
      setReady(true);
      if (rider) want([rider.who]);
    });
    return () => {
      world.current = null;
      made.dispose();
      delete canvas.town;
      canvas.remove();
    };
  }, [playerId, reduced, want]);

  // What he hears first.
  const began = useRef(false);
  useEffect(() => {
    if (!ready || began.current) return;
    began.current = true;
    const place = now.current.at,
      fresh = now.current.seen.length === 0;
    if (!now.current.seen.includes(place)) keep(arrive(now.current, place).save);
    queueMicrotask(() => lookAround(place));
    if (news === 'all') {
      world.current.party();
      playSfx?.('levelup-big');
      say(SAY.all);
    } else if (news === 'stamp') {
      world.current.party();
      playSfx?.('levelup');
      say(SAY.stamp);
    } else if (!news) say(fresh ? SAY.hello : SAY.back);
  });
  useEffect(() => {
    if (panel !== 'car') return undefined;
    want([...KINDS, ...TOWS]);
    // The car stands above the tray, however high that is.
    const box = host.current,
      size = () => world.current?.under(((box.querySelector('.br-tray')?.offsetHeight ?? 0) + 14) / box.clientHeight),
      eye = new ResizeObserver(size);
    size();
    eye.observe(box);
    return () => {
      eye.disconnect();
      world.current?.under(0);
    };
  }, [panel, want]);

  // ---- when he does nothing: first he hears it, then a hand shows him where. The car never goes by itself. --------------------
  const waits = ready && !broken && !going && !panel && !(held && !held.free),
    todo = Boolean(at && stopOf(at).job) && !save.gold.includes(at);
  useEffect(() => {
    if (!waits || hint > 1) return undefined;
    const timer = setTimeout(
      () => {
        if (document.querySelector('[role="dialog"]')) {
          setTouches((n) => n + 1);
          return;
        }
        if (hint === 0) say(todo ? SAY.job : held?.why === 'red' ? SAY.green : SAY.go);
        setHint((n) => n + 1);
      },
      hint ? 4500 : little ? 9000 : 13000,
    );
    return () => clearTimeout(timer);
  }, [held, hint, little, say, todo, touches, waits]);
  const touched = () => {
    setHint(0);
    setTouches((n) => n + 1);
  };
  const where = useCallback(() => world.current?.where() ?? { x: 0, z: 0 }, []);

  // ---- his buttons ------------------------------------------------------------------------------------------------------------
  const go = () => {
      touched();
      const next = !going;
      if (next && !world.current?.go(true)) {
        // The light is red, or somebody walks there.
        playSfx?.('boing');
        say(held?.why === 'red' ? SAY.red : SAY.wait);
        return;
      }
      if (!next) world.current?.go(false);
      setGoing(next);
      setPanel(null);
      playSfx?.(next ? 'whirr' : 'tock');
      if (next) say((fork && !fork.sure && once('way')) || once('ride'));
    },
    horn = () => {
      touched();
      playSfx?.('horn');
    },
    hurry = () => {
      touched();
      playSfx?.('pop');
      setFast(!fast);
      world.current?.fast(!fast);
    },
    look = () => {
      touched();
      const next = (view + 1) % VIEWS.length;
      playSfx?.('click');
      setView(next);
      world.current?.view(VIEWS[next]);
    },
    aim = (id) => {
      setPanel(null);
      setHint(0);
      if (id === at) return;
      playSfx?.('chime');
      setGoal(id);
      world.current?.goal(id);
      if (!going) say(SAY.chosen);
    },
    turn = (lane) => {
      touched();
      playSfx?.('click');
      if (fork?.now === lane && fork.sure) return;
      setFork((one) => one && { ...one, now: lane, sure: true });
      setGoal(null);
      world.current?.choose(lane);
    },
    hopOn = () => {
      touched();
      if (!guest) return;
      const { who, to } = guest;
      setGuest(null);
      playSfx?.('boing');
      world.current?.board(at, () => playSfx?.('pop'));
      keep(board(now.current, who, to));
      say(SAY.aboard);
    },
    change = (car, line) => {
      keep({ ...now.current, car: { ...now.current.car, ...car } });
      world.current?.setCar(now.current.car);
      playSfx?.('clank');
      if (line) say(line);
    };

  const second = useSecondFinger(),
    steady = useSteadyTaps(`${at}-${panel}`, 350),
    stopped = held && !held.free;
  return (
    <div
      className="wp-game br-game ct-game"
      data-board-focus=""
      data-little-game="racer"
      data-at={at ?? 'way'}
      data-going={going || undefined}
      data-panel={panel ?? undefined}
      data-held={held ? `${held.why}${held.free ? '-free' : ''}` : undefined}
    >
      <header className="little-focus-header game-back-bar">
        <GameBackButton onClick={onBack} label="Back to all the cars" />
        <h1 className="sr-only">Car Town</h1>
        <p className="br-pass" aria-label={`${save.gold.length} of ${STOPS.length} gold stamps`}>
          {STOPS.map(({ id }) => (
            <i
              key={id}
              data-gold={save.gold.includes(id) || undefined}
              data-seen={save.seen.includes(id) || undefined}
              data-here={at === id || undefined}
              aria-hidden="true"
            >
              <StopPic id={id} />
            </i>
          ))}
        </p>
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
      <main ref={host} className="br-stage" {...steady} {...second} onContextMenu={(event) => event.preventDefault()}>
        {!soundOn && <p className="br-words">{talk.words}</p>}
        {broken && (
          <p className="br-broken" role="alert">
            The town cannot be drawn just now. Go back and try again.
          </p>
        )}
        {ready && !broken && (
          <>
            {panel !== 'car' && (
              <div className="br-top">
                <button
                  type="button"
                  className="br-round br-mapper"
                  onClick={() => {
                    touched();
                    playSfx?.('pop');
                    setPanel('map');
                    say(once('map'));
                  }}
                  aria-label="Map"
                >
                  <MapIcon aria-hidden="true" />
                  {goal && (
                    <i aria-hidden="true">
                      <StopPic id={goal} />
                    </i>
                  )}
                </button>
                {at && !going && (
                  <button
                    type="button"
                    className="br-round br-change"
                    onClick={() => {
                      touched();
                      playSfx?.('pop');
                      setPanel('car');
                      say(once('car'));
                    }}
                    aria-label="Change your car"
                  >
                    <i aria-hidden="true">🚗</i>
                    <b aria-hidden="true">⇄</b>
                  </button>
                )}
              </div>
            )}
            {save.rider && panel !== 'car' && (
              <p className="br-guest is-riding" aria-label={`Your friend wants to go to: ${STOP_NAME[save.rider.to]}`}>
                {pictures[save.rider.who] && <img className="br-face" src={pictures[save.rider.who]} alt="" />}
                <i aria-hidden="true">
                  <StopPic id={save.rider.to} />
                </i>
              </p>
            )}
            {guest && at && !going && !panel && (
              <button
                type="button"
                className="br-guest"
                onClick={hopOn}
                aria-label={`Take your friend to: ${STOP_NAME[guest.to]}`}
              >
                {pictures[guest.who] && <img className="br-face" src={pictures[guest.who]} alt="" />}
                <i aria-hidden="true">
                  <StopPic id={guest.to} />
                </i>
                <b aria-hidden="true">?</b>
              </button>
            )}
            {fork && !panel && (
              <div className="br-ways" role="group" aria-label="Which way?">
                {fork.ways.map(({ lane, turn: way }) => (
                  <button
                    key={lane}
                    type="button"
                    data-lane={lane}
                    aria-pressed={fork.now === lane}
                    aria-label={`To: ${lookAhead(lane)
                      .map((id) => STOP_NAME[id])
                      .join(', ')}`}
                    onClick={() => turn(lane)}
                  >
                    <ArrowUp aria-hidden="true" style={{ rotate: `${LEAN[way]}deg` }} />
                    <span aria-hidden="true">
                      {lookAhead(lane).map((id) => (
                        <i key={id}>
                          <StopPic id={id} />
                        </i>
                      ))}
                    </span>
                    {fork.friend === lane && save.rider && pictures[save.rider.who] && (
                      <img className="br-face" src={pictures[save.rider.who]} alt="" />
                    )}
                  </button>
                ))}
              </div>
            )}
            {panel !== 'car' && (
              <div className="br-tools">
                <button type="button" className="br-round" onClick={horn} aria-label="Beep the horn">
                  <i aria-hidden="true">📣</i>
                </button>
                <button
                  type="button"
                  className="br-round"
                  onClick={hurry}
                  aria-pressed={fast}
                  aria-label={fast ? 'Drive slowly' : 'Drive fast'}
                >
                  <i aria-hidden="true">{fast ? '🐇' : '🐢'}</i>
                </button>
                <button type="button" className="br-round" onClick={look} aria-label="Look from another place">
                  <Eye aria-hidden="true" />
                </button>
              </div>
            )}
            {at && stopOf(at).job && !going && !panel && (
              <button
                type="button"
                className="br-do"
                data-gold={!todo || undefined}
                onClick={() => {
                  touched();
                  playSfx?.('levelup');
                  onJob(at);
                }}
                aria-label={`Find out more at the ${STOP_NAME[at]}`}
              >
                <i aria-hidden="true">
                  <StopPic id={at} />
                </i>
                {!todo && <b aria-hidden="true">⭐</b>}
              </button>
            )}
            {panel !== 'car' && (
              <button
                type="button"
                className="br-go"
                data-stop={going || undefined}
                data-wait={stopped || undefined}
                data-free={held?.free || undefined}
                data-keep-going=""
                onClick={go}
                aria-label={going ? 'Stop' : stopped ? 'Wait' : 'Go'}
              >
                {going ? <Square aria-hidden="true" /> : stopped ? <Hand aria-hidden="true" /> : <Play aria-hidden="true" />}
              </button>
            )}
            {panel === 'car' && (
              <CarTray
                save={save}
                pictures={pictures}
                onKind={(kind) => change({ kind }, KIND_SAY[kind])}
                onTow={(tow) => change({ tow }, tow && TOW_SAY[tow])}
                onColour={(colour) => change({ colour })}
                onClose={() => {
                  touched();
                  playSfx?.('success');
                  setPanel(null);
                }}
              />
            )}
            {panel === 'map' && (
              <TownMap
                save={save}
                goal={goal}
                here={at}
                face={save.rider && pictures[save.rider.who]}
                where={where}
                onPick={aim}
                onClose={() => setPanel(null)}
              />
            )}
            <HandHint
              show={waits && hint > 1}
              mode="tap"
              from={() => host.current?.querySelector(todo ? '.br-do' : '.br-go') ?? null}
            />
          </>
        )}
      </main>
    </div>
  );
}
