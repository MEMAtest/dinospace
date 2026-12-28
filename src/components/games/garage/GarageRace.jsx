import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Flag, Volume2, VolumeX, Truck } from 'lucide-react';
import { GameBackButton } from '../../shared/Navigation.jsx';
import HandHint from '../../little/HandHint.jsx';
import { useSteadyTaps } from '../../shared/useSteadyTaps.js';
import { rewardClaimToken } from '../../../data/playerRewards.js';
import { buildKart } from '../racer/raceModels.js';
import { makeThings } from '../racer/racePlan.js';
import { createHum } from '../racer/raceSound.js';
import { createRaceWorld } from '../racer/raceWorld.js';
import { GATES, factsOf, finishRace, gateFor, makeDeck, passedBy } from './garagePlan.js';
import { PASSES, PLACE_LINE, SAY } from './garageWords.js';
import { buildCar } from './carModels.js';
import { wordFace } from './garageFaces.js';
import { useGarageVoice } from './useGarageVoice.js';

const ORDINAL = ['', '1st', '2nd', '3rd', '4th'];
const Star = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path
      d="M12 1.8 15.1 8.4l7.2.9-5.3 5 1.4 7.1L12 17.9l-6.4 3.5L7 14.3 1.7 9.3l7.2-.9Z"
      fill="#ffd21f"
      stroke="#24305c"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
  </svg>
);

