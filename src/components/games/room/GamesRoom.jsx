import { useState } from 'react';
import { ArrowRight, Check, ChevronRight, Volume2, VolumeX } from 'lucide-react';
import { lazyGame } from '../../../lazyGame.js';
import { ANIMALS_IN } from '../../../data/animalNeeds.js';
import { GameBackButton } from '../../shared/Navigation.jsx';
import { useSteadyTaps } from '../../shared/useSteadyTaps.js';
import { GROWN } from '../../../data/players.js';
import chess from '../../../assets/room/chess.webp';
import crossword from '../../../assets/room/crossword.webp';
import solitaire from '../../../assets/room/solitaire.webp';
import sudoku from '../../../assets/room/sudoku.webp';
import tictactoe from '../../../assets/room/tictactoe.webp';
import crosswordWide from '../../../assets/room/crossword-wide.webp';
import solitaireWide from '../../../assets/room/solitaire-wide.webp';
import { ROOM_GAMES, dailyGame, dailyState, isRoomGame, wins } from './roomPlan.js';
import '../../shared/fine/fine.css';
import './gamesRoom.css';

const GAMES = {
  crossword: lazyGame(() => import('../crossword/Crossword.jsx')),
  solitaire: lazyGame(() => import('../solitaire/Solitaire.jsx')),
  sudoku: lazyGame(() => import('./RoomSudoku.jsx')),
  chess: lazyGame(() => import('../chess/ChessLand.jsx')),
  tictactoe: lazyGame(() => import('../gamestable/GamesTable.jsx').then((all) => ({ default: all.RowTable })), ANIMALS_IN.GamesTable),
};
const PHOTOS = { chess, crossword, solitaire, sudoku, tictactoe },
  WIDE = { crossword: crosswordWide, solitaire: solitaireWide };
// Which game of the day is open, so that it is still there after a reload.
const OPEN = 'family_room_daily',
  wasOpen = () => {
    try {
      return sessionStorage.getItem(OPEN);
    } catch {
      return null;
    }
  },
  keepOpen = (day) => {
    try {
      if (day) sessionStorage.setItem(OPEN, day);
      else sessionStorage.removeItem(OPEN);
    } catch {
      // Then it opens its first page.
    }
  };
const WORD = { new: 'Play', begun: 'Carry on', done: 'Play another' };

function Lobby({ onOpen, onDaily, onLeave, soundOn, onToggleSound }) {
  const [today] = useState(dailyGame),
    [state] = useState(() => dailyState(today, GROWN.id)),
    [won] = useState(() => wins(GROWN.id)),
    steady = useSteadyTaps('room', 500, true);
  return (
    <div className="gr-room" data-fine="" {...steady}>
      <header className="gr-top">
        <GameBackButton onClick={onLeave} label="Back to who is playing" />
        <h1>Games Room</h1>
        <button
          type="button"
          className="gr-round"
          onClick={onToggleSound}
          aria-label={soundOn ? 'Turn sound off' : 'Turn sound on'}
        >
          {soundOn ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}
        </button>
      </header>
      <main className="gr-main">
        <section className="gr-hero" data-game={today.id}>
          <img src={WIDE[today.id]} alt="" draggable={false} />
          <div>
            <h2>{today.title}</h2>
            <p>{state === 'done' ? 'You have done it. Well played!' : today.line}</p>
            <button type="button" onClick={() => (state === 'done' ? onOpen(today.id) : onDaily(today.id))}>
              {state === 'done' && <Check aria-hidden="true" />}
              {WORD[state]}
              {state !== 'done' && <ArrowRight aria-hidden="true" />}
            </button>
          </div>
        </section>
        <div className="gr-games">
          {ROOM_GAMES.map(({ id, title, line }) => (
            <button key={id} type="button" onClick={() => onOpen(id)} aria-label={`Play ${title}`}>
              <img src={PHOTOS[id]} alt="" draggable={false} />
              <span>
                <b>{title}</b>
                <small>{won[id] ? `${id === 'solitaire' ? 'Won' : 'Solved'}: ${won[id]}` : line}</small>
              </span>
              <i aria-hidden="true">
                <ChevronRight />
              </i>
            </button>
          ))}
        </div>
      </main>
    </div>
  );
}

// The games room of the grown-ups. It has its own saves, so nothing of the boys is ever touched here.
export default function GamesRoom({ route, navigate, onLeave, soundOn, onToggleSound, playSfx, cancelNarration }) {
  const id = route.name === 'game' && isRoomGame(route.id) ? route.id : null,
    [daily, setDaily] = useState(wasOpen),
    Game = id && GAMES[id],
    sound = { soundOn, onToggleSound, playSfx, cancelNarration };
  const open = (next, day = null) => {
    playSfx?.('pop');
    setDaily(day);
    keepOpen(day);
    navigate({ name: 'game', id: next });
  };
  if (!Game)
    return <Lobby key="room" {...sound} onOpen={(next) => open(next)} onDaily={(next) => open(next, next)} onLeave={onLeave} />;
  return (
    <Game
      key={id}
      {...sound}
      playerId={GROWN.id}
      bigKid
      daily={daily === id}
      onBack={() => navigate({ name: 'home' }, { replace: true })}
    />
  );
}
