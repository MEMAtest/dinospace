import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUp, Eye, Map as MapIcon, Play, Square, Volume2, VolumeX } from 'lucide-react';
import { keepVoices } from '../../../data/keepVoices.js';
import { rewardClaimToken } from '../../../data/playerRewards.js';
import HandHint from '../../little/HandHint.jsx';
import { GameBackButton } from '../../shared/Navigation.jsx';
import { useSecondFinger } from '../../shared/useSecondFinger.js';
import { useSteadyTaps } from '../../shared/useSteadyTaps.js';
import { useTalk } from '../dinos/useTalk.js';
import RailMap from './RailMap.jsx';
import StopPic from './StopPic.jsx';
import TrainTray from './TrainTray.jsx';
import { STOPS, bridgeAt, lookAhead, routeTo, sides, spot, startAt, stopOf } from './railMap.js';
import { CARS, KINDS, PAINTS, addCar, arrive, board, dropCar, wishOf } from './railPlan.js';
import { CAR_SAY, KIND_SAY, RAIL_LINES, SAY, STOP_NAME, STOP_SAY } from './railWords.js';
import { VIEWS, createRailWorld } from './railWorld.js';
import { newSeed } from '../../../data/luck.js';

const farFrom = (id) => (to) => routeTo(startAt(stopOf(id)), to)?.far ?? 999;
// How an arrow stands: the first way goes to the left, the last one to the right.
const LEAN = { 2: [-48, 48], 3: [-60, 0, 60] };

