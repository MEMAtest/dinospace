import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, Volume2, VolumeX } from 'lucide-react';
import { GameBackButton } from '../../shared/Navigation.jsx';
import { useSteadyTaps } from '../../shared/useSteadyTaps.js';
import { useWholeTaps } from '../../shared/useWholeTaps.js';
import HandHint from '../../little/HandHint.jsx';
import ShopHelp from '../../little/games/shop/ShopHelp.jsx';
import { keepVoices } from '../../../data/keepVoices.js';
import { useLift } from '../dinos/useLift.js';
import { useTalk } from '../dinos/useTalk.js';
import { JOBS } from './parkDays.js';
import { ORDER, PARK, PRINTS } from './parkList.js';
import { DINO_NAME } from '../dinorescue/rescueWords.js';
import { WONDERS } from './wonderList.js';
import { PARK_LINES, SAY, TELL } from './parkSay.js';
import { createParkWorld } from './parkWorld.js';
import ParkTreasure from './ParkTreasure.jsx';
import { TREASURES } from './treasureList.js';
import { usePark } from './usePark.js';

const STEP_PIC = { find: '🐾', feed: '🍽️', dig: '🦴', eggs: '🥚', babies: '🐣', bridge: '🪵', line: '📏' },
  STEP_WORD = {
    find: 'Find a lost dinosaur',
    feed: 'Feed a dinosaur',
    dig: 'Dig up bones',
    eggs: 'Help the eggs',
    babies: 'Fetch the babies',
    bridge: 'Mend the bridge',
    line: 'Stand in a line',
  };

const Print = ({ kind }) => (
  <svg className="dp-print" viewBox="-0.85 -1.1 1.7 2.1" aria-hidden="true">
    {PRINTS[kind].map(([x, y, rx, ry, turn], i) => (
      <ellipse key={i} rx={rx} ry={ry} transform={`translate(${x} ${-y}) rotate(${(-turn * 180) / Math.PI})`} />
    ))}
  </svg>
);
// How many he wants. Small numbers are shown as dots that fill up; later only as a number.
function Wanted({ job, meal, dots }) {
  if (!dots)
    return (
      <>
        {job.have > 0 && <b className="dp-have">{meal.have}</b>}
        {job.have > 0 && <ArrowRight className="dp-to" aria-hidden="true" />}
        <b>{job.want}</b>
      </>
    );
  return (
    <span className="dp-dots" data-many={job.want > 5 || undefined}>
      {Array.from({ length: job.want }, (_, i) => (
        <i key={i} data-in={i < meal.have ? 'eaten' : i < meal.have + meal.held ? 'held' : undefined} />
      ))}
    </span>
  );
}
function Bones({ cards, pictures, wrong, glow, locked, choose }) {
  const lift = useLift(choose);
  return (
    <div className="dr-tray dr-keys" role="group" aria-label="Bones" data-tell="cards">
      {cards.map((id) => (
        <button
          key={id}
          type="button"
          className="dr-key dp-bone"
          data-key={id}
          data-off={wrong.includes(id) || undefined}
          data-right={glow === id || undefined}
          disabled={locked || wrong.includes(id)}
          aria-label={id.replace('-', ' ')}
          {...lift(id)}
        >
          {pictures[`bone:${id.replace('-', ':')}`] && <img src={pictures[`bone:${id.replace('-', ':')}`]} alt="" />}
        </button>
      ))}
    </div>
  );
}

// What he has found when riding about. The rest is still a secret.
const Found = ({ list, chests }) => (
  <ul
    className="dp-found"
    aria-label={`${list.length} of ${WONDERS.length} surprises found, ${chests} of ${TREASURES.length} treasures`}
  >
    {WONDERS.map(({ id, pic }) => (
      <li key={id} data-found={list.includes(id) || undefined}>
        <span aria-hidden="true">{list.includes(id) ? pic : '?'}</span>
      </li>
    ))}
    <li className="dp-chests">
      <span aria-hidden="true">🎁</span>
      <b aria-hidden="true">{chests}</b>
    </li>
  </ul>
);

// All the dinosaurs that he can ride.
const Stable = ({ pictures, now, lost, onPick, onClose }) => (
  <div
    className="dp-stable"
    role="dialog"
    aria-label="Choose your dinosaur"
    onClick={(event) => event.target === event.currentTarget && onClose()}
    onKeyDown={(event) => event.key === 'Escape' && onClose()}
  >
    <ul>
      {ORDER.map((id) => (
        <li key={id}>
          <button
            type="button"
            autoFocus={id === now}
            aria-pressed={id === now}
            disabled={id === lost}
            aria-label={DINO_NAME[id]}
            onClick={() => onPick(id)}
          >
            {pictures[`dino:${id}`] && <img src={pictures[`dino:${id}`]} alt="" draggable={false} />}
          </button>
        </li>
      ))}
    </ul>
  </div>
);

