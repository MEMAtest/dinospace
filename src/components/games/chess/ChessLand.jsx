import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Undo2, Volume2, VolumeX } from 'lucide-react';
import { GameBackButton } from '../../shared/Navigation.jsx';
import { useSteadyTaps } from '../../shared/useSteadyTaps.js';
import HandHint from '../../little/HandHint.jsx';
import { keepVoices } from '../../../data/keepVoices.js';
import { useTalk } from '../dinos/useTalk.js';
import { MISSIONS, islandsFor } from './chessPlan.js';
import { CHESS_LINES, SAY } from './chessWords.js';
import { createChessWorld } from './chessWorld.js';
import { useBoardTouch } from './useBoardTouch.js';
import { useChess } from './useChess.js';
import './chessLand.css';

const NAMES = {
  rook: 'The rook',
  bishop: 'The bishop',
  queen: 'The queen',
  king: 'The king',
  knight: 'The knight',
  pawn: 'The pawn',
  check: 'Check and checkmate',
  castle: 'The castle',
};
const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
// What he has to do, as pictures: this piece goes there.
const GOALS = {
  stars: ['star'],
  eat: ['bp'],
  sneak: ['gate'],
  escape: ['wk', '🛡️'],
  battle: ['wp', '🏁'],
  check: ['bk', '⚡'],
  save: ['wk', '🛡️'],
  mate: ['bk', '🏆'],
  chess: ['wk', '🏰'],
};
const PICTURES = ['star', 'bp', 'gate', 'wk', 'wp', 'bk'];

function Pips({ done }) {
  return (
    <i className="cl-pips" aria-hidden="true">
      {Array.from({ length: MISSIONS }, (_, n) => (
        <u key={n} data-got={n < done || undefined} />
      ))}
    </i>
  );
}

