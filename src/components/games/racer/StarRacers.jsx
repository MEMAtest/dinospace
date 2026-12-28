import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUp, ChevronLeft, ChevronRight, Lock, Play, Volume2, VolumeX, Warehouse } from 'lucide-react';
import { GameBackButton } from '../../shared/Navigation.jsx';
import HandHint from '../../little/HandHint.jsx';
import ShopHelp from '../../little/games/shop/ShopHelp.jsx';
import { keepVoices } from '../../../data/keepVoices.js';
import { rewardClaimToken } from '../../../data/playerRewards.js';
import { useCrew } from '../worldquest/useCrew.js';
import {
  GATES,
  KARTS,
  TRACKS,
  finishRace,
  levelsFor,
  makeDeck,
  makeQuestion,
  makeThings,
  openKarts,
  passedBy,
  readRacer,
  writeRacer,
} from './racePlan.js';
import { BALLOONS, driveAt, GOODS } from './runPlan.js';
import { createRunGame } from './runGame.js';
import RunBoard from './RunBoard.jsx';
import { DRIVE_WORD, RACE_LINES, KART_WORD, PASSES, PLACE_LINE, PRAISE, SAY, TELL } from './raceWords.js';
import { signFace } from './raceModels.js';
import { createRaceWorld } from './raceWorld.js';
import { createHum } from './raceSound.js';

const DRIVE = { race: '🏁', load: '🍎', balloon: '🎈', word: '🔤', count: '🔢', course: '🪵' };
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