// He races the car he built, and the words it asked for come back as gates.
export default function GarageRace({ game, save, store, car, pictures, onGarage }) {
  const { playerId, bigKid, soundOn, onToggleSound, playSfx, cancelNarration, onCelebrate, onGameEvent } = game,
    little = !bigKid,
    driver = playerId === 'askia' ? 'askia' : 'amari',
    reduced = useMemo(() => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches), []);
  const [view, setView] = useState('race'),
    [broken, setBroken] = useState(false),
    [lights, setLights] = useState(0),
    [asked, setAsked] = useState(null),
    [lane, setLane] = useState(1),
    [place, setPlace] = useState(4),
    [stars, setStars] = useState(0),
    [won, setWon] = useState(0),
    [hint, setHint] = useState(false);
  const host = useRef(null),
    root = useRef(null),
    world = useRef(null),
    race = useRef(null),
    act = useRef({}),
    hum = useRef(null),
    now = useRef(save),
    first = useRef({ car, pictures, driver });
  const { tell, left, soon, stop } = useGarageVoice(soundOn);
  useEffect(() => {
    now.current = save;
  });
  useEffect(() => {
    hum.current = createHum();
    return () => {
      hum.current?.dispose();
      hum.current = null;
    };
  }, []);
  useEffect(() => {
    hum.current?.setOn(soundOn);
  }, [soundOn]);

  const go = useCallback(() => {
    const w = world.current,
      v = now.current,
      { car: mine, driver: who } = first.current;
    if (!w) return;
    stop();
    hum.current?.wake();
    race.current = { deck: makeDeck(v, mine, little), answers: [], hits: 0, passes: 0, retry: null, gate: null };
    w.race({
      track: v.track,
      kart: mine,
      driver: who,
      big: !little,
      things: makeThings({ big: !little }),
      calm: little ? 0.6 : 0.72,
    });
    setView('race');
    setAsked(null);
    setWon(0);
    setLane(1);
    setStars(0);
    setPlace(4);
    setHint(false);
    setLights(0);
    let wait = 300;
    if (v.races < 2) {
      tell([SAY.race]);
      wait += left();
    }
    soon(wait, () => {
      setLights(1);
      tell([SAY.start]);
    });
    soon(wait + 700, () => {
      setLights(2);
      playSfx?.('countdown');
    });
    soon(wait + 1400, () => {
      setLights(3);
      playSfx?.('countdown');
    });
    soon(wait + 2100, () => {
      setLights(4);
      playSfx?.('launch');
      world.current?.go();
    });
    soon(wait + 3000, () => setLights(0));
  }, [left, little, playSfx, soon, stop, tell]);
  const begin = useRef(go);
  useEffect(() => {
    begin.current = go;
  });
  useEffect(() => {
    const canvas = document.createElement('canvas');
    canvas.className = 'sr-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    host.current.prepend(canvas);
    let made = null;
    const { pictures: animals } = first.current;
    try {
      made = createRaceWorld(canvas, {
        reduced,
        on: (event, detail) => act.current.on?.(event, detail),
        onLost: () => setBroken(true),
        make: (k, id, who) => (typeof id === 'string' ? buildKart(k, id, who) : buildCar(k, { ...id, driver: who })),
        face: (_, word) => wordFace(word, animals ?? {}),
      });
      canvas.race = made;
      world.current = made;
      queueMicrotask(() => world.current && begin.current());
    } catch (error) {
      console.warn('The race needs 3D pictures', error);
      made?.dispose();
      canvas.remove();
      queueMicrotask(() => setBroken(true));
      return undefined;
    }
    return () => {
      world.current = null;
      made.dispose();
      delete canvas.race;
      canvas.remove();
    };
  }, [reduced]);
  useEffect(() => {
    if (view !== 'race') return undefined;
    const beat = setInterval(() => {
      const s = world.current?.state();
      if (!s) return;
      hum.current?.set(s.speed ?? 0);
      setPlace(world.current.place());
    }, 120);
    return () => {
      clearInterval(beat);
      hum.current?.set(0);
    };
  }, [view]);

  const steer = (n) => {
    setLane(n);
    setHint(false);
    world.current?.lane(n);
    if (n !== lane) playSfx?.('swish');
  };
  useEffect(() => {
    const SOUND = { boost: 'whoosh', jump: 'whoosh', puddle: 'splash', cone: 'pop', land: 'boing' };
    const gateAsk = (i, r) => {
      const again = Boolean(r.retry),
        word = r.retry ?? r.deck.shift();
      if (!word) return;
      const gate = again ? { ...r.gate, again } : gateFor(word);
      r.gate = gate;
      r.retry = null;
      world.current.ask(i, gate);
      if (again) world.current.glow(i, gate.right);
      setAsked({ ...gate, i, faces: gate.lanes.map((one) => wordFace(one, pictures ?? {}, 160).toDataURL()) });
      // Said twice, so a boy who is busy steering still hears it.
      tell([{ de: word }, { de: word }]);
      if (now.current.races === 0 && i === 0)
        soon(1500, () => {
          if (race.current?.gate === gate) setHint(true);
        });
    };
    const gatePassed = ({ i, lane: at }, r) => {
      const { gate } = r;
      if (!gate || !asked) return;
      const ok = at === gate.right;
      setHint(false);
      setAsked((old) => (old ? { ...old, tapped: at, ok } : old));
      soon(900, () => setAsked((old) => (old?.i === i ? null : old)));
      if (!gate.again) r.answers.push([gate.word, ok]);
      if (ok) {
        r.hits += 1;
        world.current.won(i, at);
        playSfx?.('success');
        onGameEvent?.('german', 'answer_correct', { correct: true, firstAttempt: !gate.again });
        if (passedBy(r.hits, little) > r.passes) {
          r.passes += 1;
          world.current.pass();
          tell([{ de: gate.word }, PASSES[r.passes - 1]]);
        } else tell([{ de: gate.word }, { de: 'Ja' }]);
        return;
      }
      world.current.lost(i, at);
      playSfx?.('boing');
      if (gate.again) return;
      onGameEvent?.('german', 'answer_incorrect', { correct: false });
      r.retry = gate.word;
      if (i < GATES - 1) tell([SAY.again]);
    };
    act.current.on = (event, detail) => {
      const r = race.current;
      if (!r) return;
      if (event === 'ask') gateAsk(detail, r);
      else if (event === 'gate') gatePassed(detail, r);
      else if (event === 'wait') {
        const { gate } = r;
        tell([{ de: gate.word }, { de: gate.word }]);
        soon(2500, () => {
          if (race.current?.gate === gate) setHint(true);
        });
      } else if (event === 'star') {
        setStars((n) => n + 1);
        playSfx?.('chime');
      } else if (SOUND[event]) playSfx?.(SOUND[event]);
      else if (event === 'finish') {
        setAsked(null);
        playSfx?.('complete');
      } else if (event === 'won') {
        const end = 4 - passedBy(r.hits, little),
          next = finishRace(now.current, r.answers, end);
        now.current = next;
        store(next);
        setWon(end);
        setView('won');
        race.current = null;
        tell([PLACE_LINE[end]]);
        onCelebrate?.('What a race!', 2, 0, 'german', {
          quiet: true,
          rewardToken: rewardClaimToken('german', `race-${next.races}`),
        });
      }
    };
  });

  // The cards of a gate he has already passed do nothing, so they cannot answer the next one.
  const choose = (i) => {
    if (asked?.ok === undefined) steer(i);
  };
  useEffect(() => {
    root.current?.focus({ preventScroll: true });
  }, []);
  const touch = (event) => {
    if (view !== 'race' || event.target.closest('button') || (event.type === 'pointermove' && !event.buttons)) return;
    const box = host.current.getBoundingClientRect(),
      n = Math.min(2, Math.floor(((event.clientX - box.left) / box.width) * 3));
    if (n !== lane) steer(n);
  };
  const keys = (event) => {
    const move = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!move || view !== 'race') return;
    event.preventDefault();
    steer(Math.max(0, Math.min(2, lane + move)));
  };
  const steady = useSteadyTaps(view, 600, true);
  // `job`: the lorry takes him to the next job for the town.
  const leave = (job) => {
    stop();
    playSfx?.('tap');
    onGarage(job);
  };
  return (
    <div
      ref={root}
      className="sr-game gg-track"
      data-board-focus=""
      data-view={view}
      onKeyDown={keys}
      tabIndex={-1}
      {...steady}
      onPointerDownCapture={(event) => {
        hum.current?.wake();
        steady.onPointerDownCapture(event);
      }}
    >
      <header className="little-focus-header game-back-bar">
        <GameBackButton onClick={() => leave(false)} label="Back to your cars" />
        <h1 className="sr-only">German Garage race</h1>
        <span className="sr-gap" />
        {view === 'race' && (
          <>
            <span className="sr-count" role="img" aria-label={`${stars} stars`}>
              <Star />
              <b>{stars}</b>
            </span>
            <span
              className="sr-place"
              key={place}
              data-first={place === 1 || undefined}
              role="img"
              aria-label={`You are ${ORDINAL[place]}`}
            >
              {ORDINAL[place]}
            </span>
          </>
        )}
        <button
          type="button"
          className="wp-sound gg-sound"
          onClick={() => {
            cancelNarration?.();
            onToggleSound?.();
          }}
          aria-label={soundOn ? 'Turn sound off' : 'Turn sound on'}
        >
          {soundOn ? <Volume2 /> : <VolumeX />}
        </button>
      </header>
      <main className="sr-stage" ref={host} onPointerDown={touch} onPointerMove={touch}>
        {broken && (
          <p className="sr-broken" role="alert">
            The race cannot be drawn just now. Go back and try again.
          </p>
        )}
        {view === 'race' && lights > 0 && (
          <div className="sr-lights" data-go={lights === 4 || undefined} aria-hidden="true">
            {[1, 2, 3].map((n) => (
              <i key={n} data-on={lights >= n || undefined} />
            ))}
          </div>
        )}
        {view === 'race' && asked && (
          <div className="sr-ask-box">
            <button
              type="button"
              className="sr-clue gg-word"
              aria-label={`Hear it again: ${asked.word}`}
              onClick={() => tell([{ de: asked.word }])}
            >
              <Volume2 aria-hidden="true" /> {asked.word}
              {!soundOn && <small>{factsOf(asked.word).en}</small>}
            </button>
            <div className="sr-cards" role="group" aria-label={asked.word}>
              {asked.faces.map((face, i) => (
                <button
                  key={`${asked.i}-${i}`}
                  type="button"
                  className="sr-card"
                  data-right={(i === asked.right && (asked.again || asked.ok !== undefined)) || undefined}
                  data-wrong={(asked.ok === false && asked.tapped === i) || undefined}
                  data-value={asked.lanes[i]}
                  aria-label={factsOf(asked.lanes[i]).en}
                  aria-pressed={lane === i}
                  onPointerDown={(event) => {
                    event.stopPropagation();
                    choose(i);
                  }}
                  onClick={() => choose(i)}
                >
                  <img src={face} alt="" draggable={false} />
                </button>
              ))}
            </div>
          </div>
        )}
        {view === 'race' && (
          <>
            <button
              type="button"
              className="sr-steer is-left"
              aria-label="Left"
              onPointerDown={(event) => {
                event.stopPropagation();
                steer(Math.max(0, lane - 1));
              }}
            >
              <ChevronLeft aria-hidden="true" />
            </button>
            <button
              type="button"
              className="sr-steer is-right"
              aria-label="Right"
              onPointerDown={(event) => {
                event.stopPropagation();
                steer(Math.min(2, lane + 1));
              }}
            >
              <ChevronRight aria-hidden="true" />
            </button>
          </>
        )}
        {view === 'won' && (
          <div className="sr-won">
            <div className="sr-medal" data-place={won}>
              <b>{ORDINAL[won]}</b>
            </div>
            <div className="sr-next gg-next" data-calm="">
              <button
                type="button"
                className="wp-go gg-race"
                aria-label="Race again"
                onClick={() => {
                  playSfx?.('click');
                  go();
                }}
              >
                <Flag aria-hidden="true" />
              </button>
              <button
                type="button"
                className="wp-go gg-job"
                data-keep-going=""
                aria-label="Help the town"
                onClick={() => leave(true)}
              >
                <Truck aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
        <HandHint
          show={hint && view === 'race' && Boolean(asked)}
          mode="tap"
          from={() => root.current?.querySelectorAll('.sr-card')[asked?.right]}
        />
      </main>
    </div>
  );
}
