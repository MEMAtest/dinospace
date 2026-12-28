import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Flag, Search, Truck, Volume2, VolumeX, Wrench } from 'lucide-react';
import { GameBackButton } from '../../shared/Navigation.jsx';
import HandHint from '../../little/HandHint.jsx';
import { useSteadyTaps } from '../../shared/useSteadyTaps.js';
import { useWholeTaps } from '../../shared/useWholeTaps.js';
import { rewardClaimToken } from '../../../data/playerRewards.js';
import { COUNTING, KINDS, STEPS, cardsFor, choices, factsOf, finishCar, isNew, kindOf, learn, planCar } from './garagePlan.js';
import { SAY, meaning } from './garageWords.js';
import { wordFace } from './garageFaces.js';
import { createGarageWorld } from './garageWorld.js';
import { useGarageVoice } from './useGarageVoice.js';

const PICS = ['🧽', '🎨', '🛞', '🔢', '⭐', '🐶'];
const carKey = (car) => Object.values(car).join('-');
const said = (part) => (part.de ? `${part.de}! (${factsOf(part.de).en})` : part);
// How far a car had got when he left it.
const halfDone = (car, at, painted = at > 1) => ({
  body: car.body,
  colour: painted ? car.colour : null,
  wheels: at > 2 ? 4 : 0,
  number: at > 3 ? car.number : null,
  shape: at > 4 ? car.shape : null,
});

