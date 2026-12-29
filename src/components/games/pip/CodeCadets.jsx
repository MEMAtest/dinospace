import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Pencil, Play, Square, Volume2, VolumeX } from 'lucide-react';
import { GameBackButton } from '../../shared/Navigation.jsx';
import { useSteadyTaps } from '../../shared/useSteadyTaps.js';
import { useWholeTaps } from '../../shared/useWholeTaps.js';
import HandHint from '../../little/HandHint.jsx';
import { keepVoices } from '../../../data/keepVoices.js';
import { useLift } from '../dinos/useLift.js';
import { useTalk } from '../dinos/useTalk.js';
import { apart } from './boxes.js';
import { CardArt, PipStrip } from './PipCards.jsx';
import { BRUSHES, EACH, ISLES, isOpen, nextIsle, runs } from './pipPlan.js';
import { KITS, TOP_COUNT, cardSaid } from './pipRules.js';
import { PIP_LINES, TITLES } from './pipWords.js';
import { SPOTS, createPipWorld } from './pipWorld.js';
import { usePip } from './usePip.js';
import './codeCadets.css';

const MAZE = ISLES.length,
  KEYS = { ArrowUp: 'up', ArrowRight: 'right', ArrowDown: 'down', ArrowLeft: 'left' },
  BRUSH_SAID = { tree: 'Tree', sea: 'Water', ground: 'Ground', battery: 'Battery', pip: 'Pip', plug: 'Plug' };
// Where he let go of a card: on another card, or between two of them.
function dropAt(strip, { x, y }) {
  const box = strip?.getBoundingClientRect();
  if (!box || y < box.top - 40 || y > box.bottom + 40) return undefined;
  const cards = [...strip.querySelectorAll('.pi-card')];
  for (const [i, card] of cards.entries()) {
    const b = card.getBoundingClientRect();
    if (y < b.top - 12 || y > b.bottom + 12 || x > b.right + 6) continue;
    if (x < b.left + b.width * 0.25) return { at: i };
    if (x < b.right - b.width * 0.12) return { on: i };
    return { at: i + 1 };
  }
  return undefined;
}