function Park(props) {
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
    [choosing, setChoosing] = useState(false),
    [hint, setHint] = useState(0),
    [touches, setTouches] = useState(0);
  const talk = useTalk(soundOn),
    { say } = talk;

  useEffect(() => {
    onPhaseChange?.('play');
  }, [onPhaseChange]);
  useEffect(() => keepVoices(PARK_LINES), []);
  useEffect(() => {
    const canvas = document.createElement('canvas');
    canvas.className = 'dr-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    host.current.prepend(canvas);
    let made = null;
    try {
      made = createParkWorld(canvas, {
        reduced,
        who: playerId === 'askia' ? 'askia' : 'amari',
        on: (event, detail) => act.current.on?.(event, detail),
        onLost: () => setBroken(true),
      });
      canvas.park = made;
      world.current = made;
      queueMicrotask(() => setReady(true));
    } catch (error) {
      console.warn('Dino Park needs 3D pictures', error);
      canvas.remove();
      queueMicrotask(() => setBroken(true));
      return undefined;
    }
    return () => {
      world.current = null;
      made.dispose();
      delete canvas.park;
      canvas.remove();
    };
  }, [playerId, reduced]);

  const game = usePark({ playerId, little, world, ready, talk, playSfx, onCelebrate, onGameEvent }),
    { save, at, view, job, locked, wrong, slips, meal, step, way, pictures, rightKey, chest } = game,
    tapSpot = useRef(null);
  useEffect(() => {
    act.current.on = game.event;
  });

  const riding = view === 'ride' || view === 'roam';

  // ---- if he stops, the question again, then a hand and an arrow. Nothing ever plays for him. --------
  const active = ready && !broken && !help && !choosing && view !== 'home' && !locked,
    sceneNow = `${view}-${save.day}-${at}-${way}-${step}-${chest?.id}-${chest?.step}`;
  useEffect(() => {
    if (!active || hint > 3) return undefined;
    const timer = setTimeout(
      () => {
        if (document.querySelector('[role="dialog"][aria-modal="true"]') || finger.current !== null) {
          setTouches((n) => n + 1);
          return;
        }
        if (hint === 0) {
          if ((view === 'roam' && !chest) || (view === 'ride' && save.day === 1)) say(SAY.touch);
          else game.ask();
        }
        setHint((n) => n + 1);
      },
      hint ? 6000 : riding ? 7000 : little ? 9000 : 13000,
    );
    return () => clearTimeout(timer);
  }, [active, hint, touches, sceneNow]); // eslint-disable-line react-hooks/exhaustive-deps
  const [scene, setScene] = useState('');
  if (scene !== sceneNow) {
    setScene(sceneNow);
    setHint(0);
  }
  const stuck = slips >= 2 || hint >= (little ? 2 : 3),
    glow = active && stuck ? rightKey : null,
    lead =
      !active || view !== 'ride' || !stuck
        ? null
        : job.do === 'find'
          ? 'way'
          : job.do === 'feed'
            ? PARK[job.dino].food
            : job.do === 'babies'
              ? 'baby'
              : null;
  useEffect(() => {
    world.current?.point(meal.held ? null : lead);
  }, [lead, meal.held, sceneNow]);
  // At a treasure: the right dinosaur glows after a while, and the hand shows where to tap.
  const pickOne = active && chest?.step === 'who' && (chest.wrong.length > 1 || hint >= (little ? 2 : 3)) ? chest.right : null,
    // The right card glows. A hand on it would hide the picture.
    handAt = ['do', 'chest'].includes(chest?.step) ? 'tap' : null,
    swims = chest?.gift === 'swim' && chest.step === 'do';
  const pointing =
    active && hint > 0 && (chest && !swims ? handAt !== null : riding || (view === 'scene' ? stuck : glow !== null));

  // ---- where things are on the screen ------------------------------------------------------------------
  useEffect(() => {
    if (!ready) return undefined;
    const put = () => {
      const w = world.current;
      if (!w) return;
      const to = w.ahead();
      if (mark.current) {
        mark.current.hidden = !to;
        if (to) Object.assign(mark.current.style, { left: `${to.x}px`, top: `${to.y}px` });
      }
      if (tapSpot.current) {
        const p = w.treasureSpot(tapSpot.current.dataset.id);
        tapSpot.current.hidden = !p;
        if (p) Object.assign(tapSpot.current.style, { left: `${p.x}px`, top: `${p.y}px` });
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
        world.current?.under(
          tray ? (top + height - tray.top + 6) / height : 0.03,
          card && (card.left > 40 || view === 'shadows') ? (card.bottom - top + 4) / height : 0.03,
        );
      },
      eye = new ResizeObserver(size);
    size();
    eye.observe(box);
    box.querySelectorAll('.dr-tray, .dr-ask').forEach((el) => eye.observe(el));
    return () => eye.disconnect();
  }, [ready, view, at, chest?.step]);

  // ---- fingers --------------------------------------------------------------------------------------------
  const spotOf = (event) => {
    const box = host.current.getBoundingClientRect();
    return [event.clientX - box.left, event.clientY - box.top];
  };
  const down = (event) => {
    const onScene = view === 'scene' && !locked;
    if ((!riding && !onScene) || finger.current !== null || event.button > 0) return;
    if (event.target.closest('button, .dp-stable') || help) return;
    finger.current = event.pointerId;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    setHint(0);
    setTouches((n) => n + 1);
    if (onScene) world.current?.job.down(...spotOf(event));
    else world.current?.touch(...spotOf(event));
  };
  const move = (event) => {
    if (event.pointerId !== finger.current) return;
    if (riding) world.current?.touch(...spotOf(event));
    if (view === 'scene') world.current?.job.move(...spotOf(event));
  };
  const up = (event) => {
    if (event.pointerId !== finger.current) return;
    finger.current = null;
    if (view === 'scene') world.current?.job.up();
    world.current?.lift();
    setTouches((n) => n + 1);
  };
  useEffect(() => {
    const rest = () => {
      finger.current = null;
      world.current?.lift();
    };
    window.addEventListener('blur', rest);
    return () => window.removeEventListener('blur', rest);
  }, []);
  // A finger still down when the scene changes does not steer the next one.
  useEffect(() => {
    finger.current = null;
    world.current?.lift();
  }, [view, at]);
  const whole = useWholeTaps(view, (clientX, clientY) => {
    if (view !== 'home' || help || choosing) return;
    const id = world.current?.pet(...spotOf({ clientX, clientY }));
    if (!id) return;
    playSfx?.(id.startsWith('prize-') ? 'sparkle' : 'roar');
    if (!id.startsWith('prize-')) game.pick(id);
  });
  const steady = useSteadyTaps(`${view}-${at}-${help}-${choosing}`);
  const held = useRef(new Set());
  const keys = (event, on) => {
    const way_ = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (view === 'home' && on && way_?.[0] && !event.repeat && event.target === event.currentTarget) game.turn(way_[0]);
    if (
      view === 'scene' &&
      on &&
      !locked &&
      !event.repeat &&
      event.target === event.currentTarget &&
      ['Enter', ' '].includes(event.key)
    ) {
      event.preventDefault();
      world.current?.job.step();
    }
    if (!riding || !way_) return;
    event.preventDefault();
    held.current[on ? 'add' : 'delete'](event.key);
    const all = [...held.current];
    world.current?.key(
      all.includes('ArrowRight') - all.includes('ArrowLeft'),
      all.includes('ArrowDown') - all.includes('ArrowUp'),
    );
    setHint(0);
  };
  const touched = (run) => (value) => {
    setHint(0);
    setTouches((n) => n + 1);
    run(value);
  };
  // With a keyboard the arrow button is gone now, so the picture itself listens.
  useEffect(() => {
    if (riding && document.activeElement === document.body) host.current?.focus({ preventScroll: true });
  }, [riding]);
  const closeHelp = () => {
    setHelp(false);
    host.current?.focus({ preventScroll: true });
  };
  const getRoot = useCallback(() => root.current, []);
  const showing = job && !(locked && view !== 'ride');

  return (
    <div
      ref={root}
      className="dr-game dp-game"
      data-board-focus=""
      data-view={view}
      data-do={job?.do}
      data-locked={locked || undefined}
      data-little={little || undefined}
    >
      <header className="little-focus-header game-back-bar">
        <GameBackButton onClick={view === 'home' ? onBack : game.toHome} label={view === 'home' ? 'Back' : 'Back to the park'} />
        <h1 className="sr-only">Dino Park</h1>
        <ol className="dr-steps" hidden={view === 'roam'} aria-label={`Job ${at + 1} of ${JOBS}`}>
          {game.kinds.map((kind, i) => (
            <li key={kind} data-state={i < at ? 'done' : i === at ? 'now' : 'next'}>
              {i < at ? <Check aria-hidden="true" /> : <i aria-hidden="true">{STEP_PIC[kind]}</i>}
            </li>
          ))}
        </ol>
        <button
          type="button"
          className="dr-round"
          data-tell="help"
          disabled={locked}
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
        aria-label={riding ? 'Touch the ground to ride there, or use the arrow keys' : 'Dino Park'}
        onKeyDown={(event) => keys(event, true)}
        onKeyUp={(event) => keys(event, false)}
        onBlur={() => {
          held.current.clear();
        }}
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
            The park cannot be drawn just now. Go back and try again.
          </p>
        )}
        <i ref={mark} className="dr-mark" aria-hidden="true" />
        {view === 'home' && (
          <span className="dr-stars" role="img" aria-label={`${game.here} dinosaurs live here`}>
            🦕<b>{game.here}</b>
          </span>
        )}
        {!broken && view === 'home' && (
          <button
            type="button"
            className="dr-go"
            data-tell="go"
            data-keep-going=""
            disabled={!ready}
            onClick={game.start}
            aria-label={STEP_WORD[game.kinds[at]]}
          >
            <ArrowRight aria-hidden="true" />
          </button>
        )}
        {!broken && view === 'home' && (
          <button
            type="button"
            className="dp-roam"
            data-tell="roam"
            disabled={!ready}
            onClick={game.roam}
            aria-label="Ride about and explore"
          >
            <i aria-hidden="true">🧭</i>
            <b aria-hidden="true">
              {save.wonders.length + save.treasures.length}/{WONDERS.length + TREASURES.length}
            </b>
          </button>
        )}
        {!broken && ready && (view === 'home' || view === 'roam') && (
          <button
            type="button"
            className="dp-mine"
            data-tell="ride"
            onClick={() => {
              playSfx?.('pop');
              world.current?.lift();
              game.showAll();
              setChoosing(true);
            }}
            aria-label="Choose your dinosaur"
          >
            {pictures[`dino:${game.riding}`] && <img src={pictures[`dino:${game.riding}`]} alt="" draggable={false} />}
            <i aria-hidden="true">⇄</i>
          </button>
        )}
        {choosing && (
          <Stable
            pictures={pictures}
            now={game.riding}
            lost={game.lost}
            onClose={() => setChoosing(false)}
            onPick={(id) => {
              setChoosing(false);
              game.take(id);
            }}
          />
        )}
        {view === 'roam' && !chest && <Found list={save.wonders} chests={save.treasures.length} />}
        {view === 'roam' && (
          <ParkTreasure
            one={chest}
            pictures={pictures}
            glow={pickOne}
            spot={tapSpot}
            onChoose={touched(game.chooseFor)}
            onTap={touched(game.tapChest)}
          />
        )}
        {showing && (
          <button type="button" className="dr-ask" data-tell="ask" onClick={touched(game.ask)} aria-label="Hear it again">
            {view === 'ride' && job.do === 'find' && <Print kind={PARK[job.dino].print} />}
            {!(view === 'ride' && job.do === 'find') && pictures[`dino:${job.dino}`] && (
              <img src={pictures[`dino:${job.dino}`]} alt="" />
            )}
            {view === 'ride' && job.do === 'babies' && <Wanted job={job} meal={meal} dots />}
            {view === 'ride' && job.do === 'feed' && (
              <>
                {meal.told ? <img src={pictures[`food:${PARK[job.dino].food}`]} alt="" /> : <b>?</b>}
                <Wanted job={job} meal={meal} dots={little || game.level === 0} />
              </>
            )}
            <Volume2 aria-hidden="true" />
          </button>
        )}
        {view === 'shadows' && (
          <div ref={ways} className="dr-ways" role="group" aria-label="Which shadow?" data-locked={locked || undefined}>
            {job?.do === 'find' &&
              job.shadows.map((id, i) => (
                <button
                  key={id}
                  type="button"
                  data-key={id}
                  data-tell={i ? undefined : 'cards'}
                  data-off={wrong.includes(id) || undefined}
                  data-right={glow === id || undefined}
                  disabled={locked || wrong.includes(id)}
                  aria-label={`Shadow ${i + 1}`}
                  onClick={() => touched(game.choose)(id)}
                />
              ))}
          </div>
        )}
        {view === 'dig' && job?.do === 'dig' && (
          <Bones
            key={step}
            cards={job.steps[step].cards}
            pictures={pictures}
            wrong={wrong}
            glow={glow}
            locked={locked}
            choose={touched(game.choose)}
          />
        )}
        <HandHint
          show={pointing}
          mode={riding && (!chest || swims) ? 'hold' : 'tap'}
          from={() =>
            handAt && !swims
              ? (host.current?.querySelector(`[data-key="${handAt}"]:not([hidden])`) ?? null)
              : riding || view === 'scene'
                ? mark.current?.hidden
                  ? null
                  : mark.current
                : (host.current?.querySelector(`[data-key="${rightKey}"]`) ?? null)
          }
        />
      </main>
      {help && <ShopHelp root={getRoot} say={say} tell={TELL} onClose={closeHelp} />}
    </div>
  );
}
export default function DinoPark(props) {
  return <Park key={props.playerId} {...props} />;
}
