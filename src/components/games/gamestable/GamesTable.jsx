import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeftRight, ArrowRight, Volume2, VolumeX } from 'lucide-react';
import { GameBackButton } from '../../shared/Navigation.jsx';
import { useSteadyTaps } from '../../shared/useSteadyTaps.js';
import { useWholeTaps } from '../../shared/useWholeTaps.js';
import HandHint from '../../little/HandHint.jsx';
import { keepVoices } from '../../../data/keepVoices.js';
import { useLift } from '../dinos/useLift.js';
import { useTalk } from '../dinos/useTalk.js';
import LandMap, { LandStars } from './LandMap.jsx';
import { goTo, readLands, writeLands } from './landPlan.js';
import { LANDS } from './tableLands.js';
import { SAY, TABLE_LINES } from './tableWords.js';
import { boardIds, createTableWorld } from './tableWorld.js';
import { useTable } from './useTable.js';
import './gamesTable.css';

const NAMES = { row: 'Tic-Tac-Toe', grid: 'Sudoku' };
const ARROWS = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: 'up', ArrowDown: 'down' };

function Game(props) {
  const {
    kind,
    land,
    onLand,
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
  } = props;
  const little = !bigKid,
    ids = useMemo(() => boardIds(kind), [kind]),
    reduced = useMemo(() => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches), []);
  const host = useRef(null),
    world = useRef(null),
    hand = useRef(null),
    tray = useRef(null),
    cursor = useRef(null);
  const [ready, setReady] = useState(false),
    [faces, setFaces] = useState([]),
    [broken, setBroken] = useState(false),
    [hint, setHint] = useState(null),
    [touches, setTouches] = useState(0),
    [off, setOff] = useState(null),
    [map, setMap] = useState(false);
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
        ids,
        land: LANDS[land],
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
      console.warn('The board needs 3D pictures', error);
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
  }, [ids, land, playerId, reduced]);

  const { ui, open, act, next, ask } = useTable({
      kind,
      playerId,
      little,
      land,
      world,
      ready,
      talk,
      playSfx,
      onCelebrate,
      onGameEvent,
    }),
    scene = `${ui.open}-${ui.round}-${ui.end}`;

  // His game is there at once.
  const home = ids[0];
  useEffect(() => {
    if (ready) queueMicrotask(() => open(home));
  }, [home, open, ready]);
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
  }, [ready, ui.open, ui.tray]);

  // ---- if he stops for a while, a hand shows one thing that he can do. It never does it for him. ------
  const active = ready && !broken && ui.open && !ui.end && !map;
  useEffect(() => {
    if (!active) return undefined;
    const timer = setTimeout(() => {
      if (!document.querySelector('[role="dialog"][aria-modal="true"]')) setHint(act('help') ?? null);
    }, 7000);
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
    const mark = hand.current;
    const timer = setInterval(() => {
      if (!world.current || !mark || !world.current.settled()) return;
      const at = world.current.find(hint.cell);
      Object.assign(mark.style, { left: `${at.x}px`, top: `${at.y}px` });
    }, 60);
    return () => {
      clearInterval(timer);
      if (mark) mark.style.left = '';
    };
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
  const two = ui.open === 'row',
    showMap = () => {
      playSfx?.('tap');
      talk.say(SAY.map);
      setMap(true);
    },
    // The game goes on where it was: whoever was thinking still moves, and a new round only comes when he asks for it.
    closeMap = () => {
      setMap(false);
      if (ui.end) talk.say();
      else ask();
    };

  return (
    <div className="gt-game" data-board-focus="" data-open={ui.open ?? 'none'} data-ready-game={ready || undefined}>
      <header className="little-focus-header game-back-bar">
        <GameBackButton onClick={onBack} label="Back" />
        <h1 className="sr-only">{NAMES[home]}</h1>
        {two && (
          <p className="gt-turns" role="img" aria-label={ui.turn === 2 ? 'The other one plays now' : 'You play now'}>
            {[1, 2].map((n) => (
              <span key={n} data-now={ui.turn === n || undefined} data-side={n} data-game={ui.open}>
                {ui.faces[n - 1] && <img src={ui.faces[n - 1]} alt="" draggable={false} />}
              </span>
            ))}
          </p>
        )}
        <button type="button" className="gt-here" onClick={showMap} aria-label={`${LANDS[land].name}. Open the map`}>
          <img src={LANDS[land].icon} alt="" draggable={false} />
          <LandStars n={ui.stars[land]} />
        </button>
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
        aria-label={ui.open ? `${NAMES[ui.open]}. Use the arrows and Enter.` : NAMES[home]}
        onKeyDown={keys}
        {...taps}
        onPointerDownCapture={steady.onPointerDownCapture}
        onClickCapture={steady.onClickCapture}
        onContextMenu={(event) => event.preventDefault()}
      >
        {broken && (
          <p className="gt-broken" role="alert">
            The board cannot be drawn just now. Go back and try again.
          </p>
        )}
        <i ref={hand} className="gt-mark" aria-hidden="true" />
        <button type="button" className="gt-ask" disabled={!ready} onClick={ask} aria-label="Hear it again">
          <span aria-hidden="true">👂</span>
          <Volume2 aria-hidden="true" />
        </button>
        {two && (
          <button
            type="button"
            className="gt-side"
            onClick={() => {
              touched();
              playSfx?.('tap');
              act('swap');
            }}
            aria-label={ui.rival === 'dino' ? 'Play with your brother' : 'Play with the friend who lives here'}
          >
            {/* Whoever comes when he touches it. */}
            <span>
              <img
                src={faces[ui.rival === 'dino' ? 1 : 0]}
                alt=""
                draggable={false}
                data-who={ui.rival === 'dino' ? 'friend' : 'dino'}
              />
            </span>
            <ArrowLeftRight aria-hidden="true" />
          </button>
        )}
        {ui.end && ui.how && (
          <p className="gt-how" role="img" aria-label={{ win: 'Won!', draw: 'A draw', dino: 'The other one won' }[ui.how]}>
            {ui.how === 'dino' ? <img src={faces[0]} alt="" /> : { win: '🏆', draw: '🤝' }[ui.how]}
            {two && ui.how === 'win' && <img className="gt-winner" src={ui.faces[ui.turn - 1]} alt="" />}
          </p>
        )}
        {ui.tray && !ui.end && (
          <div ref={tray} className="gt-tray" data-n={ui.tray.length}>
            {/* Nothing to put down yet: he has to look for the wrong one on the board. */}
            {ui.left.length > 0 && ui.left.every((n) => !n) && (
              <i className="gt-seek" aria-hidden="true">
                🔍
              </i>
            )}
            {ui.tray.map(({ toy, src }, i) => (
              <button
                key={toy}
                type="button"
                data-used={ui.left[i] ? undefined : ''}
                data-off={off === i || undefined}
                disabled={!ui.left[i]}
                aria-label={toy}
                {...lift(i)}
              >
                <img src={src} alt="" draggable={false} />
              </button>
            ))}
          </div>
        )}
        {ui.end && (
          <button
            type="button"
            className="gt-go"
            data-keep-going="round"
            onClick={ui.opened === null ? next : showMap}
            aria-label={ui.opened === null ? 'Play the next one' : 'See the new land'}
          >
            <ArrowRight aria-hidden="true" />
          </button>
        )}
        <HandHint
          show={Boolean(active && hint?.cell != null)}
          mode="tap"
          from={() => (hand.current?.style.left ? hand.current : null)}
        />
        <HandHint
          show={Boolean(active && hint?.toy != null)}
          mode="tap"
          from={() => tray.current?.querySelectorAll('button')[hint.toy]}
        />
      </main>
      {map && (
        <LandMap
          stars={ui.stars}
          land={land}
          fresh={ui.opened}
          words={soundOn ? '' : talk.words}
          onPick={(i) => {
            if (i === land) {
              if (!ui.end) return closeMap();
              setMap(false);
              return next();
            }
            playSfx?.('success');
            return onLand(i);
          }}
          onShut={() => {
            playSfx?.('oops');
            talk.say(SAY.shut);
          }}
          onClose={closeMap}
        />
      )}
    </div>
  );
}
// Every land is a new board under a new sky, so the whole game begins again there.
function Journey(props) {
  const { kind, playerId } = props,
    side = kind === 'sudoku' ? 'grid' : 'row',
    [land, setLand] = useState(() => readLands(playerId)[side].land);
  return (
    <Game
      key={land}
      {...props}
      land={land}
      onLand={(next) => {
        writeLands(playerId, goTo(readLands(playerId), side, next));
        setLand(next);
      }}
    />
  );
}
const board = (kind) =>
  function Board(props) {
    return <Journey key={props.playerId} kind={kind} {...props} />;
  };
export const SudokuTable = board('sudoku');
export const RowTable = board('tictactoe');