function Racers({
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
  const big = Boolean(bigKid),
    driver = playerId === 'askia' ? 'askia' : 'amari',
    reduced = useMemo(() => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches), []);
  const [save, setSave] = useState(() => readRacer(playerId, big)),
    now = useRef(save);
  const [view, setView] = useState('garage'),
    [pictures, setPictures] = useState({}),
    [help, setHelp] = useState(false),
    [broken, setBroken] = useState(false),
    [ready, setReady] = useState(false);
  const [lights, setLights] = useState(0),
    [asked, setAsked] = useState(null),
    [lane, setLane] = useState(1),
    [place, setPlace] = useState(4),
    [stars, setStars] = useState(0),
    [won, setWon] = useState(null),
    [hint, setHint] = useState(false),
    [skip, setSkip] = useState(0),
    [run, setRun] = useState(null),
    [point, setPoint] = useState(null),
    [calm, setCalm] = useState(false);
  const kind = driveAt(save.races + skip, big);
  const host = useRef(null),
    root = useRef(null),
    world = useRef(null),
    race = useRef(null),
    act = useRef({}),
    hum = useRef(null),
    finger = useRef(null),
    { say, then, soon, stop } = useCrew(soundOn);
  const store = useCallback(
    (next) => {
      now.current = next;
      setSave(next);
      writeRacer(playerId, next);
    },
    [playerId],
  );

  useEffect(() => {
    onPhaseChange?.('play');
  }, [onPhaseChange]);
  useEffect(() => keepVoices(RACE_LINES), []);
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
  useEffect(() => {
    const canvas = document.createElement('canvas');
    canvas.className = 'sr-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    host.current.prepend(canvas);
    let made = null,
      picks = null;
    try {
      made = createRaceWorld(canvas, {
        reduced,
        on: (event, detail) => act.current.on?.(event, detail),
        onLost: () => setBroken(true),
      });
      canvas.race = made;
      world.current = made;
      made.garage(now.current.kart, driver, now.current.track);
      queueMicrotask(() => setReady(true));
      // Kart pictures are drawn one at a time, so the screen never freezes.
      const list = [...KARTS, ...(big ? Object.keys(GOODS) : [...Object.keys(GOODS), ...BALLOONS])];
      const next = () => {
        const id = list.shift();
        if (!id) return;
        const url = KARTS.includes(id) ? made.snap(id, driver) : made.snapGood(id);
        setPictures((all) => ({ ...all, [id]: url }));
        picks = setTimeout(next, 30);
      };
      picks = setTimeout(next, 120);
    } catch (error) {
      console.warn('Star Racers needs 3D pictures', error);
      made?.dispose();
      canvas.remove();
      world.current = null;
      queueMicrotask(() => setBroken(true));
      return undefined;
    }
    return () => {
      clearTimeout(picks);
      world.current = null;
      made.dispose();
      canvas.remove();
    };
  }, [big, driver, reduced]);
  const greeted = useRef(false);
  useEffect(() => {
    if (greeted.current) return;
    greeted.current = true;
    soon(400, () => say(SAY.pick));
  }, [say, soon]);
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

  // He may still be tapping when he wins: the buttons wait until his finger has rested.
  useEffect(() => {
    if (view !== 'won') return undefined;
    let timer = setTimeout(() => setCalm(true), 1500);
    const again = () => {
      clearTimeout(timer);
      timer = setTimeout(() => setCalm(true), 900);
    };
    window.addEventListener('pointerdown', again, true);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('pointerdown', again, true);
    };
  }, [view]);

  const garage = useCallback(() => {
    stop();
    race.current = null;
    setAsked(null);
    setWon(null);
    setRun(null);
    setPoint(null);
    setHint(false);
    setLights(0);
    setView('garage');
    world.current?.garage(now.current.kart, driver, now.current.track);
    say(SAY.pick);
  }, [driver, say, stop]);
  // The end of a drive of any kind.
  const over = (end) => {
    store(end.save);
    setSkip(0);
    setCalm(false);
    setWon(end);
    setView('won');
    setAsked(null);
    race.current = null;
    say(end.line);
    if (end.fresh) then(SAY.fresh);
    onCelebrate?.('What a race!', 2, 0, 'racer', {
      quiet: true,
      rewardToken: rewardClaimToken('racer', `race-${end.save.races}`),
    });
    onGameEvent?.('racer', 'level_completed');
  };
  const go = () => {
    if (!world.current) return;
    const v = now.current;
    stop();
    hum.current?.wake();
    playSfx?.('click');
    root.current?.focus({ preventScroll: true });
    const job =
      kind === 'race'
        ? null
        : createRunGame({
            kind,
            save: v,
            big,
            world: () => world.current,
            talk: { say, then, soon },
            sfx: (name) => playSfx?.(name),
            event: (name, more) => onGameEvent?.('racer', name, more),
            show: setRun,
            point: setPoint,
            end: (done) => over(done),
          });
    race.current = {
      job,
      deck: makeDeck({ level: v.level, big, missed: v.missed }),
      answers: [],
      hits: 0,
      passes: 0,
      retry: null,
      q: null,
    };
    setRun(null);
    setPoint(null);
    world.current.race({
      job: job?.job,
      track: v.track,
      kart: v.kart,
      driver,
      big,
      things: job ? [] : makeThings({ big }),
      calm: big ? 0.8 : v.level < 3 ? 0.6 : 0.7,
    });
    setView('race');
    setAsked(null);
    setWon(null);
    setLane(1);
    setStars(0);
    setPlace(4);
    setHint(false);
    setLights(1);
    if (job) job.begin();
    else say(SAY.ready);
    soon(700, () => {
      setLights(2);
      playSfx?.('countdown');
    });
    soon(1400, () => {
      setLights(3);
      playSfx?.('countdown');
    });
    soon(2100, () => {
      setLights(4);
      playSfx?.('launch');
      world.current?.go();
    });
    soon(3000, () => setLights(0));
  };
  const steer = (n) => {
    setLane(n);
    setHint(false);
    setPoint(null);
    world.current?.lane(n);
    if (n !== lane) playSfx?.('swish');
  };

  // Any press helps against a block: it shakes, and after a few it falls. The hand stays to show the quick way.
  const knock = () => {
    if (!world.current?.knock()) return false;
    playSfx?.('clack');
    return true;
  };
  const hop = () => {
    if (knock()) return;
    setPoint(null);
    world.current?.hop();
  };

  useEffect(() => {
    act.current.on = (event, detail) => {
      const r = race.current;
      if (!r || r.job?.heard(event, detail)) return;
      if (event === 'ask') {
        const again = r.retry,
          id = again ?? r.deck.shift();
        if (!id) return;
        const q = again ? { ...r.q, again: true } : makeQuestion(id);
        r.q = q;
        r.retry = null;
        world.current.ask(detail, q);
        if (again) world.current.glow(detail, q.right);
        setAsked({ ...q, i: detail, faces: q.lanes.map((v) => signFace(q.show, v, 160).toDataURL()) });
        say(q.line);
        if (now.current.races === 0 && detail === 0) {
          then(SAY.how);
          soon(1500, () => {
            if (race.current?.q === q) setHint(true);
          });
        }
      } else if (event === 'wait') {
        const { q } = r;
        say(q.line);
        soon(2500, () => {
          if (race.current?.q === q) setHint(true);
        });
      } else if (event === 'gate') {
        const { q } = r;
        if (!q || !asked) return;
        const ok = detail.lane === q.right;
        setHint(false);
        setAsked((old) => (old ? { ...old, tapped: detail.lane, ok } : old));
        soon(900, () => setAsked((old) => (old?.i === detail.i ? null : old)));
        if (!q.again) r.answers.push([q.id, ok]);
        if (ok) {
          r.hits += 1;
          world.current.won(detail.i, detail.lane);
          playSfx?.('success');
          onGameEvent?.('racer', 'answer_correct', { correct: true, firstAttempt: !q.again });
          if (passedBy(r.hits, big) > r.passes) {
            r.passes += 1;
            world.current.pass();
            say(PASSES[r.passes - 1]);
          } else say(PRAISE[r.hits % PRAISE.length]);
        } else {
          world.current.lost(detail.i, detail.lane);
          playSfx?.('boing');
          if (!q.again) {
            onGameEvent?.('racer', 'answer_incorrect', { correct: false });
            r.retry = q.id;
            if (detail.i < GATES - 1) say(SAY.again);
          }
        }
      } else if (event === 'star') {
        setStars((n) => n + 1);
        playSfx?.('chime');
      } else if (event === 'boost') playSfx?.('whoosh');
      else if (event === 'jump') playSfx?.('whoosh');
      else if (event === 'puddle') playSfx?.('splash');
      else if (event === 'cone') playSfx?.('pop');
      else if (event === 'land') playSfx?.('boing');
      else if (event === 'finish') {
        setAsked(null);
        playSfx?.('complete');
      } else if (event === 'won') {
        const end = finishRace(now.current, r.answers, big, r.hits);
        over({ ...end, line: PLACE_LINE[end.place] });
      }
    };
  });

  const pickKart = (id) => {
    if (!openKarts(save.races).includes(id)) {
      playSfx?.('oops');
      say(SAY.locked);
      return;
    }
    playSfx?.('tap');
    store({ ...save, kart: id });
    world.current?.garage(id, driver, save.track);
  };
  const pickTrack = (id) => {
    playSfx?.('tap');
    store({ ...save, track: id });
    world.current?.garage(save.kart, driver, id);
  };
  const touch = (event) => {
    if (view !== 'race' || event.target.closest('button') || (event.type === 'pointermove' && !event.buttons)) return;
    const box = host.current.getBoundingClientRect(),
      n = Math.min(2, Math.floor(((event.clientX - box.left) / box.width) * 3));
    // Only the finger that came last steers: a thumb that rests on the screen does not.
    if (event.type === 'pointerdown') finger.current = event.pointerId;
    else if (finger.current !== event.pointerId) return;
    if (n !== lane) steer(n);
    else if (event.type === 'pointerdown') knock();
  };
  const keys = (event) => {
    const move = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (view === 'race' && run?.kind === 'course' && event.key === 'ArrowUp') {
      event.preventDefault();
      hop();
    }
    if (!move || view !== 'race') return;
    event.preventDefault();
    steer(Math.max(0, Math.min(2, lane + move)));
  };
  const getRoot = useCallback(() => root.current, []),
    open = openKarts(save.races),
    level = Math.min(save.level, levelsFor(big).length - 1);

  return (
    <div
      ref={root}
      className="sr-game"
      tabIndex={-1}
      data-board-focus=""
      data-view={view}
      data-drive={(view === 'race' && run?.kind) || undefined}
      data-level={level}
      onKeyDown={keys}
      onPointerDownCapture={() => hum.current?.wake()}
    >
      <header className="little-focus-header game-back-bar">
        <GameBackButton onClick={view === 'garage' ? onBack : garage} label={view === 'garage' ? 'Back' : 'Back to the garage'} />
        <h1 className="sr-only">Star Racers</h1>
        <span className="sr-gap" />
        {view === 'race' && (
          <>
            <span className="sr-count" role="img" aria-label={`${stars} stars`}>
              <Star />
              <b>{stars}</b>
            </span>
            {!run && (
              <span
                className="sr-place"
                key={place}
                data-first={place === 1 || undefined}
                role="img"
                aria-label={`You are ${ORDINAL[place]}`}
              >
                {ORDINAL[place]}
              </span>
            )}
          </>
        )}
        {view === 'garage' && (
          <button type="button" className="sr-top sr-ask" onClick={() => setHelp(true)} aria-label="What does each thing do?">
            <i aria-hidden="true">?</i>
            <b aria-hidden="true">Help</b>
          </button>
        )}
        <button
          type="button"
          className="sr-top"
          data-tell="sound"
          onClick={() => {
            cancelNarration?.();
            onToggleSound?.();
          }}
          aria-label={soundOn ? 'Turn sound off' : 'Turn sound on'}
        >
          {soundOn ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}
          <b aria-hidden="true">Sound</b>
        </button>
      </header>
      <main className="sr-stage" ref={host} onPointerDown={touch} onPointerMove={touch}>
        {broken && (
          <p className="sr-broken" role="alert">
            The race cannot be drawn just now. Go back and try again.
          </p>
        )}
        {!broken && view === 'garage' && (
          <>
            <div className="sr-tracks" data-tell="tracks" role="group" aria-label="Tracks">
              {TRACKS.map(({ id, word }) => (
                <button
                  key={id}
                  type="button"
                  className="sr-track"
                  aria-label={word}
                  aria-pressed={save.track === id}
                  onClick={() => pickTrack(id)}
                >
                  <img src={`/art/racer/${id}.webp`} alt="" draggable={false} />
                </button>
              ))}
            </div>
            <div className="sr-dock">
              <div className="sr-karts" data-tell="karts" role="group" aria-label="Karts">
                {KARTS.map((id) => {
                  const shut = !open.includes(id);
                  return (
                    <button
                      key={id}
                      type="button"
                      className="sr-kart"
                      aria-label={shut ? `${KART_WORD[id]}, not won yet` : KART_WORD[id]}
                      aria-pressed={save.kart === id}
                      data-shut={shut || undefined}
                      onClick={() => pickKart(id)}
                    >
                      {pictures[id] ? <img src={pictures[id]} alt="" draggable={false} /> : <span />}
                      {shut && <Lock aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
              <div className="sr-start">
                <button
                  type="button"
                  className="sr-drive"
                  data-tell="drive"
                  data-kind={kind}
                  aria-label={`Next: ${DRIVE_WORD[kind]} Tap to change it`}
                  onClick={() => {
                    playSfx?.('tap');
                    setSkip((skip + 1) % 6);
                    say(DRIVE_WORD[driveAt(save.races + skip + 1, big)]);
                  }}
                >
                  <span aria-hidden="true">{DRIVE[kind]}</span>
                </button>
                <button type="button" className="sr-go" data-tell="go" disabled={!ready} aria-label="Start the race" onClick={go}>
                  <Play aria-hidden="true" fill="currentColor" />
                  <b aria-hidden="true">Go!</b>
                </button>
              </div>
            </div>
          </>
        )}
        {view === 'race' && lights > 0 && (
          <div className="sr-lights" data-go={lights === 4 || undefined} aria-hidden="true">
            {[1, 2, 3].map((n) => (
              <i key={n} data-on={lights >= n || undefined} />
            ))}
          </div>
        )}
        {view === 'race' && run && <RunBoard run={run} pictures={pictures} onAgain={() => race.current?.job?.goal()} />}
        {view === 'race' && run?.kind === 'course' && (
          <button
            type="button"
            className="sr-jump"
            aria-label="Jump"
            onPointerDown={(event) => {
              event.stopPropagation();
              hop();
            }}
            onClick={(event) => event.detail === 0 && hop()}
          >
            <ArrowUp aria-hidden="true" />
          </button>
        )}
        {view === 'race' && asked && (
          <div className="sr-ask-box">
            {asked.clue && (
              <button
                type="button"
                className="sr-clue"
                aria-label={`Hear it again: ${asked.line}`}
                onClick={() => say(asked.line)}
              >
                {asked.clue}
              </button>
            )}
            <div className="sr-cards" role="group" aria-label={asked.line}>
              {asked.faces.map((face, i) => (
                <button
                  key={`${asked.i}-${i}`}
                  type="button"
                  className="sr-card"
                  data-right={(i === asked.right && (asked.again || asked.ok !== undefined)) || undefined}
                  data-wrong={(asked.ok === false && asked.tapped === i) || undefined}
                  data-value={asked.lanes[i]}
                  aria-label={String(asked.lanes[i])}
                  aria-pressed={lane === i}
                  onPointerDown={(event) => {
                    event.stopPropagation();
                    if (asked.ok === undefined) steer(i);
                  }}
                  onClick={() => asked.ok === undefined && steer(i)}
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
        {view === 'won' && won && (
          <div className="sr-won">
            {won.stars ? (
              <div className="sr-medal sr-three" role="img" aria-label={`${won.stars} stars`}>
                {[1, 2, 3].map((n) => (
                  <i key={n} data-on={n <= won.stars || undefined}>
                    <Star />
                  </i>
                ))}
              </div>
            ) : (
              <div className="sr-medal" data-place={won.place}>
                <b>{ORDINAL[won.place]}</b>
              </div>
            )}
            {won.fresh && (
              <div className="sr-fresh">
                <img src={pictures[won.fresh]} alt={`New kart: ${KART_WORD[won.fresh]}`} />
              </div>
            )}
            <div className="sr-next" data-calm={calm || undefined}>
              <button type="button" className="sr-top sr-home" aria-label="Choose a kart" disabled={!calm} onClick={garage}>
                <Warehouse aria-hidden="true" />
                <b aria-hidden="true">Karts</b>
              </button>
              <button type="button" className="sr-go" data-keep-going="" aria-label="Race again" disabled={!calm} onClick={go}>
                <Play aria-hidden="true" fill="currentColor" />
                <b aria-hidden="true">Again!</b>
              </button>
            </div>
          </div>
        )}
        <HandHint
          show={hint && view === 'race' && Boolean(asked)}
          mode="tap"
          from={() => root.current?.querySelectorAll('.sr-card')[asked?.right]}
        />
        <HandHint
          show={Boolean(point) && view === 'race'}
          mode="tap"
          from={() => root.current?.querySelector(point === 'jump' ? '.sr-jump' : `.sr-steer.is-${point}`)}
        />
      </main>
      {help && (
        <ShopHelp
          root={getRoot}
          say={say}
          tell={TELL}
          onClose={() => {
            setHelp(false);
            stop();
          }}
        />
      )}
    </div>
  );
}
export default function StarRacers(props) {
  return <Racers key={props.playerId} {...props} />;
}
