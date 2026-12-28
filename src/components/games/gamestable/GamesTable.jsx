import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Undo2, Volume2, VolumeX } from 'lucide-react';
import { GameBackButton } from '../../shared/Navigation.jsx';
import { useSteadyTaps } from '../../shared/useSteadyTaps.js';
import { useWholeTaps } from '../../shared/useWholeTaps.js';
import HandHint from '../../little/HandHint.jsx';
import { keepVoices } from '../../../data/keepVoices.js';
import { useLift } from '../dinos/useLift.js';
import { useTalk } from '../dinos/useTalk.js';
import { BOARDS } from './starChess.js';
import { TOYS } from './toyGrid.js';
import { TABLE_LINES } from './tableWords.js';
import { createTableWorld } from './tableWorld.js';
import { useTable } from './useTable.js';
import './gamesTable.css';

const NAMES = { row: 'Three in a row', grid: 'Toy puzzle', stars: 'Star path', chess: 'Chess' };
const ARROWS = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: 'up', ArrowDown: 'down' };

function Game(props) {
  const { playerId, bigKid, soundOn, onToggleSound, playSfx, cancelNarration, onBack, onCelebrate, onGameEvent, onPhaseChange } =
    props;
  const little = !bigKid,
    reduced = useMemo(() => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches), []);
  const host = useRef(null),
    world = useRef(null),
    hand = useRef(null),
    tray = useRef(null),
    cursor = useRef(null);
  const [ready, setReady] = useState(false),
    [faces, setFaces] = useState([]),
    [broken, setBroken] = useState(false),
    [spots, setSpots] = useState([]),
    [hint, setHint] = useState(null),
    [touches, setTouches] = useState(0),
    [off, setOff] = useState(null);
  const talk = useTalk(soundOn);

  useEffect(() => {
    onPhaseChange?.('play');
  }, [onPhaseChange]);
  useEffect(() => keepVoices(TABLE_LINES), []);
  useEffect(() => {
    const canvas = document.createElement('canvas');
    canvas.className = 'gt-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    host.current.prepend(canvas);
    let made = null;
    try {
      made = createTableWorld(canvas, {
        reduced,
        little,
        who: playerId === 'askia' ? 'askia' : 'amari',
        onLost: () => setBroken(true),
      });
      canvas.table = made;
      world.current = made;
      const both = made.faces();
      queueMicrotask(() => {
        setFaces(both);
        setReady(true);
      });
    } catch (error) {
      console.warn('The Games Table needs 3D pictures', error);
      canvas.remove();
      queueMicrotask(() => setBroken(true));
      return undefined;
    }
    return () => {
      world.current = null;
      made.dispose();
      delete canvas.table;
      canvas.remove();
    };
  }, [little, playerId, reduced]);

  const { ui, open, close, act, next, ask } = useTable({
      playerId,
      little,
      world,
      ready,
      talk,
      playSfx,
      onCelebrate,
      onGameEvent,
    }),
    scene = `${ui.open}-${ui.round}-${ui.end}`;

  // The names lie on their boards once the picture is still.
  useEffect(() => {
    if (!ready || ui.open) return undefined;
    let was = '';
    const timer = setInterval(() => {
      const w = world.current;
      if (!w?.settled()) return;
      const list = w.ids.map((id) => ({ id, ...w.where(id) })),
        now = list.map(({ x, y, w: wide }) => `${Math.round(x)},${Math.round(y)},${Math.round(wide)}`).join();
      if (now !== was) setSpots(list);
      was = now;
    }, 120);
    return () => clearInterval(timer);
  }, [ready, ui.open]);
  // The picture keeps clear of the buttons.
  useEffect(() => {
    if (!ready) return undefined;
    const box = host.current,
      fit = () => {
        const { width, height } = box.getBoundingClientRect(),
          button = box.querySelector('.gt-ask')?.getBoundingClientRect(),
          side = (button?.width ?? 60) + 16,
          wide = width > height,
          rest = tray.current?.getBoundingClientRect();
        world.current?.under(
          wide
            ? { bottom: ui.open ? 0.03 : 0.06, top: 0.03, left: side / width, right: ((rest?.width ?? side - 8) + 10) / width }
            : { bottom: ((rest?.height ?? (ui.open ? side : 20)) + 14) / height, top: side / height, left: 0.02, right: 0.02 },
        );
      },
      eye = new ResizeObserver(fit);
    fit();
    eye.observe(box);
    if (tray.current) eye.observe(tray.current);
    return () => eye.disconnect();
  }, [ready, ui.open, ui.tray, ui.shelf]);

  // ---- if he stops for a while, a hand shows one thing that he can do. It never does it for him. ------
  const active = ready && !broken && ui.open && !ui.end;
  useEffect(() => {
    if (!active) return undefined;
    const timer = setTimeout(
      () => {
        if (!document.querySelector('[role="dialog"][aria-modal="true"]')) setHint(act('help') ?? null);
      },
      ui.open === 'chess' ? 14000 : 7000,
    );
    return () => clearTimeout(timer);
  }, [act, active, touches, scene, ui.turn, ui.open]);
  const [was, setWas] = useState(scene);
  if (was !== scene) {
    setWas(scene);
    setHint(null);
    setOff(null);
  }
  useEffect(() => {
    if (hint?.cell == null) return undefined;
    const timer = setInterval(() => {
      if (!world.current || !hand.current || !world.current.settled()) return;
      const at = world.current.find(hint.cell);
      Object.assign(hand.current.style, { left: `${at.x}px`, top: `${at.y}px` });
    }, 60);
    return () => clearInterval(timer);
  }, [hint]);
  const touched = () => {
    setHint(null);
    setTouches((n) => n + 1);
  };

  const steady = useSteadyTaps(scene);
  const taps = useWholeTaps(scene, (x, y) => {
    touched();
    cursor.current = null;
    if (!ui.open || ui.end) return;
    const box = host.current.getBoundingClientRect(),
      at = world.current?.touch(x - box.left, y - box.top);
    world.current?.board(ui.open).cursor(null);
    if (at) act('tap', at);
  });
  const keys = (event) => {
    if (event.key === 'Escape' && ui.open) {
      close();
      return;
    }
    if (!ui.open || ui.end || event.target.closest('button')) return;
    const board = world.current?.board(ui.open),
      n = board?.size() ?? 0,
      way = ARROWS[event.key];
    if (way) {
      event.preventDefault();
      const i = cursor.current;
      if (i === null) cursor.current = Math.floor((n * n) / 2);
      else if (way === 'up') cursor.current = i >= n ? i - n : i;
      else if (way === 'down') cursor.current = i < n * (n - 1) ? i + n : i;
      else if ((i % n) + way >= 0 && (i % n) + way < n) cursor.current = i + way;
      board.cursor(cursor.current);
      touched();
    } else if ([' ', 'Enter'].includes(event.key) && cursor.current !== null) {
      event.preventDefault();
      touched();
      act('tap', { cell: cursor.current, piece: null });
    }
  };
  useEffect(() => {
    if (ui.open && document.activeElement === document.body) host.current?.focus({ preventScroll: true });
  }, [ui.open]);

  const lift = useLift((i, drop) => {
    touched();
    if (ui.end) return;
    let cell;
    if (drop) {
      const box = host.current.getBoundingClientRect();
      cell = world.current?.touch(drop.x - box.left, drop.y - box.top)?.cell ?? null;
      // Let go beside the board: the toy goes back to the others.
      if (cell === null) return;
    }
    if (!act('pick', i, cell)) {
      setOff(i);
      setTimeout(() => setOff(null), 500);
    }
  });
  const two = ui.open === 'row' || ui.open === 'chess';

  return (
    <div className="gt-game" data-board-focus="" data-open={ui.open ?? 'all'} data-ready-game={ready || undefined}>
      <header className="little-focus-header game-back-bar">
        <GameBackButton onClick={ui.open ? close : onBack} label="Back" />
        <h1 className="sr-only">Games Table</h1>
        {two && (
          <p className="gt-turns" role="img" aria-label={ui.turn === 2 ? 'The other one plays now' : 'You play now'}>
            {[1, 2].map((n) => (
              <span key={n} data-now={ui.turn === n || undefined} data-side={n} data-game={ui.open}>
                <i aria-hidden="true">{ui.open === 'row' ? ['🦕', '🚀'][n - 1] : '♟'}</i>
              </span>
            ))}
          </p>
        )}
        <button
          type="button"
          className="gt-round"
          onClick={() => {
            cancelNarration?.();
            onToggleSound?.();
          }}
          aria-label={soundOn ? 'Turn sound off' : 'Turn sound on'}
        >
          {soundOn ? <Volume2 /> : <VolumeX />}
        </button>
      </header>
      {!soundOn && <p className="gt-words">{talk.words}</p>}
      <main
        ref={host}
        className="gt-stage"
        tabIndex={0}
        aria-label={ui.open ? `${NAMES[ui.open]}. Use the arrows and Enter.` : 'Games Table'}
        onKeyDown={keys}
        {...taps}
        onPointerDownCapture={steady.onPointerDownCapture}
        onClickCapture={steady.onClickCapture}
        onContextMenu={(event) => event.preventDefault()}
      >
        {broken && (
          <p className="gt-broken" role="alert">
            The table cannot be drawn just now. Go back and try again.
          </p>
        )}
        <i ref={hand} className="gt-mark" aria-hidden="true" />
        <button type="button" className="gt-ask" disabled={!ready} onClick={ask} aria-label="Hear it again">
          <span aria-hidden="true">👂</span>
          <Volume2 aria-hidden="true" />
        </button>
        {!ui.open &&
          spots.map(({ id, x, y, w, h }) => (
            <button
              key={id}
              type="button"
              className="gt-board"
              style={{ left: x, top: y, width: w, height: h }}
              onClick={() => open(id)}
              aria-label={NAMES[id]}
            >
              <b aria-hidden="true">{NAMES[id]}</b>
            </button>
          ))}
        {two && (
          <button
            type="button"
            className="gt-side"
            onClick={() => {
              touched();
              playSfx?.('tap');
              act('swap');
            }}
            aria-label={ui.rival === 'dino' ? 'Play with your brother' : 'Play with the dinosaur'}
          >
            <img src={faces[ui.rival === 'dino' ? 0 : 1]} alt="" draggable={false} data-who={ui.rival} />
          </button>
        )}
        {ui.open === 'chess' && ui.back && !ui.end && (
          <button
            type="button"
            className="gt-undo"
            onClick={() => {
              touched();
              act('undo');
            }}
            aria-label="Take the move back"
          >
            <Undo2 aria-hidden="true" />
          </button>
        )}
        {ui.end && ui.how && (
          <p className="gt-how" role="img" aria-label={{ win: 'Won!', draw: 'A draw', dino: 'The dinosaur won' }[ui.how]}>
            {ui.how === 'dino' ? <img src={faces[0]} alt="" /> : { win: '🏆', draw: '🤝' }[ui.how]}
          </p>
        )}
        {ui.tray && !ui.end && (
          <div ref={tray} className="gt-tray" data-n={ui.tray.length}>
            {ui.tray.map((src, i) => (
              <button
                key={TOYS[i]}
                type="button"
                data-used={ui.left[i] ? undefined : ''}
                data-off={off === i || undefined}
                disabled={!ui.left[i]}
                aria-label={TOYS[i]}
                {...lift(i)}
              >
                <img src={src} alt="" draggable={false} />
              </button>
            ))}
          </div>
        )}
        {ui.shelf && (
          <div ref={tray} className="gt-tray gt-shelf" data-n={ui.shelf.length}>
            {ui.shelf.map(({ id, src }) => (
              <button
                key={id}
                type="button"
                data-now={ui.piece === id || undefined}
                aria-label={id}
                aria-pressed={ui.piece === id}
                onClick={() => {
                  touched();
                  act('choose', id);
                }}
              >
                <img src={src} alt="" draggable={false} />
                <i aria-hidden="true">
                  {Array.from({ length: BOARDS }, (_, n) => (
                    <u key={n} data-got={n < (ui.known[id] ?? 0) || undefined} />
                  ))}
                </i>
              </button>
            ))}
          </div>
        )}
        {ui.end && (
          <button type="button" className="gt-go" data-keep-going="round" onClick={next} aria-label="Play the next one">
            <ArrowRight aria-hidden="true" />
          </button>
        )}
        <HandHint show={Boolean(active && hint?.cell != null)} mode="tap" from={() => hand.current} />
        <HandHint
          show={Boolean(active && hint?.toy != null)}
          mode="tap"
          from={() => tray.current?.querySelectorAll('button')[hint.toy]}
        />
      </main>
    </div>
  );
}
export default function GamesTable(props) {
  return <Game key={props.playerId} {...props} />;
}