function Game(props) {
  const { playerId, bigKid, soundOn, onToggleSound, playSfx, cancelNarration, onBack, onCelebrate, onGameEvent, onPhaseChange } =
      props,
    little = !bigKid,
    reduced = useMemo(() => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches), []);
  const host = useRef(null),
    world = useRef(null),
    mark = useRef(null),
    tray = useRef(null),
    strip = useRef(null);
  const [ready, setReady] = useState(false),
    [broken, setBroken] = useState(false),
    [spots, setSpots] = useState([]),
    [pip, setPip] = useState(null),
    [hint, setHint] = useState(null),
    [touches, setTouches] = useState(0),
    [pens, setPens] = useState({}),
    [nudge, setNudge] = useState(false);
  const talk = useTalk(soundOn);

  useEffect(() => {
    onPhaseChange?.('play');
  }, [onPhaseChange]);
  useEffect(() => keepVoices(PIP_LINES), []);
  useEffect(() => {
    const canvas = document.createElement('canvas');
    canvas.className = 'pi-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    host.current.prepend(canvas);
    let made = null;
    try {
      made = createPipWorld(canvas, { reduced, onLost: () => setBroken(true) });
      canvas.pip = made;
      world.current = made;
      const list = Object.fromEntries([...BRUSHES, 'amari', 'askia'].map((id) => [id, made.picture(id)]));
      queueMicrotask(() => {
        setPens(list);
        setReady(true);
      });
    } catch (error) {
      console.warn('Code Cadets needs 3D pictures', error);
      canvas.remove();
      queueMicrotask(() => setBroken(true));
      return undefined;
    }
    return () => {
      world.current = null;
      made.dispose();
      delete canvas.pip;
      canvas.remove();
    };
  }, [reduced]);

  const { ui, act } = usePip({ playerId, little, world, ready, talk, playSfx, onCelebrate, onGameEvent }),
    scene = `${ui.open}-${ui.round}-${ui.end}`,
    inPlay = ready && ui.open !== null,
    cards = inPlay && !ui.edit && ui.kit !== 'signs',
    count = ui.kit === 'count',
    arrows = cards ? (KITS[ui.kit] ?? []).filter((name) => !name.startsWith('hop')) : [];

  // The islands are buttons once the picture is still.
  useEffect(() => {
    if (!ready || ui.open !== null) return undefined;
    let was = '';
    const timer = setInterval(() => {
      const w = world.current;
      if (!w?.settled()) return;
      const list = apart(SPOTS.map((id, i) => ({ id, i, ...w.where(i) }))),
        at = w.bot(),
        now = [...list, at].map(({ x, y }) => `${Math.round(x)},${Math.round(y)}`).join();
      if (now !== was) {
        setSpots(list);
        setPip(at);
      }
      was = now;
    }, 120);
    return () => clearInterval(timer);
  }, [ready, ui.open]);
  // The picture keeps clear of the buttons.
  useEffect(() => {
    if (!ready) return undefined;
    const box = host.current,
      fit = () => {
        const { width, height, left, top } = box.getBoundingClientRect(),
          side = (box.querySelector('.pi-ask')?.getBoundingClientRect().width ?? 60) + 14,
          keys = tray.current?.getBoundingClientRect(),
          row = strip.current?.getBoundingClientRect(),
          wide = width > height;
        world.current?.under(
          wide
            ? {
                right: keys ? (left + width - keys.left + 8) / width : 0.02,
                bottom: row ? (top + height - row.top + 6) / height : 0.03,
                // All the islands keep clear of the ear too.
                left: ui.open === null ? side / width : 0.015,
                top: 0.03,
              }
            : {
                right: 0.02,
                left: 0.02,
                bottom: keys ? (top + height - Math.min(keys.top, row?.top ?? keys.top) + 10) / height : 0.03,
                top: ui.open === null ? 0.05 : (side * 0.5) / height,
              },
        );
      },
      eye = new ResizeObserver(fit);
    fit();
    eye.observe(box);
    if (tray.current) eye.observe(tray.current);
    if (strip.current) eye.observe(strip.current);
    return () => eye.disconnect();
  }, [ready, ui.open, ui.edit, ui.kit, ui.slots]);

  // ---- if he stops for a while, a hand shows one thing that he can do. It never does it for him. ------
  const active = inPlay && !broken && !ui.end && !ui.busy && !ui.running && !ui.edit,
    soonHelp = ui.slips >= 2;
  useEffect(() => {
    if (!active) return undefined;
    const timer = setTimeout(
      () => {
        if (!document.querySelector('[role="dialog"][aria-modal="true"]')) setHint(act('help') ?? null);
      },
      soonHelp ? 2600 : little ? 7000 : 12000,
    );
    return () => clearTimeout(timer);
  }, [act, active, touches, scene, soonHelp, little]);
  const [was, setWas] = useState(scene);
  if (was !== scene) {
    setWas(scene);
    setHint(null);
    setNudge(false);
  }
  useEffect(() => {
    if (hint?.sign == null) return undefined;
    const spot = mark.current;
    const timer = setInterval(() => {
      if (!world.current || !spot || !world.current.settled()) return;
      const at = world.current.find(world.current.state().signs[hint.sign].c);
      Object.assign(spot.style, { left: `${at.x}px`, top: `${at.y}px` });
    }, 60);
    return () => {
      clearInterval(timer);
      if (spot) spot.style.left = '';
    };
  }, [hint]);
  const touched = () => {
      setHint(null);
      setNudge(false);
      setTouches((n) => n + 1);
    },
    press = (name, ...rest) => {
      touched();
      return act(name, ...rest);
    };

  const steady = useSteadyTaps(scene);
  const taps = useWholeTaps(scene, (x, y) => {
    touched();
    if (ui.open === null || ui.end || ui.busy) return;
    const box = host.current.getBoundingClientRect(),
      at = world.current?.touch(x - box.left, y - box.top);
    if (!at) return;
    if (ui.edit) act('paint', at.cell);
    else if (at.sign !== null && ui.kit === 'signs') act('turn', at.sign);
    else if (at.machine) act('poke', 'machine');
    else if (at.pip && !ui.running) act('poke', 'pip');
    // Touching the ground does nothing here: the arrows show where to press.
    else if (cards && at.cell !== null) setNudge(true);
  });
  const keys = (event) => {
    if (event.key === 'Escape' && ui.open !== null) {
      close();
      return;
    }
    if (!cards || ui.end) return;
    const name = ui.kit === 'turns' ? { ArrowUp: 'step', ArrowLeft: 'lt', ArrowRight: 'rt' }[event.key] : KEYS[event.key];
    if (name) {
      event.preventDefault();
      press('put', name);
    } else if (count && /^[1-5]$/.test(event.key)) press('count', Number(event.key));
    else if (event.key === 'Backspace' && ui.cards.length) {
      const i = ui.pick ?? ui.cards.length - 1;
      if (ui.pick === null) act('card', i);
      press('card', i);
    }
  };
  useEffect(() => {
    if (ui.open !== null && document.activeElement === document.body) host.current?.focus({ preventScroll: true });
  }, [ui.open]);
  const close = () => {
    setSpots([]);
    act('close');
  };
  const lift = useLift((i, drop) => press('put', arrows[i], drop && dropAt(strip.current, drop)));
  const shown = (name) => (ui.spring ? `hop${name}` : name),
    keyFor = (id) => tray.current?.querySelector(`[data-key="${id}"]`),
    wide = ui.save.won.map((n) => Math.min(EACH, n));

  return (
    <div
      className="pi-game"
      data-board-focus=""
      data-open={ui.open ?? 'all'}
      data-kit={ui.edit ? 'edit' : ui.kit}
      data-ready-game={ready || undefined}
    >
      <header className="little-focus-header game-back-bar">
        <GameBackButton onClick={ui.open === null ? onBack : close} label="Back" />
        <h1 className="sr-only">Code Cadets</h1>
        <button
          type="button"
          className="pi-round"
          onClick={() => {
            cancelNarration?.();
            onToggleSound?.();
          }}
          aria-label={soundOn ? 'Turn sound off' : 'Turn sound on'}
        >
          {soundOn ? <Volume2 /> : <VolumeX />}
        </button>
      </header>
      {!soundOn && <p className="pi-words">{talk.words}</p>}
      <main
        ref={host}
        className="pi-stage"
        tabIndex={0}
        aria-label={ui.open === null ? 'Pip’s islands' : `${TITLES[ui.open]}. Use the arrow keys to put down cards.`}
        onKeyDown={keys}
        {...taps}
        onPointerDownCapture={steady.onPointerDownCapture}
        onClickCapture={steady.onClickCapture}
        onContextMenu={(event) => event.preventDefault()}
      >
        {broken && (
          <p className="pi-broken" role="alert">
            Pip’s islands cannot be drawn just now. Go back and try again.
          </p>
        )}
        <i ref={mark} className="pi-mark" aria-hidden="true" />
        <button type="button" className="pi-ask" disabled={!ready} onClick={() => press('ask')} aria-label="Hear it again">
          <span aria-hidden="true">👂</span>
          <Volume2 aria-hidden="true" />
        </button>
        {ready &&
          ui.open === null &&
          spots.map(({ id, i, x, y, w, h }) => {
            const shut = i < MAZE && !isOpen(ui.save, i);
            return (
              <button
                key={id}
                type="button"
                className="pi-isle"
                data-next={nextIsle(ui.save) === i || undefined}
                data-shut={shut || undefined}
                style={{ left: x, top: y, width: w, height: h }}
                onClick={() => press('open', i)}
                aria-label={`${TITLES[i]}${i === MAZE ? '' : shut ? ', still asleep' : runs(ui.save, i) ? ', running' : `, ${wide[i]} of ${EACH} batteries`}`}
              />
            );
          })}
        {ready && ui.open === null && pip && spots.length > 0 && ui.save.won.some((n) => n >= EACH) && (
          <button
            type="button"
            className="pi-hat"
            style={{ left: pip.x, top: pip.y }}
            onClick={() => press('hat')}
            aria-label="Another hat for Pip"
          />
        )}
        <div className="pi-foot">
          {cards && <PipStrip ui={ui} stripRef={strip} onCard={(i) => press('card', i)} />}
          {inPlay && (
            <div
              ref={tray}
              className="pi-tray"
              inert={ui.end || undefined}
              data-off={ui.end || undefined}
              data-tray=""
              data-kit={ui.edit ? 'edit' : ui.kit}
              data-nudge={nudge || undefined}
            >
              {cards && (
                <div className="pi-keys" data-n={arrows.length}>
                  {arrows.map((name, i) => (
                    <button
                      key={name}
                      type="button"
                      className="pi-key"
                      data-key={name}
                      data-tone={name}
                      aria-label={cardSaid(shown(name))}
                      {...lift(i)}
                    >
                      <CardArt card={shown(name)} />
                    </button>
                  ))}
                  {ui.kit === 'jump' && (
                    <button
                      type="button"
                      className="pi-key pi-spring"
                      data-key="spring"
                      aria-pressed={ui.spring}
                      aria-label="Jump"
                      onClick={() => press('spring')}
                    >
                      <svg viewBox="0 0 48 48" aria-hidden="true">
                        <path
                          d="M12 42 H36 L12 34 H36 L12 26 H36"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <path
                          d="M24 3 L35 16 H13 Z"
                          fill="currentColor"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </button>
                  )}
                </div>
              )}
              {cards && count && (
                <div className="pi-numbers">
                  {Array.from({ length: TOP_COUNT }, (_, i) => (
                    <button
                      key={i}
                      type="button"
                      data-key={`n${i + 1}`}
                      disabled={!ui.cards.length}
                      onClick={() => press('count', i + 1)}
                      aria-label={`${i + 1} ${i ? 'steps' : 'step'}`}
                    >
                      {i + 1}
                    </button>
                  ))}
                </div>
              )}
              {ui.edit && (
                <div className="pi-pens">
                  {BRUSHES.map((id) => (
                    <button
                      key={id}
                      type="button"
                      aria-label={BRUSH_SAID[id]}
                      aria-pressed={ui.brush === id}
                      onClick={() => press('brush', id)}
                    >
                      <img src={pens[id]} alt="" draggable={false} />
                    </button>
                  ))}
                </div>
              )}
              <div className="pi-do">
                {ui.edit && ui.mate && (
                  <button type="button" className="pi-mate" onClick={() => press('visit')} aria-label="Play your brother’s maze">
                    <img src={pens[playerId === 'askia' ? 'amari' : 'askia']} alt="" draggable={false} />
                  </button>
                )}
                {ui.open === MAZE && !ui.edit && (
                  <button type="button" className="pi-mate" onClick={() => press('back')} aria-label="Change the maze">
                    <Pencil aria-hidden="true" />
                  </button>
                )}
                <button
                  type="button"
                  className="pi-play"
                  data-key="go"
                  data-stop={(bigKid && ui.running && !ui.busy) || undefined}
                  disabled={ui.busy || (little && ui.running)}
                  onClick={() => press('go')}
                  aria-label={bigKid && ui.running ? 'Stop' : 'Go!'}
                >
                  {bigKid && ui.running && !ui.busy ? <Square aria-hidden="true" /> : <Play aria-hidden="true" />}
                </button>
              </div>
            </div>
          )}
        </div>
        {ui.end && (
          <button type="button" className="pi-go" data-keep-going="round" onClick={() => press('next')} aria-label="Go on">
            <ArrowRight aria-hidden="true" />
          </button>
        )}
        <HandHint show={Boolean(active && hint?.sign != null)} mode="tap" from={() => (mark.current?.style.left ? mark.current : null)} />
        <HandHint show={Boolean(active && hint?.key)} mode="tap" from={() => keyFor(hint.key)} />
        <HandHint show={Boolean(active && hint?.go)} mode="tap" from={() => keyFor('go')} />
        <HandHint
          show={Boolean(active && hint?.card != null)}
          mode="tap"
          from={() => strip.current?.querySelectorAll('.pi-card')[hint.card]}
        />
      </main>
    </div>
  );
}
export default function CodeCadets(props) {
  return <Game key={props.playerId} {...props} />;
}
