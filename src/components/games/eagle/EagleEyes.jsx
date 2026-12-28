import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, BookOpen, Eye, Volume2, VolumeX } from 'lucide-react';
import { GameBackButton } from '../../shared/Navigation.jsx';
import { useSteadyTaps } from '../../shared/useSteadyTaps.js';
import { useWholeTaps } from '../../shared/useWholeTaps.js';
import HandHint from '../../little/HandHint.jsx';
import { keepVoices } from '../../../data/keepVoices.js';
import { useTalk } from '../dinos/useTalk.js';
import EagleAlbum from './EagleAlbum.jsx';
import { BALLOONS, PLACES, PLACE_IDS, STOPS, isOpen, nextPlace } from './eaglePlan.js';
import { EAGLE_LINES, NAME, PLACE_NAME } from './eagleWords.js';
import { createEagleWorld } from './eagleWorld.js';
import { useEagle } from './useEagle.js';
import './eagle.css';

// These have something at the bottom of the screen: the eye, or pictures to choose from.
const LOW = new Set(['changed', 'gone', 'shuffle', 'peek']);

function Game(props) {
  const { playerId, bigKid, soundOn, onToggleSound, playSfx, cancelNarration, onBack, onCelebrate, onGameEvent, onPhaseChange } =
      props,
    little = !bigKid,
    reduced = useMemo(() => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches), []);
  const host = useRef(null),
    world = useRef(null),
    bubble = useRef(null),
    spotsRef = useRef([]);
  const [ready, setReady] = useState(false),
    [broken, setBroken] = useState(false),
    [spots, setSpots] = useState([]),
    [hint, setHint] = useState(null),
    [touches, setTouches] = useState(0),
    [faces, setFaces] = useState({});
  const talk = useTalk(soundOn);

  useEffect(() => {
    onPhaseChange?.('play');
  }, [onPhaseChange]);
  useEffect(() => keepVoices(EAGLE_LINES), []);
  useEffect(() => {
    const canvas = document.createElement('canvas');
    canvas.className = 'ea-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    host.current.prepend(canvas);
    let made = null;
    try {
      made = createEagleWorld(canvas, { reduced, onLost: () => setBroken(true) });
      canvas.eagle = made;
      world.current = made;
      queueMicrotask(() => setReady(true));
    } catch (error) {
      console.warn('Eagle Eyes needs 3D pictures', error);
      canvas.remove();
      queueMicrotask(() => setBroken(true));
      return undefined;
    }
    return () => {
      world.current = null;
      made.dispose();
      delete canvas.eagle;
      canvas.remove();
    };
  }, [reduced]);

  const { ui, act } = useEagle({ playerId, little, world, ready, talk, playSfx, onCelebrate, onGameEvent }),
    scene = `${ui.round}-${ui.phase === 'end'}`,
    onMap = ui.phase === 'map',
    onTrip = ready && ui.open !== null,
    low = LOW.has(ui.kind);

  // Small pictures of the animals that are asked for.
  const wanted = [...(ui.ask?.ids ?? []), ...ui.options].join();
  useEffect(() => {
    if (!ready || !wanted) return;
    const ids = wanted.split(',');
    queueMicrotask(() => {
      if (!world.current) return;
      setFaces((old) => {
        const fresh = ids.filter((id) => !old[id]);
        return fresh.length ? { ...old, ...Object.fromEntries(fresh.map((id) => [id, world.current.picture(id)])) } : old;
      });
    });
  }, [ready, wanted]);
  // The picture keeps clear of the buttons, and the eagle flies beside his bubble.
  useEffect(() => {
    if (!ready) return undefined;
    const box = host.current,
      fit = () => {
        const { width, height, left, top } = box.getBoundingClientRect(),
          b = bubble.current?.getBoundingClientRect(),
          wide = width > height;
        world.current?.under(
          {
            left: 0.02,
            right: 0.02,
            top: b ? (b.bottom - top + 4) / height : 0.16,
            bottom: low ? (Math.min(width, height) * 0.2 + 34) / height : wide ? 0.05 : 0.12,
          },
          b ? [((b.left - left) * 0.5) / width, (b.top - top + b.height * 0.7) / height] : wide ? [0.1, 0.12] : [0.2, 0.93],
        );
      },
      eye = new ResizeObserver(fit);
    fit();
    eye.observe(box);
    if (bubble.current) eye.observe(bubble.current);
    return () => eye.disconnect();
  }, [ready, onTrip, low]);
  // Every place where somebody can be is a button for the keyboard too.
  useEffect(() => {
    if (!onTrip || !ui.n) return undefined;
    let was = '';
    const timer = setInterval(() => {
      const w = world.current;
      if (!w?.settled()) return;
      const list = Array.from({ length: w.state().n }, (_, i) => w.find(i)),
        now = list.map(({ x, y }) => `${Math.round(x / 3)},${Math.round(y / 3)}`).join();
      if (now !== was) setSpots(list);
      was = now;
    }, 150);
    return () => clearInterval(timer);
  }, [onTrip, ui.n, ui.round]);

  // ---- if he stops for a while there is a small sign, and then a hand. It never does it for him. ------------
  const active = ready && !broken && (ui.phase === 'look' || ui.phase === 'find'),
    stuck = ui.phase === 'find' && ui.slips >= 2;
  useEffect(() => {
    if (!active) return undefined;
    const timer = setTimeout(
      () => {
        if (document.querySelector('[role="dialog"][aria-modal="true"]')) return;
        const next = act('help') ?? null;
        setHint(next);
        if (!next) setTouches((n) => n + 1);
      },
      ui.phase === 'look' ? 6000 : stuck ? 3500 : little ? 9000 : 14000,
    );
    return () => clearTimeout(timer);
  }, [act, active, touches, scene, stuck, little, ui.phase]);
  const [was, setWas] = useState('');
  if (was !== `${scene}-${ui.phase}`) {
    setWas(`${scene}-${ui.phase}`);
    setHint(null);
    if (ui.phase === 'look' || onMap) setSpots([]);
  }
  const press = (name, ...rest) => {
    setHint(null);
    setTouches((n) => n + 1);
    return act(name, ...rest);
  };

  const steady = useSteadyTaps(`${ui.round}-${ui.phase === 'end'}`);
  const taps = useWholeTaps(`${ui.round}`, (x, y) => {
    // Not while the eagle is still flying there.
    if (ui.phase !== 'find' || !world.current?.settled()) return;
    const box = host.current.getBoundingClientRect(),
      at = world.current?.touch(x - box.left, y - box.top);
    if (at !== null && at !== undefined) press('touch', at);
  });
  const back = onMap || !ready ? onBack : ui.phase === 'album' ? () => act('album', false) : () => act('close');

  return (
    <div
      className="ea-game"
      data-board-focus=""
      data-phase={ui.phase}
      data-kind={ui.kind ?? undefined}
      data-ready-game={ready || undefined}
      onPointerDownCapture={steady.onPointerDownCapture}
      onClickCapture={steady.onClickCapture}
    >
      <header className="little-focus-header game-back-bar">
        <GameBackButton onClick={back} label="Back" />
        <h1 className="sr-only">Eagle Eyes</h1>
        <button
          type="button"
          className="ea-round"
          onClick={() => {
            cancelNarration?.();
            onToggleSound?.();
            // Now he can read what he would have heard.
            if (soundOn && onTrip) setTimeout(() => act('ask'), 60);
          }}
          aria-label={soundOn ? 'Turn sound off' : 'Turn sound on'}
        >
          {soundOn ? <Volume2 /> : <VolumeX />}
        </button>
      </header>
      {!soundOn && talk.words && <p className="ea-words">{talk.words}</p>}
      <main
        ref={host}
        className="ea-stage"
        data-before={ui.before || undefined}
        aria-label="Eagle Eyes"
        {...taps}
        onContextMenu={(event) => event.preventDefault()}
      >
        {broken && (
          <p className="ea-broken" role="alert">
            The eagle cannot fly just now. Go back and try again.
          </p>
        )}
        <div className="ea-lids" data-shut={ui.shut || undefined} aria-hidden="true">
          <i />
          <i />
        </div>

        {ready && onMap && (
          <div className="ea-map">
            <div className="ea-cards">
              {PLACE_IDS.map((id, i) => {
                const shut = !isOpen(ui.save, id),
                  seen = PLACES[id].filter((one) => ui.save.seen[one]).length;
                return (
                  <button
                    key={id}
                    type="button"
                    className="ea-card"
                    style={{ '--tilt': `${((i * 7) % 5) - 2}deg` }}
                    data-shut={shut || undefined}
                    data-next={nextPlace(ui.save) === id || undefined}
                    onClick={() => press('open', id)}
                    aria-label={`${PLACE_NAME[id]}${shut ? ', not yet' : `, ${seen} of ${PLACES[id].length} animals`}`}
                  >
                    <img src={`/art/eagle/${id}.webp`} alt="" draggable={false} />
                    {shut ? (
                      <b aria-hidden="true">☁️</b>
                    ) : (
                      <span className="ea-dots" aria-hidden="true">
                        {PLACES[id].map((one, j) => (
                          <i key={one} data-on={j < seen || undefined} />
                        ))}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <button type="button" className="ea-book" onClick={() => press('album', true)} aria-label="Your album">
              <BookOpen aria-hidden="true" />
            </button>
          </div>
        )}
        {ready && ui.phase === 'album' && <EagleAlbum save={ui.save} world={world} onMeet={(id) => act('meet', id)} />}

        {onTrip && ui.phase !== 'party' && (
          <button
            ref={bubble}
            type="button"
            className="ea-ask"
            data-n={ui.ask?.ids.length}
            onClick={() => press('ask')}
            aria-label="Hear it again"
          >
            {ui.ask ? (
              ui.ask.ids.map((id) => (
                <span
                  key={id}
                  className="ea-face"
                  data-shadow={(ui.ask.shadow && !ui.found.includes(id)) || undefined}
                  data-got={(ui.ask.ids.length > 1 && ui.found.includes(id)) || undefined}
                >
                  {faces[id] && <img src={faces[id]} alt="" draggable={false} />}
                  {ui.ask.balloon && <i style={{ background: BALLOONS[ui.ask.balloon] }} />}
                </span>
              ))
            ) : (
              <span className="ea-face ea-eyes" aria-hidden="true">
                👀
              </span>
            )}
            <Volume2 className="ea-ear" aria-hidden="true" />
          </button>
        )}
        {onTrip && ui.kind === 'peek' && (
          <p className="ea-shots" aria-label={`${ui.shots} of ${ui.need} pictures`}>
            {Array.from({ length: ui.need }, (_, i) => (
              <i key={i} data-on={i < ui.shots || undefined}>
                📷
              </i>
            ))}
          </p>
        )}
        {onTrip && (
          <ol className="ea-photos" data-party={ui.phase === 'party' || undefined} aria-label={`${ui.photos.length} photos`}>
            {ui.photos.map(({ key, src, id }) => (
              <li key={key}>
                <img src={src} alt={NAME[id]} draggable={false} />
              </li>
            ))}
          </ol>
        )}
        {ui.flash !== undefined && onTrip && <i key={`${ui.round}-${ui.flash}`} className="ea-flash" aria-hidden="true" />}
        {onTrip &&
          ui.phase !== 'party' &&
          spots.map(({ x, y }, i) => (
            <button
              key={i}
              ref={(node) => {
                spotsRef.current[i] = node;
              }}
              type="button"
              className="ea-spot"
              style={{ left: x, top: y }}
              disabled={ui.phase !== 'find'}
              onClick={() => press('touch', i)}
              aria-label={`Look here, ${i + 1}`}
            />
          ))}
        {onTrip && (ui.phase === 'look' || (ui.phase === 'find' && (ui.kind === 'changed' || ui.kind === 'gone'))) && (
          <button
            type="button"
            className="ea-eye"
            data-again={ui.phase === 'find' || undefined}
            onClick={() => press('eye')}
            aria-label={ui.phase === 'look' ? 'I am ready' : 'How was it before?'}
          >
            <Eye aria-hidden="true" />
          </button>
        )}
        {onTrip && ui.phase === 'find' && ui.kind === 'gone' && (
          <div className="ea-choose">
            {ui.options.map((id) => (
              <button key={id} type="button" data-id={id} onClick={() => press('pick', id)} aria-label={NAME[id]}>
                {faces[id] && <img src={faces[id]} alt="" draggable={false} />}
              </button>
            ))}
          </div>
        )}
        {onTrip && (ui.phase === 'end' || ui.phase === 'party') && (
          <button type="button" className="ea-go" data-keep-going="round" onClick={() => press('next')} aria-label="Go on">
            <ArrowRight aria-hidden="true" />
          </button>
        )}
        {onTrip && ui.phase !== 'party' && (
          <p className="ea-steps" aria-label={`${ui.at + 1} of ${STOPS}`}>
            {Array.from({ length: STOPS }, (_, i) => (
              <i key={i} data-on={i < ui.at + (ui.phase === 'end' ? 1 : 0) || undefined} data-now={i === ui.at || undefined} />
            ))}
          </p>
        )}
        <HandHint show={Boolean(active && hint?.eye)} mode="tap" from={() => host.current?.querySelector('.ea-eye')} />
        <HandHint
          show={Boolean(active && hint?.option)}
          mode="tap"
          from={() => host.current?.querySelector(`.ea-choose [data-id="${hint.option}"]`)}
        />
        <HandHint show={Boolean(active && hint?.slot != null)} mode="tap" from={() => spotsRef.current[hint.slot]} />
      </main>
    </div>
  );
}
export default function EagleEyes(props) {
  return <Game key={props.playerId} {...props} />;
}