// He drives. The train only ever moves after he has pressed Go, and it stops at the next stop by itself.
export default function RailRide({ game, save, store, news, onJob }) {
  const { bigKid, soundOn, onToggleSound, playSfx, cancelNarration, onBack, onCelebrate, onGameEvent, onPhaseChange } = game,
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
    [fast, setFast] = useState(false),
    [view, setView] = useState(0),
    [fork, setFork] = useState(null),
    [goal, setGoal] = useState(null),
    [panel, setPanel] = useState(null), // map or train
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
  useEffect(() => keepVoices(RAIL_LINES), []);

  // Small pictures of trains, wagons and friends, one after another, so that nothing stands still.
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
  // Who waits at this stop, and where would they like to go?
  const lookAround = (id) => {
    const who = now.current.rider || id === 'sky' ? null : world.current?.waiting(id);
    const next = who ? { who, to: wishOf(now.current, id, farFrom(id), little, newSeed()) } : null;
    setGuest(next);
    if (next) want([next.who]);
    return next;
  };

  useEffect(() => {
    const events = {
      stop(id) {
        const { save: next, fresh, home } = arrive(now.current, id);
        keep(next);
        setGoing(false);
        setAt(id);
        setFork(null);
        setGoal(null);
        playSfx?.('doorbell');
        const waits = lookAround(id),
          stop = stopOf(id);
        if (home) {
          world.current?.alight(id, () => playSfx?.('success'));
          world.current?.party();
          onCelebrate?.('Thank you for the ride!', 1, 0, 'trainbuilder', {
            quiet: true,
            rewardToken: rewardClaimToken('trainbuilder', `rail-ride-${next.rides}`),
          });
        }
        say(
          home && SAY.thanks,
          fresh && STOP_SAY[id],
          stop?.job && !next.gold.includes(id) && (fresh || !home) && SAY.job,
          !home && !fresh && waits && once('wish'),
        );
        if (fresh) onGameEvent?.('trainbuilder', 'level_completed', { level: next.seen.length });
      },
      leave() {
        setAt(null);
        setGuest(null);
        world.current?.tidy();
      },
      fork(info) {
        // The arrow that takes his friend there shows the friend.
        const { rider } = now.current;
        setFork(info && { ...info, friend: rider ? world.current?.route(rider.to)[0] : null });
        if (info && !info.sure && world.current?.state().going) say(once('fork'));
      },
      sound(name) {
        playSfx?.(name);
      },
      chuff(kind) {
        if (kind === 'steam') playSfx?.('chuff');
      },
      tunnel() {
        playSfx?.('whistle');
        say(once('tunnel'));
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
      made = createRailWorld(canvas, {
        reduced,
        on: (name, what) => hear.current?.(name, what),
        onLost: () => setBroken(true),
      });
    } catch (error) {
      console.warn('The Big Railway needs 3D pictures', error);
      canvas.remove();
      queueMicrotask(() => setBroken(true));
      return undefined;
    }
    canvas.rail = made;
    world.current = made;
    const { train, rider, at: place } = now.current;
    made.setTrain(train);
    made.place(place);
    if (rider) made.seat(rider.from);
    queueMicrotask(() => {
      setReady(true);
      if (rider) want([rider.who]);
    });
    return () => {
      world.current = null;
      made.dispose();
      delete canvas.rail;
      canvas.remove();
    };
  }, [reduced, want]);

  // What he hears first.
  const began = useRef(false);
  useEffect(() => {
    if (!ready || began.current) return;
    began.current = true;
    const place = now.current.at,
      fresh = now.current.seen.length === 0;
    if (place !== 'sky' && !now.current.seen.includes(place)) keep(arrive(now.current, place).save);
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
    if (panel !== 'train') return undefined;
    want([...KINDS, ...CARS]);
    // The train stands above the tray, however high that is.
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
  // Over the big bridge there is something to see.
  useEffect(() => {
    if (!going) return undefined;
    const timer = setInterval(() => {
      const s = world.current?.state();
      if (s && bridgeAt(s.line, s.s)) say(once('bridge'));
    }, 700);
    return () => clearInterval(timer);
  });

  // ---- when he does nothing: first he hears it, then a hand shows him where. The train never goes by itself. ------------------
  const waits = ready && !broken && !going && !panel,
    stop = at && at !== 'sky' ? stopOf(at) : null,
    todo = Boolean(stop?.job) && !save.gold.includes(at);
  useEffect(() => {
    if (!waits || hint > 1) return undefined;
    const timer = setTimeout(
      () => {
        if (document.querySelector('[role="dialog"]')) {
          setTouches((n) => n + 1);
          return;
        }
        if (hint === 0) say(todo ? SAY.job : SAY.go);
        setHint((n) => n + 1);
      },
      hint ? 4500 : little ? 9000 : 13000,
    );
    return () => clearTimeout(timer);
  }, [hint, little, say, todo, touches, waits]);
  const touched = () => {
    setHint(0);
    setTouches((n) => n + 1);
  };

  const where = useCallback(() => world.current?.where() ?? spot('south', 0), []);

  // ---- his buttons ------------------------------------------------------------------------------------------------------------
  const go = () => {
      touched();
      const next = !going;
      setGoing(next);
      setPanel(null);
      if (next) {
        playSfx?.('whistle');
        world.current?.toot();
        say((fork && !fork.sure && once('fork')) || once('ride'));
      } else playSfx?.('tock');
      world.current?.go(next);
    },
    toot = () => {
      touched();
      playSfx?.('whistle');
      world.current?.toot();
    },
    hurry = () => {
      touched();
      playSfx?.('pop');
      setFast(!fast);
      world.current?.pace(fast ? 'slow' : 'fast');
    },
    look = () => {
      touched();
      const next = (view + 1) % VIEWS.length;
      playSfx?.('click');
      setView(next);
      world.current?.view(VIEWS[next]);
    },
    showMap = () => {
      touched();
      playSfx?.('pop');
      setPanel('map');
      say(at === 'sky' ? SAY.sky : once('map'));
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
    turn = (line) => {
      playSfx?.('click');
      // The way is this one already.
      if (fork?.now === line && fork.sure) return;
      setFork((one) => one && { ...one, now: line, sure: false });
      setGoal(null);
      world.current?.choose(line);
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
    };
  // Another train. The magnet train has its own way in the sky, all the others stand on the ground.
  const build = (train, line) => {
    const was = now.current.train.kind,
      up = train.kind === 'maglev',
      place = up ? 'sky' : was === 'maglev' ? 'magnets' : now.current.at;
    keep({ ...now.current, train, at: place });
    world.current?.setTrain(train);
    if (place !== at) {
      world.current?.place(place);
      setAt(place);
      setGoal(null);
      lookAround(place);
      // His friend wanted to come here.
      if (now.current.rider?.to === place) hear.current?.('stop', place);
    }
    playSfx?.('clank');
    if (line) say(line);
  };

  const second = useSecondFinger(),
    steady = useSteadyTaps(`${at}-${panel}`, 350),
    ways = fork ? sides(fork.lines) : [];
  return (
    <div
      className="wp-game br-game"
      data-board-focus=""
      data-little-game="trainbuilder"
      data-at={at ?? 'way'}
      data-going={going || undefined}
      data-panel={panel ?? undefined}
    >
      <header className="little-focus-header game-back-bar">
        <GameBackButton onClick={onBack} label="Back to all the trains" />
        <h1 className="sr-only">Big Railway</h1>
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
            The railway cannot be drawn just now. Go back and try again.
          </p>
        )}
        {ready && !broken && (
          <>
            {panel !== 'train' && (
              <div className="br-top">
                <button type="button" className="br-round br-mapper" onClick={showMap} aria-label="Map">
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
                      setPanel('train');
                      say(once('train'));
                    }}
                    aria-label="Change your train"
                  >
                    <i aria-hidden="true">🚂</i>
                    <b aria-hidden="true">⇄</b>
                  </button>
                )}
              </div>
            )}
            {save.rider && panel !== 'train' && (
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
                {ways.map((line, i) => (
                  <button
                    key={line}
                    type="button"
                    data-line={line}
                    aria-pressed={fork.now === line}
                    aria-label={`To: ${lookAhead(line)
                      .map((id) => STOP_NAME[id])
                      .join(', ')}`}
                    onClick={() => turn(line)}
                  >
                    <ArrowUp aria-hidden="true" style={{ rotate: `${LEAN[ways.length][i]}deg` }} />
                    <span aria-hidden="true">
                      {lookAhead(line).map((id) => (
                        <i key={id}>
                          <StopPic id={id} />
                        </i>
                      ))}
                    </span>
                    {fork.friend === line && save.rider && pictures[save.rider.who] && (
                      <img className="br-face" src={pictures[save.rider.who]} alt="" />
                    )}
                  </button>
                ))}
              </div>
            )}
            {panel !== 'train' && (
              <div className="br-tools">
                <button type="button" className="br-round" onClick={toot} aria-label="Blow the whistle">
                  <i aria-hidden="true">📯</i>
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
            {stop?.job && !going && !panel && (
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
            {panel !== 'train' && (
              <button
                type="button"
                className="br-go"
                data-stop={going || undefined}
                data-keep-going=""
                onClick={go}
                aria-label={going ? 'Stop' : 'Go'}
              >
                {going ? <Square aria-hidden="true" /> : <Play aria-hidden="true" />}
              </button>
            )}
            {panel === 'train' && (
              <TrainTray
                save={save}
                pictures={pictures}
                onKind={(kind) => build({ ...now.current.train, kind }, KIND_SAY[kind])}
                onColour={(colour) => build({ ...now.current.train, colour })}
                onAdd={(id) => {
                  const next = addCar(now.current.train, id);
                  if (next === now.current.train) say(SAY.full);
                  else build(next, CAR_SAY[id]);
                }}
                onDrop={() => build(dropCar(now.current.train, now.current.train.cars.length - 1))}
                onClose={() => {
                  touched();
                  playSfx?.('success');
                  setPanel(null);
                }}
              />
            )}
            {panel === 'map' && (
              <RailMap
                save={save}
                goal={goal}
                here={at}
                rider={save.rider}
                face={save.rider && pictures[save.rider.who]}
                where={where}
                sky={save.train.kind === 'maglev'}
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
