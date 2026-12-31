import { Volume2, VolumeX } from 'lucide-react';
import { GameBackButton } from '../Navigation.jsx';
import './fine.css';
import './fineTop.css';

// The quiet bar at the top of a fine game: back, and the sound.
export default function FineTop({ title, label, onBack, soundOn, onToggleSound, children }) {
  return (
    <header className="little-focus-header game-back-bar ft-top">
      <GameBackButton onClick={onBack} label={label} />
      <h1 className="sr-only">{title}</h1>
      {children}
      <button
        type="button"
        className="ft-round"
        onClick={onToggleSound}
        aria-label={soundOn ? 'Turn sound off' : 'Turn sound on'}
      >
        {soundOn ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}
      </button>
    </header>
  );
}