// Where he builds a car: the car asks in German, and he does it.
export default function Workshop({ game, save, store, starting, chosen, onChoose, pictures, onPictures, onHunt, onRace, onJob }) {
  const { playerId, bigKid, soundOn, onToggleSound, playSfx, cancelNarration, onBack, onCelebrate, onGameEvent } = game,
    little = !bigKid,
    driver = playerId === 'askia' ? 'askia' : 'amari',
    reduced = useMemo(() => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches), []);
  const [view, setView] = useState('home'),
    [step, setStep] = useState(null),
    [cards, setCards] = useState([]),
    [wrong, setWrong] = useState([]),
    [glowing, setGlowing] = useState(false),
    [locked, setLocked] = useState(false),
    [count, setCount] = useState(0),
    [asked, setAsked] = useState([]),
    [hint, setHint] = useState(0),
    [touches, setTouches] = useState(0),
    [ready, setReady] = useState(false),
    [broken, setBroken] = useState(false),
    [shots, setShots] = useState({});
  const host = useRef(null),
    mark = useRef(null),
    world = useRef(null),
    act = useRef({}),
    now = useRef(save),
    first = useRef({ chosen, pictures, onPictures });
  useEffect(() => {
    now.current = save;
  });
  const { tell, left, soon, stop } = useGarageVoice(soundOn, () => world.current?.talk());
  const keep = useCallback(
    (next) => {
      now.current = next;
      store(next);
    },
    [store],
  );
  const ask = useCallback(
    (parts, quiet = false) => {
      setAsked(parts);
      setHint(0);
      if (!quiet) tell(parts);
    },
    [tell],
  );

  useEffect(() => {
    const canvas = document.createElement('canvas');
    canvas.className = 'wp-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    host.current.prepend(canvas);
    let made = null,
      live = true;
    try {
      made = createGarageWorld(canvas, {
        reduced,
        driver,
        on: (event, detail) => act.current.on?.(event, detail),
        onLost: () => setBroken(true),
      });
      canvas.garage = made;
      world.current = made;
      const car = first.current.chosen;
      made.home(car && { ...car, driver });
      // The animals' pictures are taken once, then used on every card and gate.
      const names = first.current.pictures ? [] : Object.keys(KINDS.friend);
      Promise.all(
        names.map(async (word) => {
          const image = new Image();
          image.src = made.friendPicture(word);
          await image.decode();
          return [word, image];
        }),
      ).then((list) => {
        if (!live) return;
        if (list.length) first.current.onPictures(Object.fromEntries(list));
        setReady(true);
      });
    } catch (error) {
      console.warn('German Garage needs 3D pictures', error);
      made?.dispose();
      canvas.remove();
      queueMicrotask(() => setBroken(true));
      return undefined;
    }
    return () => {
      live = false;
      world.current = null;
      made.dispose();
      delete canvas.garage;
      canvas.remove();
    };
  }, [driver, reduced]);
  // Pictures of his cars, one at a time so the screen never freezes.
  useEffect(() => {
    if (!ready || view !== 'home') return undefined;
    const next = save.cars.find((car) => !shots[carKey(car)]);
    if (!next) return undefined;
    const timer = setTimeout(() => {
      const url = world.current?.carPicture({ ...next, driver });
      if (url) setShots((all) => ({ ...all, [carKey(next)]: url }));
    }, 40);
    return () => clearTimeout(timer);
  }, [driver, ready, save.cars, shots, view]);
  const greeted = useRef(false),
    begin = useRef(null);
  useEffect(() => {
    if (!ready || greeted.current) return;
    greeted.current = true;
    // He pressed the spanner at the end of a race, so the next car comes straight in.
    // A moment later, when `build` knows the garage is ready.
    if (starting) soon(30, () => begin.current());
    else soon(400, () => ask([now.current.cars.length ? SAY.home : SAY.hello]));
  }, [ask, ready, soon, starting]);

  // A button that has just gone takes the keyboard with it, so the garage gets it back.
  useEffect(() => {
    if (document.activeElement === document.body) host.current?.focus({ preventScroll: true });
  }, [step, view]);

  // ---- one job after another -------------------------------------------------------------------------
  const open = (at) => {
    const w = world.current,
      name = STEPS[at],
      { car } = now.current.job;
    keep({ ...now.current, job: { car, at } });
    setStep(name);
    setLocked(false);
    setCount(0);
    setWrong([]);
    setGlowing(false);
    const word = car[name];
    w.tray(Boolean(word));
    if (word) {
      const fresh = isNew(now.current, word);
      setCards(choices(word, cardsFor(now.current, little)));
      // A word he has never met is shown to him, not tested.
      setGlowing(fresh);
      ask([SAY[name], { de: word }, ...(fresh ? [meaning(word), { de: word }] : [])]);
    } else {
      setCards([]);
      if (name === 'wheels') w.raise();
      ask([SAY[name]]);
    }
  };
  const build = () => {
    if (!world.current || !ready || locked) return;
    stop();
    playSfx?.('click');
    const job = now.current.job ?? { car: planCar(now.current, little), at: 0 };
    keep({ ...now.current, job });
    setView('job');
    world.current.start(halfDone(job.car, job.at), job.at === 0);
    if (job.at) open(job.at);
    else {
      setStep('wash');
      setLocked(true);
      setCards([]);
      world.current.tray(false);
      ask([{ de: 'Hallo' }], true);
      playSfx?.('whoosh');
    }
  };
  useEffect(() => {
    begin.current = build;
  });
  const home = () => {
    stop();
    setView('home');
    setStep(null);
    setCards([]);
    setLocked(false);
    const car = chosen ?? now.current.cars.at(-1);
    world.current?.tray(false);
    world.current?.home(car && { ...car, driver });
    ask([now.current.cars.length ? SAY.home : SAY.hello]);
  };
  const pick = (word) => {
    if (locked || wrong.includes(word)) return;
    const w = world.current,
      { car } = now.current.job,
      right = car[step],
      fresh = !wrong.length;
    setHint(0);
    if (word !== right) {
      w.no();
      playSfx?.('boing');
      setWrong((all) => [...all, word]);
      if (fresh) {
        keep({ ...now.current, words: learn(now.current.words, right, false) });
        onGameEvent?.('german', 'answer_incorrect', { correct: false });
      }
      if (little || !fresh) setGlowing(true);
      // He hears the word for the one he touched, then the one the car wants.
      ask([{ de: word }, meaning(word), { de: right }], true);
      tell([{ de: word }, meaning(word), { de: right }]);
      setAsked([SAY[step], { de: right }]);
      return;
    }
    setLocked(true);
    setGlowing(false);
    playSfx?.('success');
    w.yes();
    if (fresh) keep({ ...now.current, words: learn(now.current.words, right, true) });
    onGameEvent?.('german', 'answer_correct', { correct: true, firstAttempt: fresh });
    tell([{ de: right }, { de: 'Ja' }]);
    if (step === 'number') w.number(word);
    if (step === 'shape') w.sticker(word);
    if (step === 'friend') {
      w.tray(false);
      setCards([]);
      w.friend(word);
      return;
    }
    const at = STEPS.indexOf(step);
    soon(1900, () => {
      if (step !== 'colour') return open(at + 1);
      w.choose(word);
      w.tray(false);
      setCards([]);
      setLocked(false);
      setStep('spray');
      return ask([SAY.spray]);
    });
  };
  useEffect(() => {
    act.current.on = (event, detail) => {
      if (event === 'in') {
        playSfx?.('doorbell');
        tell([{ de: 'Hallo' }]);
        soon(1100, () => open(0));
      } else if (event === 'spot') {
        playSfx?.('pop');
        setHint(0);
        if (detail) return;
        setLocked(true);
        playSfx?.('chime');
        world.current.yes();
        tell([SAY.clean]);
        soon(1700, () => open(1));
      } else if (event === 'painted') {
        playSfx?.('splash');
        setHint(0);
        if (detail) return;
        setLocked(true);
        playSfx?.('chime');
        world.current.yes();
        tell([{ de: now.current.job.car.colour }]);
        soon(1700, () => open(2));
      } else if (event === 'wheel') {
        playSfx?.('clack');
        setCount(detail);
        setHint(0);
        tell([{ de: COUNTING[detail - 1] }]);
        if (detail < 4) return;
        setLocked(true);
        soon(1100, () => {
          world.current.lower();
          world.current.yes();
        });
        soon(2000, () => open(3));
      } else if (event === 'ready') {
        const done = finishCar(now.current);
        keep(done);
        onChoose(done.cars.at(-1));
        playSfx?.('levelup-big');
        onGameEvent?.('german', 'level_completed', { level: done.made });
        onCelebrate?.('Your car is ready!', 2, 0, 'german', {
          quiet: true,
          rewardToken: rewardClaimToken('german', `car-${done.made}`),
        });
        setStep('ready');
        setLocked(false);
        ask([{ de: 'Danke' }, SAY.ready]);
        setAsked([SAY.ready]);
      } else if (event === 'out') onRace();
    };
  });
  const race = () => {
    if (locked || !ready || !(chosen ?? save.cars.length)) return;
    stop();
    setLocked(true);
    setHint(0);
    playSfx?.('doorbell');
    world.current.away();
  };
  const choose = (car) => {
    if (locked) return; // the car is already driving off to the race
    playSfx?.('tap');
    onChoose(car);
    world.current.home({ ...car, driver });
  };

  // ---- a hand that shows him, and the question again. Nothing here ever plays for him. ---------------------
  const active = ready && !broken && !locked,
    rubbing = ['wash', 'spray'].includes(step);
  useEffect(() => {
    if (!active || hint > 2) return undefined;
    const timer = setTimeout(
      () => {
        if (document.querySelector('[role="dialog"][aria-modal="true"]')) {
          setTouches((n) => n + 1);
          return;
        }
        if (hint < 2 && asked.length) tell(asked);
        if (hint === 1 && cards.length) setGlowing(true);
        setHint((n) => n + 1);
      },
      left() + (little ? 5000 : 8000),
    );
    return () => clearTimeout(timer);
  }, [active, asked, cards, hint, left, little, tell, touches]);
  useEffect(() => {
    if (!ready) return undefined;
    const put = () => {
      if (!world.current || !mark.current) return;
      const spot = world.current.next(),
        box = host.current;
      mark.current.style.left = `${Math.min(box.clientWidth - 60, Math.max(20, spot.x))}px`;
      mark.current.style.top = `${Math.min(box.clientHeight - 60, Math.max(20, spot.y))}px`;
    };
    put();
    const timer = setInterval(put, 100);
    return () => clearInterval(timer);
  }, [ready]);

  // ---- touching the car ---------------------------------------------------------------------------------------
  const rub = (event) => {
    if (locked || !rubbing || event.target.closest('button') || (event.type === 'pointermove' && !event.buttons)) return;
    const box = host.current.getBoundingClientRect(),
      x = event.clientX - box.left,
      y = event.clientY - box.top;
    if (event.type === 'pointerdown') {
      event.currentTarget.setPointerCapture?.(event.pointerId);
      setTouches((n) => n + 1);
    }
    if (step === 'wash' ? world.current.rub(x, y) : world.current.paint(x, y)) setHint(0);
  };
  const wholeTap = useWholeTaps(`${view}-${step}`, () => {
    if (locked || step !== 'wheels') return;
    setTouches((n) => n + 1);
    if (world.current.wheel()) playSfx?.('whoosh');
  });
  const keys = (event) => {
    if (![' ', 'Enter'].includes(event.key) || event.target.closest('button') || locked || !world.current) return;
    event.preventDefault();
    if (event.repeat) return;
    const { x, y } = world.current.next();
    setHint(0);
    if (step === 'wash') for (let i = 0; i < 10; i += 1) world.current.rub(x, y);
    else if (step === 'spray') world.current.paint(x, y);
    else if (step === 'wheels') world.current.wheel();
  };
  const steady = useSteadyTaps(`${view}-${step}`, 600, true);

  const at = step === 'spray' ? 1 : step === 'ready' ? STEPS.length : STEPS.indexOf(step),
    current = chosen ?? save.cars.at(-1),
    right = save.job?.car[step];
  return (
    <div
      className="wp-game gg-game"
      data-board-focus=""
      data-view={view}
      data-step={step}
      data-locked={locked || undefined}
      {...steady}
    >
      <header className="little-focus-header game-back-bar">
        <GameBackButton onClick={view === 'home' ? onBack : home} label={view === 'home' ? 'Back' : 'Back to your cars'} />
        <h1 className="sr-only">German Garage</h1>
        {view === 'home' ? (
          <span className="gg-gap" />
        ) : (
          <ol className="wp-jobs" aria-label={`Job ${Math.min(at + 1, STEPS.length)} of ${STEPS.length}`}>
            {PICS.map((pic, i) => (
              <li key={pic} data-state={i < at ? 'done' : i === at ? 'now' : 'next'}>
                {i < at ? <Check aria-hidden="true" /> : <em aria-hidden="true">{pic}</em>}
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
      <main
        ref={host}
        className="wp-stage"
        tabIndex={0}
        aria-label="The garage"
        onKeyDown={keys}
        onPointerDown={(event) => {
          wholeTap.onPointerDown(event);
          rub(event);
        }}
        onPointerMove={rub}
        onPointerUp={wholeTap.onPointerUp}
        onPointerCancel={wholeTap.onPointerCancel}
        onContextMenu={(event) => event.preventDefault()}
      >
        {broken && (
          <p className="wp-broken" role="alert">
            The garage cannot be drawn just now. Go back and try again.
          </p>
        )}
        <i ref={mark} className="wp-mark" aria-hidden="true" />
        {active && asked.length > 0 && (
          <button
            type="button"
            className="wp-ask"
            onClick={() => {
              setTouches((n) => n + 1);
              tell(asked);
            }}
            aria-label={`Hear it again: ${asked.map(said).join(' ')}`}
          >
            <span className="wp-ear">
              {step === 'spray' ? (
                <img src={wordFace(save.job.car.colour, {}, 120).toDataURL()} alt="" />
              ) : (
                <em className="bt-pic" aria-hidden="true">
                  {view === 'home' ? '🔧' : (PICS[at] ?? '🏁')}
                </em>
              )}
              <Volume2 aria-hidden="true" />
            </span>
            {!soundOn && <em>{asked.map(said).join(' ')}</em>}
          </button>
        )}
        {step === 'wheels' && count > 0 && (
          <p className="wp-count gg-count" aria-hidden="true">
            <b key={count}>{count}</b>
          </p>
        )}
        {cards.length > 0 && (
          <div className="wp-tray" role="group" aria-label="What does the car want?">
            {cards.map((word) => (
              <button
                key={word}
                type="button"
                className="wp-card gg-card"
                data-word={word}
                data-kind={kindOf(word)}
                data-glow={(glowing && word === right) || undefined}
                data-wrong={wrong.includes(word) || undefined}
                data-right={(locked && word === right) || undefined}
                aria-label={factsOf(word).en}
                onClick={() => pick(word)}
              >
                <img src={wordFace(word, pictures ?? {}, 220).toDataURL()} alt="" draggable={false} />
              </button>
            ))}
          </div>
        )}
        {view === 'home' && ready && (
          <div className="gg-dock">
            {save.cars.length > 0 && (
              <div className="gg-cars" role="group" aria-label="Your cars" style={{ '--across': Math.min(4, save.cars.length) }}>
                {save.cars.map((car, i) => (
                  <button
                    key={`${i}-${carKey(car)}`}
                    type="button"
                    className="gg-car"
                    aria-label={`${factsOf(car.colour).en} car, number ${factsOf(car.number).n}`}
                    disabled={locked}
                    aria-pressed={current && carKey(car) === carKey(current)}
                    onClick={() => choose(car)}
                  >
                    {shots[carKey(car)] && <img src={shots[carKey(car)]} alt="" draggable={false} />}
                  </button>
                ))}
              </div>
            )}
            <div className="gg-go">
              <button type="button" className="wp-go gg-build" onClick={build} disabled={locked} aria-label="Build a car">
                <Wrench aria-hidden="true" />
              </button>
              <button
                type="button"
                className="wp-go gg-hunt"
                onClick={onHunt}
                disabled={locked}
                aria-label="Find the German words"
              >
                <Search aria-hidden="true" />
              </button>
              {save.cars.length > 0 && (
                <button type="button" className="wp-go gg-job" onClick={onJob} disabled={locked} aria-label="Help the town">
                  <Truck aria-hidden="true" />
                </button>
              )}
              {save.cars.length > 0 && (
                <button type="button" className="wp-go gg-race" onClick={race} disabled={locked} aria-label="Race this car">
                  <Flag aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        )}
        {step === 'ready' && !locked && (
          <button type="button" className="wp-go gg-race gg-only" data-keep-going="" onClick={race} aria-label="Race your car">
            <Flag aria-hidden="true" />
          </button>
        )}
        <HandHint
          show={active && hint > 1}
          mode="tap"
          from={() =>
            cards.length
              ? host.current?.querySelector(`[data-word="${right}"]`)
              : step === 'ready'
                ? host.current?.querySelector('.gg-race')
                : view === 'home'
                  ? host.current?.querySelector('.gg-build')
                  : mark.current
          }
        />
      </main>
    </div>
  );
}