function Land({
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
  const little = !bigKid,
    ids = useMemo(() => islandsFor(little), [little]),
    reduced = useMemo(() => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches), []);
  const host = useRef(null),
    world = useRef(null),
    hand = useRef(null),
    cursor = useRef(null),
    spots = useRef({});
  const [ready, setReady] = useState(false),
    [pictures, setPictures] = useState({}),
    [broken, setBroken] = useState(false),
    [hint, setHint] = useState(null),
    [touches, setTouches] = useState(0);
  const talk = useTalk(soundOn);

  useEffect(() => {
    onPhaseChange?.('play');
  }, [onPhaseChange]);
  useEffect(() => keepVoices(CHESS_LINES), []);
  useEffect(() => {
    const canvas = document.createElement('canvas');
    canvas.className = 'cl-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    host.current.prepend(canvas);
    let made = null;
    try {
      made = createChessWorld(canvas, {
        reduced,
        ids,
        who: playerId === 'askia' ? 'askia' : 'amari',
        onLost: () => setBroken(true),
      });
      canvas.land = made;
      world.current = made;
      const all = Object.fromEntries(PICTURES.map((kind) => [kind, made.picture(kind)]));
      for (const one of little ? [] : ['dino', 'friend']) all[one] = made.face(one);
      queueMicrotask(() => {
        setPictures(all);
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
      delete canvas.land;
      canvas.remove();
    };
  }, [ids, little, playerId, reduced]);

  const { ui, map, open, act, next } = useChess({ playerId, little, world, ready, talk, playSfx, onCelebrate, onGameEvent });
  useEffect(() => {
    if (ready && world.current) world.current.act = act; // for the rehearsals
  }, [act, ready]);
  const scene = `${ui.open}-${ui.round}-${ui.end}`,
    onMap = ready && !broken && !ui.open && ui.next !== null,
    active = ready && !broken && Boolean(ui.open) && !ui.end;

  // The picture keeps clear of the buttons.
  useEffect(() => {
    if (!ready) return undefined;
    const box = host.current,
      fit = () => {
        const { width, height } = box.getBoundingClientRect(),
          side = (box.querySelector('.cl-ask')?.offsetWidth ?? 60) + 18,
          wide = width > height;
        // On the wide map the castle is on the left, so the ear goes to the right.
        box.dataset.ear = !ui.open && wide && width < height * 1.9 ? 'right' : 'left';
        if (!ui.open) world.current?.under({ bottom: 0.09, top: wide ? 0.06 : side / height, left: 0.03, right: 0.03 });
        else if (wide) world.current?.under({ bottom: 0.03, top: 0.03, left: side / width, right: side / width });
        else world.current?.under({ bottom: (side + 4) / height, top: side / height, left: 0.02, right: 0.02 });
      },
      eye = new ResizeObserver(fit);
    fit();
    eye.observe(box);
    return () => eye.disconnect();
  }, [ready, ui.open]);
  // The buttons of the map stand on their islands, also when the screen turns.
  useEffect(() => {
    if (!onMap) return undefined;
    let raf = 0;
    const follow = () => {
      world.current?.islands().forEach(({ id, x, y, foot, high }) => {
        const one = spots.current[id];
        if (!one) return;
        const size = Math.max(64, high * 1.02);
        Object.assign(one.style, { left: `${x}px`, top: `${y}px`, width: `${size}px`, height: `${size}px` });
        one.style.setProperty('--foot', `${foot - y + size / 2}px`);
      });
      raf = requestAnimationFrame(follow);
    };
    follow();
    return () => cancelAnimationFrame(raf);
  }, [onMap]);

  // ---- if he stops for a while, a hand shows one thing that he can do. It never does it for him. ------
  useEffect(() => {
    if (!active && !onMap) return undefined;
    const timer = setTimeout(
      () => {
        if (document.querySelector('[role="dialog"][aria-modal="true"]')) return;
        setHint(onMap ? { island: ui.next } : { cell: act('help') ?? null });
      },
      ui.kind === 'chess' && active ? 14000 : ui.kind === 'mate' ? 16000 : 8000,
    );
    return () => clearTimeout(timer);
  }, [act, active, onMap, touches, scene, ui.kind, ui.next, ui.turn]);
  const [was, setWas] = useState(scene);
  if (was !== scene) {
    setWas(scene);
    setHint(null);
  }
  useEffect(() => {
    if (hint?.cell == null) return undefined;
    const spot = hand.current;
    const timer = setInterval(() => {
      if (!world.current || !spot || !world.current.settled()) return;
      const at = world.current.find(hint.cell);
      Object.assign(spot.style, { left: `${at.x}px`, top: `${at.y}px` });
    }, 60);
    return () => {
      clearInterval(timer);
      if (spot) spot.style.left = '';
    };
  }, [hint]);
  const touched = () => {
    setHint(null);
    setTouches((n) => n + 1);
  };

  const steady = useSteadyTaps(scene),
    place = (x, y) => {
      const box = host.current.getBoundingClientRect();
      return world.current?.touch(x - box.left, y - box.top) ?? { cell: null, piece: null };
    };
  const fingers = useBoardTouch(scene, {
    onTap(x, y) {
      touched();
      cursor.current = null;
      if (!active) return;
      world.current?.board.cursor(null);
      act('tap', place(x, y));
    },
    onLift(x, y) {
      touched();
      if (!active) return null;
      const { cell, piece } = place(x, y);
      return act('lift', piece) ?? act('lift', cell) ?? null;
    },
    onCarry(i, x, y) {
      const box = host.current.getBoundingClientRect();
      world.current?.carry(i, x - box.left, y - box.top);
    },
    onDrop(i, at) {
      touched();
      const cell = at ? place(at.x, at.y).cell : null;
      if (cell !== null && cell !== i) act('drop', cell);
      world.current?.board.letGo();
    },
  });
  const keys = (event) => {
    if (event.key === 'Escape' && ui.open) {
      map();
      return;
    }
    if (!active || event.target.closest('button')) return;
    const board = world.current?.board,
      n = board?.size() ?? 0,
      way = ARROWS[event.key];
    if (way) {
      event.preventDefault();
      const at = cursor.current ?? Math.floor((n * n) / 2),
        x = Math.min(n - 1, Math.max(0, (at % n) + way[0])),
        y = Math.min(n - 1, Math.max(0, Math.floor(at / n) + way[1]));
      cursor.current = y * n + x;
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

  const two = ui.kind === 'chess' || ui.kind === 'battle',
    goal = ui.goal && GOALS[ui.goal.kind];
  return (
    <div
      className="cl-game"
      data-board-focus=""
      data-open={ui.open ?? 'map'}
      data-kind={ui.open ? ui.kind : undefined}
      data-ready-game={ready || undefined}
    >
      <header className="little-focus-header game-back-bar">
        <GameBackButton onClick={ui.open ? () => map() : onBack} label={ui.open ? 'Back to the map' : 'Back'} />
        <h1 className="sr-only">Chess</h1>
        {ui.open && goal && !two && (
          <div className="cl-goal" role="img" aria-label={`${NAMES[ui.open]}, mission ${Math.min(ui.n + 1, 99)}`}>
            <span>
              {goal.map((one) =>
                pictures[one] ? <img key={one} src={pictures[one]} alt="" draggable={false} /> : <b key={one}>{one}</b>,
              )}
              {ui.goal.left > 1 && <em>{ui.goal.left}</em>}
            </span>
            <Pips done={ui.done[ui.open] ?? 0} />
          </div>
        )}
        {ui.open && two && (
          <p className="cl-turns" role="img" aria-label={ui.turn === 2 ? 'The other one plays now' : 'You play now'}>
            {['wk', 'bk'].map((kind, i) => (
              <span key={kind} data-now={ui.turn === i + 1 || undefined}>
                <img src={pictures[kind]} alt="" draggable={false} />
              </span>
            ))}
          </p>
        )}
        <button
          type="button"
          className="cl-round"
          onClick={() => {
            cancelNarration?.();
            onToggleSound?.();
          }}
          aria-label={soundOn ? 'Turn sound off' : 'Turn sound on'}
        >
          {soundOn ? <Volume2 /> : <VolumeX />}
        </button>
      </header>
      {!soundOn && <p className="cl-words">{talk.words}</p>}
      <main
        ref={host}
        className="cl-stage"
        tabIndex={0}
        aria-label={ui.open ? `${NAMES[ui.open]}. Use the arrows and Enter.` : 'The chess kingdom'}
        onKeyDown={keys}
        {...fingers}
        onPointerDownCapture={steady.onPointerDownCapture}
        onClickCapture={steady.onClickCapture}
        onContextMenu={(event) => event.preventDefault()}
      >
        {broken && (
          <p className="cl-broken" role="alert">
            The board cannot be drawn just now. Go back and try again.
          </p>
        )}
        <i ref={hand} className="cl-mark" aria-hidden="true" />
        {onMap &&
          ids.map((id) => (
            <button
              key={id}
              ref={(node) => {
                spots.current[id] = node;
              }}
              type="button"
              className="cl-island"
              data-island={id}
              data-next={ui.next === id || undefined}
              aria-label={
                id === 'castle' ? NAMES[id] : `${NAMES[id]}, ${Math.min(MISSIONS, ui.done[id])} of ${MISSIONS} missions done`
              }
              onClick={() => {
                touched();
                playSfx?.('pop');
                open(id);
              }}
            >
              {id !== 'castle' && ui.done[id] < MISSIONS && <Pips done={ui.done[id]} />}
            </button>
          ))}
        <button
          type="button"
          className="cl-ask"
          disabled={!ready}
          onClick={() => {
            touched();
            if (ui.open) act('ask');
            else talk.say(SAY.map);
          }}
          aria-label="Hear it again"
        >
          <span aria-hidden="true">👂</span>
          <Volume2 aria-hidden="true" />
        </button>
        {ui.open && ui.kind === 'chess' && (
          <button
            type="button"
            className="cl-side"
            onClick={() => {
              touched();
              playSfx?.('tap');
              act('swap');
            }}
            aria-label={ui.rival === 'dino' ? 'Play with your brother' : 'Play with the dinosaur'}
          >
            <img src={pictures[ui.rival === 'dino' ? 'friend' : 'dino']} alt="" draggable={false} />
          </button>
        )}
        {ui.open && ui.back && !ui.end && (
          <button
            type="button"
            className="cl-undo"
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
          <p
            className="cl-how"
            role="img"
            aria-label={{ win: 'Won!', crown: 'The whole island!', draw: 'A draw', dino: 'The dinosaur won' }[ui.how]}
          >
            {ui.how === 'dino' ? '🦖' : { win: '⭐', crown: '👑', draw: '🤝' }[ui.how]}
          </p>
        )}
        {ui.end && (
          <button
            type="button"
            className="cl-go"
            data-keep-going="round"
            onClick={() => next(ui.open, ui.how)}
            aria-label="Play the next one"
          >
            <ArrowRight aria-hidden="true" />
          </button>
        )}
        <HandHint show={Boolean(active && hint?.cell != null)} mode="tap" from={() => (hand.current?.style.left ? hand.current : null)} />
        <HandHint show={Boolean(onMap && hint?.island)} mode="tap" from={() => spots.current[hint.island]} />
      </main>
    </div>
  );
}
export const ChessLand = (props) => <Land key={props.playerId} {...props} />;
export default ChessLand;
