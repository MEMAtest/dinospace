import { useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { GameBackButton } from '../../shared/Navigation.jsx';
import StarRacers from '../racer/StarRacers.jsx';
import CarTown from './CarTown.jsx';
import './carTown.css';

// Everything with cars behind one card: the race he knows, and the town to drive around in.
const GAMES = [
  { id: 'race', word: 'Race', label: 'Star Racers: a race', art: '/art/racer/card-race.webp', Game: StarRacers },
  { id: 'town', word: 'Car Town', label: 'Car Town: drive around the town', art: '/art/racer/card-town.webp', Game: CarTown },
];

function Choose({ soundOn, onToggleSound, playSfx, cancelNarration, onBack, onPick }) {
  return (
    <div className="ct-choose" data-little-game="racer" data-screen="choose" data-board-focus="">
      <header className="little-focus-header game-back-bar">
        <GameBackButton onClick={onBack} label="Back to all games" />
        <h1 className="sr-only">Star Racers</h1>
        <span className="ct-gap" />
        <button
          type="button"
          className="ct-sound"
          aria-label={soundOn ? 'Turn sound off' : 'Turn sound on'}
          onClick={() => {
            cancelNarration?.();
            onToggleSound?.();
          }}
        >
          {soundOn ? <Volume2 /> : <VolumeX />}
        </button>
      </header>
      <main className="ct-cards">
        {GAMES.map(({ id, word, label, art }) => (
          <button
            key={id}
            type="button"
            data-game={id}
            aria-label={label}
            onClick={() => {
              playSfx?.('whoosh');
              onPick(id);
            }}
          >
            <img src={art} alt="" draggable={false} />
            <b aria-hidden="true">{word}</b>
          </button>
        ))}
      </main>
    </div>
  );
}

function Cars(props) {
  const [picked, setPicked] = useState(null),
    Game = GAMES.find(({ id }) => id === picked)?.Game;
  if (!Game) return <Choose {...props} onPick={setPicked} />;
  const home = () => {
    props.cancelNarration?.();
    props.onPhaseChange?.('board');
    setPicked(null);
  };
  return <Game {...props} onBack={home} />;
}
export default function CarGames(props) {
  return <Cars key={props.playerId} {...props} />;
}
